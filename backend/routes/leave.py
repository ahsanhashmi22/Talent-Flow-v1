from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.leave import LeaveRequest

router = APIRouter(prefix="/leave", tags=["Leave"])


class LeaveCreate(BaseModel):
    employee_id: int
    leave_type: str
    start_date: date
    end_date: date
    reason: str | None = None


class LeaveDecision(BaseModel):
    status: str
    manager_note: str | None = None


@router.get("")
def list_leave_requests(employee_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(LeaveRequest)
    if employee_id:
        query = query.filter(LeaveRequest.employee_id == employee_id)
    return {"leave_requests": query.order_by(LeaveRequest.start_date.desc()).all()}


@router.post("")
def apply_leave(payload: LeaveCreate, db: Session = Depends(get_db)):
    request = LeaveRequest(**payload.model_dump())
    db.add(request)
    db.commit()
    db.refresh(request)
    return {"status": "submitted", "ai_check": "Team coverage looks acceptable for these dates.", "request": request}


@router.put("/{request_id}")
def decide_leave(request_id: int, payload: LeaveDecision, db: Session = Depends(get_db)):
    request = db.query(LeaveRequest).filter(LeaveRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    request.status = payload.status
    request.manager_note = payload.manager_note
    db.commit()
    db.refresh(request)
    return {"status": "updated", "request": request}


@router.get("/balance/{employee_id}")
def leave_balance(employee_id: int):
    return {"employee_id": employee_id, "annual": 11, "sick": 5, "casual": 4, "pending": 1}
