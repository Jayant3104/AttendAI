# AttendAI – AI-Powered Student Attendance System

An end-to-end face recognition attendance system built with FastAPI, React 18, DeepFace, and PostgreSQL.

---

## ✨ Features

- **Face Recognition**: VGG-Face deep learning model via DeepFace + OpenCV
- **Group Photo Processing**: Detect all faces in a single classroom photo
- **Real-time Updates**: WebSocket-based live processing status
- **Multi-angle Support**: Register faces from multiple angles for higher accuracy
- **Smart Exports**: Excel (openpyxl) and PDF (ReportLab, landscape A4)
- **Email Notifications**: Absent alerts, weekly reports via Gmail SMTP
- **Auto-lock**: Sessions locked after 24 hours — no retroactive changes
- **Dark Mode**: Persisted in localStorage, class-based Tailwind
- **Role-based Auth**: Faculty and Student roles with JWT httpOnly cookies

---

## 🏗 Architecture

```
┌────────────┐     HTTP/WS      ┌─────────────────┐
│  React 18  │ ←─────────────→ │  FastAPI (async) │
│ + Vite     │                 │  + WebSocket     │
└────────────┘                 └────────┬─────────┘
                                        │
                         ┌──────────────┼──────────────┐
                         ▼              ▼              ▼
                    PostgreSQL       Redis          Cloudinary
                    (SQLAlchemy)  (cache+broker)   (images)
                                        │
                                        ▼
                                  Celery Worker
                                 (DeepFace + OpenCV)
```

---

## 🖥 Prerequisites

Install these before starting:

| Software | Version | Download |
|---|---|---|
| Python | 3.11+ | https://www.python.org/downloads/ |
| Node.js | 20+ | https://nodejs.org/ |
| PostgreSQL | 16 | https://www.postgresql.org/download/windows/ |
| Redis | 7 | https://github.com/microsoftarchive/redis/releases |

---

## 🚀 Setup & Run

### Step 1 — Create the database

Open **pgAdmin** or run in terminal:

```powershell
psql -U postgres
```

```sql
CREATE DATABASE attendance_db;
\q
```

### Step 2 — Configure environment

Open `backend\.env` and set your values:

```env
SECRET_KEY=any-random-long-string

DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/attendance_db
SYNC_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/attendance_db

REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

CLOUDINARY_CLOUD_NAME=dzcyv3kin
CLOUDINARY_API_KEY=145417899765977
CLOUDINARY_API_SECRET=VqHnEadYkJTYxIcPtQgrxuu8uFA

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
EMAIL_FROM_NAME=Attendance System

FACE_MODEL=VGG-Face
FACE_DETECTOR=opencv
FACE_DISTANCE_THRESHOLD=0.4

ALLOWED_ORIGINS=["http://localhost:3000","http://localhost:5173"]

ENVIRONMENT=development
```

> Replace `YOUR_PASSWORD` with the PostgreSQL password you set during installation.

### Step 3 — Install backend dependencies

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### Step 4 — Start the backend (3 terminals)

**Terminal 1 — API server:**
```powershell
cd backend
venv\Scripts\activate
uvicorn main:app --reload --port 8000
```

Tables are created automatically on first run. You should see:
```
INFO | main | Database tables ready
INFO | uvicorn | Application startup complete.
```

**Terminal 2 — Celery worker** (face recognition runs here):
```powershell
cd backend
venv\Scripts\activate
celery -A app.services.celery_tasks.celery_app worker --loglevel=info
```

**Terminal 3 — Celery beat** (scheduled tasks):
```powershell
cd backend
venv\Scripts\activate
celery -A app.services.celery_tasks.celery_app beat --loglevel=info
```

### Step 5 — Start the frontend

```powershell
cd frontend
npm install
npm run dev
```

### Step 6 — Open the app

| URL | Description |
|---|---|
| http://localhost:3000 | Frontend (main app) |
| http://localhost:8000/docs | API documentation (Swagger UI) |
| http://localhost:8000/health | API health check |

---

## 👤 First Time Usage

### Register as Faculty
1. Go to http://localhost:3000/faculty/register
2. Fill in name, department, email, password
3. Since email (SMTP) is not configured, manually verify in database:

```powershell
psql -U postgres -d attendance_db
```
```sql
UPDATE faculty SET email_verified = true WHERE email = 'your@email.com';
\q
```

