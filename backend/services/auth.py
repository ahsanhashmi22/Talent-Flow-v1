from fastapi import Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.employee import Employee


class LoginRequest(BaseModel):
    username: str
    password: str
    role: str


def authenticate_user(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(Employee).filter(
        Employee.username == payload.username,
        Employee.password == payload.password,
        Employee.role == payload.role,
    ).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "status": "success",
        "user": {
            "id": user.id,
            "name": user.name,
            "username": user.username,
            "role": user.role,
            "department": user.department,
        },
        "redirect": "/frontend/admin-dashboard.html" if user.role == "admin" else "/frontend/employee-dashboard.html",
    }
