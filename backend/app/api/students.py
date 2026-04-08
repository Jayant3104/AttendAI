from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.database import get_db
from app.models.db_models import (
    Student, FaceEmbedding, AttendanceRecord, AttendanceSession,
    EmailVerification, AttendanceStatusEnum
)
from app.models.schemas import (
    StudentRegisterRequest, StudentResponse, StudentUpdateRequest,
    StudentAttendanceSummary, MessageResponse
)
from app.utils.auth import get_current_student, get_current_faculty
from app.services.storage_service import upload_student_profile
from app.services.face_recognition_service import extract_embedding
from app.services.email_service import send_verification_email
from datetime import datetime, timedelta, timezone
import secrets
import uuid

router = APIRouter(prefix="/students", tags=["Students"])


@router.post("/register")
async def register_student(
    full_name: str = Form(...),
    university_number: str = Form(...),
    course: str = Form(...),
    year: str = Form(...),
    semester: str = Form(...),
    email: str = Form(...),
    phone_number: str = Form(None),
    profile_picture: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    # Check duplicates
    existing = await db.execute(
        select(Student).where(
            (Student.email == email) | (Student.university_number == university_number)
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email or university number already registered")

    # Read image
    image_bytes = await profile_picture.read()
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image too large (max 10MB)")

    # Extract face embedding
    embedding = extract_embedding(image_bytes)
    if embedding is None:
        raise HTTPException(
            status_code=400,
            detail="No face detected in the uploaded image. Please upload a clear frontal photo."
        )

    # Upload to Cloudinary
    student_uuid = str(uuid.uuid4())
    profile_url = await upload_student_profile(image_bytes, student_uuid)

    # Create student
    student = Student(
        full_name=full_name,
        university_number=university_number,
        course=course,
        year=year,
        semester=semester,
        email=email,
        phone_number=phone_number,
        profile_picture_url=profile_url,
        face_embedding=embedding,
        email_verified=False,
        is_active=True,
    )
    db.add(student)
    await db.flush()

    # Store face embedding record
    face_emb = FaceEmbedding(
        student_id=student.id,
        embedding=embedding,
        angle_label="front",
    )
    db.add(face_emb)

    # Create email verification token
    token = secrets.token_urlsafe(32)
    verification = EmailVerification(
        email=email,
        token=token,
        user_type="student",
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    db.add(verification)
    await db.commit()

    # Send verification email
    await send_verification_email(email, full_name, token, "student")

    return {
        "message": "Registration successful! Please check your email to verify your account.",
        "student_id": student.id,
    }


@router.get("/me")
async def get_my_profile(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_student),
):
    result = await db.execute(
        select(Student).where(Student.id == int(current_user["sub"]))
    )
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    return {
        "id": student.id,
        "full_name": student.full_name,
        "university_number": student.university_number,
        "course": student.course,
        "year": student.year,
        "semester": student.semester,
        "email": student.email,
        "phone_number": student.phone_number,
        "profile_picture_url": student.profile_picture_url,
        "email_verified": student.email_verified,
        "is_active": student.is_active,
        "has_face_embedding": student.face_embedding is not None,
        "created_at": student.created_at,
    }


@router.put("/me")
async def update_my_profile(
    data: StudentUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_student),
):
    result = await db.execute(
        select(Student).where(Student.id == int(current_user["sub"]))
    )
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if data.full_name is not None:
        student.full_name = data.full_name
    if data.phone_number is not None:
        student.phone_number = data.phone_number
    if data.course is not None:
        student.course = data.course
    if data.year is not None:
        student.year = data.year
    if data.semester is not None:
        student.semester = data.semester

    await db.commit()
    return {"message": "Profile updated successfully"}


@router.put("/me/photo")
async def update_face_photo(
    request: Request,
    photo: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_student),
):
    student_id = int(current_user["sub"])
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    image_bytes = await photo.read()
    embedding = extract_embedding(image_bytes)
    if embedding is None:
        raise HTTPException(status_code=400, detail="No face detected in the uploaded image")

    profile_url = await upload_student_profile(image_bytes, str(student_id))
    student.profile_picture_url = profile_url
    student.face_embedding = embedding

    # Update main embedding record
    main_emb = await db.execute(
        select(FaceEmbedding).where(
            FaceEmbedding.student_id == student_id,
            FaceEmbedding.angle_label == "front",
        )
    )
    emb_record = main_emb.scalar_one_or_none()
    if emb_record:
        emb_record.embedding = embedding
    else:
        db.add(FaceEmbedding(student_id=student_id, embedding=embedding, angle_label="front"))

    await db.commit()
    return {"message": "Face photo updated successfully", "profile_picture_url": profile_url}


@router.post("/me/embeddings")
async def add_face_angle(
    request: Request,
    photo: UploadFile = File(...),
    angle: str = Form("front"),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_student),
):
    student_id = int(current_user["sub"])
    image_bytes = await photo.read()
    embedding = extract_embedding(image_bytes)
    if embedding is None:
        raise HTTPException(status_code=400, detail="No face detected")

    emb = FaceEmbedding(student_id=student_id, embedding=embedding, angle_label=angle)
    db.add(emb)
    await db.commit()
    return {"message": f"Face embedding for angle '{angle}' added successfully"}


