from sqlalchemy import Column, Date, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from database import Base


class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default="Present")
    check_in = Column(String(20))
    check_out = Column(String(20))
    work_mode = Column(String(20), default="Office")
    note = Column(String(255))

    employee = relationship("Employee", back_populates="attendance_records")
