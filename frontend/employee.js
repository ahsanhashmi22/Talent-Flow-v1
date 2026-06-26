document.addEventListener("DOMContentLoaded", () => {
  // --- SESSION CHECK ---
  const currentUserStr = localStorage.getItem("currentUser");
  if (!currentUserStr) {
    window.location.href = "login.html";
    return;
  }
  const currentUser = JSON.parse(currentUserStr);
  if (currentUser.role !== "employee") {
    window.location.href = currentUser.role === "admin" ? "admin-dashboard.html" : "login.html";
    return;
  }

  const employeeId = currentUser.id;

  // Set Profile Name and Info in headers
  const topbarHeader = document.querySelector(".topbar h1");
  if (topbarHeader) {
    topbarHeader.textContent = `Welcome back, ${currentUser.name}`;
  }

  // --- TAB NAVIGATION ---
  const links = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".page-section");

  function showSection(id) {
    sections.forEach((section) => section.classList.toggle("active", section.id === id));
    links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));

    // Load data specific to each tab
    if (id === "profile") {
      loadProfileData();
    } else if (id === "attendance") {
      loadAttendanceData();
    } else if (id === "leave") {
      loadLeaveData();
    } else if (id === "performance") {
      loadPerformanceData();
    } else if (id === "payroll") {
      loadPayrollData();
    } else if (id === "training") {
      loadTrainingData();
    } else if (id === "notifications") {
      loadNotificationsData();
    } else if (id === "settings") {
      loadSettingsData();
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

  const initialSection = window.location.hash.replace("#", "") || "profile";
  if (document.getElementById(initialSection)) {
    showSection(initialSection);
  } else {
    showSection("profile");
  }

  // --- CLOCK WORKER ---
  const clock = document.getElementById("clock");
  function updateClock() {
    if (!clock) return;
    clock.textContent = new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(new Date());
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  // --- TAB DATA LOADERS ---

  // 1. Profile and Personal Insights
  async function loadProfileData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/dashboard/employee/${employeeId}`);
      if (!response.ok) return;
      const data = await response.json();
      const emp = data.employee;

      // Update avatar initials
      const avatarDiv = document.querySelector(".profile-hero .avatar");
      if (avatarDiv && emp.name) {
        const initials = emp.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
        avatarDiv.textContent = initials;
      }

      // Update names
      const profileName = document.querySelector(".profile-hero h2");
      const profileMeta = document.querySelector(".profile-hero p");
      if (profileName) profileName.textContent = emp.name;
      if (profileMeta) profileMeta.textContent = `${emp.designation}, ${emp.department}`;

      // Update tags
      const profileTags = document.querySelectorAll(".profile-tags span");
      if (profileTags.length >= 3) {
        profileTags[0].textContent = `Employee ID ${emp.id}`;
        profileTags[1].textContent = emp.location;
        profileTags[2].textContent = emp.status;
      }

      // Fetch leave balances for KPI
      const leaveBalRes = await fetch(`http://127.0.0.1:8000/leave/balance/${employeeId}`);
      let annualBalance = 11;
      if (leaveBalRes.ok) {
        const leaveBal = await leaveBalRes.json();
        annualBalance = leaveBal.annual;
      }

      // Fetch courses count
      const trainingRes = await fetch("http://127.0.0.1:8000/training");
      let activeCourses = 2;
      if (trainingRes.ok) {
        const trData = await trainingRes.json();
        activeCourses = (trData.trainings || []).filter(c => c.status === "Active").length;
      }

      // Update KPI cards
      const kpis = document.querySelectorAll("#profile .kpi-grid strong");
      if (kpis.length >= 4) {
        kpis[0].textContent = `${data.attendance_rate}%`;
        kpis[1].textContent = annualBalance;
        kpis[2].textContent = data.performance_score || "N/A";
        kpis[3].textContent = activeCourses;
      }

      // Load AI personal insights
      const insightsList = document.querySelector("#profile .insight-list");
      if (insightsList && data.ai_insights) {
        insightsList.innerHTML = "";
        data.ai_insights.forEach((insight, idx) => {
          const item = document.createElement("div");
          const signalType = idx === 1 ? "medium" : "low";
          item.className = `insight-item ${signalType}`;
          item.innerHTML = `<span class="signal"></span><p>${insight}</p>`;
          insightsList.appendChild(item);
        });
      }
    } catch (e) {
      console.error(e);
    }
  }

  // 2. Attendance Check-In / Check-Out
  const checkInBtn = document.getElementById("checkInBtn");
  const checkOutBtn = document.getElementById("checkOutBtn");
  const attendanceStatus = document.getElementById("attendanceStatus");

  async function loadAttendanceData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/attendance?employee_id=${employeeId}`);
      if (!response.ok) return;
      const data = await response.json();
      const records = data.attendance || [];

      // Calculate attendance KPI snapshot
      const totalPresent = records.filter(r => r.status === "Present").length;
      const totalAbsent = records.filter(r => r.status === "Absent").length;
      const totalLeave = records.filter(r => r.status === "Leave").length;
      
      const rateSpans = document.querySelectorAll("#attendance .stacked-stats span strong");
      if (rateSpans.length >= 4) {
        rateSpans[0].textContent = `${totalPresent} days`;
        rateSpans[1].textContent = `${totalAbsent} days`;
        rateSpans[2].textContent = `${totalLeave} days`;
        const percentage = records.length ? Math.round((totalPresent / records.length) * 100) : 100;
        rateSpans[3].textContent = `${percentage}%`;
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (checkInBtn && attendanceStatus) {
    checkInBtn.addEventListener("click", async () => {
      const now = new Date();
      const payload = {
        employee_id: employeeId,
        date: now.toISOString().split("T")[0],
        status: "Present",
        check_in: clock ? clock.textContent : now.toLocaleTimeString(),
        work_mode: "Office",
        note: "Self Check-In"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          attendanceStatus.textContent = `Checked in at ${payload.check_in}. Have a focused day.`;
          loadAttendanceData();
        } else {
          attendanceStatus.textContent = "Check-in logging failed.";
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  if (checkOutBtn && attendanceStatus) {
    checkOutBtn.addEventListener("click", async () => {
      const now = new Date();
      const payload = {
        employee_id: employeeId,
        date: now.toISOString().split("T")[0],
        status: "Present",
        check_in: "09:05", // Mock matching standard shift
        check_out: clock ? clock.textContent : now.toLocaleTimeString(),
        work_mode: "Office",
        note: "Self Check-Out"
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          attendanceStatus.textContent = `Checked out at ${payload.check_out}. Attendance saved for HR review.`;
          loadAttendanceData();
        } else {
          attendanceStatus.textContent = "Check-out logging failed.";
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 3. Leave Applications
  const leaveForm = document.getElementById("leaveForm");
  const leaveSummary = document.getElementById("leaveSummary");

  async function loadLeaveData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/leave/balance/${employeeId}`);
      if (!response.ok) return;
      const bal = await response.json();

      // Retrieve requests count
      const reqRes = await fetch(`http://127.0.0.1:8000/leave?employee_id=${employeeId}`);
      let pendingCount = 0;
      let approvedCount = 5;
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        pendingCount = (reqData.leave_requests || []).filter(r => r.status === "Pending").length;
        approvedCount = (reqData.leave_requests || []).filter(r => r.status === "Approved").length;
      }

      if (leaveSummary) {
        leaveSummary.innerHTML = `
          <h3>Leave Balance</h3>
          <div class="stacked-stats">
            <span><strong>${bal.annual}</strong> Annual days</span>
            <span><strong>${bal.sick}</strong> Sick days</span>
            <span><strong>${pendingCount}</strong> Pending request(s)</span>
            <span><strong>${approvedCount}</strong> Approved leave(s)</span>
          </div>
        `;
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (leaveForm && leaveSummary) {
    leaveForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const payload = {
        employee_id: employeeId,
        leave_type: document.getElementById("leaveType").value,
        start_date: document.getElementById("leaveFrom").value,
        end_date: document.getElementById("leaveTo").value,
        reason: document.getElementById("leaveReason").value.trim()
      };

      try {
        const response = await fetch("http://127.0.0.1:8000/leave", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const result = await response.json();
          leaveForm.reset();
          loadLeaveData();

          leaveSummary.innerHTML = `
            <h3>Request Submitted</h3>
            <p>Your leave request from <strong>${payload.start_date}</strong> to <strong>${payload.end_date}</strong> has been sent to your manager.</p>
            <div class="insight-list">
              <div class="insight-item low"><span class="signal"></span><p>AI check: ${result.ai_check}</p></div>
              <div class="insight-item medium"><span class="signal"></span><p>Expected approval time: 1 business day.</p></div>
            </div>
          `;
        }
      } catch (error) {
        console.error(error);
      }
    });
  }

  // 4. Performance
  async function loadPerformanceData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/performance/${employeeId}`);
      if (!response.ok) return;
      const data = await response.json();
      const records = data.performance || [];

      if (records.length > 0) {
        // Sort latest performance record
        const latest = records[records.length - 1];
        const ratingMetric = document.querySelector("#performance .kpi-grid .kpi-card:nth-of-type(1) strong");
        const goalMetric = document.querySelector("#performance .kpi-grid .kpi-card:nth-of-type(2) strong");
        if (ratingMetric) ratingMetric.textContent = latest.score;
        if (goalMetric) goalMetric.textContent = `${latest.goals_achieved}%`;
      }
    } catch (e) {
      console.error(e);
    }
  }

  // 5. Payroll
  async function loadPayrollData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/payroll/${employeeId}`);
      if (!response.ok) return;
      const data = await response.json();
      const tbody = document.querySelector("#payroll table tbody");
      if (!tbody) return;
      tbody.innerHTML = "";

      const payrollList = data.payroll || [];
      if (payrollList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No payroll checks issued.</td></tr>`;
        return;
      }

      payrollList.forEach((pay) => {
        const tr = document.createElement("tr");
        let statusClass = "warning";
        if (pay.status === "Paid") statusClass = "success";

        tr.innerHTML = `
          <td>${pay.month}</td>
          <td>PKR ${pay.gross_salary.toLocaleString()}</td>
          <td>PKR ${pay.deductions.toLocaleString()}</td>
          <td>PKR ${pay.bonus.toLocaleString()}</td>
          <td>PKR ${pay.net_pay.toLocaleString()}</td>
          <td><span class="status-pill ${statusClass}">${pay.status}</span></td>
        `;
        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error(e);
    }
  }

  // 6. Training & learning paths
  async function loadTrainingData() {
    try {
      const response = await fetch("http://127.0.0.1:8000/training");
      if (!response.ok) return;
      const data = await response.json();
      const list = data.trainings || [];
      const courseGrid = document.querySelector("#training .course-grid");
      if (!courseGrid) return;
      courseGrid.innerHTML = "";

      list.forEach((course, idx) => {
        const card = document.createElement("article");
        card.className = "panel course-card";
        
        let label = "Active";
        let completionText = "64% complete";
        let progressVal = "64%";
        
        if (idx === 1) {
          label = "Recommended";
          completionText = course.ai_recommendation;
          progressVal = "20%";
        } else if (idx > 1) {
          label = "Completed";
          completionText = "Certificate earned.";
          progressVal = "100%";
        }

        card.innerHTML = `
          <span>${label}</span>
          <h3>${course.course_title}</h3>
          <p>${completionText}</p>
          <b style="--value: ${progressVal}"></b>
        `;
        courseGrid.appendChild(card);
      });
    } catch (e) {
      console.error(e);
    }
  }

  // 7. Announcements / Notifications
  async function loadNotificationsData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/notifications?employee_id=${employeeId}`);
      if (!response.ok) return;
      const data = await response.json();
      const list = data.notifications || [];
      const notifList = document.querySelector("#notifications .notification-list");
      if (!notifList) return;
      notifList.innerHTML = "";

      if (list.length === 0) {
        notifList.innerHTML = `<div><strong>All caught up!</strong><p>You have no notifications at this time.</p></div>`;
        return;
      }

      list.forEach((notif) => {
        const item = document.createElement("div");
        item.style.padding = "12px 0";
        item.style.borderBottom = "1px solid var(--line)";
        item.innerHTML = `<strong>${notif.title}</strong><p style="margin:4px 0 0;">${notif.message}</p>`;
        notifList.appendChild(item);
      });
    } catch (e) {
      console.error(e);
    }
  }

  // 8. AI Assistant Chat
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
            role: "employee",
            employee_id: employeeId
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

  // 9. Settings Security & Preferences
  const passwordForm = document.getElementById("passwordForm");
  const preferencesForm = document.getElementById("preferencesForm");

  async function loadSettingsData() {
    try {
      const response = await fetch(`http://127.0.0.1:8000/settings/${employeeId}`);
      if (!response.ok) return;
      const settings = await response.json();

      const prefNotifications = document.getElementById("prefNotifications");
      const prefVisibility = document.getElementById("prefVisibility");

      if (prefNotifications) prefNotifications.value = settings.notifications || "Email";
      if (prefVisibility) prefVisibility.value = settings.profile_visibility || "HR and manager only";
    } catch (e) {
      console.error("Load settings error:", e);
    }
  }

  if (preferencesForm) {
    preferencesForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        notifications: document.getElementById("prefNotifications").value,
        profile_visibility: document.getElementById("prefVisibility").value
      };

      try {
        const response = await fetch(`http://127.0.0.1:8000/settings/${employeeId}`, {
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
        const response = await fetch(`http://127.0.0.1:8000/settings/${employeeId}/password`, {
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
