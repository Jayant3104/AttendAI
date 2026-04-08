from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, delete
from pydantic import BaseModel
from typing import Optional
from app.db.database import get_db
from app.models.db_models import (
    Faculty, Student, AttendanceSession, AttendanceRecord,
    EmailVerification, AttendanceStatusEnum, ProcessingStatusEnum
)
from app.models.schemas import FacultyRegisterRequest, FacultyResponse, MessageResponse
from app.utils.auth import hash_password, get_current_faculty
from app.services.email_service import send_verification_email
from datetime import datetime, timedelta, timezone
import secrets
import random
import string
import openpyxl

router = APIRouter(prefix="/faculty", tags=["Faculty"])


def generate_faculty_id() -> str:
    year = datetime.now().year
    rand = "".join(random.choices(string.digits, k=5))
    return f"FAC-{year}-{rand}"


@router.post("/register")
async def register_faculty(
    data: FacultyRegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(Faculty).where(Faculty.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    faculty_id = generate_faculty_id()
    # Ensure uniqueness
    while True:
        check = await db.execute(select(Faculty).where(Faculty.faculty_id == faculty_id))
        if not check.scalar_one_or_none():
            break
        faculty_id = generate_faculty_id()

    faculty = Faculty(
        faculty_name=data.faculty_name,
        department=data.department,
        email=data.email,
        phone_number=data.phone_number,
        password_hash=hash_password(data.password),
        faculty_id=faculty_id,
        email_verified=False,
        is_active=True,
    )
    db.add(faculty)
    await db.flush()

    token = secrets.token_urlsafe(32)
    verification = EmailVerification(
        email=data.email,
        token=token,
        user_type="faculty",
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    db.add(verification)
    await db.commit()

    await send_verification_email(data.email, data.faculty_name, token, "faculty")

    return {
        "message": "Registration successful! Please check your email to verify your account.",
        "faculty_id": faculty_id,
    }


class FacultyUpdateRequest(BaseModel):
    faculty_name: Optional[str] = None
    department: Optional[str] = None
    phone_number: Optional[str] = None


@router.put("/me")
async def update_faculty_profile(
    data: FacultyUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    result = await db.execute(select(Faculty).where(Faculty.id == int(current_user["sub"])))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
    if data.faculty_name is not None:
        faculty.faculty_name = data.faculty_name
    if data.department is not None:
        faculty.department = data.department
    if data.phone_number is not None:
        faculty.phone_number = data.phone_number
    await db.commit()
    return {"message": "Profile updated successfully"}


@router.get("/me")
async def get_faculty_profile(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    result = await db.execute(select(Faculty).where(Faculty.id == int(current_user["sub"])))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    return {
        "id": faculty.id,
        "faculty_name": faculty.faculty_name,
        "department": faculty.department,
        "email": faculty.email,
        "phone_number": faculty.phone_number,
        "faculty_id": faculty.faculty_id,
        "email_verified": faculty.email_verified,
        "is_active": faculty.is_active,
        "created_at": faculty.created_at,
    }


@router.get("/dashboard/stats")
async def get_dashboard_stats(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    faculty_id = int(current_user["sub"])
    today = datetime.now(timezone.utc).date()

    # Total students
    total_students_result = await db.execute(
        select(func.count(Student.id)).where(Student.is_active == True)
    )
    total_students = total_students_result.scalar() or 0

    # Today's sessions
    today_sessions_result = await db.execute(
        select(func.count(AttendanceSession.id)).where(
            AttendanceSession.faculty_id == faculty_id,
            func.date(AttendanceSession.created_at) == today,
        )
    )
    today_sessions = today_sessions_result.scalar() or 0

    # Average attendance percentage
    sessions_result = await db.execute(
        select(AttendanceSession).where(
            AttendanceSession.faculty_id == faculty_id,
            AttendanceSession.processing_status == ProcessingStatusEnum.done,
            AttendanceSession.total_students > 0,
        )
    )
    sessions = sessions_result.scalars().all()

    avg_pct = 0
    if sessions:
        avg_pct = sum(s.present_count / s.total_students * 100 for s in sessions) / len(sessions)

    # Low attendance students (below 75%)
    all_students_result = await db.execute(
        select(Student).where(Student.is_active == True)
    )
    all_students = all_students_result.scalars().all()

    low_attendance_list = []
    for student in all_students:
        records_result = await db.execute(
            select(AttendanceRecord).where(AttendanceRecord.student_id == student.id)
        )
        records = records_result.scalars().all()
        if not records:
            continue
        present = sum(1 for r in records if r.status == AttendanceStatusEnum.present)
        pct = (present / len(records)) * 100
        if pct < 75:
            low_attendance_list.append({
                "id": student.id,
                "full_name": student.full_name,
                "university_number": student.university_number,
                "course": student.course,
                "year": student.year,
                "attendance_percentage": round(pct, 1),
                "profile_picture_url": student.profile_picture_url,
            })

    # Recent sessions
    recent_result = await db.execute(
        select(AttendanceSession)
        .where(AttendanceSession.faculty_id == faculty_id)
        .order_by(AttendanceSession.created_at.desc())
        .limit(5)
    )
    recent_sessions = [
        {
            "id": s.id,
            "subject": s.subject,
            "course": s.course,
            "year": s.year,
            "date": s.date,
            "present_count": s.present_count,
            "total_students": s.total_students,
            "processing_status": s.processing_status,
            "is_locked": s.is_locked,
        }
        for s in recent_result.scalars().all()
    ]

    return {
        "total_students": total_students,
        "today_sessions": today_sessions,
        "avg_attendance_pct": round(avg_pct, 1),
        "low_attendance_students": len(low_attendance_list),
        "low_attendance_list": low_attendance_list[:10],
        "recent_sessions": recent_sessions,
    }


@router.get("/students")
async def list_students(
    request: Request,
    course: str = Query(None),
    year: str = Query(None),
    semester: str = Query(None),
    search: str = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    query = select(Student).where(Student.is_active == True)

    if course:
        query = query.where(Student.course == course)
    if year:
        query = query.where(Student.year == year)
    if semester:
        query = query.where(Student.semester == semester)
    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Student.full_name.ilike(search_term),
                Student.university_number.ilike(search_term),
                Student.email.ilike(search_term),
            )
        )

    total_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_result.scalar() or 0

    query = query.offset((page - 1) * per_page).limit(per_page).order_by(Student.full_name)
    students_result = await db.execute(query)
    students = students_result.scalars().all()

    return {
        "items": [
            {
                "id": s.id,
                "full_name": s.full_name,
                "university_number": s.university_number,
                "course": s.course,
                "year": s.year,
                "semester": s.semester,
                "email": s.email,
                "phone_number": s.phone_number,
                "profile_picture_url": s.profile_picture_url,
                "has_face_embedding": s.face_embedding is not None,
                "email_verified": s.email_verified,
                "created_at": s.created_at,
            }
            for s in students
        ],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page,
    }


@router.delete("/students/{student_id}")
async def delete_student(
    student_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student.is_active = False  # Soft delete
    await db.commit()
    return {"message": f"Student {student.full_name} removed successfully"}


@router.post("/students/import-excel")
async def import_students_excel(
    request: Request,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_faculty),
):
    if not file.filename.endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx files are supported")

    contents = await file.read()
    from io import BytesIO
    wb = openpyxl.load_workbook(BytesIO(contents))
    ws = wb.active

    headers = [cell.value for cell in ws[1]]
    required = ["full_name", "university_number", "course", "year", "semester", "email"]
    for req in required:
        if req not in headers:
            raise HTTPException(status_code=400, detail=f"Missing column: {req}")

    imported = 0
    errors = []

    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        row_data = dict(zip(headers, row))
        if not row_data.get("email"):
            continue

        try:
            existing = await db.execute(
                select(Student).where(
                    (Student.email == row_data["email"]) |
                    (Student.university_number == str(row_data["university_number"]))
                )
            )
            if existing.scalar_one_or_none():
                errors.append(f"Row {row_idx}: Student already exists")
                continue

            student = Student(
                full_name=str(row_data["full_name"]),
                university_number=str(row_data["university_number"]),
                course=str(row_data["course"]),
                year=str(row_data["year"]),
                semester=str(row_data["semester"]),
                email=str(row_data["email"]),
                phone_number=str(row_data.get("phone_number", "") or ""),
                email_verified=True,
                is_active=True,
            )
            db.add(student)
            imported += 1
        except Exception as e:
            errors.append(f"Row {row_idx}: {str(e)}")

    await db.commit()

    return {
        "message": f"Import complete: {imported} students added",
        "imported": imported,
        "errors": errors,
    }
