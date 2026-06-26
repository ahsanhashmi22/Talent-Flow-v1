-- TalentFlow AI Relational Database Schema

-- Disable foreign key checks temporarily to drop tables in any order
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS user_settings;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS training;
DROP TABLE IF EXISTS candidates;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS performance;
DROP TABLE IF EXISTS payroll;
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS employees;
SET FOREIGN_KEY_CHECKS = 1;

-- Employees Table (stores credentials, roles, and profiles for both Admins and Employees)
CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(128) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'employee',
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE,
    department VARCHAR(80) DEFAULT 'General',
    designation VARCHAR(100) DEFAULT 'Employee',
    salary FLOAT DEFAULT 0,
    phone VARCHAR(30),
    location VARCHAR(100) DEFAULT 'Lahore Office',
    status VARCHAR(30) DEFAULT 'Active',
    performance_score FLOAT DEFAULT 0,
    ai_risk VARCHAR(30) DEFAULT 'Low',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Attendance Table
CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Present',
    check_in VARCHAR(20),
    check_out VARCHAR(20),
    work_mode VARCHAR(20) DEFAULT 'Office',
    note VARCHAR(255),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Leave Requests Table
CREATE TABLE leave_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type VARCHAR(40) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT,
    status VARCHAR(30) DEFAULT 'Pending',
    manager_note TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Payroll Table
CREATE TABLE payroll (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    month VARCHAR(30) NOT NULL,
    gross_salary FLOAT DEFAULT 0,
    deductions FLOAT DEFAULT 0,
    bonus FLOAT DEFAULT 0,
    net_pay FLOAT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'Pending',
    ai_check VARCHAR(120) DEFAULT 'Clear',
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Performance Table
CREATE TABLE performance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    score FLOAT NOT NULL,
    goals_achieved FLOAT DEFAULT 0,
    review_date DATE NOT NULL,
    reviewer VARCHAR(100) DEFAULT 'Manager',
    notes TEXT,
    ai_recommendation TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- Jobs Table
CREATE TABLE jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    department VARCHAR(80) DEFAULT 'General',
    description TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'Open',
    applicants_count INT DEFAULT 0,
    best_match_score FLOAT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Candidates Table
CREATE TABLE candidates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(120),
    resume_text TEXT,
    match_score FLOAT DEFAULT 0,
    strengths TEXT,
    gaps TEXT,
    status VARCHAR(30) DEFAULT 'Screened',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
);

-- Training Table
CREATE TABLE training (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_title VARCHAR(120) NOT NULL,
    trainer VARCHAR(100) NOT NULL,
    audience VARCHAR(80) DEFAULT 'All Employees',
    start_date DATE,
    end_date DATE,
    enrolled_count INT DEFAULT 0,
    status VARCHAR(30) DEFAULT 'Active',
    ai_recommendation VARCHAR(255)
);

-- Notifications Table
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    title VARCHAR(120) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(40) DEFAULT 'General',
    is_read BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- User Settings Table
CREATE TABLE user_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    notifications VARCHAR(30) DEFAULT 'Email',
    profile_visibility VARCHAR(60) DEFAULT 'HR and manager only',
    ai_data_access VARCHAR(60) DEFAULT 'HR analytics only',
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);


-- Seed Demo Data

-- 1. Employees (includes credentials, profile parameters, and AI Attrition Risk indicators)
INSERT INTO employees (id, username, password, role, name, email, department, designation, salary, performance_score, ai_risk) VALUES
(1, 'admin', '123', 'admin', 'Admin User', 'admin@talentflow.ai', 'HR', 'HR Admin', 180000, 4.8, 'Low'),
(2, 'employee', '123', 'employee', 'Ahsan Ali', 'ahsan@example.com', 'HR', 'HR Specialist', 80000, 4.2, 'Low'),
(3, 'sara', '123', 'employee', 'Sara Khan', 'sara@example.com', 'Engineering', 'Senior Developer', 175000, 4.7, 'Medium'),
(4, 'bilal', '123', 'employee', 'Bilal Ahmed', 'bilal@example.com', 'Sales', 'Sales Executive', 95000, 3.6, 'High');

-- 2. Attendance (seeding recent check-in values)
INSERT INTO attendance (employee_id, date, status, check_in, work_mode) VALUES
(2, CURRENT_DATE(), 'Present', '09:05', 'Office'),
(3, CURRENT_DATE(), 'Present', '09:05', 'Office'),
(4, CURRENT_DATE(), 'Absent', NULL, 'Office');

-- 3. Payroll (historical records)
INSERT INTO payroll (employee_id, month, gross_salary, deductions, bonus, net_pay, status) VALUES
(2, 'June 2026', 80000, 4500, 10000, 85500, 'Processing'),
(3, 'June 2026', 175000, 8000, 0, 167000, 'Pending'),
(4, 'June 2026', 95000, 5000, 0, 90000, 'Pending');

-- 4. Performance Reviews
INSERT INTO performance (employee_id, score, goals_achieved, review_date, reviewer, notes, ai_recommendation) VALUES
(2, 4.2, 85, CURRENT_DATE(), 'HR Admin', 'Solid execution of HR tasks.', 'Continue role-based learning and manager check-ins.'),
(3, 4.7, 90, CURRENT_DATE(), 'HR Admin', 'Excellent engineering output.', 'Ready for leadership track courses.'),
(4, 3.6, 60, CURRENT_DATE(), 'HR Admin', 'Target metrics missed this quarter.', 'Prioritize workload balance and coaching reviews.');

-- 5. User Settings
INSERT INTO user_settings (employee_id, notifications, profile_visibility, ai_data_access) VALUES
(2, 'Email', 'HR and manager only', 'HR analytics only'),
(3, 'Push', 'Department only', 'HR analytics only'),
(4, 'SMS', 'Private', 'Disabled');

-- 6. Jobs (Recruitment Pipeline)
INSERT INTO jobs (id, title, department, description, status, applicants_count, best_match_score) VALUES
(1, 'Product Manager', 'Product', 'Own product discovery, roadmap, and delivery coordination.', 'Open', 42, 86),
(2, 'HR Analyst', 'HR', 'Analyze workforce data, payroll patterns, and HR operations.', 'Open', 28, 82);

-- 7. Training Courses
INSERT INTO training (course_title, trainer, audience, start_date, end_date, enrolled_count, status, ai_recommendation) VALUES
('HR Analytics Basics', 'TalentFlow Academy', 'HR Team', CURRENT_DATE(), DATE_ADD(CURRENT_DATE(), INTERVAL 14 DAY), 45, 'Active', 'Recommended for HR operations roles.'),
('Payroll Compliance', 'Finance Lead', 'Managers', DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY), DATE_ADD(CURRENT_DATE(), INTERVAL 21 DAY), 18, 'Active', 'Recommended for payroll exception handling.');

-- 8. Notifications
INSERT INTO notifications (title, message, category) VALUES
('Company meeting on Monday', 'All employees are invited to the monthly town hall at 10:00 AM.', 'Announcement'),
('HR policy updated', 'Remote work approval rules were updated. Review the new policy in the HR center.', 'Policy');
