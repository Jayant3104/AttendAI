from celery import Celery
from celery.schedules import crontab
from app.config import settings
import logging

logger = logging.getLogger(__name__)

celery_app = Celery(
    "attendance_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    worker_pool="solo",
    beat_schedule={
        "auto-lock-sessions": {
            "task": "app.services.celery_tasks.auto_lock_sessions",
            "schedule": crontab(minute="*/30"),
        },
        "send-weekly-reports": {
            "task": "app.services.celery_tasks.send_weekly_reports",
            "schedule": crontab(day_of_week="monday", hour=8, minute=0),
        },
    },
)


@celery_app.task(name="app.services.celery_tasks.process_attendance_session", bind=True, max_retries=3)
def process_attendance_session(self, session_id: int, image_bytes: bytes):
    """
    Main face recognition task. Runs in Celery worker.
    Detects faces in group photo, matches to students, updates DB.
    """
    import asyncio
    from sqlalchemy import create_engine, select, update
    from sqlalchemy.orm import sessionmaker
    from app.models.db_models import (
        AttendanceSession, AttendanceRecord, Student, FaceEmbedding,
        ProcessingStatusEnum, AttendanceStatusEnum
    )
    from app.services.face_recognition_service import (
        detect_faces_in_group, get_face_embedding_from_bytes, match_face_to_students
    )
    import json, redis

    engine = create_engine(settings.SYNC_DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    redis_client = redis.from_url(settings.REDIS_URL)

    try:
        # Update status to processing
        db.execute(
            update(AttendanceSession)
            .where(AttendanceSession.id == session_id)
            .values(processing_status=ProcessingStatusEnum.processing)
        )
        db.commit()

        # Get session info
        session = db.execute(
            select(AttendanceSession).where(AttendanceSession.id == session_id)
        ).scalar_one()

        # Get all registered students in same course/year/semester
        students_query = db.execute(
            select(Student).where(
                Student.course == session.course,
                Student.year == session.year,
                Student.semester == session.semester,
                Student.is_active == True,
                Student.face_embedding.isnot(None),
            )
        ).scalars().all()

        if not students_query:
            logger.warning(f"No registered students found for session {session_id}")
            db.execute(
                update(AttendanceSession)
                .where(AttendanceSession.id == session_id)
                .values(
                    processing_status=ProcessingStatusEnum.done,
                    total_students=0,
                    present_count=0,
                    absent_count=0,
                )
            )
            db.commit()
            return

        # Build embeddings list (check Redis cache first)
        student_embeddings = []
        for student in students_query:
            cache_key = f"embedding:{student.id}"
            cached = redis_client.get(cache_key)

            if cached:
                embedding = json.loads(cached)
            else:
                embedding = student.face_embedding
                if embedding:
                    redis_client.setex(cache_key, 3600, json.dumps(embedding))

            # Get multi-angle embeddings
            extra_embs = db.execute(
                select(FaceEmbedding).where(FaceEmbedding.student_id == student.id)
            ).scalars().all()

            student_embeddings.append({
                "student_id": student.id,
                "embedding": embedding,
                "extra_embeddings": [e.embedding for e in extra_embs],
            })

        # Detect faces in group photo
        detected_faces = detect_faces_in_group(image_bytes)
        logger.info(f"Detected {len(detected_faces)} faces in group photo for session {session_id}")

        present_student_ids = set()

        for face_bytes, bbox in detected_faces:
            face_emb = get_face_embedding_from_bytes(face_bytes)
            if face_emb is None:
                continue

            match = match_face_to_students(face_emb, student_embeddings)
            if match:
                student_id, confidence = match
                present_student_ids.add(student_id)

                # Upsert attendance record
                existing = db.execute(
                    select(AttendanceRecord).where(
                        AttendanceRecord.session_id == session_id,
                        AttendanceRecord.student_id == student_id,
                    )
                ).scalar_one_or_none()

                if existing:
                    existing.status = AttendanceStatusEnum.present
                    existing.confidence_score = confidence
                else:
                    record = AttendanceRecord(
                        session_id=session_id,
                        student_id=student_id,
                        status=AttendanceStatusEnum.present,
                        confidence_score=confidence,
                    )
                    db.add(record)

        db.commit()

        # Mark absent students
        for student in students_query:
            if student.id not in present_student_ids:
                existing = db.execute(
                    select(AttendanceRecord).where(
                        AttendanceRecord.session_id == session_id,
                        AttendanceRecord.student_id == student.id,
                    )
                ).scalar_one_or_none()

                if not existing:
                    record = AttendanceRecord(
                        session_id=session_id,
                        student_id=student.id,
                        status=AttendanceStatusEnum.absent,
                        confidence_score=None,
                    )
                    db.add(record)

        present_count = len(present_student_ids)
        total = len(students_query)
        absent_count = total - present_count

        db.execute(
            update(AttendanceSession)
            .where(AttendanceSession.id == session_id)
            .values(
                processing_status=ProcessingStatusEnum.done,
                total_students=total,
                present_count=present_count,
                absent_count=absent_count,
            )
        )
        db.commit()
        logger.info(f"Session {session_id} complete: {present_count}/{total} present")

        # Publish to Redis for WebSocket broadcast
        update_data = {
            "session_id": session_id,
            "status": "done",
            "present_count": present_count,
            "absent_count": absent_count,
            "total_students": total,
        }
        redis_client.publish(f"session:{session_id}", json.dumps(update_data))

    except Exception as e:
        logger.error(f"Error processing session {session_id}: {e}")
        db.execute(
            update(AttendanceSession)
            .where(AttendanceSession.id == session_id)
            .values(processing_status=ProcessingStatusEnum.failed)
        )
        db.commit()
        raise self.retry(exc=e, countdown=60)
    finally:
        db.close()


@celery_app.task(name="app.services.celery_tasks.send_absent_notifications")
def send_absent_notifications(session_id: int):
    """Send email notifications to absent students."""
    from sqlalchemy import create_engine, select
    from sqlalchemy.orm import sessionmaker
    from app.models.db_models import (
        AttendanceSession, AttendanceRecord, Student, Notification,
        AttendanceStatusEnum, NotificationTypeEnum, NotificationStatusEnum
    )
    import asyncio

    engine = create_engine(settings.SYNC_DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        session = db.execute(
            select(AttendanceSession).where(AttendanceSession.id == session_id)
        ).scalar_one()

        absent_records = db.execute(
            select(AttendanceRecord, Student)
            .join(Student, AttendanceRecord.student_id == Student.id)
            .where(
                AttendanceRecord.session_id == session_id,
                AttendanceRecord.status == AttendanceStatusEnum.absent,
            )
        ).all()

        for record, student in absent_records:
            # Calculate attendance percentage
            total_records = db.execute(
                select(AttendanceRecord).where(AttendanceRecord.student_id == student.id)
            ).scalars().all()

            total = len(total_records)
            present = sum(1 for r in total_records if r.status == AttendanceStatusEnum.present)
            pct = (present / total * 100) if total > 0 else 0

            asyncio.run(
                __import__("app.services.email_service", fromlist=["send_absent_notification"])
                .send_absent_notification(
                    student.email,
                    student.full_name,
                    session.subject,
                    session.date.strftime("%B %d, %Y"),
                    pct,
                )
            )

            notif = Notification(
                student_id=student.id,
                session_id=session_id,
                type=NotificationTypeEnum.absent_alert,
                status=NotificationStatusEnum.sent,
            )
            db.add(notif)

        db.commit()
    except Exception as e:
        logger.error(f"Error sending notifications for session {session_id}: {e}")
    finally:
        db.close()


@celery_app.task(name="app.services.celery_tasks.auto_lock_sessions")
def auto_lock_sessions():
    """Lock sessions older than 24 hours."""
    from sqlalchemy import create_engine, update
    from sqlalchemy.orm import sessionmaker
    from app.models.db_models import AttendanceSession, ProcessingStatusEnum
    from datetime import datetime, timedelta, timezone

    engine = create_engine(settings.SYNC_DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
        result = db.execute(
            update(AttendanceSession)
            .where(
                AttendanceSession.created_at < cutoff,
                AttendanceSession.is_locked == False,
                AttendanceSession.processing_status == ProcessingStatusEnum.done,
            )
            .values(is_locked=True)
        )
        db.commit()
        logger.info(f"Locked {result.rowcount} sessions")
    except Exception as e:
        logger.error(f"Error auto-locking sessions: {e}")
    finally:
        db.close()


@celery_app.task(name="app.services.celery_tasks.send_weekly_reports")
def send_weekly_reports():
    """Send weekly attendance summary to all faculty."""
    from sqlalchemy import create_engine, select, func
    from sqlalchemy.orm import sessionmaker
    from app.models.db_models import Faculty, AttendanceSession, AttendanceRecord
    from datetime import datetime, timedelta, timezone
    import asyncio

    engine = create_engine(settings.SYNC_DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        faculty_list = db.execute(select(Faculty).where(Faculty.is_active == True)).scalars().all()

        for faculty in faculty_list:
            sessions = db.execute(
                select(AttendanceSession).where(
                    AttendanceSession.faculty_id == faculty.id,
                    AttendanceSession.created_at >= week_ago,
                )
            ).scalars().all()

            total_sessions = len(sessions)
            if total_sessions == 0:
                continue

            total_pct = sum(
                (s.present_count / s.total_students * 100) if s.total_students > 0 else 0
                for s in sessions
            )
            avg_attendance = total_pct / total_sessions

            stats = {
                "total_sessions": total_sessions,
                "avg_attendance": avg_attendance,
            }

            asyncio.run(
                __import__("app.services.email_service", fromlist=["send_weekly_report_email"])
                .send_weekly_report_email(faculty.email, faculty.faculty_name, stats)
            )
    except Exception as e:
        logger.error(f"Error sending weekly reports: {e}")
    finally:
        db.close()
