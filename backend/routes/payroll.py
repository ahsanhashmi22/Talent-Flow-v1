from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.payroll import Payroll

router = APIRouter(prefix="/payroll", tags=["Payroll"])


class PayrollCreate(BaseModel):
    employee_id: int
    month: str
    gross_salary: float
    deductions: float = 0
    bonus: float = 0
    status: str = "Pending"
    ai_check: str = "Clear"


@router.get("")
def list_payroll(db: Session = Depends(get_db)):
    return {"payroll": db.query(Payroll).all()}


@router.post("")
def create_payroll(payload: PayrollCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    data["net_pay"] = data["gross_salary"] - data["deductions"] + data["bonus"]
    record = Payroll(**data)
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"status": "generated", "record": record}


@router.get("/{employee_id}")
def get_employee_payroll(employee_id: int, db: Session = Depends(get_db)):
    return {"employee_id": employee_id, "payroll": db.query(Payroll).filter(Payroll.employee_id == employee_id).all()}


@router.get("/summary/all")
def payroll_summary(db: Session = Depends(get_db)):
    records = db.query(Payroll).all()
    return {
        "total_gross": sum(r.gross_salary or 0 for r in records),
        "total_net": sum(r.net_pay or 0 for r in records),
        "pending": sum(1 for r in records if r.status in {"Pending", "Processing"}),
        "paid": sum(1 for r in records if r.status == "Paid"),
    }
