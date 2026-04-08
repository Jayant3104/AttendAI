from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, update
from app.db.database import get_db
from app.models.db_models import (
    AttendanceSession, AttendanceRecord, Student, Faculty,
    AttendanceStatusEnum, ProcessingStatusEnum
)
from app.models.schemas import AttendanceSessionResponse, AttendanceOverrideRequest
from app.utils.auth import get_current_faculty, get_current_student
from app.services.storage_service import upload_group_photo
from app.services.export_service import generate_attendance_excel, generate_attendance_pdf
from app.services.celery_tasks import process_attendance_session, send_absent_notifications
from datetime import datetime, timezone, timedelta
from typing import Optional
from io import BytesIO

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/take")
async def take_attendance(
    request: Request,
    course: str = Form(...),
    year: str = Form(...),
    semester: str = Form(...),
    subject: str = Form(...),
    date: str = Form(None),
    group_image: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])

    # Parse date
    if date:
        try:
            session_date = datetime.fromisoformat(date).replace(tzinfo=timezone.utc)
        except ValueError:
            session_date = datetime.now(timezone.utc)
    else:
        session_date = datetime.now(timezone.utc)

    # Read image
    image_bytes = await group_image.read()
    if len(image_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large (max 50MB)")

    # Upload group photo
    group_image_url = await upload_group_photo(image_bytes)

    # Create session
    session = AttendanceSession(
        faculty_id=faculty_id,
        course=course,
        year=year,
        semester=semester,
        subject=subject,
        date=session_date,
        group_image_url=group_image_url,
        processing_status=ProcessingStatusEnum.pending,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    # Dispatch to Celery worker
    process_attendance_session.delay(session.id, image_bytes)

    return {
        "message": "Attendance session created. Processing started.",
        "session_id": session.id,
        "group_image_url": group_image_url,
    }


@router.get("/session/{session_id}")
async def get_session(
    session_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    result = await db.execute(
        select(AttendanceSession).where(AttendanceSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Get records with student info
    records_result = await db.execute(
        select(AttendanceRecord, Student)
        .join(Student, AttendanceRecord.student_id == Student.id)
        .where(AttendanceRecord.session_id == session_id)
        .order_by(Student.full_name)
    )
    records = records_result.all()

    return {
        "id": session.id,
        "course": session.course,
        "year": session.year,
        "semester": session.semester,
        "subject": session.subject,
        "date": session.date,
        "group_image_url": session.group_image_url,
        "total_students": session.total_students,
        "present_count": session.present_count,
        "absent_count": session.absent_count,
        "processing_status": session.processing_status,
        "is_locked": session.is_locked,
        "created_at": session.created_at,
        "records": [
            {
                "id": r.id,
                "student_id": s.id,
                "student_name": s.full_name,
                "university_number": s.university_number,
                "profile_picture_url": s.profile_picture_url,
                "status": r.status,
                "confidence_score": r.confidence_score,
                "overridden_by_faculty": r.overridden_by_faculty,
                "marked_at": r.marked_at,
            }
            for r, s in records
        ],
    }


@router.get("/sessions")
async def list_sessions(
    request: Request,
    course: str = Query(None),
    year: str = Query(None),
    semester: str = Query(None),
    subject: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])
    query = select(AttendanceSession).where(AttendanceSession.faculty_id == faculty_id)

    if course:
        query = query.where(AttendanceSession.course == course)
    if year:
        query = query.where(AttendanceSession.year == year)
    if semester:
        query = query.where(AttendanceSession.semester == semester)
    if subject:
        query = query.where(AttendanceSession.subject.ilike(f"%{subject}%"))
    if date_from:
        query = query.where(AttendanceSession.date >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.where(AttendanceSession.date <= datetime.fromisoformat(date_to))

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0

    query = query.order_by(AttendanceSession.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    sessions_result = await db.execute(query)
    sessions = sessions_result.scalars().all()

    return {
        "items": [
            {
                "id": s.id,
                "course": s.course,
                "year": s.year,
                "semester": s.semester,
                "subject": s.subject,
                "date": s.date,
                "group_image_url": s.group_image_url,
                "total_students": s.total_students,
                "present_count": s.present_count,
                "absent_count": s.absent_count,
                "processing_status": s.processing_status,
                "is_locked": s.is_locked,
                "created_at": s.created_at,
            }
            for s in sessions
        ],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page,
    }


@router.patch("/session/{session_id}/record/{student_id}")
async def override_attendance(
    session_id: int,
    student_id: int,
    status: str = Query(...),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    session_result = await db.execute(
        select(AttendanceSession).where(AttendanceSession.id == session_id)
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if session.is_locked:
        raise HTTPException(status_code=403, detail="Session is locked after 24 hours. Cannot override.")

    if status not in ["present", "absent"]:
        raise HTTPException(status_code=400, detail="Status must be 'present' or 'absent'")

    record_result = await db.execute(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == student_id,
        )
    )
    record = record_result.scalar_one_or_none()

    old_status = None
    if record:
        old_status = record.status
        record.status = status
        record.overridden_by_faculty = True
    else:
        record = AttendanceRecord(
            session_id=session_id,
            student_id=student_id,
            status=status,
            overridden_by_faculty=True,
        )
        db.add(record)

    # Update session counts
    if old_status != status:
        if status == "present":
            await db.execute(
                update(AttendanceSession)
                .where(AttendanceSession.id == session_id)
                .values(present_count=AttendanceSession.present_count + 1,
                        absent_count=AttendanceSession.absent_count - 1)
            )
        else:
            await db.execute(
                update(AttendanceSession)
                .where(AttendanceSession.id == session_id)
                .values(present_count=AttendanceSession.present_count - 1,
                        absent_count=AttendanceSession.absent_count + 1)
            )

    await db.commit()
    return {"message": f"Attendance updated to {status}"}


@router.post("/session/{session_id}/notify-absent")
async def notify_absent_students(
    session_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    session_result = await db.execute(
        select(AttendanceSession).where(AttendanceSession.id == session_id)
    )
    session = session_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    send_absent_notifications.delay(session_id)
    return {"message": "Notification emails queued for absent students"}


@router.get("/analytics")
async def get_analytics(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])

    # Weekly trend (last 7 weeks)
    weekly_trends = []
    for i in range(7, 0, -1):
        week_start = datetime.now(timezone.utc) - timedelta(weeks=i)
        week_end = week_start + timedelta(weeks=1)

        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.faculty_id == faculty_id,
                AttendanceSession.date >= week_start,
                AttendanceSession.date < week_end,
                AttendanceSession.total_students > 0,
            )
        )
        sessions = result.scalars().all()
        avg = sum(s.present_count / s.total_students * 100 for s in sessions) / len(sessions) if sessions else 0
        weekly_trends.append({
            "week": week_start.strftime("%b %d"),
            "attendance": round(avg, 1),
            "sessions": len(sessions),
        })

    # Subject-wise stats
    sessions_result = await db.execute(
        select(AttendanceSession).where(
            AttendanceSession.faculty_id == faculty_id,
            AttendanceSession.total_students > 0,
        )
    )
    all_sessions = sessions_result.scalars().all()

    subject_data = {}
    for s in all_sessions:
        subj = s.subject
        if subj not in subject_data:
            subject_data[subj] = {"sessions": 0, "total_pct": 0}
        subject_data[subj]["sessions"] += 1
        subject_data[subj]["total_pct"] += s.present_count / s.total_students * 100

    subject_wise_stats = [
        {
            "subject": subj,
            "avg_attendance": round(data["total_pct"] / data["sessions"], 1),
            "sessions": data["sessions"],
        }
        for subj, data in subject_data.items()
    ]

    # Monthly summary
    monthly_summary = []
    for i in range(5, 0, -1):
        month_start = datetime.now(timezone.utc).replace(day=1) - timedelta(days=30 * (i - 1))
        month_end = (month_start.replace(day=28) + timedelta(days=4)).replace(day=1)

        result = await db.execute(
            select(AttendanceSession).where(
                AttendanceSession.faculty_id == faculty_id,
                AttendanceSession.date >= month_start,
                AttendanceSession.date < month_end,
                AttendanceSession.total_students > 0,
            )
        )
        sessions = result.scalars().all()
        avg = sum(s.present_count / s.total_students * 100 for s in sessions) / len(sessions) if sessions else 0
        monthly_summary.append({
            "month": month_start.strftime("%b %Y"),
            "attendance": round(avg, 1),
            "sessions": len(sessions),
        })

    return {
        "weekly_trends": weekly_trends,
        "subject_wise_stats": subject_wise_stats,
        "monthly_summary": monthly_summary,
    }


@router.get("/export/excel")
async def export_excel(
    request: Request,
    course: str = Query(None),
    year: str = Query(None),
    semester: str = Query(None),
    subject: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])
    sessions_data = await _build_export_data(
        db, faculty_id, course, year, semester, subject, date_from, date_to
    )

    excel_bytes = generate_attendance_excel(sessions_data)
    return StreamingResponse(
        BytesIO(excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=attendance_report.xlsx"},
    )


@router.get("/export/pdf")
async def export_pdf(
    request: Request,
    course: str = Query(None),
    year: str = Query(None),
    semester: str = Query(None),
    subject: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])
    sessions_data = await _build_export_data(
        db, faculty_id, course, year, semester, subject, date_from, date_to
    )

    pdf_bytes = generate_attendance_pdf(sessions_data)
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=attendance_report.pdf"},
    )


async def _build_export_data(
    db, faculty_id, course, year, semester, subject, date_from, date_to
):
    query = select(AttendanceSession).where(
        AttendanceSession.faculty_id == faculty_id,
        AttendanceSession.processing_status == ProcessingStatusEnum.done,
    )
    if course:
        query = query.where(AttendanceSession.course == course)
    if year:
        query = query.where(AttendanceSession.year == year)
    if semester:
        query = query.where(AttendanceSession.semester == semester)
    if subject:
        query = query.where(AttendanceSession.subject.ilike(f"%{subject}%"))
    if date_from:
        query = query.where(AttendanceSession.date >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.where(AttendanceSession.date <= datetime.fromisoformat(date_to))

    sessions_result = await db.execute(query.order_by(AttendanceSession.date.desc()))
    sessions = sessions_result.scalars().all()

    sessions_data = []
    for session in sessions:
        records_result = await db.execute(
            select(AttendanceRecord, Student)
            .join(Student, AttendanceRecord.student_id == Student.id)
            .where(AttendanceRecord.session_id == session.id)
            .order_by(Student.full_name)
        )
        records = records_result.all()

        sessions_data.append({
            "id": session.id,
            "subject": session.subject,
            "course": session.course,
            "year": session.year,
            "semester": session.semester,
            "date": session.date.strftime("%B %d, %Y"),
            "present_count": session.present_count,
            "absent_count": session.absent_count,
            "total_students": session.total_students,
            "records": [
                {
                    "student_name": s.full_name,
                    "university_number": s.university_number,
                    "course": s.course,
                    "year": s.year,
                    "semester": s.semester,
                    "email": s.email,
                    "status": r.status,
                    "confidence_score": r.confidence_score,
                    "marked_at": r.marked_at.strftime("%Y-%m-%d %H:%M") if r.marked_at else "",
                }
                for r, s in records
            ],
        })

    return sessions_data
