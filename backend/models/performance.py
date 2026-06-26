from datetime import date
from sqlalchemy import Column, Date, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from database import Base


class Performance(Base):
    __tablename__ = "performance"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    score = Column(Float, nullable=False)
    goals_achieved = Column(Float, default=0)
    review_date = Column(Date, default=date.today)
    reviewer = Column(String(100), default="Manager")
    notes = Column(Text)
    ai_recommendation = Column(Text)

    employee = relationship("Employee", back_populates="performance_reviews")
