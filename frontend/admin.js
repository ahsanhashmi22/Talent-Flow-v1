document.addEventListener("DOMContentLoaded", () => {
  // --- SESSION CHECK ---
  const currentUserStr = localStorage.getItem("currentUser");
  if (!currentUserStr) {
    window.location.href = "login.html";
    return;
  }
  const currentUser = JSON.parse(currentUserStr);
  if (currentUser.role !== "admin") {
    window.location.href = currentUser.role === "employee" ? "employee-dashboard.html" : "login.html";
    return;
  }

  // Display user greeting in topbar
  const topbarEyebrow = document.querySelector(".topbar .eyebrow");
  if (topbarEyebrow) {
    topbarEyebrow.textContent = `Admin Command Center • Welcome, ${currentUser.name}`;
  }

  // --- TAB NAVIGATION ---
  const links = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".page-section");

  function showSection(id) {
    sections.forEach((section) => {
      section.classList.toggle("active", section.id === id);
    });
    links.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
    });

    // Load tab-specific data
    if (id === "dashboard") {
      loadDashboardMetrics();
    } else if (id === "employees") {
      loadEmployeesTable();
    } else if (id === "attendance") {
      loadAttendanceSummary();
    } else if (id === "payroll") {
      loadPayrollTable();
    } else if (id === "recruitment") {
      loadRecruitmentPipeline();
    } else if (id === "training") {
      loadTrainingsList();
    } else if (id === "analytics") {
      loadAnalyticsTab();
    } else if (id === "settings") {
      loadAdminSettings();
    }
  }

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const id = link.getAttribute("href").replace("#", "");
      showSection(id);
      history.replaceState(null, "", `#${id}`);
    });
  });

  // Load initial page section based on anchor or fallback to dashboard
  const initialSection = window.location.hash.replace("#", "") || "dashboard";
  if (document.getElementById(initialSection)) {
    showSection(initialSection);
  } else {
    showSection("dashboard");
  }

  // --- MODAL CONTROLS FOR ADD EMPLOYEE ---
  const addEmployeeModal = document.getElementById("addEmployeeModal");
  const addEmpBtnTop = document.getElementById("addEmpBtnTop");
  const addEmpBtnSec = document.getElementById("addEmpBtnSec");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const cancelModalBtn = document.getElementById("cancelModalBtn");
  const addEmployeeForm = document.getElementById("addEmployeeForm");

  function openAddModal() {
    if (addEmployeeModal) {
      addEmployeeModal.classList.add("active");
    }
  }

  function closeAddModal() {
    if (addEmployeeModal) {
      addEmployeeModal.classList.remove("active");
      if (addEmployeeForm) addEmployeeForm.reset();
    }
  }

  if (addEmpBtnTop) addEmpBtnTop.addEventListener("click", openAddModal);
  if (addEmpBtnSec) addEmpBtnSec.addEventListener("click", openAddModal);
  if (closeModalBtn) closeModalBtn.addEventListener("click", closeAddModal);
  if (cancelModalBtn) cancelModalBtn.addEventListener("click", closeAddModal);

  // Close modal when clicking outside contents
  window.addEventListener("click", (e) => {
    if (e.target === addEmployeeModal) {
      closeAddModal();
    }
  });

  // Form submission for adding new employee
  if (addEmployeeForm) {
    addEmployeeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        username: document.getElementById("newUsername").value.trim(),
        password: document.getElementById("newPassword").value.trim() || "123",
        role: document.getElementById("newRole").value,
        name: document.getElementById("newName").value.trim(),
        email: document.getElementById("newEmail").value.trim() || null,
        department: document.getElementById("newDepartment").value,
        designation: document.getElementById("newDesignation").value.trim() || "Employee",
        salary: parseFloat(document.getElementById("newSalary").value) || 0,
        phone: document.getElementById("newPhone").value.trim() || null,
        location: document.getElementById("newLocation").value.trim() || "Lahore Office"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/employees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Employee added successfully!");
          closeAddModal();
          // Reload if in active tab
          loadEmployeesTable();
          loadDashboardMetrics();
        } else {
          const errData = await response.json();
          alert("Failed to add employee: " + (errData.detail || "Unknown error"));
        }
      } catch (error) {
        console.error("Add employee error:", error);
        alert("Server error! Could not create employee.");
      }
    });
  }

  // --- TAB DATA LOADERS ---

  // 1. Executive Dashboard Load
  async function loadDashboardMetrics() {
    try {
      const response = await fetch("http://127.0.0.1:8000/dashboard/admin");
      if (!response.ok) return;
      const data = await response.json();

      const kpis = document.querySelectorAll("#dashboard .kpi-card strong");
      if (kpis.length >= 4) {
        kpis[0].textContent = data.total_employees;
        kpis[1].textContent = `${data.attendance_rate}%`;
        kpis[2].textContent = `${data.attrition_risk}%`;
        kpis[3].textContent = `PKR ${data.monthly_payroll.toLocaleString()}`;
      }
    } catch (e) {
      console.error("Dashboard metrics load error:", e);
    }
  }

  // 2. Employees Table Load, Search & Filter
  let allEmployees = [];
  const empSearchInput = document.querySelector("#employees .table-toolbar input[type='search']");
  const empDeptSelect = document.querySelector("#employees .table-toolbar select:nth-of-type(1)");
  const empStatusSelect = document.querySelector("#employees .table-toolbar select:nth-of-type(2)");

  async function loadEmployeesTable() {
    try {
      const response = await fetch("http://127.0.0.1:8000/employees");
      if (!response.ok) return;
      const data = await response.json();
      allEmployees = data.employees || [];
      renderEmployees(allEmployees);
    } catch (e) {
      console.error("Employees loading error:", e);
    }
  }

  function renderEmployees(list) {
    const tbody = document.querySelector("#employees table tbody");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No employees found.</td></tr>`;
      return;
    }

    list.forEach((emp) => {
      const tr = document.createElement("tr");

      let riskClass = "success";
      if (emp.ai_risk === "Medium") riskClass = "warning";
      if (emp.ai_risk === "High") riskClass = "danger";

      tr.innerHTML = `
        <td>${emp.id}</td>
        <td><strong>${emp.name}</strong><br><small style="color:var(--muted)">${emp.designation}</small></td>
        <td>${emp.department}</td>
        <td>PKR ${emp.salary.toLocaleString()}</td>
        <td>${emp.performance_score || "N/A"} / 5</td>
        <td><span class="status-pill ${riskClass}">${emp.ai_risk}</span></td>
        <td>
          <button class="text-button view-emp-btn" data-id="${emp.id}">View</button>
          <button class="text-button delete-emp-btn" data-id="${emp.id}" style="color:var(--danger)">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Add view details behavior
    document.querySelectorAll(".view-emp-btn").forEach(btn => {
      btn.addEventListener("click", () => showEmployeeDetails(btn.dataset.id));
    });

    // Add delete employee behavior
    document.querySelectorAll(".delete-emp-btn").forEach(btn => {
      btn.addEventListener("click", () => deleteEmployee(btn.dataset.id));
    });
  }

  function filterEmployees() {
    const searchVal = empSearchInput ? empSearchInput.value.toLowerCase() : "";
    const deptVal = empDeptSelect ? empDeptSelect.value : "All Departments";
    const statusVal = empStatusSelect ? empStatusSelect.value : "All Statuses";

    const filtered = allEmployees.filter(emp => {
      const matchSearch = emp.name.toLowerCase().includes(searchVal) ||
        emp.designation.toLowerCase().includes(searchVal) ||
        emp.username.toLowerCase().includes(searchVal);

      const matchDept = deptVal === "All Departments" || emp.department === deptVal;
      const matchStatus = statusVal === "All Statuses" || emp.status === statusVal;

      return matchSearch && matchDept && matchStatus;
    });

    renderEmployees(filtered);
  }

  if (empSearchInput) empSearchInput.addEventListener("input", filterEmployees);
  if (empDeptSelect) empDeptSelect.addEventListener("change", filterEmployees);
  if (empStatusSelect) empStatusSelect.addEventListener("change", filterEmployees);

  async function showEmployeeDetails(id) {
    try {
      const response = await fetch(`http://127.0.0.1:8000/employees/${id}`);
      if (response.ok) {
        const emp = await response.json();
        alert(`Employee details:\nName: ${emp.name}\nDesignation: ${emp.designation}\nPhone: ${emp.phone || "N/A"}\nOffice: ${emp.location}\nPerformance: ${emp.performance_score}/5\nStatus: ${emp.status}`);
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function deleteEmployee(id) {
    if (!confirm("Are you sure you want to delete this employee record?")) return;
    try {
      const response = await fetch(`http://127.0.0.1:8000/employees/${id}`, { method: "DELETE" });
      if (response.ok) {
        alert("Employee deleted successfully.");
        loadEmployeesTable();
        loadDashboardMetrics();
      }
    } catch (e) {
      console.error("Delete employee error:", e);
    }
  }

  // 3. Attendance & Leave
  const attendanceForm = document.getElementById("attendanceForm");
  async function loadAttendanceSummary() {
    try {
      const response = await fetch("http://127.0.0.1:8000/attendance/summary");
      if (!response.ok) return;
      const data = await response.json();

      // Get count of pending leave requests
      const leaveRes = await fetch("http://127.0.0.1:8000/leave");
      let pendingLeaves = 0;
      if (leaveRes.ok) {
        const leaveData = await leaveRes.json();
        pendingLeaves = (leaveData.leave_requests || []).filter(r => r.status === "Pending").length;
      }

      const summarySpans = document.querySelectorAll("#attendance .stacked-stats span strong");
      if (summarySpans.length >= 4) {
        summarySpans[0].textContent = data.present;
        summarySpans[1].textContent = data.absent;
        summarySpans[2].textContent = pendingLeaves;
        summarySpans[3].textContent = (data.absent > 0) ? "1 Alert" : "0 Alerts";
      }
    } catch (e) {
      console.error("Attendance summary load error:", e);
    }
  }

  if (attendanceForm) {
    attendanceForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        employee_id: parseInt(document.getElementById("attendanceEmpId").value),
        date: document.getElementById("attendanceDate").value,
        status: document.getElementById("attendanceStatus").value,
        work_mode: "Office"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Attendance logged successfully!");
          attendanceForm.reset();
          loadAttendanceSummary();
        } else {
          alert("Log failed. Make sure employee ID is correct.");
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 4. Payroll List
  async function loadPayrollTable() {
    try {
      const response = await fetch("http://127.0.0.1:8000/payroll");
      if (!response.ok) return;
      const data = await response.json();
      const tbody = document.querySelector("#payroll table tbody");
      if (!tbody) return;
      tbody.innerHTML = "";

      const payrollList = data.payroll || [];
      if (payrollList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No payroll records.</td></tr>`;
        return;
      }

      // Fetch employees to map names
      const empRes = await fetch("http://127.0.0.1:8000/employees");
      let empMap = {};
      if (empRes.ok) {
        const empData = await empRes.json();
        (empData.employees || []).forEach(e => { empMap[e.id] = e.name; });
      }

      payrollList.forEach((pay) => {
        const tr = document.createElement("tr");
        const employeeName = empMap[pay.employee_id] || `Employee ID ${pay.employee_id}`;

        let statusClass = "warning";
        if (pay.status === "Paid") statusClass = "success";

        let aiClass = "success";
        if (pay.ai_check !== "Clear") aiClass = "warning";

        tr.innerHTML = `
          <td>${pay.employee_id}</td>
          <td><strong>${employeeName}</strong></td>
          <td>PKR ${pay.gross_salary.toLocaleString()}</td>
          <td>PKR ${pay.deductions.toLocaleString()}</td>
          <td><span class="status-pill ${statusClass}">${pay.status}</span></td>
          <td><span class="status-pill ${aiClass}">${pay.ai_check}</span></td>
        `;
        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error(e);
    }
  }

  // 5. Performance Reviews
  const performanceForm = document.getElementById("performanceForm");
  if (performanceForm) {
    performanceForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        employee_id: parseInt(document.getElementById("performanceEmpId").value),
        score: parseFloat(document.getElementById("performanceScore").value),
        reviewer: currentUser.name,
        notes: document.getElementById("performanceNotes").value.trim()
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/performance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Performance review updated successfully!");
          performanceForm.reset();
        } else {
          alert("Failed to save review. Verify employee ID.");
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 6. Recruitment snapshot & Job posting
  const jobForm = document.getElementById("jobForm");
  async function loadRecruitmentPipeline() {
    try {
      const response = await fetch("http://127.0.0.1:8000/recruitment/jobs");
      if (!response.ok) return;
      const data = await response.json();
      const jobs = data.jobs || [];

      // Calculate snapshot values
      const openJobsCount = jobs.filter(j => j.status === "Open").length;
      let totalApplicants = 0;
      let maxScore = 0;
      jobs.forEach(j => {
        totalApplicants += (j.applicants_count || 0);
        if (j.best_match_score > maxScore) maxScore = j.best_match_score;
      });

      const snapshotSpans = document.querySelectorAll("#recruitment .stacked-stats span strong");
      if (snapshotSpans.length >= 4) {
        snapshotSpans[0].textContent = openJobsCount;
        snapshotSpans[1].textContent = totalApplicants;
        snapshotSpans[2].textContent = (openJobsCount * 3); // Simulated scheduled interviews
        snapshotSpans[3].textContent = maxScore > 0 ? `${maxScore}%` : "0%";
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (jobForm) {
    jobForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        title: document.getElementById("jobTitle").value.trim(),
        description: document.getElementById("jobDesc").value.trim(),
        department: "General"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/recruitment/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Job posting published successfully!");
          jobForm.reset();
          loadRecruitmentPipeline();
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 7. AI Resume Screen
  const resumeForm = document.getElementById("resumeForm");
  const resumeResult = document.getElementById("resumeResult");

  if (resumeForm && resumeResult) {
    resumeForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const role = document.getElementById("resumeRole").value || "Product Manager";
      const fileInput = document.getElementById("resumeFile");
      const file = fileInput.files[0];

      if (!file) {
        alert("Please select a resume file to upload.");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (e) => {
        const textContent = e.target.result;
        try {
          resumeResult.innerHTML = `<h3>Processing...</h3><p>AI engine is screening the candidate profile...</p>`;

          const response = await fetch("http://127.0.0.1:8000/ai/resume-screen", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              role_title: role,
              resume_text: textContent
            })
          });

          if (response.ok) {
            const result = await response.json();

            // Build visual representation
            resumeResult.innerHTML = `
              <h3>AI Result</h3>
              <div class="result-score" style="background: conic-gradient(var(--primary) 0 ${result.match_score}%, #e2e8f0 ${result.match_score}% 100%)">
                ${result.match_score}%
              </div>
              <p><strong>${file.name}</strong> matches <strong>${role}</strong> requirements.</p>
              <div class="insight-list compact">
                <div class="insight-item low">
                  <span class="signal"></span>
                  <p><strong>Strengths:</strong> ${result.strengths.join(", ")}</p>
                </div>
                <div class="insight-item medium">
                  <span class="signal"></span>
                  <p><strong>Identified Gaps:</strong> ${result.gaps.join(", ")}</p>
                </div>
                <div class="insight-item high">
                  <span class="signal"></span>
                  <p><strong>Interview Focus:</strong> ${result.interview_questions.join(" / ")}</p>
                </div>
              </div>
            `;
          } else {
            resumeResult.innerHTML = `<h3>Screening Failed</h3><p>Could not parse the profile metrics.</p>`;
          }
        } catch (error) {
          console.error(error);
          resumeResult.innerHTML = `<h3>Server Error</h3><p>Cannot connect to the screening engine.</p>`;
        }
      };
      reader.readAsText(file);
    });
  }

  // 8. Training & Learning Courses
  const trainingForm = document.getElementById("trainingForm");
  async function loadTrainingsList() {
    try {
      const response = await fetch("http://127.0.0.1:8000/training");
      if (!response.ok) return;
      const data = await response.json();
      const courses = data.trainings || [];

      // Update KPI panel
      let enrolledCount = 0;
      courses.forEach(c => enrolledCount += c.enrolled_count);
      const trainingKPIs = document.querySelectorAll("#training .stacked-stats span strong");
      if (trainingKPIs.length >= 4) {
        trainingKPIs[0].textContent = courses.filter(c => c.status === "Active").length;
        trainingKPIs[1].textContent = enrolledCount;
        trainingKPIs[2].textContent = "4.6 / 5";
        trainingKPIs[3].textContent = "5 Gaps";
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (trainingForm) {
    trainingForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        course_title: document.getElementById("trainingTitle").value.trim(),
        trainer: document.getElementById("trainingTrainer").value.trim(),
        audience: document.getElementById("trainingAudience").value,
        status: "Active"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/training", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Course scheduled successfully!");
          trainingForm.reset();
          loadTrainingsList();
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 9. Analytics charts
  async function loadAnalyticsTab() {
    try {
      const response = await fetch("http://127.0.0.1:8000/analytics/workforce");
      if (!response.ok) return;
      const data = await response.json();

      // Render Department Headcount bar charts dynamically
      const chartContainer = document.querySelector("#analytics .bar-chart");
      if (chartContainer) {
        chartContainer.innerHTML = "";
        const deptDistribution = data.by_department || {};

        // Find max count to normalize values
        let maxVal = 1;
        Object.values(deptDistribution).forEach(val => { if (val > maxVal) maxVal = val; });

        Object.entries(deptDistribution).forEach(([dept, count]) => {
          const percentage = Math.round((count / maxVal) * 100);
          const bar = document.createElement("span");
          bar.style.setProperty("--value", `${percentage}%`);
          bar.innerHTML = `<b>${dept} (${count} employees)</b>`;
          chartContainer.appendChild(bar);
        });
      }

      // Update analytics snapshot
      const snapshotSpans = document.querySelectorAll("#analytics .stacked-stats span strong");
      if (snapshotSpans.length >= 4) {
        snapshotSpans[0].textContent = "84%";
        snapshotSpans[1].textContent = "3.5 yrs";
        snapshotSpans[2].textContent = `${data.high_risk} profile(s)`;
        snapshotSpans[3].textContent = "94%";
      }
    } catch (e) {
      console.error(e);
    }
  }

  // 10. AI Assistant Chat
  const assistantForm = document.getElementById("assistantForm");
  const assistantInput = document.getElementById("assistantInput");
  const chatBox = document.getElementById("chatBox");

  function addMessage(text, type) {
    const message = document.createElement("div");
    message.className = `message ${type}`;
    message.textContent = text;
    chatBox.appendChild(message);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  if (assistantForm && assistantInput && chatBox) {
    assistantForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const question = assistantInput.value.trim();

      if (!question) return;

      addMessage(question, "user");
      assistantInput.value = "";

      try {
        const response = await fetch("http://127.0.0.1:8000/ai/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: question,
            role: "admin"
          })
        });

        if (response.ok) {
          const data = await response.json();
          addMessage(data.answer, "assistant");
        } else {
          addMessage("Sorry, I could not query the assistant rules engine.", "assistant");
        }
      } catch (error) {
        addMessage("Assistant connection error.", "assistant");
      }
    });
  }

  // 11. Settings Preferences and Security (Password)
  const passwordForm = document.getElementById("passwordForm");
  const preferencesForm = document.getElementById("preferencesForm");

  async function loadAdminSettings() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/settings/${currentUser.id}`);
      if (!response.ok) return;
      const settings = await response.json();

      const prefNotifications = document.getElementById("prefNotifications");
      const prefAiAccess = document.getElementById("prefAiAccess");

      if (prefNotifications) prefNotifications.value = settings.notifications || "Email";
      if (prefAiAccess) prefAiAccess.value = settings.ai_data_access || "HR analytics only";
    } catch (e) {
      console.error("Load admin settings error:", e);
    }
  }

  if (preferencesForm) {
    preferencesForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        notifications: document.getElementById("prefNotifications").value,
        ai_data_access: document.getElementById("prefAiAccess").value
      };

      try {
        const response = await fetch(`http://127.0.0.1:8000/settings/${currentUser.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Preferences saved successfully!");
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  if (passwordForm) {
    passwordForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newPassword = document.getElementById("newPasswordInput").value;

      try {
        const response = await fetch(`http://127.0.0.1:8000/settings/${currentUser.id}/password`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ new_password: newPassword })
        });

        if (response.ok) {
          alert("Password updated successfully!");
          passwordForm.reset();
        } else {
          alert("Failed to update password.");
        }
      } catch (error) {
        console.error(error);
      }
    });
  }
});
