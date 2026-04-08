import aiosmtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from app.config import settings
import logging

logger = logging.getLogger(__name__)


async def send_email(to_email: str, subject: str, html_body: str):
    """Send an HTML email via Gmail SMTP."""
    if not settings.SMTP_USER:
        logger.warning("SMTP not configured, skipping email")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_FROM}>"
    msg["To"] = to_email

    msg.attach(MIMEText(html_body, "html"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False


async def send_verification_email(to_email: str, name: str, token: str, user_type: str):
    base_url = "http://localhost:8000"
    verify_url = f"{base_url}/api/v1/auth/verify-email?token={token}&type={user_type}"

    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f5f3ff; padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px;">
            <h1 style="color: #4f46e5;">Verify Your Email</h1>
            <p>Hi {name},</p>
            <p>Welcome to the AI Attendance System! Please verify your email to get started.</p>
            <a href="{verify_url}" style="display: inline-block; background: linear-gradient(135deg, #4f46e5, #7c3aed);
               color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; margin: 20px 0;">
               Verify Email
            </a>
            <p style="color: #6b7280; font-size: 14px;">This link expires in 24 hours.</p>
        </div>
    </body>
    </html>
    """
    await send_email(to_email, "Verify Your Email - Attendance System", html)


async def send_absent_notification(
    to_email: str,
    student_name: str,
    subject: str,
    date: str,
    attendance_pct: float,
):
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f5f3ff; padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px;">
            <h1 style="color: #ef4444;">Absence Notification</h1>
            <p>Dear {student_name},</p>
            <p>You were marked <strong>absent</strong> for the following class:</p>
            <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Subject:</strong> {subject}</p>
                <p><strong>Date:</strong> {date}</p>
                <p><strong>Current Attendance:</strong> {attendance_pct:.1f}%</p>
            </div>
            {"<p style='color: #ef4444; font-weight: bold;'>⚠️ Your attendance is below 75%. Please attend classes regularly.</p>" if attendance_pct < 75 else ""}
            <p>If you believe this is an error, please contact your faculty.</p>
        </div>
    </body>
    </html>
    """
    await send_email(to_email, f"Absence Alert: {subject}", html)


async def send_weekly_report_email(
    to_email: str,
    faculty_name: str,
    stats: dict,
):
    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; background: #f5f3ff; padding: 40px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px;">
            <h1 style="color: #4f46e5;">Weekly Attendance Report</h1>
            <p>Hi {faculty_name},</p>
            <p>Here's your weekly summary:</p>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0;">
                <div style="background: #eff6ff; border-radius: 8px; padding: 16px; text-align: center;">
                    <div style="font-size: 32px; font-weight: bold; color: #4f46e5;">{stats.get('total_sessions', 0)}</div>
                    <div style="color: #6b7280;">Sessions</div>
                </div>
                <div style="background: #f0fdf4; border-radius: 8px; padding: 16px; text-align: center;">
                    <div style="font-size: 32px; font-weight: bold; color: #22c55e;">{stats.get('avg_attendance', 0):.1f}%</div>
                    <div style="color: #6b7280;">Avg Attendance</div>
                </div>
            </div>
            <p style="color: #6b7280;">This is an automated weekly report.</p>
        </div>
    </body>
    </html>
    """
    await send_email(to_email, "Weekly Attendance Report", html)
