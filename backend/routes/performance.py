from datetime import date
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.performance import Performance
from models.employee import Employee

router = APIRouter(prefix="/performance", tags=["Performance"])


class PerformanceCreate(BaseModel):
    employee_id: int
    score: float
    goals_achieved: float = 0
    reviewer: str = "Manager"
    notes: str | None = None


@router.get("")
def list_performance(db: Session = Depends(get_db)):
    return {"performance": db.query(Performance).all()}


@router.post("")
def create_performance(payload: PerformanceCreate, db: Session = Depends(get_db)):
    recommendation = "Ready for growth opportunities." if payload.score >= 4 else "Create a focused coaching plan."
    record = Performance(**payload.model_dump(), review_date=date.today(), ai_recommendation=recommendation)
    db.add(record)
    employee = db.query(Employee).filter(Employee.id == payload.employee_id).first()
    if employee:
        employee.performance_score = payload.score
    db.commit()
    db.refresh(record)
    return {"status": "saved", "record": record}


@router.get("/{employee_id}")
def get_employee_performance(employee_id: int, db: Session = Depends(get_db)):
    return {"employee_id": employee_id, "performance": db.query(Performance).filter(Performance.employee_id == employee_id).all()}
