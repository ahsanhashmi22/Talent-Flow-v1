from sqlalchemy import Column, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from database import Base


class Payroll(Base):
    __tablename__ = "payroll"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    month = Column(String(30), nullable=False)
    gross_salary = Column(Float, default=0)
    deductions = Column(Float, default=0)
    bonus = Column(Float, default=0)
    net_pay = Column(Float, default=0)
    status = Column(String(20), default="Pending")
    ai_check = Column(String(120), default="Clear")

    employee = relationship("Employee", back_populates="payroll_records")
