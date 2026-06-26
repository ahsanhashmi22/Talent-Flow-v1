from sqlalchemy import Column, Date, Integer, String
from database import Base


class Training(Base):
    __tablename__ = "training"

    id = Column(Integer, primary_key=True, index=True)
    course_title = Column(String(120), nullable=False)
    trainer = Column(String(100), nullable=False)
    audience = Column(String(80), default="All Employees")
    start_date = Column(Date)
    end_date = Column(Date)
    enrolled_count = Column(Integer, default=0)
    status = Column(String(30), default="Active")
    ai_recommendation = Column(String(255))
