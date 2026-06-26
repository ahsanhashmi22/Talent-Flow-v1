from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.notification import Notification

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationCreate(BaseModel):
    title: str
    message: str
    category: str = "General"
    employee_id: int | None = None


@router.get("")
def list_notifications(employee_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Notification)
    if employee_id:
        query = query.filter((Notification.employee_id == employee_id) | (Notification.employee_id.is_(None)))
    return {"notifications": query.order_by(Notification.created_at.desc()).all()}


@router.post("")
def create_notification(payload: NotificationCreate, db: Session = Depends(get_db)):
    notification = Notification(**payload.model_dump())
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return {"status": "created", "notification": notification}


@router.put("/{notification_id}/read")
def mark_read(notification_id: int, db: Session = Depends(get_db)):
    notification = db.query(Notification).filter(Notification.id == notification_id).first()
    if notification:
        notification.is_read = True
        db.commit()
        db.refresh(notification)
    return {"status": "read", "notification": notification}
