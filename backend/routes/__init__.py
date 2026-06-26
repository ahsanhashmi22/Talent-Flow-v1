from fastapi import APIRouter, Depends
from routes import ai, analytics, attendance, dashboard, employee, leave, notifications, payroll, performance, recruitment, settings, training
from services.auth import LoginRequest, authenticate_user
from sqlalchemy.orm import Session
from database import get_db

router = APIRouter()

@router.post("/login", tags=["Authentication"])
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return authenticate_user(payload, db)

@router.get("/health", tags=["System"])
def health():
    return {"status": "ok", "service": "TalentFlow AI Backend"}

routers = [
    router,
    dashboard.router,
    employee.router,
    attendance.router,
    leave.router,
    payroll.router,
    performance.router,
    recruitment.router,
    training.router,
    analytics.router,
    notifications.router,
    settings.router,
    ai.router,
]
