from sqlalchemy.orm import Session
from models.attendance import Attendance
from models.payroll import Payroll
from database import SessionLocal

# Attendance rate calculation
def attendance_rate():
    db: Session = SessionLocal()
    try:
        records = db.query(Attendance).all()
        total = len(records)
        present = sum(1 for r in records if r.status == "Present")
        rate = (present / total) * 100 if total > 0 else 0
        return {"attendance_rate": rate}
    finally:
        db.close()

# Payroll summary
def payroll_summary():
    db: Session = SessionLocal()
    try:
        records = db.query(Payroll).all()
        total_paid = sum(r.net_pay for r in records if r.status == "Paid" and r.net_pay is not None)
        total_pending = sum(r.net_pay for r in records if r.status == "Pending" and r.net_pay is not None)
        return {"total_paid": total_paid, "total_pending": total_pending}
    finally:
        db.close()

