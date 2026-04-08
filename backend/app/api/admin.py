from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete, update
from app.db.database import get_db
from app.models.db_models import (
    Faculty, Student, AttendanceSession, AttendanceRecord,
    FaceEmbedding, EmailVerification, Notification,
    ProcessingStatusEnum, AttendanceStatusEnum
)
from app.utils.auth import (
    hash_password, verify_password, decode_token,
    create_access_token, create_refresh_token, get_token_from_cookie
)
from datetime import datetime, timezone
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/admin", tags=["Admin"])

# ─── Admin credentials (hardcoded for simplicity) ───────────────────────────
ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "Admin@1234"  # Change this!


# ─── Auth ─────────────────────────────────────────────────────────────────────

class AdminLoginRequest(BaseModel):
    username: str
    password: str


async def get_current_admin(request: Request):
    token = get_token_from_cookie(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(token)
    if payload.get("user_type") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return payload


@router.post("/login")
async def admin_login(data: AdminLoginRequest, response: Response):
    if data.username != ADMIN_USERNAME or data.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin credentials")

    token_data = {"sub": "admin", "user_type": "admin", "username": ADMIN_USERNAME}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800)

    return {"message": "Admin login successful", "user": {"username": ADMIN_USERNAME, "user_type": "admin"}}


@router.post("/logout")
async def admin_logout(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out"}


# ─── Dashboard Stats ──────────────────────────────────────────────────────────

@router.get("/stats")
async def get_admin_stats(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    total_faculty = (await db.execute(select(func.count(Faculty.id)))).scalar() or 0
    active_faculty = (await db.execute(select(func.count(Faculty.id)).where(Faculty.is_active == True))).scalar() or 0
    total_students = (await db.execute(select(func.count(Student.id)))).scalar() or 0
    active_students = (await db.execute(select(func.count(Student.id)).where(Student.is_active == True))).scalar() or 0
    total_sessions = (await db.execute(select(func.count(AttendanceSession.id)))).scalar() or 0
    total_records = (await db.execute(select(func.count(AttendanceRecord.id)))).scalar() or 0

    # Sessions today
    today = datetime.now(timezone.utc).date()
    sessions_today = (await db.execute(
        select(func.count(AttendanceSession.id)).where(
            func.date(AttendanceSession.created_at) == today
        )
    )).scalar() or 0

    # Average attendance
    sessions_result = await db.execute(
        select(AttendanceSession).where(
            AttendanceSession.total_students > 0,
            AttendanceSession.processing_status == ProcessingStatusEnum.done
        )
    )
    sessions = sessions_result.scalars().all()
    avg_attendance = 0
    if sessions:
        avg_attendance = sum(s.present_count / s.total_students * 100 for s in sessions) / len(sessions)

    return {
        "total_faculty": total_faculty,
        "active_faculty": active_faculty,
        "total_students": total_students,
        "active_students": active_students,
        "total_sessions": total_sessions,
        "sessions_today": sessions_today,
        "total_records": total_records,
        "avg_attendance": round(avg_attendance, 1),
    }


# ─── Faculty Management ───────────────────────────────────────────────────────

@router.get("/faculty")
async def list_all_faculty(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Faculty).order_by(Faculty.created_at.desc()))
    faculty_list = result.scalars().all()

    data = []
    for f in faculty_list:
        # Count sessions
        session_count = (await db.execute(
            select(func.count(AttendanceSession.id)).where(AttendanceSession.faculty_id == f.id)
        )).scalar() or 0

        data.append({
            "id": f.id,
            "faculty_name": f.faculty_name,
            "department": f.department,
            "email": f.email,
            "phone_number": f.phone_number,
            "faculty_id": f.faculty_id,
            "email_verified": f.email_verified,
            "is_active": f.is_active,
            "created_at": f.created_at,
            "session_count": session_count,
        })
    return data


@router.patch("/faculty/{faculty_id}/toggle-active")
async def toggle_faculty_active(
    faculty_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Faculty).where(Faculty.id == faculty_id))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    faculty.is_active = not faculty.is_active
    await db.commit()
    status = "activated" if faculty.is_active else "deactivated"
    return {"message": f"Faculty {status} successfully", "is_active": faculty.is_active}


