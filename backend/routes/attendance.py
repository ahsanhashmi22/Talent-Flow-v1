from datetime import date
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.attendance import Attendance

router = APIRouter(prefix="/attendance", tags=["Attendance"])


class AttendanceCreate(BaseModel):
    employee_id: int
    date: date
    status: str = "Present"
    check_in: str | None = None
    check_out: str | None = None
    work_mode: str = "Office"
    note: str | None = None


@router.get("")
def list_attendance(employee_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(Attendance)
    if employee_id:
        query = query.filter(Attendance.employee_id == employee_id)
    return {"attendance": query.order_by(Attendance.date.desc()).all()}


@router.post("")
def mark_attendance(payload: AttendanceCreate, db: Session = Depends(get_db)):
    record = Attendance(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"status": "marked", "record": record}


@router.get("/summary")
def attendance_summary(db: Session = Depends(get_db)):
    total = db.query(Attendance).count()
    present = db.query(Attendance).filter(Attendance.status == "Present").count()
    absent = db.query(Attendance).filter(Attendance.status == "Absent").count()
    leave = db.query(Attendance).filter(Attendance.status == "Leave").count()
    return {"total": total, "present": present, "absent": absent, "leave": leave, "attendance_rate": round((present / total) * 100, 2) if total else 0}
