from pydantic import BaseModel, EmailStr, field_validator, model_validator
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


class YearEnum(str, Enum):
    first = "1st"
    second = "2nd"
    third = "3rd"
    fourth = "4th"


class SemesterEnum(str, Enum):
    s1 = "1st"
    s2 = "2nd"
    s3 = "3rd"
    s4 = "4th"
    s5 = "5th"
    s6 = "6th"
    s7 = "7th"
    s8 = "8th"


class AngleEnum(str, Enum):
    front = "front"
    left = "left"
    right = "right"


class ProcessingStatusEnum(str, Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    failed = "failed"


class AttendanceStatusEnum(str, Enum):
    present = "present"
    absent = "absent"


# Auth schemas
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_type: str


class FacultyLoginRequest(BaseModel):
    identifier: str  # email or faculty_id
    password: str


class StudentLoginRequest(BaseModel):
    email: EmailStr
    university_number: str


# Student schemas
class StudentRegisterRequest(BaseModel):
    full_name: str
    university_number: str
    course: str
    year: YearEnum
    semester: SemesterEnum
    email: EmailStr
    phone_number: Optional[str] = None

    @field_validator("university_number")
    @classmethod
    def validate_university_number(cls, v):
        if len(v) < 3:
            raise ValueError("University number must be at least 3 characters")
        return v


class StudentResponse(BaseModel):
    id: int
    full_name: str
    university_number: str
    course: str
    year: str
    semester: str
    email: str
    phone_number: Optional[str]
    profile_picture_url: Optional[str]
    email_verified: bool
    is_active: bool
    created_at: datetime
    has_face_embedding: bool = False

    model_config = {"from_attributes": True}

    @model_validator(mode="after")
    def set_has_face_embedding(self):
        if hasattr(self, "_face_embedding"):
            self.has_face_embedding = self._face_embedding is not None
        return self


class StudentUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    course: Optional[str] = None
    year: Optional[YearEnum] = None
    semester: Optional[SemesterEnum] = None


class StudentAttendanceSummary(BaseModel):
    total_classes: int
    present_count: int
    absent_count: int
    attendance_percentage: float
    subject_breakdown: List[dict]


# Faculty schemas
class FacultyRegisterRequest(BaseModel):
    faculty_name: str
    department: str
    email: EmailStr
    phone_number: Optional[str] = None
    password: str

    @field_validator("faculty_name")
    @classmethod
    def validate_name(cls, v):
        if len(v) < 2:
            raise ValueError("Faculty name must be at least 2 characters")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one number")
        return v


class FacultyResponse(BaseModel):
    id: int
    faculty_name: str
    department: str
    email: str
    phone_number: Optional[str]
    faculty_id: str
    email_verified: bool
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_students: int
    today_sessions: int
    avg_attendance_pct: float
    low_attendance_students: int
    recent_sessions: List[dict]
    low_attendance_list: List[dict]


# Attendance schemas
class TakeAttendanceRequest(BaseModel):
    course: str
    year: YearEnum
    semester: SemesterEnum
    subject: str
    date: Optional[str] = None


class AttendanceSessionResponse(BaseModel):
    id: int
    course: str
    year: str
    semester: str
    subject: str
    date: datetime
    group_image_url: Optional[str]
    total_students: int
    present_count: int
    absent_count: int
    processing_status: str
    is_locked: bool
    created_at: datetime
    records: Optional[List[dict]] = None

    model_config = {"from_attributes": True}


class AttendanceRecordResponse(BaseModel):
    id: int
    student_id: int
    student_name: str
    university_number: str
    status: str
    confidence_score: Optional[float]
    overridden_by_faculty: bool
    marked_at: datetime

    model_config = {"from_attributes": True}


class AttendanceOverrideRequest(BaseModel):
    status: AttendanceStatusEnum


class AnalyticsResponse(BaseModel):
    weekly_trends: List[dict]
    subject_wise_stats: List[dict]
    monthly_summary: List[dict]


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    per_page: int
    total_pages: int


class MessageResponse(BaseModel):
    message: str
    success: bool = True