@router.patch("/faculty/{faculty_id}/verify-email")
async def verify_faculty_email(
    faculty_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Faculty).where(Faculty.id == faculty_id))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    faculty.email_verified = True
    await db.commit()
    return {"message": "Email verified successfully"}


@router.patch("/faculty/{faculty_id}/reset-password")
async def reset_faculty_password(
    faculty_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Faculty).where(Faculty.id == faculty_id))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    # Reset to default password
    new_password = "Faculty@1234"
    faculty.password_hash = hash_password(new_password)
    await db.commit()
    return {"message": f"Password reset to: {new_password}"}


@router.delete("/faculty/{faculty_id}")
async def delete_faculty(
    faculty_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Faculty).where(Faculty.id == faculty_id))
    faculty = result.scalar_one_or_none()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")

    await db.delete(faculty)
    await db.commit()
    return {"message": f"Faculty '{faculty.faculty_name}' permanently deleted"}


# ─── Student Management ───────────────────────────────────────────────────────

@router.get("/students")
async def list_all_students(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Student).order_by(Student.created_at.desc()))
    students = result.scalars().all()

    data = []
    for s in students:
        record_count = (await db.execute(
            select(func.count(AttendanceRecord.id)).where(AttendanceRecord.student_id == s.id)
        )).scalar() or 0

        data.append({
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
            "is_active": s.is_active,
            "created_at": s.created_at,
            "attendance_records": record_count,
        })
    return data


@router.patch("/students/{student_id}/verify-email")
async def verify_student_email(
    student_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student.email_verified = True
    await db.commit()
    return {"message": "Email verified successfully"}


@router.patch("/students/{student_id}/toggle-active")
async def toggle_student_active(
    student_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student.is_active = not student.is_active
    await db.commit()
    status = "activated" if student.is_active else "deactivated"
    return {"message": f"Student {status}", "is_active": student.is_active}


@router.delete("/students/{student_id}")
async def delete_student(
    student_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(Student).where(Student.id == student_id))
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    await db.delete(student)
    await db.commit()
    return {"message": f"Student '{student.full_name}' permanently deleted"}


# ─── Sessions Management ──────────────────────────────────────────────────────

@router.get("/sessions")
async def list_all_sessions(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(
        select(AttendanceSession, Faculty)
        .join(Faculty, AttendanceSession.faculty_id == Faculty.id)
        .order_by(AttendanceSession.created_at.desc())
        .limit(200)
    )
    rows = result.all()

    return [
        {
            "id": s.id,
            "subject": s.subject,
            "course": s.course,
            "year": s.year,
            "semester": s.semester,
            "date": s.date,
            "total_students": s.total_students,
            "present_count": s.present_count,
            "absent_count": s.absent_count,
            "processing_status": s.processing_status,
            "is_locked": s.is_locked,
            "created_at": s.created_at,
            "faculty_name": f.faculty_name,
            "faculty_id_str": f.faculty_id,
        }
        for s, f in rows
    ]


@router.delete("/sessions/{session_id}")
async def delete_session(
    session_id: int,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(AttendanceSession).where(AttendanceSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await db.delete(session)
    await db.commit()
    return {"message": "Session deleted successfully"}


@router.delete("/sessions/bulk/all")
async def delete_all_sessions(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    result = await db.execute(select(func.count(AttendanceSession.id)))
    count = result.scalar() or 0
    await db.execute(delete(AttendanceSession))
    await db.commit()
    return {"message": f"Deleted {count} sessions and all related records"}


# ─── System Actions ───────────────────────────────────────────────────────────

@router.delete("/system/unlock-all-sessions")
async def unlock_all_sessions(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    await db.execute(
        update(AttendanceSession).values(is_locked=False)
    )
    await db.commit()
    return {"message": "All sessions unlocked"}


@router.delete("/system/clear-records")
async def clear_all_records(
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_admin),
):
    count = (await db.execute(select(func.count(AttendanceRecord.id)))).scalar() or 0
    await db.execute(delete(AttendanceRecord))
    await db.commit()
    return {"message": f"Cleared {count} attendance records"}
