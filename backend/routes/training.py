from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.training import Training

router = APIRouter(prefix="/training", tags=["Training"])


class TrainingCreate(BaseModel):
    course_title: str
    trainer: str
    audience: str = "All Employees"
    start_date: date | None = None
    end_date: date | None = None
    status: str = "Active"


@router.get("")
def list_trainings(db: Session = Depends(get_db)):
    return {"trainings": db.query(Training).all()}


@router.post("")
def create_training(payload: TrainingCreate, db: Session = Depends(get_db)):
    training = Training(**payload.model_dump(), ai_recommendation="Recommended based on current skills gap signals.")
    db.add(training)
    db.commit()
    db.refresh(training)
    return {"status": "scheduled", "training": training}


@router.put("/{training_id}/enroll")
def enroll_training(training_id: int, db: Session = Depends(get_db)):
    training = db.query(Training).filter(Training.id == training_id).first()
    if not training:
        raise HTTPException(status_code=404, detail="Training not found")
    training.enrolled_count += 1
    db.commit()
    db.refresh(training)
    return {"status": "enrolled", "training": training}
