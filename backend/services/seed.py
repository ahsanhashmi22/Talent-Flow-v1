from datetime import date, timedelta
from database import Base, engine, session_scope
from models import Attendance, Employee, Job, Notification, Payroll, Performance, Training, UserSetting


def init_db():
    Base.metadata.create_all(bind=engine)
    seed_demo_data()


def seed_demo_data():
    with session_scope() as db:
        if db.query(Employee).count() > 0:
            return

        employees = [
            Employee(username="admin", password="123", role="admin", name="Admin User", email="admin@talentflow.ai", department="HR", designation="HR Admin", salary=180000, performance_score=4.8, ai_risk="Low"),
            Employee(username="employee", password="123", role="employee", name="Ahsan Ali", email="ahsan@example.com", department="HR", designation="HR Specialist", salary=80000, performance_score=4.2, ai_risk="Low"),
            Employee(username="sara", password="123", role="employee", name="Sara Khan", email="sara@example.com", department="Engineering", designation="Senior Developer", salary=175000, performance_score=4.7, ai_risk="Medium"),
            Employee(username="bilal", password="123", role="employee", name="Bilal Ahmed", email="bilal@example.com", department="Sales", designation="Sales Executive", salary=95000, performance_score=3.6, ai_risk="High"),
        ]
        db.add_all(employees)
        db.flush()

        today = date.today()
        for idx, employee in enumerate(employees[1:], start=1):
            db.add(Attendance(employee_id=employee.id, date=today, status="Present" if idx != 3 else "Absent", check_in="09:05", work_mode="Office"))
            db.add(Payroll(employee_id=employee.id, month="June 2026", gross_salary=employee.salary, deductions=4500, bonus=10000 if employee.username == "employee" else 0, net_pay=employee.salary - 4500 + (10000 if employee.username == "employee" else 0), status="Processing" if employee.username == "employee" else "Pending"))
            db.add(Performance(employee_id=employee.id, score=employee.performance_score, goals_achieved=85, review_date=today, reviewer="HR Admin", ai_recommendation="Continue role-based learning and manager check-ins."))
            db.add(UserSetting(employee_id=employee.id))

        db.add_all([
            Job(title="Product Manager", department="Product", description="Own product discovery, roadmap, and delivery coordination.", applicants_count=42, best_match_score=86),
            Job(title="HR Analyst", department="HR", description="Analyze workforce data, payroll patterns, and HR operations.", applicants_count=28, best_match_score=82),
            Training(course_title="HR Analytics Basics", trainer="TalentFlow Academy", audience="HR Team", start_date=today, end_date=today + timedelta(days=14), enrolled_count=45, ai_recommendation="Recommended for HR operations roles."),
            Training(course_title="Payroll Compliance", trainer="Finance Lead", audience="Managers", start_date=today + timedelta(days=7), end_date=today + timedelta(days=21), enrolled_count=18, ai_recommendation="Recommended for payroll exception handling."),
            Notification(title="Company meeting on Monday", message="All employees are invited to the monthly town hall at 10:00 AM.", category="Announcement"),
            Notification(title="HR policy updated", message="Remote work approval rules were updated. Review the new policy in the HR center.", category="Policy"),
        ])