4. Login at http://localhost:3000/faculty/login

### Register as Student
1. Go to http://localhost:3000/student/register
2. Fill in details and upload a **clear frontal face photo**
3. Manually verify:
```sql
UPDATE students SET email_verified = true WHERE email = 'student@email.com';
```
4. Login at http://localhost:3000/student/login

### Taking Attendance
1. Login as Faculty
2. Go to **Take Attendance**
3. Fill in Course / Year / Semester / Subject
4. Upload a group photo of the class
5. AI processes the photo and marks attendance automatically
6. Manually override any incorrect results if needed

---

## ⚙️ Environment Variables

| Variable | Description |
|---|---|
| `SECRET_KEY` | JWT signing key — use any long random string |
| `DATABASE_URL` | PostgreSQL async URL (use `localhost`) |
| `SYNC_DATABASE_URL` | PostgreSQL sync URL for Celery (use `localhost`) |
| `REDIS_URL` | Redis URL (use `localhost`) |
| `CLOUDINARY_CLOUD_NAME` | Pre-filled — Cloudinary image storage |
| `CLOUDINARY_API_KEY` | Pre-filled — Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Pre-filled — Cloudinary API secret |
| `SMTP_USER` | Gmail address (optional — for email notifications) |
| `SMTP_PASSWORD` | Gmail App Password (optional) |
| `FACE_DISTANCE_THRESHOLD` | Match threshold 0.0–1.0 (default: 0.4) |
| `ALLOWED_ORIGINS` | Frontend URLs allowed to call the API |

### Gmail Setup (optional)
1. Enable 2-Factor Authentication on your Gmail account
2. Go to Google Account → Security → App Passwords
3. Generate a new App Password for "Mail"
4. Use that 16-character password as `SMTP_PASSWORD`

---

## 📚 API Reference

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/faculty-login` | Faculty login |
| `POST` | `/api/v1/auth/student-login` | Student login |
| `POST` | `/api/v1/auth/logout` | Clear auth cookies |
| `POST` | `/api/v1/auth/refresh` | Refresh access token |
| `GET` | `/api/v1/auth/verify-email` | Verify email with token |

### Students

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/students/register` | Register with selfie (multipart) |
| `GET` | `/api/v1/students/me` | Get own profile |
| `PUT` | `/api/v1/students/me` | Update profile |
| `PUT` | `/api/v1/students/me/photo` | Update face photo |
| `POST` | `/api/v1/students/me/embeddings` | Add face angle |
| `GET` | `/api/v1/students/attendance/summary` | Attendance stats |
| `GET` | `/api/v1/students/{id}/report` | Full report (faculty) |

### Faculty

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/faculty/register` | Register faculty account |
| `GET` | `/api/v1/faculty/me` | Faculty profile |
| `GET` | `/api/v1/faculty/dashboard/stats` | Dashboard statistics |
| `GET` | `/api/v1/faculty/students` | List students (paginated, filtered) |
| `DELETE` | `/api/v1/faculty/students/{id}` | Remove student |
| `POST` | `/api/v1/faculty/students/import-excel` | Bulk import via Excel |

### Attendance

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/attendance/take` | Submit group photo |
| `GET` | `/api/v1/attendance/session/{id}` | Get session with records |
| `GET` | `/api/v1/attendance/sessions` | List sessions (filtered) |
| `PATCH` | `/api/v1/attendance/session/{id}/record/{student_id}` | Override attendance |
| `POST` | `/api/v1/attendance/session/{id}/notify-absent` | Email absent students |
| `GET` | `/api/v1/attendance/analytics` | Weekly/monthly analytics |
| `GET` | `/api/v1/attendance/export/excel` | Download Excel report |
| `GET` | `/api/v1/attendance/export/pdf` | Download PDF report |

### WebSocket

| Endpoint | Description |
|---|---|
| `WS /api/v1/ws/session/{id}` | Real-time session updates |

---

## 🧠 Face Recognition Tuning

### Threshold (`FACE_DISTANCE_THRESHOLD`)
- **0.3** = Very strict (fewer false positives, more false negatives)
- **0.4** = Balanced (recommended default)
- **0.5** = Lenient (more matches, possible false positives)

