from datetime import date, datetime
from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from database import Base


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    password = Column(String(128), nullable=False)
    role = Column(String(20), nullable=False, default="employee")
    name = Column(String(100), nullable=False)
    email = Column(String(120), unique=True, index=True)
    department = Column(String(80), default="General")
    designation = Column(String(100), default="Employee")
    salary = Column(Float, default=0)
    phone = Column(String(30))
    location = Column(String(100), default="Lahore Office")
    status = Column(String(30), default="Active")
    performance_score = Column(Float, default=0)
    ai_risk = Column(String(30), default="Low")
    created_at = Column(DateTime, default=datetime.utcnow)

    attendance_records = relationship("Attendance", back_populates="employee", cascade="all, delete-orphan")
    leave_requests = relationship("LeaveRequest", back_populates="employee", cascade="all, delete-orphan")
    payroll_records = relationship("Payroll", back_populates="employee", cascade="all, delete-orphan")
    performance_reviews = relationship("Performance", back_populates="employee", cascade="all, delete-orphan")
