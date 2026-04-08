from pydantic_settings import BaseSettings
from typing import List
import json


class Settings(BaseSettings):
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DATABASE_URL: str = "postgresql+asyncpg://postgres:password@localhost:5432/attendance_db"
    SYNC_DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/attendance_db"

    REDIS_URL: str = "redis://localhost:6379/0"

    CLOUDINARY_CLOUD_NAME: str = "dzcyv3kin"
    CLOUDINARY_API_KEY: str = "145417899765977"
    CLOUDINARY_API_SECRET: str = "VqHnEadYkJTYxIcPtQgrxuu8uFA"

    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = ""
    EMAIL_FROM_NAME: str = "Attendance System"

    FACE_MODEL: str = "ArcFace"
    FACE_DETECTOR: str = "retinaface"
    FACE_DISTANCE_THRESHOLD: float = 0.6

    ALLOWED_ORIGINS: str = '["http://localhost:3000","http://localhost:5173"]'

    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    ENVIRONMENT: str = "development"

    @property
    def allowed_origins_list(self) -> List[str]:
        return json.loads(self.ALLOWED_ORIGINS)

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