### Improving Accuracy
1. **Use multi-angle embeddings**: Register front, left-profile, and right-profile selfies
2. **Good lighting**: Ensure registration photos have even lighting
3. **Full face visible**: Eyes, nose, mouth and forehead must all be in frame
4. **Minimum face size**: Faces smaller than 50×50 px are rejected automatically

### Models Available (change `FACE_MODEL` in `.env`)
- `VGG-Face` — Default, best accuracy
- `Facenet` — Faster, slightly lower accuracy
- `ArcFace` — Good for diverse demographics

---

## 🐛 Troubleshooting

### API not starting
```powershell
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Check Redis is running
redis-cli ping   # Should return PONG
```

### "No face detected" on registration
- Use a well-lit, **full frontal** photo — eyes must be visible
- Face must be at least 50×50 pixels
- Avoid heavy glasses or face coverings

### Registration fails with 500 error
- Check the uvicorn terminal for the exact error message
- Most common: password too long (bcrypt limit is 72 characters)
- Fix: use a shorter password like `Admin@1234`

### Celery worker not processing attendance
```powershell
# Check Redis is running
redis-cli ping

# Restart the worker
# Press Ctrl+C in Terminal 2, then run again:
celery -A app.services.celery_tasks.celery_app worker --loglevel=info
```

### Celery beat error on Windows (db type is dbm.gnu)
```powershell
# Delete the corrupted schedule file and restart
cd backend
Remove-Item celerybeat-schedule* -ErrorAction SilentlyContinue
celery -A app.services.celery_tasks.celery_app beat --loglevel=info
```

### Email not sending
- Verify Gmail App Password is correct (not your main password)
- Check that 2FA is enabled on the Gmail account
- Ensure `SMTP_USER` matches `EMAIL_FROM`

### Email verification not working (SMTP not configured)
Manually verify accounts directly in the database:
```powershell
psql -U postgres -d attendance_db
```
```sql
UPDATE faculty SET email_verified = true WHERE email = 'your@email.com';
UPDATE students SET email_verified = true WHERE email = 'student@email.com';
```

---

## 📁 Project Structure

```
attendance-system/
├── backend/
│   ├── main.py                    # FastAPI entry point
│   ├── requirements.txt
│   ├── .env                       # Your config (edit this)
│   ├── .env.example               # Config template
│   ├── alembic.ini
│   ├── migrations/
│   │   └── env.py
│   └── app/
│       ├── config.py              # Settings
│       ├── api/
│       │   ├── auth.py            # Auth endpoints
│       │   ├── students.py        # Student endpoints
│       │   ├── faculty.py         # Faculty endpoints
│       │   ├── attendance.py      # Attendance endpoints
│       │   └── websocket.py       # WebSocket endpoint
│       ├── models/
│       │   ├── db_models.py       # SQLAlchemy models
│       │   └── schemas.py         # Pydantic schemas
│       ├── services/
│       │   ├── face_recognition_service.py
│       │   ├── storage_service.py
│       │   ├── export_service.py
│       │   ├── email_service.py
│       │   └── celery_tasks.py
│       ├── utils/
│       │   └── auth.py            # JWT + bcrypt utilities
│       └── db/
│           └── database.py        # DB engine + session
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Routes
│   │   ├── api/index.js           # API functions
│   │   ├── store/                 # Redux slices
│   │   ├── hooks/index.js         # Custom hooks
│   │   ├── components/
│   │   │   ├── ui/                # Button, Input, Modal...
│   │   │   ├── layout/            # Navbar, Sidebar
│   │   │   ├── attendance/        # GroupPhotoUpload, Results
│   │   │   └── charts/            # Recharts wrappers
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── auth/              # Login/Register forms
│   │   │   ├── faculty/           # Faculty pages
│   │   │   └── student/           # Student pages
│   │   └── utils/index.js
│   ├── vite.config.js
│   └── tailwind.config.js
└── create_template.py             # Generate Excel import template
```

---

## 🔐 Security Notes

- JWT tokens stored in httpOnly cookies (not localStorage)
- Passwords hashed with bcrypt (passlib) — max 72 characters
- Rate limiting: 5 login attempts per minute (slowapi)
- Email verification required before first login
- Session override locked after 24 hours
- SQL injection prevention via SQLAlchemy ORM
- Image upload size limits enforced

---

## 📄 License

MIT License — free for educational and commercial use.