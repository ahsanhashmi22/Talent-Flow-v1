from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.notification import UserSetting

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingsUpdate(BaseModel):
    notifications: str | None = None
    profile_visibility: str | None = None
    ai_data_access: str | None = None


class PasswordUpdate(BaseModel):
    new_password: str


@router.get("/{employee_id}")
def get_settings(employee_id: int, db: Session = Depends(get_db)):
    settings = db.query(UserSetting).filter(UserSetting.employee_id == employee_id).first()
    if not settings:
        settings = UserSetting(employee_id=employee_id)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.put("/{employee_id}")
def update_settings(employee_id: int, payload: SettingsUpdate, db: Session = Depends(get_db)):
    settings = db.query(UserSetting).filter(UserSetting.employee_id == employee_id).first()
    if not settings:
        raise HTTPException(status_code=404, detail="Settings not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(settings, key, value)
    db.commit()
    db.refresh(settings)
    return {"status": "saved", "settings": settings}


@router.put("/{employee_id}/password")
def update_password(employee_id: int, payload: PasswordUpdate, db: Session = Depends(get_db)):
    from models.employee import Employee
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    employee.password = payload.new_password
    db.commit()
    return {"status": "saved", "message": "Password updated successfully"}

