from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    title = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(40), default="General")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class UserSetting(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    notifications = Column(String(30), default="Email")
    profile_visibility = Column(String(60), default="HR and manager only")
    ai_data_access = Column(String(60), default="HR analytics only")
