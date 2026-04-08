from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
import logging

from app.config import settings
from app.db.database import create_tables
from app.api import auth, students, faculty, attendance, websocket, admin

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up AttendAI API...")
    await create_tables()
    logger.info("Database tables ready")
    yield
    logger.info("Shutting down AttendAI API")


app = FastAPI(
    title="AttendAI – AI Attendance System API",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

app.include_router(auth.router,       prefix="/api/v1")
app.include_router(students.router,   prefix="/api/v1")
app.include_router(faculty.router,    prefix="/api/v1")
app.include_router(attendance.router, prefix="/api/v1")
app.include_router(websocket.router,  prefix="/api/v1")
app.include_router(admin.router,      prefix="/api/v1")


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "healthy", "service": "AttendAI API", "version": "1.0.0"}


@app.get("/", tags=["Root"])
async def root():
    return {"service": "AttendAI API", "version": "1.0.0", "docs": "/docs"}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."},
    )
