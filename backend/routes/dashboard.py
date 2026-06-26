from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.employee import Employee
from models.attendance import Attendance
from models.leave import LeaveRequest
from models.payroll import Payroll
from models.recruitment import Job
from models.training import Training

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/admin")
def admin_dashboard(db: Session = Depends(get_db)):
    total_employees = db.query(Employee).filter(Employee.role == "employee").count()
    present = db.query(Attendance).filter(Attendance.status == "Present").count()
    attendance_total = db.query(Attendance).count()
    payroll_total = sum(record.net_pay or 0 for record in db.query(Payroll).all())
    high_risk = db.query(Employee).filter(Employee.ai_risk == "High").count()
    return {
        "total_employees": total_employees,
        "attendance_rate": round((present / attendance_total) * 100, 2) if attendance_total else 0,
        "active_recruitments": db.query(Job).filter(Job.status == "Open").count(),
        "monthly_payroll": payroll_total,
        "attrition_risk": high_risk,
        "pending_leave_requests": db.query(LeaveRequest).filter(LeaveRequest.status == "Pending").count(),
        "active_courses": db.query(Training).filter(Training.status == "Active").count(),
    }


@router.get("/employee/{employee_id}")
def employee_dashboard(employee_id: int, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        return {"error": "Employee not found"}
    attendance_total = db.query(Attendance).filter(Attendance.employee_id == employee_id).count()
    present = db.query(Attendance).filter(Attendance.employee_id == employee_id, Attendance.status == "Present").count()
    return {
        "employee": employee,
        "attendance_rate": round((present / attendance_total) * 100, 2) if attendance_total else 0,
        "leave_balance": {"annual": 11, "sick": 5},
        "performance_score": employee.performance_score,
        "ai_insights": [
            "Your attendance pattern is stable.",
            "Add goal progress notes before the next review.",
            "Recommended learning path: HR analytics and payroll compliance.",
        ],
    }
