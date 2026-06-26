from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from database import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(120), nullable=False)
    department = Column(String(80), default="General")
    description = Column(Text, nullable=False)
    status = Column(String(20), default="Open")
    applicants_count = Column(Integer, default=0)
    best_match_score = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"))
    name = Column(String(120), nullable=False)
    email = Column(String(120))
    resume_text = Column(Text)
    match_score = Column(Float, default=0)
    strengths = Column(Text)
    gaps = Column(Text)
    status = Column(String(30), default="Screened")
    created_at = Column(DateTime, default=datetime.utcnow)
