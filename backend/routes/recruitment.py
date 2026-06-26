from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from database import get_db
from models.recruitment import Candidate, Job

router = APIRouter(prefix="/recruitment", tags=["Recruitment"])


class JobCreate(BaseModel):
    title: str
    department: str = "General"
    description: str
    status: str = "Open"


class CandidateCreate(BaseModel):
    job_id: int | None = None
    name: str
    email: EmailStr | None = None
    resume_text: str


def score_resume(text: str, title: str = ""):
    keywords = ["leadership", "analytics", "payroll", "hr", "python", "communication", "project", "manager", "compliance"]
    normalized = f"{text} {title}".lower()
    hits = sum(1 for keyword in keywords if keyword in normalized)
    return min(95, 55 + hits * 5)


@router.get("/jobs")
def list_jobs(db: Session = Depends(get_db)):
    return {"jobs": db.query(Job).all()}


@router.post("/jobs")
def create_job(payload: JobCreate, db: Session = Depends(get_db)):
    job = Job(**payload.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"status": "posted", "job": job}


@router.put("/jobs/{job_id}/close")
def close_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = "Closed"
    db.commit()
    db.refresh(job)
    return {"status": "closed", "job": job}


@router.post("/candidates")
def screen_candidate(payload: CandidateCreate, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == payload.job_id).first() if payload.job_id else None
    score = score_resume(payload.resume_text, job.title if job else "")
    candidate = Candidate(
        **payload.model_dump(),
        match_score=score,
        strengths="Communication, analytics, and role-aligned experience.",
        gaps="Validate payroll compliance and project ownership during interview.",
    )
    db.add(candidate)
    if job:
        job.applicants_count += 1
        job.best_match_score = max(job.best_match_score or 0, score)
    db.commit()
    db.refresh(candidate)
    return {"status": "screened", "candidate": candidate, "interview_questions": ["Describe a measurable HR automation project.", "How do you handle confidential employee data?"]}


@router.get("/candidates")
def list_candidates(db: Session = Depends(get_db)):
    return {"candidates": db.query(Candidate).all()}
