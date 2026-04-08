from sqlalchemy import (
    Column, Integer, String, Boolean, Float, DateTime, ForeignKey,
    Text, JSON, UniqueConstraint, Index, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base
import enum


class YearEnum(str, enum.Enum):
    first = "1st"
    second = "2nd"
    third = "3rd"
    fourth = "4th"


class SemesterEnum(str, enum.Enum):
    s1 = "1st"
    s2 = "2nd"
    s3 = "3rd"
    s4 = "4th"
    s5 = "5th"
    s6 = "6th"
    s7 = "7th"
    s8 = "8th"


class AngleEnum(str, enum.Enum):
    front = "front"
    left = "left"
    right = "right"


class ProcessingStatusEnum(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    failed = "failed"


class AttendanceStatusEnum(str, enum.Enum):
    present = "present"
    absent = "absent"


class NotificationTypeEnum(str, enum.Enum):
    absent_alert = "absent_alert"
    weekly_report = "weekly_report"
    low_attendance = "low_attendance"


class NotificationStatusEnum(str, enum.Enum):
    sent = "sent"
    failed = "failed"
    pending = "pending"


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    university_number = Column(String(100), unique=True, nullable=False, index=True)
    course = Column(String(255), nullable=False)
    year = Column(SAEnum(YearEnum), nullable=False)
    semester = Column(SAEnum(SemesterEnum), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone_number = Column(String(20), nullable=True)
    profile_picture_url = Column(String(500), nullable=True)
    face_embedding = Column(JSON, nullable=True)
    email_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    face_embeddings = relationship("FaceEmbedding", back_populates="student", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="student", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="student", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_students_course_year_semester", "course", "year", "semester"),
    )


class Faculty(Base):
    __tablename__ = "faculty"

    id = Column(Integer, primary_key=True, index=True)
    faculty_name = Column(String(255), nullable=False)
    department = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone_number = Column(String(20), nullable=True)
    password_hash = Column(String(255), nullable=False)
    faculty_id = Column(String(50), unique=True, nullable=False, index=True)
    email_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    sessions = relationship("AttendanceSession", back_populates="faculty", cascade="all, delete-orphan")
    schedules = relationship("Schedule", back_populates="faculty", cascade="all, delete-orphan")


class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    embedding = Column(JSON, nullable=False)
    angle_label = Column(SAEnum(AngleEnum), default=AngleEnum.front)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="face_embeddings")


class AttendanceSession(Base):
    __tablename__ = "attendance_sessions"

    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(Integer, ForeignKey("faculty.id", ondelete="CASCADE"), nullable=False, index=True)
    course = Column(String(255), nullable=False)
    year = Column(SAEnum(YearEnum), nullable=False)
    semester = Column(SAEnum(SemesterEnum), nullable=False)
    subject = Column(String(255), nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    group_image_url = Column(String(500), nullable=True)
    total_students = Column(Integer, default=0)
    present_count = Column(Integer, default=0)
    absent_count = Column(Integer, default=0)
    processing_status = Column(SAEnum(ProcessingStatusEnum), default=ProcessingStatusEnum.pending)
    is_locked = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    faculty = relationship("Faculty", back_populates="sessions")
    records = relationship("AttendanceRecord", back_populates="session", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="session")

    __table_args__ = (
        Index("ix_sessions_course_year_semester", "course", "year", "semester"),
        Index("ix_sessions_date", "date"),
    )


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("attendance_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(SAEnum(AttendanceStatusEnum), nullable=False)
    confidence_score = Column(Float, nullable=True)
    overridden_by_faculty = Column(Boolean, default=False)
    marked_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("AttendanceSession", back_populates="records")
    student = relationship("Student", back_populates="attendance_records")

    __table_args__ = (
        UniqueConstraint("session_id", "student_id", name="uq_session_student"),
    )


class EmailVerification(Base):
    __tablename__ = "email_verifications"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), nullable=False, index=True)
    token = Column(String(255), unique=True, nullable=False, index=True)
    user_type = Column(String(20), nullable=False)  # student or faculty
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Schedule(Base):
    __tablename__ = "schedules"

    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(Integer, ForeignKey("faculty.id", ondelete="CASCADE"), nullable=False, index=True)
    course = Column(String(255), nullable=False)
    year = Column(SAEnum(YearEnum), nullable=False)
    semester = Column(SAEnum(SemesterEnum), nullable=False)
    subject = Column(String(255), nullable=False)
    day_of_week = Column(String(20), nullable=False)
    start_time = Column(String(10), nullable=False)
    is_active = Column(Boolean, default=True)

    faculty = relationship("Faculty", back_populates="schedules")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    session_id = Column(Integer, ForeignKey("attendance_sessions.id", ondelete="SET NULL"), nullable=True, index=True)
    type = Column(SAEnum(NotificationTypeEnum), nullable=False)
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(SAEnum(NotificationStatusEnum), default=NotificationStatusEnum.pending)

    student = relationship("Student", back_populates="notifications")
    session = relationship("AttendanceSession", back_populates="notifications")