@router.get("/attendance/summary")
async def get_attendance_summary(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_student),
):
    student_id = int(current_user["sub"])

    records_result = await db.execute(
        select(AttendanceRecord, AttendanceSession)
        .join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id)
        .where(AttendanceRecord.student_id == student_id)
        .order_by(AttendanceSession.date.desc())
    )
    records = records_result.all()

    total = len(records)
    present = sum(1 for r, _ in records if r.status == AttendanceStatusEnum.present)
    absent = total - present
    percentage = (present / total * 100) if total > 0 else 0

    # Subject breakdown
    subject_data = {}
    for record, session in records:
        subj = session.subject
        if subj not in subject_data:
            subject_data[subj] = {"total": 0, "present": 0}
        subject_data[subj]["total"] += 1
        if record.status == AttendanceStatusEnum.present:
            subject_data[subj]["present"] += 1

    subject_breakdown = [
        {
            "subject": subj,
            "total": data["total"],
            "present": data["present"],
            "absent": data["total"] - data["present"],
            "percentage": (data["present"] / data["total"] * 100) if data["total"] > 0 else 0,
        }
        for subj, data in subject_data.items()
    ]

    # Recent records
    recent = [
        {
            "session_id": session.id,
            "subject": session.subject,
            "date": session.date,
            "status": record.status,
            "confidence_score": record.confidence_score,
            "marked_at": record.marked_at,
        }
        for record, session in records[:20]
    ]

    return {
        "total_classes": total,
        "present_count": present,
        "absent_count": absent,
        "attendance_percentage": round(percentage, 2),
        "subject_breakdown": subject_breakdown,
        "recent_records": recent,
    }


@router.get("/{student_id}/report")
async def get_student_report(
    student_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    records_result = await db.execute(
        select(AttendanceRecord, AttendanceSession)
        .join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id)
        .where(AttendanceRecord.student_id == student_id)
        .order_by(AttendanceSession.date.desc())
    )
    records = records_result.all()

    total = len(records)
    present = sum(1 for r, _ in records if r.status == AttendanceStatusEnum.present)
    percentage = (present / total * 100) if total > 0 else 0

    return {
        "student": {
            "id": student.id,
            "full_name": student.full_name,
            "university_number": student.university_number,
            "course": student.course,
            "year": student.year,
            "semester": student.semester,
            "email": student.email,
            "profile_picture_url": student.profile_picture_url,
        },
        "summary": {
            "total_classes": total,
            "present_count": present,
            "absent_count": total - present,
            "attendance_percentage": round(percentage, 2),
        },
        "records": [
            {
                "session_id": session.id,
                "subject": session.subject,
                "date": session.date,
                "status": record.status,
                "confidence_score": record.confidence_score,
                "overridden_by_faculty": record.overridden_by_faculty,
            }
            for record, session in records
        ],
    }
