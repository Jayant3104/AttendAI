from fastapi import APIRouter, Depends, HTTPException, Response, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.database import get_db
from app.models.db_models import Student, Faculty, EmailVerification
from app.models.schemas import FacultyLoginRequest, StudentLoginRequest
from app.utils.auth import (
    verify_password, create_access_token, create_refresh_token,
    decode_token, get_token_from_cookie
)
from app.services.email_service import send_verification_email
from datetime import datetime, timedelta, timezone
import secrets
from collections import defaultdict
import time

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Simple in-memory rate limiter (use Redis in production)
_login_attempts: dict = defaultdict(list)

def check_rate_limit(ip: str, max_attempts: int = 5, window: int = 60):
    now = time.time()
    attempts = [t for t in _login_attempts[ip] if now - t < window]
    _login_attempts[ip] = attempts
    if len(attempts) >= max_attempts:
        raise HTTPException(status_code=429, detail="Too many login attempts. Please wait 1 minute.")
    _login_attempts[ip].append(now)


@router.get("/verify-email")
async def verify_email(
    token: str = Query(...),
    type: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    verification = await db.execute(
        select(EmailVerification).where(
            EmailVerification.token == token,
            EmailVerification.user_type == type,
            EmailVerification.used == False,
        )
    )
    record = verification.scalar_one_or_none()

    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")

    if record.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Verification token has expired")

    # Mark verified
    record.used = True

    if type == "student":
        student_result = await db.execute(
            select(Student).where(Student.email == record.email)
        )
        student = student_result.scalar_one_or_none()
        if student:
            student.email_verified = True
    elif type == "faculty":
        faculty_result = await db.execute(
            select(Faculty).where(Faculty.email == record.email)
        )
        faculty = faculty_result.scalar_one_or_none()
        if faculty:
            faculty.email_verified = True

    await db.commit()
    return {"message": "Email verified successfully! You can now log in."}


@router.post("/faculty-login")
async def faculty_login(
    data: FacultyLoginRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Rate limit by IP
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)
    # Find by email or faculty_id
    result = await db.execute(
        select(Faculty).where(
            (Faculty.email == data.identifier) | (Faculty.faculty_id == data.identifier)
        )
    )
    faculty = result.scalar_one_or_none()

    if not faculty or not verify_password(data.password, faculty.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not faculty.email_verified:
        raise HTTPException(status_code=403, detail="Please verify your email before logging in")

    if not faculty.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    token_data = {
        "sub": str(faculty.id),
        "user_type": "faculty",
        "email": faculty.email,
        "faculty_id": faculty.faculty_id,
    }

    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False,  # True in production
        samesite="lax",
        max_age=1800,
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=604800,
    )

    return {
        "message": "Login successful",
        "user": {
            "id": faculty.id,
            "name": faculty.faculty_name,
            "email": faculty.email,
            "faculty_id": faculty.faculty_id,
            "department": faculty.department,
            "user_type": "faculty",
        }
    }


@router.post("/student-login")
async def student_login(
    data: StudentLoginRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    client_ip = request.client.host if request.client else "unknown"
    check_rate_limit(client_ip)
    result = await db.execute(
        select(Student).where(
            Student.email == data.email,
            Student.university_number == data.university_number,
        )
    )
    student = result.scalar_one_or_none()

    if not student:
        raise HTTPException(status_code=401, detail="Invalid email or university number")

    if not student.email_verified:
        raise HTTPException(status_code=403, detail="Please verify your email before logging in")

    if not student.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    token_data = {
        "sub": str(student.id),
        "user_type": "student",
        "email": student.email,
        "university_number": student.university_number,
    }

    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800)

    return {
        "message": "Login successful",
        "user": {
            "id": student.id,
            "name": student.full_name,
            "email": student.email,
            "university_number": student.university_number,
            "course": student.course,
            "year": student.year,
            "semester": student.semester,
            "profile_picture_url": student.profile_picture_url,
            "user_type": "student",
        }
    }


@router.post("/refresh")
async def refresh_token(request: Request, response: Response):
    refresh_tok = get_token_from_cookie(request, "refresh_token")
    if not refresh_tok:
        raise HTTPException(status_code=401, detail="No refresh token")

    payload = decode_token(refresh_tok)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")

    token_data = {
        "sub": payload["sub"],
        "user_type": payload["user_type"],
        "email": payload["email"],
    }
    if payload.get("faculty_id"):
        token_data["faculty_id"] = payload["faculty_id"]
    if payload.get("university_number"):
        token_data["university_number"] = payload["university_number"]

    access_token = create_access_token(token_data)
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=1800)

    return {"message": "Token refreshed"}


@router.post("/resend-verification")
async def resend_verification(
    email: str,
    user_type: str,
    db: AsyncSession = Depends(get_db),
):
    """Resend email verification link if token expired."""
    if user_type not in ("student", "faculty"):
        raise HTTPException(status_code=400, detail="Invalid user type")

    if user_type == "student":
        result = await db.execute(select(Student).where(Student.email == email))
        user = result.scalar_one_or_none()
        name = user.full_name if user else "User"
    else:
        result = await db.execute(select(Faculty).where(Faculty.email == email))
        user = result.scalar_one_or_none()
        name = user.faculty_name if user else "User"

    if not user:
        # Don't reveal whether email exists
        return {"message": "If this email is registered, a verification link has been sent."}

    if user.email_verified:
        raise HTTPException(status_code=400, detail="Email is already verified")

    token = secrets.token_urlsafe(32)
    verification = EmailVerification(
        email=email,
        token=token,
        user_type=user_type,
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    db.add(verification)
    await db.commit()

    await send_verification_email(email, name, token, user_type)
    return {"message": "If this email is registered, a verification link has been sent."}


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out successfully"}
