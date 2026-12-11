(function () {
  var alertBox = document.getElementById("admin-alert");
  var tabs = document.querySelectorAll(".admin-tab");
  var sections = {
    users: document.getElementById("section-users"),
    guidelines: document.getElementById("section-guidelines"),
    laws: document.getElementById("section-laws"),
    reports: document.getElementById("section-reports")
  };

  var usersTableBody = document.getElementById("users-table-body");
  var usersTotalBadge = document.getElementById("users-total-badge");

  var userTextsModal = document.getElementById("user-texts-modal");
  var userTextsModalTitle = document.getElementById("user-texts-modal-title");
  var userTextsModalSubtitle = document.getElementById("user-texts-modal-subtitle");
  var userTextsModalBody = document.getElementById("user-texts-modal-body");
  var closeUserTextsModalBtn = document.getElementById("close-user-texts-modal");

  var guidelineForm = document.getElementById("guideline-form");
  var guidelineIdInput = document.getElementById("guideline-id");
  var guidelineFormTitle = document.getElementById("guideline-form-title");
  var guidelineTitleEnInput = document.getElementById("guideline-title-en");
  var guidelineTitleMyInput = document.getElementById("guideline-title-my");
  var guidelineCategoryInput = document.getElementById("guideline-category");
  var guidelineSeveritySelect = document.getElementById("guideline-severity");
  var guidelineDescEnInput = document.getElementById("guideline-desc-en");
  var guidelineDescMyInput = document.getElementById("guideline-desc-my");
  var guidelineCancelBtn = document.getElementById("guideline-cancel-btn");
  var guidelinesListEl = document.getElementById("guidelines-list");

  var lawForm = document.getElementById("law-form");
  var lawIdInput = document.getElementById("law-id");
  var lawFormTitle = document.getElementById("law-form-title");
  var lawCancelBtn = document.getElementById("law-cancel-btn");
  var lawsTableBody = document.getElementById("laws-table-body");

  var reportsTableBody = document.getElementById("reports-table-body");
  var reportsTotalBadge = document.getElementById("reports-total-badge");

  var cachedUsers = [];
  var cachedGuidelines = [];
  var cachedLaws = [];

  var CATEGORY_MAP = {
    "cyberbullying": "CyberBullying",
    "cyber bullying": "CyberBullying",
    "bullying": "CyberBullying",
    "threat": "CyberBullying",
    "harassment": "Harassment",
    "sexual harassment": "Harassment",
    "online harassment": "Harassment",
    "onlinescam": "OnlineScam",
    "online scam": "OnlineScam",
    "scam": "OnlineScam",
    "fraud": "OnlineScam",
    "phishing": "OnlineScam",
    "misinformation": "Misinformation",
    "disinformation": "Misinformation",
    "fake news": "Misinformation",
    "safety": "Safety",
    "safe": "Safety",
    "normal": "Safety"
  };

  function normalizeCategoryClient(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    var k = s.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
    return CATEGORY_MAP[k] || s;
  }

  function showAlert(message, isError) {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = "mt-4 px-4 py-3 rounded-lg text-sm font-medium " + (
      isError
        ? "bg-rose-950/70 border border-rose-700 text-rose-200"
        : "bg-emerald-950/70 border border-emerald-700 text-emerald-200"
    );
    alertBox.classList.remove("hidden");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setTextById(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(val);
  }

  async function loadOverview() {
    try {
      var res = await fetch("/api/admin/overview");
      var data = await res.json();
      if (!res.ok || !data.ok || !data.stats) return;

      var st = data.stats;
      setTextById("stat-total-users", st.total_users || 0);
      setTextById("stat-total-scans", st.total_scans || 0);
      setTextById("stat-threat-count", st.threat_detected || 0);
      setTextById("stat-pending-reports", st.pending_reports || 0);

      var breakdown = st.category_breakdown || {};
      ["CyberBullying", "Harassment", "OnlineScam", "Misinformation", "Safety"].forEach(function (cat) {
        setTextById("cat-count-" + cat, breakdown[cat] || 0);
      });
    } catch (err) {
      // ignore overview transient error
    }
  }

  function closeUserTextsModal() {
    if (userTextsModal) {
      userTextsModal.classList.add("hidden");
    }
  }

  if (closeUserTextsModalBtn) {
    closeUserTextsModalBtn.addEventListener("click", closeUserTextsModal);
  }
  if (userTextsModal) {
    userTextsModal.addEventListener("click", function (e) {
      if (e.target === userTextsModal) {
        closeUserTextsModal();
      }
    });
  }

  window.openUserTextsModal = function (userId) {
    var u = cachedUsers.find(function (item) { return Number(item.user_id) === Number(userId); });
    if (!u || !userTextsModal || !userTextsModalBody) return;

    var subs = u.submissions || [];
    userTextsModalTitle.textContent = "Scanned Texts — " + (u.full_name || ("User #" + u.user_id));
    userTextsModalSubtitle.textContent = (u.email || "") + " • " + subs.length + (subs.length === 1 ? " scan" : " scans");

    if (subs.length === 0) {
      userTextsModalBody.innerHTML = '<p class="text-slate-400 text-center py-6">No scanned text found for this user.</p>';
    } else {
      userTextsModalBody.innerHTML = subs.map(function (s, idx) {
        var blocks = "";
        if (s.raw_text) {
          blocks +=
            '<div class="mt-2">' +
              '<span class="text-xs font-semibold text-amber-300">Submitted Text:</span>' +
              '<p class="mt-1 p-2.5 rounded-lg bg-slate-900/90 text-slate-200 whitespace-pre-wrap break-words">' + escapeHtml(s.raw_text) + "</p>" +
            "</div>";
        }
        if (s.ocr_extracted_text) {
          blocks +=
            '<div class="mt-2">' +
              '<span class="text-xs font-semibold text-sky-300">OCR Extracted Text:</span>' +
              '<p class="mt-1 p-2.5 rounded-lg bg-slate-900/90 text-slate-200 whitespace-pre-wrap break-words">' + escapeHtml(s.ocr_extracted_text) + "</p>" +
            "</div>";
        }
        if (!blocks) {
          blocks = '<p class="mt-2 text-xs text-slate-500 italic">No text recorded for this scan.</p>';
        }

        var catBadge = s.predicted_category
          ? '<span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-xs">' + escapeHtml(normalizeCategoryClient(s.predicted_category)) + "</span>"
          : "";
        var timeVal = s.submitted_at || s.created_at || "";

        return (
          '<div class="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800">' +
            '<div class="flex items-center justify-between gap-2 text-xs text-slate-400">' +
              '<div class="flex items-center gap-2">' +
                '<span class="font-semibold text-slate-200">Scan #' + (subs.length - idx) + "</span>" +
                catBadge +
              "</div>" +
              "<span>" + escapeHtml(timeVal) + "</span>" +
            "</div>" +
            blocks +
          "</div>"
        );
      }).join("");
    }

    userTextsModal.classList.remove("hidden");
  };

  function switchTab(tabName) {
    tabs.forEach(function (btn) {
      var active = btn.getAttribute("data-tab") === tabName;
      btn.className = "admin-tab px-4 py-2 rounded-lg text-sm font-semibold transition " + (
        active
          ? "bg-amber-400 text-slate-950"
          : "bg-slate-900 text-slate-300 hover:bg-slate-800"
      );
    });

    Object.keys(sections).forEach(function (key) {
      if (sections[key]) {
        sections[key].classList.toggle("hidden", key !== tabName);
      }
    });

    loadOverview();
    if (tabName === "users") loadUsers();
    if (tabName === "guidelines") loadGuidelines();
    if (tabName === "laws") loadLaws();
    if (tabName === "reports") loadReports();
  }

  tabs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchTab(btn.getAttribute("data-tab"));
    });
  });

  // --- 1. USERS ---
  async function loadUsers() {
    if (!usersTableBody) return;
    try {
      var res = await fetch("/api/admin/users");
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to load users.", true);
        return;
      }
      var users = (data.users || []).filter(function (u) {
        return String(u.role || "").toLowerCase() !== "admin";
      });
      cachedUsers = users;

      if (usersTotalBadge) {
        usersTotalBadge.textContent = users.length + (users.length === 1 ? " user" : " users");
      }
      if (users.length === 0) {
        usersTableBody.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400">No users found.</td></tr>';
        return;
      }
      usersTableBody.innerHTML = users.map(function (u) {
        var subsCount = (u.submissions || []).length;
        var hasAnyText = (u.submissions || []).some(function (s) {
          return (s.raw_text && s.raw_text.trim()) || (s.ocr_extracted_text && s.ocr_extracted_text.trim());
        });

        var textCell = hasAnyText
          ? '<button type="button" onclick="openUserTextsModal(' + u.user_id + ')" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-400 hover:text-amber-300 transition">View All (' + subsCount + ")</button>"
          : '<span class="text-xs text-slate-500">-</span>';

        return (
          "<tr>" +
            '<td class="py-3 px-4 tabular-nums">' + escapeHtml(u.user_id) + "</td>" +
            '<td class="py-3 px-4 font-medium">' + escapeHtml(u.full_name) + "</td>" +
            '<td class="py-3 px-4 text-slate-300">' + escapeHtml(u.email) + "</td>" +
            '<td class="py-3 px-4 tabular-nums">' + escapeHtml(u.scan_count || 0) + "</td>" +
            '<td class="py-3 px-4">' + textCell + "</td>" +
            '<td class="py-3 px-4 text-slate-400 text-xs">' + escapeHtml(u.created_at || "") + "</td>" +
          "</tr>"
        );
      }).join("");
    } catch (err) {
      showAlert("Network error loading users.", true);
    }
  }

  // --- 2. GUIDELINES ---
  function resetGuidelineForm() {
    if (!guidelineForm) return;
    guidelineIdInput.value = "";
    guidelineFormTitle.textContent = "Add Guideline";
    guidelineCancelBtn.classList.add("hidden");
    guidelineForm.reset();
  }

  if (guidelineCancelBtn) {
    guidelineCancelBtn.addEventListener("click", resetGuidelineForm);
  }

  window.editGuidelineById = function (id) {
    var item = cachedGuidelines.find(function (g) { return Number(g.guideline_id) === Number(id); });
    if (!item) return;
    guidelineIdInput.value = item.guideline_id;
    guidelineFormTitle.textContent = "Edit Guideline #" + item.guideline_id;
    guidelineTitleEnInput.value = item.title_en || item.title || "";
    guidelineTitleMyInput.value = item.title_my || "";
    guidelineCategoryInput.value = normalizeCategoryClient(item.category || "");
    guidelineSeveritySelect.value = item.severity_level || "medium";
    guidelineDescEnInput.value = item.description_en || item.description || "";
    guidelineDescMyInput.value = item.description_my || "";
    guidelineCancelBtn.classList.remove("hidden");
  };

  window.deleteGuidelineById = async function (id) {
    try {
      var res = await fetch("/api/admin/guidelines/" + encodeURIComponent(id), { method: "DELETE" });
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to delete guideline.", true);
        return;
      }
      showAlert("Guideline deleted.", false);
      if (guidelineIdInput.value === String(id)) resetGuidelineForm();
      loadGuidelines();
      loadOverview();
    } catch (err) {
      showAlert("Network error deleting guideline.", true);
    }
  };

  async function loadGuidelines() {
    if (!guidelinesListEl) return;
    try {
      var res = await fetch("/api/admin/guidelines");
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to load guidelines.", true);
        return;
      }
      cachedGuidelines = data.guidelines || [];
      if (cachedGuidelines.length === 0) {
        guidelinesListEl.innerHTML = '<p class="py-6 px-4 text-center text-sm text-slate-400">No guidelines added yet.</p>';
        return;
      }
      guidelinesListEl.innerHTML = cachedGuidelines.map(function (g) {
        var titleEn = g.title_en || g.title || "";
        var titleMy = g.title_my || "";
        var descEn = g.description_en || g.description || "";
        var descMy = g.description_my || "";
        var catNorm = normalizeCategoryClient(g.category || "");

        var titleDisplay = titleEn && titleMy && titleEn !== titleMy
          ? escapeHtml(titleEn) + ' <span class="text-slate-400 font-normal">/ ' + escapeHtml(titleMy) + "</span>"
          : escapeHtml(titleEn || titleMy);

        var descHtml = "";
        if (descEn) {
          descHtml += '<p class="text-sm text-slate-200 whitespace-pre-line"><span class="text-xs font-semibold text-amber-300/90 mr-1">[EN]</span>' + escapeHtml(descEn) + "</p>";
        }
        if (descMy && descMy !== descEn) {
          descHtml += '<p class="text-sm text-slate-300 whitespace-pre-line mt-1"><span class="text-xs font-semibold text-sky-300/90 mr-1">[MY]</span>' + escapeHtml(descMy) + "</p>";
        }

        return (
          '<div class="p-4 flex items-start justify-between gap-4">' +
            '<div class="space-y-1.5 min-w-0">' +
              '<div class="flex flex-wrap items-center gap-2">' +
                '<span class="font-semibold text-sm text-slate-100">' + titleDisplay + "</span>" +
                '<span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-amber-300">' + escapeHtml(catNorm) + "</span>" +
                '<span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">' + escapeHtml(g.severity_level) + "</span>" +
              "</div>" +
              descHtml +
            "</div>" +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<button type="button" onclick="editGuidelineById(' + g.guideline_id + ')" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs">Edit</button>' +
              '<button type="button" onclick="deleteGuidelineById(' + g.guideline_id + ')" class="px-2.5 py-1 rounded bg-rose-950 hover:bg-rose-900 text-rose-200 text-xs">Delete</button>' +
            "</div>" +
          "</div>"
        );
      }).join("");
    } catch (err) {
      showAlert("Network error loading guidelines.", true);
    }
  }

  if (guidelineForm) {
    guidelineForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var editId = guidelineIdInput.value.trim();
      var payload = {
        title_en: guidelineTitleEnInput.value.trim(),
        title_my: guidelineTitleMyInput.value.trim(),
        category: normalizeCategoryClient(guidelineCategoryInput.value.trim()),
        severity_level: guidelineSeveritySelect.value,
        description_en: guidelineDescEnInput.value.trim(),
        description_my: guidelineDescMyInput.value.trim()
      };

      var url = editId ? ("/api/admin/guidelines/" + encodeURIComponent(editId)) : "/api/admin/guidelines";
      var method = editId ? "PUT" : "POST";

      try {
        var res = await fetch(url, {
          method: method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        if (!res.ok || !data.ok) {
          showAlert(data.message || data.error || "Failed to save guideline.", true);
          return;
        }
        showAlert(editId ? "Guideline updated." : "Guideline created.", false);
        resetGuidelineForm();
        loadGuidelines();
      } catch (err) {
        showAlert("Network error saving guideline.", true);
      }
    });
  }

  // --- 3. LAWS ---
  function resetLawForm() {
    if (!lawForm) return;
    if (lawIdInput) lawIdInput.value = "";
    if (lawFormTitle) lawFormTitle.textContent = "Add Law Section";
    if (lawCancelBtn) lawCancelBtn.classList.add("hidden");
    lawForm.reset();
  }

  if (lawCancelBtn) {
    lawCancelBtn.addEventListener("click", resetLawForm);
  }

  window.editLawById = function (id) {
    var item = cachedLaws.find(function (l) { return Number(l.id) === Number(id); });
    if (!item || !lawForm) return;

    if (lawIdInput) lawIdInput.value = item.id;
    if (lawFormTitle) lawFormTitle.textContent = "Edit Law Section #" + item.id;
    if (lawCancelBtn) lawCancelBtn.classList.remove("hidden");

    document.getElementById("law-section-number").value = item.section_number || "";
    document.getElementById("law-crime-category").value = normalizeCategoryClient(item.crime_category || "");
    document.getElementById("law-name-my").value = item.law_name_my || "";
    document.getElementById("law-name-en").value = item.law_name_en || "";
    document.getElementById("law-title-my").value = item.section_title_my || "";
    document.getElementById("law-title-en").value = item.section_title_en || "";
    document.getElementById("law-desc-my").value = item.description_my || "";
    document.getElementById("law-desc-en").value = item.description_en || "";
    document.getElementById("law-punishment-my").value = item.punishment_my || "";
    document.getElementById("law-punishment-en").value = item.punishment_en || "";
    document.getElementById("law-max-imp").value = item.max_imprisonment || "";
    document.getElementById("law-fine-info").value = item.fine_info || "";
    document.getElementById("law-source-ref").value = item.source_reference || "";

    lawForm.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  window.deleteLawById = async function (id) {
    try {
      var res = await fetch("/api/admin/laws/" + encodeURIComponent(id), { method: "DELETE" });
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to delete law.", true);
        return;
      }
      showAlert("Law section deleted.", false);
      if (lawIdInput && lawIdInput.value === String(id)) resetLawForm();
      loadLaws();
    } catch (err) {
      showAlert("Network error deleting law.", true);
    }
  };

  async function loadLaws() {
    if (!lawsTableBody) return;
    try {
      var res = await fetch("/api/admin/laws");
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to load laws.", true);
        return;
      }
      cachedLaws = data.laws || [];
      if (cachedLaws.length === 0) {
        lawsTableBody.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400">No law sections found.</td></tr>';
        return;
      }
      lawsTableBody.innerHTML = cachedLaws.map(function (l) {
        var title = l.section_title_en || l.section_title_my || l.law_name_en || l.law_name_my || "-";
        var catNorm = normalizeCategoryClient(l.crime_category || "-");
        return (
          "<tr>" +
            '<td class="py-3 px-4 tabular-nums">' + escapeHtml(l.id) + "</td>" +
            '<td class="py-3 px-4 font-semibold">' + escapeHtml(l.section_number) + "</td>" +
            '<td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-xs">' + escapeHtml(catNorm) + "</span></td>" +
            '<td class="py-3 px-4">' + escapeHtml(title) + "</td>" +
            '<td class="py-3 px-4 text-slate-400 text-xs">' + escapeHtml(l.source_reference || "-") + "</td>" +
            '<td class="py-3 px-4"><div class="flex items-center gap-2">' +
              '<button type="button" onclick="editLawById(' + l.id + ')" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs">Edit</button>' +
              '<button type="button" onclick="deleteLawById(' + l.id + ')" class="px-2.5 py-1 rounded bg-rose-950 hover:bg-rose-900 text-rose-200 text-xs">Delete</button>' +
            "</div></td>" +
          "</tr>"
        );
      }).join("");
    } catch (err) {
      showAlert("Network error loading laws.", true);
    }
  }

  if (lawForm) {
    lawForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var editId = lawIdInput ? lawIdInput.value.trim() : "";
      var payload = {
        section_number: document.getElementById("law-section-number").value.trim(),
        crime_category: normalizeCategoryClient(document.getElementById("law-crime-category").value.trim()),
        law_name_my: document.getElementById("law-name-my").value.trim(),
        law_name_en: document.getElementById("law-name-en").value.trim(),
        section_title_my: document.getElementById("law-title-my").value.trim(),
        section_title_en: document.getElementById("law-title-en").value.trim(),
        description_my: document.getElementById("law-desc-my").value.trim(),
        description_en: document.getElementById("law-desc-en").value.trim(),
        punishment_my: document.getElementById("law-punishment-my").value.trim(),
        punishment_en: document.getElementById("law-punishment-en").value.trim(),
        max_imprisonment: document.getElementById("law-max-imp").value.trim(),
        fine_info: document.getElementById("law-fine-info").value.trim(),
        source_reference: document.getElementById("law-source-ref").value.trim()
      };

      var url = editId ? ("/api/admin/laws/" + encodeURIComponent(editId)) : "/api/admin/laws";
      var method = editId ? "PUT" : "POST";

      try {
        var res = await fetch(url, {
          method: method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        if (!res.ok || !data.ok) {
          showAlert(data.message || data.error || "Failed to save law section.", true);
          return;
        }
        showAlert(editId ? "Law section updated." : "Law section saved.", false);
        resetLawForm();
        loadLaws();
      } catch (err) {
        showAlert("Network error saving law section.", true);
      }
    });
  }

  // --- 4. USER REPORTS ---
  window.updateReportStatus = async function (reportId, nextStatus) {
    try {
      var res = await fetch("/api/admin/reports/" + encodeURIComponent(reportId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to update report status.", true);
        return;
      }
      showAlert("Report #" + reportId + " marked as " + nextStatus + ".", false);
      loadReports();
      loadOverview();
    } catch (err) {
      showAlert("Network error updating report status.", true);
    }
  };

  async function loadReports() {
    if (!reportsTableBody) return;
    try {
      var res = await fetch("/api/admin/reports");
      var data = await res.json();
      if (!res.ok || !data.ok) {
        showAlert(data.message || data.error || "Failed to load reports.", true);
        return;
      }
      var reports = data.reports || [];
      if (reportsTotalBadge) {
        reportsTotalBadge.textContent = reports.length + (reports.length === 1 ? " report" : " reports");
      }
      if (reports.length === 0) {
        reportsTableBody.innerHTML = '<tr><td colspan="6" class="py-6 px-4 text-center text-slate-400">No user reports found.</td></tr>';
        return;
      }

      reportsTableBody.innerHTML = reports.map(function (r) {
        var reporter = r.reporter_name
          ? (escapeHtml(r.reporter_name) + ' <span class="text-xs text-slate-400">(' + escapeHtml(r.reporter_email || "") + ")</span>")
          : '<span class="text-slate-400">Anonymous</span>';
        var curStatus = r.status || "pending";

        return (
          "<tr>" +
            '<td class="py-3 px-4 tabular-nums">' + escapeHtml(r.report_id) + "</td>" +
            '<td class="py-3 px-4">' + reporter + "</td>" +
            '<td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300 text-xs">' + escapeHtml(normalizeCategoryClient(r.reported_category || "-")) + "</span></td>" +
            '<td class="py-3 px-4 text-slate-300 max-w-xs break-words">' + escapeHtml(r.notes || "-") + "</td>" +
            '<td class="py-3 px-4">' +
              '<select onchange="updateReportStatus(' + r.report_id + ', this.value)" class="rounded bg-slate-950 border border-slate-700 px-2 py-1 text-xs text-slate-100">' +
                '<option value="pending"' + (curStatus === "pending" ? " selected" : "") + ">pending</option>" +
                '<option value="reviewed"' + (curStatus === "reviewed" ? " selected" : "") + ">reviewed</option>" +
                '<option value="resolved"' + (curStatus === "resolved" ? " selected" : "") + ">resolved</option>" +
              "</select>" +
            "</td>" +
            '<td class="py-3 px-4 text-slate-400 text-xs">' + escapeHtml(r.created_at || "") + "</td>" +
          "</tr>"
        );
      }).join("");
    } catch (err) {
      showAlert("Network error loading reports.", true);
    }
  }

  switchTab("users");
})();