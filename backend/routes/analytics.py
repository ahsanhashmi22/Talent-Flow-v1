from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.attendance import Attendance
from models.employee import Employee
from models.payroll import Payroll
from models.recruitment import Job

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/attendance")
def attendance_rate(db: Session = Depends(get_db)):
    total = db.query(Attendance).count()
    present = db.query(Attendance).filter(Attendance.status == "Present").count()
    return {"attendance_rate": round((present / total) * 100, 2) if total else 0, "total_records": total}


@router.get("/payroll")
def payroll_summary(db: Session = Depends(get_db)):
    records = db.query(Payroll).all()
    return {"total_paid": sum(r.net_pay or 0 for r in records if r.status == "Paid"), "total_pending": sum(r.net_pay or 0 for r in records if r.status != "Paid")}


@router.get("/workforce")
def workforce_summary(db: Session = Depends(get_db)):
    employees = db.query(Employee).filter(Employee.role == "employee").all()
    by_department = {}
    for employee in employees:
        by_department[employee.department] = by_department.get(employee.department, 0) + 1
    return {
        "headcount": len(employees),
        "by_department": by_department,
        "high_risk": sum(1 for e in employees if e.ai_risk == "High"),
        "open_jobs": db.query(Job).filter(Job.status == "Open").count(),
    }
