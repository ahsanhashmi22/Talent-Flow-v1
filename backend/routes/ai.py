from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models.employee import Employee

router = APIRouter(prefix="/ai", tags=["AI"])


class AssistantRequest(BaseModel):
    question: str
    role: str = "employee"
    employee_id: int | None = None


class ResumeScreenRequest(BaseModel):
    role_title: str
    resume_text: str


@router.post("/assistant")
def assistant(payload: AssistantRequest, db: Session = Depends(get_db)):
    text = payload.question.lower()
    if "payroll" in text or "salary" in text:
        answer = "Payroll is available in the payroll module. Admins can review exceptions; employees can view their latest payslip."
    elif "leave" in text:
        answer = "Leave balance is 11 annual days and 5 sick days in demo data. Submit requests through the leave module."
    elif "risk" in text or "retention" in text:
        high_risk = db.query(Employee).filter(Employee.ai_risk == "High").count()
        answer = f"There are {high_risk} high-risk employee profiles. Prioritize manager check-ins and workload review."
    elif "recruit" in text or "candidate" in text:
        answer = "Recruitment AI can rank candidates, summarize strengths, identify gaps, and suggest interview questions."
    else:
        answer = "I can help with attendance, leave, payroll, performance, recruitment, training, and HR policy questions."
    return {"answer": answer, "source": "TalentFlow AI rules engine"}


@router.post("/resume-screen")
def resume_screen(payload: ResumeScreenRequest):
    normalized = f"{payload.role_title} {payload.resume_text}".lower()
    keywords = ["leadership", "analytics", "hr", "payroll", "compliance", "communication", "project", "python"]
    hits = [keyword for keyword in keywords if keyword in normalized]
    score = min(95, 55 + len(hits) * 5)
    return {
        "match_score": score,
        "strengths": hits or ["General experience"],
        "gaps": ["Validate domain depth", "Confirm measurable project outcomes"],
        "interview_questions": ["Tell us about a measurable HR project.", "How do you protect confidential employee data?"],
    }
