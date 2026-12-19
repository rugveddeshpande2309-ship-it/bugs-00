/**
 * js/portal.js
 * MIT AOE Student Portal UI, Navigation Maze, Complex Timetable, PDF Export,
 * Popup Professor, 5.4% Popup 404s, & Nested "Are You Really Sure?" Traps
 * --------------------------------------------------------------------------
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});

  let devModeEnabled = false;

  const VIEW_META = {
    "error-404": { label: "Error 404", title: "Error 404 (Page Not Found)" },
    "intermediate-home": { label: "Transit Lobby", title: "Campus Transit Hub (Pre-Home)" },
    home: { label: "Home", title: "Home Overview" },
    timetable: { label: "Timetable", title: "Personalized Exam Timetable" },
    notices: { label: "Notices", title: "Notice Investigation" },
    "hall-ticket": { label: "Hall Ticket", title: "Hall Ticket Desk" }
  };

  // Reverse-routed 4-tab mapping (Exit #4 -> Home, #3 -> Timetable, #2 -> Notices, #1 -> Hall Ticket)
  const MAZE_TABS_CONFIG = [
    { exitNum: 4, target: "home", clue: "Dept. Alpha" },
    { exitNum: 3, target: "timetable", clue: "Dept. Beta" },
    { exitNum: 2, target: "notices", clue: "Dept. Gamma" },
    { exitNum: 1, target: "hall-ticket", clue: "Dept. Omega" }
  ];

  // Notice Investigation: 2 items per page, swapped arrows, misleading file labels & Hall Ticket clues
  const NOTICES_DATA = [
    {
      code: "CIRCULAR #101",
      fileLabel: "📎 Canteen_Samosa_Pricing_2019.xlsx",
      text: "Clue 1: Shiny glowing buttons are purely decorative labels. Plain underlined text holds real routes."
    },
    {
      code: "FILE #104",
      fileLabel: "📎 Old_Bus_Route_Deprecated.csv",
      text: "Clue 2: Reverse Navigation labels tell you which page you are LEAVING, not entering (Exit #1 = Desk)."
    },
    {
      code: "CIRCULAR #108",
      fileLabel: "📎 Hostel_WiFi_Complaints_v9.txt",
      text: "Clue 3: Hall tickets require phone cipher verification. Keep moving left on swapped arrows to reach Page 3."
    },
    {
      code: "NOTICE #112",
      fileLabel: "📎 Parking_Fine_Appeals_2022.pdf",
      text: "Clue 4: Students at 74.9% attendance must also pass Prof. Deshmukh's Exit Interview when leaving tabs."
    },
    {
      code: "FILE #115",
      fileLabel: "📎 Blank_Lab_Manual_Template.docx",
      text: "Clue 5: Personalized Timetable errors date back to 2019—audit yours before attempting PDF download."
    },
    {
      code: "ARCHIVE #119 • REAL HALL TICKET ROUTE",
      fileLabel: "📎 DO_NOT_OPEN_Cafeteria_Receipt.tmp",
      text: "Investigation complete! Actual Hall Ticket Desk link unlocked below:",
      hasHallTicketLink: true
    }
  ];

  const ERROR_404_CHANCE = 0.054; // 5.4% popup 404 probability
  const THEME_STORAGE_KEY = "mitaoe_portal_theme_v1";

  let currentView = "home";
  let viewHistory = ["home"];
  let currentNoticePage = 1;
  const NOTICES_PER_PAGE = 2;
  const TOTAL_NOTICE_PAGES = Math.ceil(NOTICES_DATA.length / NOTICES_PER_PAGE);
  let themeSwitchArmed = false;

  // Popup 404 & Professor intercept state
  let pending404Retry = null;
  let pendingProfessorNav = null;
  const professorVisitedExits = new Set();

  // Runaway buttons
  let downloadBtnEl = null;
  let dodgeCount = 0;
  const MAX_DODGES = 2;

  let timetableBtnEl = null;
  let timetableDodgeCount = 0;

  // Hall Ticket loading trap state
  let hallTicketAttempt = 0;
  let isGenerating = false;

  // Timetable state (unique per signed-in user)
  let currentTimetableData = null;
  let timetableAuditPassed = false;

  // Modal & cipher state
  let infoModalEl = null;
  let hallTicketModalEl = null;
  let professorModalEl = null;
  let popup404ModalEl = null;
  let phoneCipherMap = null;

  /**
   * -------------------------------------------------------------------------
   * Pure-JS Valid PDF 1.4 Generator (Zero external libs, works offline!)
   * Saves genuine .pdf files on PC and mobile devices.
   * -------------------------------------------------------------------------
   */
  function sanitizePdfAscii(str) {
    return String(str || "")
      .replace(/[^\x20-\x7E]/g, "-")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  function buildPdfBlob(title, lines) {
    const safeTitle = sanitizePdfAscii(title);
    const streamOps = [
      "BT",
      "/F1 15 Tf",
      "45 755 Td",
      `(${safeTitle}) Tj`,
      "/F1 10 Tf",
      "0 -22 Td"
    ];

    lines.forEach((line) => {
      const safe = sanitizePdfAscii(line);
      streamOps.push(`(${safe}) Tj`);
      streamOps.push("0 -16 Td");
    });
    streamOps.push("ET");

    const streamContent = streamOps.join("\n");
    const objs = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
      "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objs.forEach((obj) => {
      offsets.push(pdf.length);
      pdf += obj;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objs.length; i += 1) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i += 1) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return new Blob([bytes], { type: "application/pdf" });
  }

  function downloadPdfFile(filename, title, lines) {
    const blob = buildPdfBlob(title, lines);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /**
   * -------------------------------------------------------------------------
   * Per-User Deterministic Complex Timetable Generator
   * -------------------------------------------------------------------------
   */
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function generateTimetableForUser(user) {
    const seedInput = user ? `${user.prn || ""}|${user.name || ""}` : "GUEST|0000";
    let seed = hashString(seedInput);
    function nextRand(max) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % max;
    }

    const courses = [
      { code: "CS601", name: "Compiler Design" },
      { code: "CS602", name: "Distributed Systems" },
      { code: "CS603", name: "Machine Learning (Morning)" },
      { code: "CS604L", name: "Cloud Computing Lab" },
      { code: "CS605E", name: "Quantum Cryptography Elective" }
    ];

    const slotPrefixes = ["SL-Omega", "B2*", "ALT-Odd", "Zeta-9", "R-Prime"];
    const baseDates = ["24 Dec", "26 Dec", "28 Dec", "30 Dec", "02 Jan", "04 Jan"];
    const shifts = [
      "08:17 - 11:17 IST (Gate 08:09)",
      "13:43 - 16:43 IST (Shift-IIb)",
      "09:11 - 12:11 IST (Cohort-B)",
      "10:29 - 13:29 IST (Buffer +4m)"
    ];
    const blocks = ["Block D-408B", "Block C-204A", "Annex Lab-3", "Basement Pod-7", "Block A-112X"];

    const rows = courses.map((course, idx) => {
      const slot = `${slotPrefixes[(idx + nextRand(5)) % slotPrefixes.length]}-${10 + nextRand(89)}`;
      const dateStr = `${baseDates[(idx + nextRand(2)) % baseDates.length]} 2026`;
      const shiftStr = shifts[nextRand(shifts.length)];
      const roomPrimary = blocks[nextRand(blocks.length)];
      const roomAlt = blocks[(blocks.indexOf(roomPrimary) + 1) % blocks.length];
      const cond =
        idx === 2
          ? `${roomPrimary} (OR ${roomAlt} if PRN digit sum is even; overlaps Slot-0)`
          : `${roomPrimary} (Swap to ${roomAlt} on odd Roll Mod 3)`;

      return {
        slot,
        dateStr,
        shiftStr,
        courseCode: course.code,
        courseName: course.name,
        cohort: `Batch-${String.fromCharCode(65 + nextRand(6))}${1 + nextRand(4)}`,
        roomCondition: cond,
        roomPrimary
      };
    });

    // Inject intentional legacy scheduling conflict (two courses share same date/shift note)
    rows[3].dateStr = rows[1].dateStr;
    rows[3].shiftStr = rows[1].shiftStr;

    const correctCourse = `${rows[1].courseCode} & ${rows[3].courseCode} (${rows[1].dateStr})`;
    const options = [
      correctCourse,
      `${rows[0].courseCode} & ${rows[2].courseCode} (25 Dec)`,
      `${rows[2].courseCode} & ${rows[4].courseCode} (01 Jan)`,
      "No conflict exists; ERP schedules are infallible"
    ];

    // Shuffle options deterministically per user
    const shuffledOptions = options.slice();
    for (let i = shuffledOptions.length - 1; i > 0; i -= 1) {
      const j = nextRand(i + 1);
      [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
    }

    return {
      userLabel: user ? `${user.name} (PRN: ${user.prn})` : "Guest Student",
      cohortSeed: `MATRIX-${(seed % 9000) + 1000}`,
      rows,
      auditQuestion: "Audit Question: Which two exams in your personalized matrix above collide on the EXACT same date & shift?",
      auditOptions: shuffledOptions,
      correctAnswer: correctCourse
    };
  }

  function refreshPersonalizedTimetable() {
    const user = MITAOE.AuthGate && MITAOE.AuthGate.getCurrentUser();
    currentTimetableData = generateTimetableForUser(user);
    timetableAuditPassed = false;

    const badgeEl = document.getElementById("timetable-student-badge");
    const tbodyEl = document.getElementById("personalized-timetable-body");
    const footEl = document.getElementById("timetable-footnotes");
    const qEl = document.getElementById("timetable-audit-question");
    const optsEl = document.getElementById("timetable-audit-options");
    const fbEl = document.getElementById("timetable-audit-feedback");

    if (badgeEl) {
      badgeEl.textContent = `Personalized Matrix for ${currentTimetableData.userLabel} • Seed: ${currentTimetableData.cohortSeed}`;
    }

    if (tbodyEl) {
      tbodyEl.innerHTML = "";
      currentTimetableData.rows.forEach((r) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><code>${r.slot}</code></td>
          <td><strong>${r.dateStr}</strong><br><small style="color:#64748b;">${r.shiftStr}</small></td>
          <td><code>${r.courseCode}</code> ${r.courseName}<br><small style="color:#64748b;">${r.cohort}</small></td>
          <td>${r.roomCondition}</td>
        `;
        tbodyEl.appendChild(tr);
      });
    }

    if (footEl) {
      footEl.innerHTML = `
        <span><strong>Rule α:</strong> All reporting times include a mandatory -8 minute biometric buffer before listed IST start.</span>
        <span><strong>Rule β:</strong> Alternate rooms apply automatically whenever campus Wi-Fi drops below 2 bars.</span>
        <span><strong>Rule γ:</strong> Complete the Scheduling Audit below before attempting PDF export.</span>
      `;
    }

    if (qEl) qEl.textContent = currentTimetableData.auditQuestion;
    if (fbEl) {
      fbEl.className = "audit-feedback hidden";
      fbEl.textContent = "";
    }

    if (optsEl) {
      optsEl.innerHTML = "";
      currentTimetableData.auditOptions.forEach((optText) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "audit-opt-btn";
        btn.textContent = optText;
        btn.addEventListener("click", () => {
          fbEl.classList.remove("hidden", "is-correct", "is-wrong");
          if (optText === currentTimetableData.correctAnswer) {
            timetableAuditPassed = true;
            fbEl.classList.add("is-correct");
            fbEl.textContent =
              "Congratulations! You have discovered a scheduling error that the administration has ignored since 2019.";
            MITAOE.RoastEngine.trigger("timetableCorrect", { variant: "success" });
          } else {
            fbEl.classList.add("is-wrong");
            fbEl.textContent = "Your timetable has more confidence than accuracy.";
            MITAOE.RoastEngine.trigger("timetableWrong", { variant: "error" });
          }
        });
        optsEl.appendChild(btn);
      });
    }
  }

  /**
   * -------------------------------------------------------------------------
   * Nested "Are You Really Sure?" Confirmation Trap
   * -------------------------------------------------------------------------
   */
  function openNestedSureTrap({ itemName, onConfirmed }) {
    const steps = [
      {
        title: `Download ${itemName}?`,
        subtitle: "Confirmation Step 1 of 3",
        body: `Are you sure you want to download your <strong>${itemName}</strong> as a PDF right now?`,
        yesLabel: "Yes, I'm Sure"
      },
      {
        title: `Wait—Are You REALLY Sure?`,
        subtitle: "Confirmation Step 2 of 3",
        body: `Think carefully. Once you download <strong>${itemName}</strong>, the Exam Cell knows you checked it.`,
        yesLabel: "Yes, I'm Really Sure"
      },
      {
        title: `Final Check: Really, Really Sure?`,
        subtitle: "Confirmation Step 3 of 3",
        body: `Last chance to back out before generating the official PDF file for <strong>${itemName}</strong>.`,
        yesLabel: "Confirm & Save PDF"
      }
    ];

    function showStep(idx) {
      const s = steps[idx];
      openInfoPopup({
        title: s.title,
        subtitle: s.subtitle,
        bodyHtml: `<p style="margin:0; font-size:14px;">${s.body}</p>`,
        footerHtml: `
          <button id="sure-cancel-btn" class="btn btn-outline btn-sm" type="button">Cancel</button>
          <button id="sure-next-btn" class="btn btn-primary btn-sm" type="button">${s.yesLabel}</button>
        `
      });

      const cancelBtn = document.getElementById("sure-cancel-btn");
      const nextBtn = document.getElementById("sure-next-btn");

      if (cancelBtn) {
        cancelBtn.addEventListener("click", () => {
          infoModalEl.classList.add("hidden");
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (idx < steps.length - 1) {
            MITAOE.RoastEngine.trigger("sureTrap");
            showStep(idx + 1);
          } else {
            infoModalEl.classList.add("hidden");
            onConfirmed();
          }
        });
      }
    }

    showStep(0);
  }

  /**
   * -------------------------------------------------------------------------
   * Encrypted Phone Cipher
   * -------------------------------------------------------------------------
   */
  function createDigitCipher() {
    const source = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
    let shuffled = source.slice();
    let valid = false;

    while (!valid) {
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      valid = source.every((d, idx) => shuffled[idx] !== d);
    }

    const map = {};
    source.forEach((d, idx) => {
      map[d] = shuffled[idx];
    });
    return map;
  }

  function renderPhoneHints() {
    if (!phoneCipherMap) return;
    const hint1 = document.getElementById("ht-phone-hint-1");
    const hint2 = document.getElementById("ht-phone-hint-2");

    const outOfZero = Number(phoneCipherMap["0"]);
    const zeroParity = outOfZero % 2 === 0 ? "even" : "odd";
    const zeroHalf = outOfZero >= 5 ? "5 or higher" : "less than 5";

    const keyForNine = Object.keys(phoneCipherMap).find((k) => phoneCipherMap[k] === "9");
    const nineKeyParity = Number(keyForNine) % 2 === 0 ? "even" : "odd";
    const nineKeyHalf = Number(keyForNine) >= 5 ? "5–9" : "0–4";

    if (hint1) {
      hint1.textContent = `Hint 1: No digit maps to itself. Pressing '0' outputs an ${zeroParity} digit (${zeroHalf}).`;
    }
    if (hint2) {
      hint2.textContent = `Hint 2: The digit '9' is hidden on an ${nineKeyParity} key in range ${nineKeyHalf}. Backspace works!`;
    }
  }

  /**
   * -------------------------------------------------------------------------
   * Popup 404 (5.4% Chance) & The Popup Professor
   * -------------------------------------------------------------------------
   */
  function maybeTriggerPopup404(retryPayload) {
    if (devModeEnabled || !popup404ModalEl) return false;
    if (Math.random() >= ERROR_404_CHANCE) return false;

    pending404Retry = retryPayload;
    const reasons = [
      "HTTP 404: The requested portal route wandered off for canteen samosas.",
      "HTTP 404: Legacy ERP Node #4 blinked while resolving your click.",
      "HTTP 404: Route temporarily missing—just like 0.1% of your attendance."
    ];
    const reasonEl = document.getElementById("p404-reason");
    if (reasonEl) {
      reasonEl.textContent = reasons[Math.floor(Math.random() * reasons.length)];
    }

    // Wire dual decoy X buttons on 404 popup
    const x1 = document.getElementById("p404-x-first");
    const x2 = document.getElementById("p404-x-second");
    const firstIsReal = Math.random() < 0.5;
    x1.onclick = () => {
      if (firstIsReal) popup404ModalEl.classList.add("hidden");
      else MITAOE.RoastEngine.trigger("decoyClose", { variant: "error" });
    };
    x2.onclick = () => {
      if (!firstIsReal) popup404ModalEl.classList.add("hidden");
      else MITAOE.RoastEngine.trigger("decoyClose", { variant: "error" });
    };

    popup404ModalEl.classList.remove("hidden");
    MITAOE.RoastEngine.trigger("error404Roast", { variant: "error", updateBanner: true });
    return true;
  }

  function setupPopup404() {
    popup404ModalEl = document.getElementById("popup-404-modal");
    const retryBtn = document.getElementById("btn-p404-retry");
    const lobbyBtn = document.getElementById("btn-p404-lobby");

    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        popup404ModalEl.classList.add("hidden");
        const retry = pending404Retry;
        pending404Retry = null;
        if (retry && retry.type === "view") {
          navigateTo(retry.target, { force: true, bypass404: true, bypassProfessor: true });
        } else if (retry && retry.type === "fn" && typeof retry.fn === "function") {
          retry.fn(true);
        }
      });
    }

    if (lobbyBtn) {
      lobbyBtn.addEventListener("click", () => {
        popup404ModalEl.classList.add("hidden");
        pending404Retry = null;
        navigateTo("intermediate-home", { force: true, bypass404: true, bypassProfessor: true });
      });
    }
  }

  function setupPopupProfessor() {
    professorModalEl = document.getElementById("professor-popup-modal");
    const responseBox = document.getElementById("prof-response-box");
    const continueBtn = document.getElementById("prof-continue-btn");

    const sarcasticReplies = [
      "Prof. Deshmukh: '74.9%? Even your laptop battery is mocking your eligibility. Noted.'",
      "Prof. Deshmukh: 'Samosa thermodynamics is NOT an approved minor project, beta.'",
      "Prof. Deshmukh: 'Mentally present? Great, I'll mark you mentally eligible for the exam too.'"
    ];

    document.querySelectorAll(".prof-excuse-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.excuseIdx) || 0;
        responseBox.textContent = sarcasticReplies[idx] || sarcasticReplies[0];
        responseBox.classList.remove("hidden");
      });
    });

    if (continueBtn) {
      continueBtn.addEventListener("click", () => {
        professorModalEl.classList.add("hidden");
        responseBox.classList.add("hidden");
        const nextNav = pendingProfessorNav;
        pendingProfessorNav = null;
        if (nextNav) {
          navigateTo(nextNav.target, {
            ...nextNav.options,
            bypassProfessor: true
          });
        }
      });
    }
  }

  /**
   * -------------------------------------------------------------------------
   * Navigation Maze: Reverse Navigation, Back Trap, & Home Sweet Confusion
   * -------------------------------------------------------------------------
   */
  function navigateTo(viewId, options = {}) {
    if (!VIEW_META[viewId]) return;

    if (viewId === currentView && !options.force) {
      MITAOE.RoastEngine.trigger("mazeWrongWay");
      return;
    }

    // The Popup Professor intercepts tab exits once per section (unless bypassed)
    if (
      !devModeEnabled &&
      !options.bypassProfessor &&
      currentView !== "error-404" &&
      currentView !== "intermediate-home" &&
      !professorVisitedExits.has(currentView)
    ) {
      professorVisitedExits.add(currentView);
      pendingProfessorNav = { target: viewId, options };
      const respBox = document.getElementById("prof-response-box");
      if (respBox) respBox.classList.add("hidden");
      if (professorModalEl) professorModalEl.classList.remove("hidden");
      MITAOE.RoastEngine.trigger("professorRoast");
      return;
    }

    // 5.4% Popup 404 chance on navigation
    if (!options.bypass404 && maybeTriggerPopup404({ type: "view", target: viewId })) {
      return;
    }

    if (options.recordHistory !== false && currentView !== viewId && currentView !== "error-404") {
      viewHistory.push(currentView);
    }

    currentView = viewId;

    Object.keys(VIEW_META).forEach((key) => {
      const el = document.getElementById(`view-${key}`);
      if (el) el.classList.toggle("hidden", key !== viewId);
    });

    document.querySelectorAll(".sidebar-nav .nav-item[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewId);
    });

    const pillEl = document.getElementById("active-section-pill");
    const crumbEl = document.getElementById("maze-breadcrumb");
    if (pillEl) pillEl.textContent = `Section: ${VIEW_META[viewId].label}`;
    if (crumbEl) crumbEl.textContent = `Current Location: ${VIEW_META[viewId].title}`;

    renderMazeTabs();
    if (viewId === "notices") renderNoticesPage();
    if (viewId === "timetable" && !currentTimetableData) refreshPersonalizedTimetable();
  }

  function renderMazeTabs() {
    const container = document.getElementById("maze-tabs");
    if (!container) return;

    const leavingName = VIEW_META[currentView].label;
    container.innerHTML = "";

    MAZE_TABS_CONFIG.forEach((cfg) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "maze-tab-btn";
      if (cfg.target === currentView) {
        btn.classList.add("is-current");
      }

      const exitSpan = document.createElement("span");
      exitSpan.className = "maze-tab-exit";
      exitSpan.textContent = `Exit #${cfg.exitNum} (${cfg.clue})`;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = `Leaving ${leavingName}`;

      btn.appendChild(exitSpan);
      btn.appendChild(labelSpan);

      btn.addEventListener("click", () => {
        navigateTo(cfg.target);
      });

      container.appendChild(btn);
    });
  }

  function renderNoticesPage() {
    const listEl = document.getElementById("paginated-notices-list");
    const indicatorEl = document.getElementById("notices-page-indicator");
    if (!listEl) return;

    const start = (currentNoticePage - 1) * NOTICES_PER_PAGE;
    const slice = NOTICES_DATA.slice(start, start + NOTICES_PER_PAGE);

    listEl.innerHTML = "";
    slice.forEach((item) => {
      const li = document.createElement("li");
      li.className = "notice-item";

      const dateDiv = document.createElement("div");
      dateDiv.className = "notice-date";
      dateDiv.textContent = item.code;

      const textDiv = document.createElement("div");
      textDiv.className = "notice-text";
      textDiv.textContent = item.text;

      li.appendChild(dateDiv);
      li.appendChild(textDiv);

      if (item.fileLabel) {
        const fileTag = document.createElement("div");
        fileTag.className = "notice-file-tag";
        fileTag.textContent = item.fileLabel;
        li.appendChild(fileTag);
      }

      if (item.hasHallTicketLink) {
        const linkWrap = document.createElement("div");
        linkWrap.style.marginTop = "8px";
        const realLink = document.createElement("button");
        realLink.type = "button";
        realLink.className = "plain-real-link";
        realLink.textContent = "Open Hall Ticket Verification Desk ->";
        realLink.addEventListener("click", () => navigateTo("hall-ticket"));
        linkWrap.appendChild(realLink);
        li.appendChild(linkWrap);
      }

      listEl.appendChild(li);
    });

    if (indicatorEl) {
      indicatorEl.textContent = `Page ${currentNoticePage} of ${TOTAL_NOTICE_PAGES}`;
    }
  }

  function setupNavigationMaze() {
    renderMazeTabs();
    renderNoticesPage();
    refreshPersonalizedTimetable();

    document.querySelectorAll(".shiny-fake-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        MITAOE.RoastEngine.trigger("fakeBadge");
      });
    });

    document.querySelectorAll(".plain-real-link[data-goto-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.dataset.gotoView);
      });
    });

    // Home Sweet Confusion: goes to intermediate Campus Transit Hub before actual Home
    const awkwardHomeBtn = document.getElementById("btn-awkward-home");
    if (awkwardHomeBtn) {
      awkwardHomeBtn.addEventListener("click", () => {
        if (currentView === "intermediate-home") {
          MITAOE.RoastEngine.trigger("intermediateHome");
          return;
        }
        navigateTo("intermediate-home", { bypassProfessor: true });
        MITAOE.RoastEngine.trigger("intermediateHome", { updateBanner: true });
      });
    }

    const proceedActualHomeBtn = document.getElementById("btn-proceed-actual-home");
    if (proceedActualHomeBtn) {
      proceedActualHomeBtn.addEventListener("click", () => {
        navigateTo("home", { bypassProfessor: true });
      });
    }

    // Back Button Trap: jumps to an unexpected previously visited section
    const awkwardBackBtn = document.getElementById("btn-awkward-back");
    if (awkwardBackBtn) {
      awkwardBackBtn.addEventListener("click", () => {
        const distinctVisited = Array.from(new Set(viewHistory)).filter(
          (v) => v !== currentView && v !== "intermediate-home" && v !== "error-404"
        );
        const immediatePrev = viewHistory[viewHistory.length - 1];
        const unexpectedPool = distinctVisited.filter((v) => v !== immediatePrev);

        let trapTarget = null;
        if (unexpectedPool.length > 0) {
          trapTarget = unexpectedPool[Math.floor(Math.random() * unexpectedPool.length)];
        } else if (distinctVisited.length > 0) {
          trapTarget = distinctVisited[0];
        } else {
          trapTarget = currentView === "timetable" ? "notices" : "timetable";
        }

        navigateTo(trapTarget, { bypassProfessor: true });
        MITAOE.RoastEngine.trigger("backTrap", { updateBanner: true });
      });
    }

    // Swapped pagination arrows in Notices
    const leftArrow = document.getElementById("notices-left-arrow");
    const rightArrow = document.getElementById("notices-right-arrow");
    let swappedRoastCount = 0;

    if (leftArrow) {
      leftArrow.addEventListener("click", () => {
        if (currentNoticePage < TOTAL_NOTICE_PAGES) {
          currentNoticePage += 1;
          renderNoticesPage();
        } else {
          MITAOE.RoastEngine.trigger("swappedArrow");
        }
      });
    }

    if (rightArrow) {
      rightArrow.addEventListener("click", () => {
        if (currentNoticePage > 1) {
          currentNoticePage -= 1;
          renderNoticesPage();
        } else {
          swappedRoastCount += 1;
          if (swappedRoastCount >= 1) {
            MITAOE.RoastEngine.trigger("swappedArrow");
          }
        }
      });
    }

    const resetBtn = document.getElementById("btn-reset-portal");
    if (resetBtn) {
      resetBtn.addEventListener("click", resetPortal);
    }
  }

  function resetPortal() {
    viewHistory = ["home"];
    currentNoticePage = 1;
    themeSwitchArmed = false;
    pending404Retry = null;
    pendingProfessorNav = null;
    professorVisitedExits.clear();
    dodgeCount = 0;
    timetableDodgeCount = 0;
    hallTicketAttempt = 0;
    isGenerating = false;

    resetRunawayPosition();
    if (timetableBtnEl) timetableBtnEl.style.transform = "translate(0px, 0px)";
    closeHallTicketModal();
    if (infoModalEl) infoModalEl.classList.add("hidden");
    if (professorModalEl) professorModalEl.classList.add("hidden");
    if (popup404ModalEl) popup404ModalEl.classList.add("hidden");

    const statusVal = document.getElementById("hall-ticket-status-val");
    if (statusVal) statusVal.textContent = "Pending";

    const formEl = document.getElementById("hall-ticket-form");
    if (formEl) formEl.reset();

    const phoneInput = document.getElementById("ht-phone-input");
    const phoneCount = document.getElementById("ht-phone-count");
    if (phoneInput) phoneInput.value = "";
    if (phoneCount) phoneCount.textContent = "0 / 10 digits";

    const user = MITAOE.AuthGate && MITAOE.AuthGate.getCurrentUser();
    if (user) {
      const htPrn = document.getElementById("ht-prn");
      const htName = document.getElementById("ht-name");
      if (htPrn) htPrn.value = user.prn || "";
      if (htName) htName.value = user.name || "";
    }

    const trapEl = document.getElementById("ht-loading-trap");
    const previewEl = document.getElementById("ht-result-preview");
    const printBtn = document.getElementById("ht-print-btn");
    const generateBtn = document.getElementById("ht-generate-btn");
    if (trapEl) trapEl.classList.add("hidden");
    if (previewEl) previewEl.classList.add("hidden");
    if (printBtn) printBtn.classList.add("hidden");
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.textContent = "Generate Hall Ticket";
    }

    phoneCipherMap = createDigitCipher();
    renderPhoneHints();
    refreshPersonalizedTimetable();

    navigateTo("home", { force: true, bypass404: true, bypassProfessor: true, recordHistory: false });
    if (MITAOE.SessionTimer) MITAOE.SessionTimer.reset();
    MITAOE.RoastEngine.trigger("portalReset", { variant: "success", updateBanner: true });
  }

  /**
   * -------------------------------------------------------------------------
   * Runaway Buttons, Hard-to-Download Timetable PDF, & Hall Ticket PDF
   * -------------------------------------------------------------------------
   */
  function setupRunawayButtons() {
    downloadBtnEl = document.getElementById("btn-download-hall-ticket");
    if (downloadBtnEl) {
      const dodgeOffsets = [
        { x: 145, y: -38 },
        { x: -24, y: 52 }
      ];

      downloadBtnEl.addEventListener("mouseenter", () => {
        MITAOE.RoastEngine.trigger("hoverHallTicket", {
          throttleMs: 3200,
          updateBanner: true
        });
        if (devModeEnabled || dodgeCount >= MAX_DODGES) return;
        const offset = dodgeOffsets[dodgeCount] || { x: 80, y: 36 };
        dodgeCount += 1;
        const dx = window.innerWidth < 640 ? Math.min(offset.x, 40) : offset.x;
        downloadBtnEl.style.transform = `translate(${dx}px, ${offset.y}px)`;
      });

      downloadBtnEl.addEventListener("click", () => {
        resetRunawayPosition();
        openHallTicketModal();
      });
    }

    const confirmPopupBtn = document.getElementById("btn-confirm-download-popup");
    if (confirmPopupBtn) {
      confirmPopupBtn.addEventListener("click", () => openHallTicketPdfConfirmation(false));
    }

    // Hard-to-download Personalized Timetable PDF button
    timetableBtnEl = document.getElementById("btn-download-timetable");
    if (timetableBtnEl) {
      const ttOffsets = [
        { x: 120, y: -34 },
        { x: -20, y: 42 }
      ];

      timetableBtnEl.addEventListener("mouseenter", () => {
        if (devModeEnabled || timetableDodgeCount >= MAX_DODGES) return;
        const off = ttOffsets[timetableDodgeCount] || { x: 60, y: 30 };
        timetableDodgeCount += 1;
        const dx = window.innerWidth < 640 ? Math.min(off.x, 36) : off.x;
        timetableBtnEl.style.transform = `translate(${dx}px, ${off.y}px)`;
      });

      timetableBtnEl.addEventListener("click", () => {
        timetableBtnEl.style.transform = "translate(0px, 0px)";
        if (!timetableAuditPassed && !devModeEnabled) {
          MITAOE.RoastEngine.showToast(
            "🕵️ Solve the Timetable Scheduling Audit above first before downloading your PDF!",
            "error",
            "Timetable Locked"
          );
          return;
        }
        openTimetablePdfConfirmation();
      });
    }
  }

  function resetRunawayPosition() {
    if (downloadBtnEl) {
      downloadBtnEl.style.transform = "translate(0px, 0px)";
    }
  }

  function openTimetablePdfConfirmation() {
    const user = (MITAOE.AuthGate && MITAOE.AuthGate.getCurrentUser()) || {
      name: "Student",
      prn: "202401040042"
    };
    const tt = currentTimetableData || generateTimetableForUser(user);

    openNestedSureTrap({
      itemName: "Personalized Exam Timetable (PDF)",
      onConfirmed: () => {
        const lines = [
          `Student Name : ${user.name}`,
          `PRN          : ${user.prn}`,
          `Matrix Seed  : ${tt.cohortSeed}`,
          "--------------------------------------------------------------------",
          ...tt.rows.map(
            (r) =>
              `${r.slot} | ${r.dateStr} | ${r.shiftStr} | ${r.courseCode} ${r.courseName} | ${r.roomPrimary}`
          ),
          "--------------------------------------------------------------------",
          "Note: Legacy scheduling conflict detected since 2019."
        ];
        const safePrn = String(user.prn || "student").replace(/[^a-zA-Z0-9_-]/g, "");
        downloadPdfFile(
          `MIT_AOE_Timetable_${safePrn}.pdf`,
          "MIT AOE - PERSONALIZED END-SEMESTER TIMETABLE",
          lines
        );
        MITAOE.RoastEngine.showToast(
          "📄 Personalized Timetable PDF saved! Good luck deciphering those reporting times.",
          "success",
          "PDF Saved"
        );
      }
    });
  }

  function openHallTicketPdfConfirmation(bypass404 = false) {
    if (!bypass404 && maybeTriggerPopup404({ type: "fn", fn: openHallTicketPdfConfirmation })) return;

    const user = (MITAOE.AuthGate && MITAOE.AuthGate.getCurrentUser()) || {
      name: "Student",
      prn: "202401040042"
    };

    const typedName = (document.getElementById("ht-name") && document.getElementById("ht-name").value.trim()) || user.name;
    const typedPrn = (document.getElementById("ht-prn") && document.getElementById("ht-prn").value.trim()) || user.prn;
    const typedPhone = (document.getElementById("ht-phone-input") && document.getElementById("ht-phone-input").value.trim()) || "Verified via Portal";
    const typedDob = (document.getElementById("ht-dob") && document.getElementById("ht-dob").value.trim()) || "On Record";

    openNestedSureTrap({
      itemName: "Hall Ticket / Admit Card (PDF)",
      onConfirmed: () => {
        const statusVal = document.getElementById("hall-ticket-status-val");
        if (statusVal) statusVal.textContent = "Downloaded (PDF)";

        const lines = [
          `Student Name : ${typedName}`,
          `PRN          : ${typedPrn}`,
          `Phone        : ${typedPhone}`,
          `DOB          : ${typedDob}`,
          "Department   : B.Tech Computer Engineering - Sem VI",
          "Attendance   : 74.9% (Provisionally Condoned)",
          "Exam Center  : Block D, Lab 402",
          "Status       : OFFICIALLY CONFIRMED VIA PORTAL MAZE"
        ];
        const safePrn = String(typedPrn || "student").replace(/[^a-zA-Z0-9_-]/g, "");
        downloadPdfFile(
          `MIT_AOE_Hall_Ticket_${safePrn}.pdf`,
          "MIT ACADEMY OF ENGINEERING - EXAMINATION ADMIT CARD",
          lines
        );

        MITAOE.RoastEngine.showToast(
          "🎟️ Hall Ticket PDF saved to your device! Don't lose it before Gate 2.",
          "success",
          "Admit Card PDF Saved"
        );
      }
    });
  }

  /**
   * -------------------------------------------------------------------------
   * Hall Ticket Form Modal, Encrypted Phone Cipher, & 99% Loading Trap
   * -------------------------------------------------------------------------
   */
  function setupHallTicketModal() {
    hallTicketModalEl = document.getElementById("hall-ticket-modal");
    const formEl = document.getElementById("hall-ticket-form");
    const phoneInput = document.getElementById("ht-phone-input");
    const phoneClearBtn = document.getElementById("ht-phone-clear-btn");
    const phoneCountEl = document.getElementById("ht-phone-count");
    const printBtn = document.getElementById("ht-print-btn");

    phoneCipherMap = createDigitCipher();
    renderPhoneHints();

    function updatePhoneCount() {
      if (phoneCountEl) {
        phoneCountEl.textContent = `${phoneInput.value.length} / 10 digits`;
      }
    }

    hallTicketModalEl.querySelectorAll(".modal-close-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.closeRole === "fake") {
          MITAOE.RoastEngine.trigger("decoyClose", { variant: "error" });
        } else {
          closeHallTicketModal();
        }
      });
    });

    let cipherRoastShown = false;
    function appendCipheredDigit(rawDigit) {
      if (phoneInput.value.length >= 10) return;
      const mappedDigit = devModeEnabled ? rawDigit : phoneCipherMap[rawDigit];
      phoneInput.value += mappedDigit;
      updatePhoneCount();

      if (!cipherRoastShown) {
        cipherRoastShown = true;
        MITAOE.RoastEngine.trigger("phoneCipher");
      }
    }

    phoneInput.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"].includes(e.key)) {
        return;
      }

      e.preventDefault();
      if (/^[0-9]$/.test(e.key)) {
        appendCipheredDigit(e.key);
      }
    });

    phoneInput.addEventListener("beforeinput", (e) => {
      if (e.inputType === "insertText" && e.data && /^[0-9]+$/.test(e.data)) {
        e.preventDefault();
        for (const ch of e.data) {
          appendCipheredDigit(ch);
        }
      }
    });

    phoneInput.addEventListener("input", () => {
      phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 10);
      updatePhoneCount();
    });

    phoneInput.addEventListener("paste", (e) => {
      e.preventDefault();
      MITAOE.RoastEngine.showToast(
        "🚫 Copy-paste blocked! Solve the keyboard puzzle like an honors student.",
        "error",
        "Anti-Keylogger"
      );
    });

    if (phoneClearBtn) {
      phoneClearBtn.addEventListener("click", () => {
        phoneInput.value = "";
        updatePhoneCount();
        phoneInput.focus();
      });
    }

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      if (isGenerating) return;
      handleHallTicketSubmit();
    });

    printBtn.addEventListener("click", () => {
      openHallTicketPdfConfirmation(true);
    });
  }

  function openHallTicketModal() {
    if (!hallTicketModalEl) return;
    hallTicketModalEl.classList.remove("hidden");
  }

  function closeHallTicketModal() {
    if (!hallTicketModalEl) return;
    hallTicketModalEl.classList.add("hidden");
  }

  function handleHallTicketSubmit() {
    const prn = document.getElementById("ht-prn").value.trim();
    const name = document.getElementById("ht-name").value.trim();
    const phone = document.getElementById("ht-phone-input").value.trim();
    const dob = document.getElementById("ht-dob").value.trim();

    if (!prn || !name || !dob) {
      MITAOE.RoastEngine.showToast(
        "📝 Fill PRN, Full Name, and DOB first—skipping fields only works in optional viva questions.",
        "error",
        "Missing Details"
      );
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      MITAOE.RoastEngine.showToast(
        "📱 Need all 10 digits typed via the scrambled keyboard cipher first!",
        "error",
        "Invalid Phone"
      );
      return;
    }

    run99PercentLoadingTrap({ prn, name, phone, dob });
  }

  function run99PercentLoadingTrap(studentData) {
    isGenerating = true;
    hallTicketAttempt += 1;

    const trapEl = document.getElementById("ht-loading-trap");
    const labelEl = document.getElementById("ht-loading-label");
    const pctEl = document.getElementById("ht-loading-pct");
    const barEl = document.getElementById("ht-progress-bar");
    const errorEl = document.getElementById("ht-loading-error");
    const previewEl = document.getElementById("ht-result-preview");
    const generateBtn = document.getElementById("ht-generate-btn");
    const printBtn = document.getElementById("ht-print-btn");

    trapEl.classList.remove("hidden");
    errorEl.classList.add("hidden");
    previewEl.classList.add("hidden");
    printBtn.classList.add("hidden");
    generateBtn.disabled = true;

    barEl.style.transition = "none";
    barEl.style.width = "0%";
    pctEl.textContent = "0%";
    labelEl.textContent = "Querying Exam Cell mainframe...";

    requestAnimationFrame(() => {
      barEl.style.transition = "width 1s cubic-bezier(0.16, 1, 0.3, 1)";
      barEl.style.width = "98%";
      pctEl.textContent = "98%";
    });

    setTimeout(() => {
      barEl.style.transition = "width 0.25s linear";
      barEl.style.width = "99%";
      pctEl.textContent = "99%";
      labelEl.textContent = "Verifying 74.9% attendance mercy petition...";

      if (hallTicketAttempt === 1) {
        setTimeout(() => {
          errorEl.textContent = "Error 503: Server blinked. Please try again.";
          errorEl.classList.remove("hidden");
          labelEl.textContent = "Generation interrupted at 99%.";
          MITAOE.RoastEngine.trigger("loadingTrap", { variant: "error" });
          generateBtn.disabled = false;
          generateBtn.textContent = "Retry Hall Ticket Generation";
          isGenerating = false;
        }, 5000);
      } else {
        setTimeout(() => {
          barEl.style.width = "100%";
          pctEl.textContent = "100%";
          labelEl.textContent = "Hall Ticket generated successfully.";

          document.getElementById("out-name").textContent = studentData.name;
          document.getElementById("out-prn").textContent = studentData.prn;
          document.getElementById("out-phone").textContent = studentData.phone;
          document.getElementById("out-dob").textContent = studentData.dob;

          previewEl.classList.remove("hidden");
          printBtn.classList.remove("hidden");
          printBtn.textContent = "Save Admit Card as PDF";
          document.getElementById("hall-ticket-status-val").textContent = "Issued";

          MITAOE.RoastEngine.showToast(
            "🎓 Admit card verified! Click Save Admit Card as PDF to download.",
            "success",
            "Admit Card Ready"
          );

          generateBtn.disabled = false;
          generateBtn.textContent = "Re-generate Hall Ticket";
          isGenerating = false;
        }, 900);
      }
    }, 1050);
  }

  /**
   * -------------------------------------------------------------------------
   * Info Popups with Decoy Dual (X) Close Buttons
   * -------------------------------------------------------------------------
   */
  function setupInfoPopupModal() {
    infoModalEl = document.getElementById("info-popup-modal");
  }

  function openInfoPopup({ title, subtitle, bodyHtml, footerHtml }) {
    if (!infoModalEl) return;

    document.getElementById("info-modal-title").textContent = title;
    document.getElementById("info-modal-subtitle").textContent = subtitle || "";
    document.getElementById("info-modal-body").innerHTML = bodyHtml;
    document.getElementById("info-modal-footer").innerHTML =
      footerHtml || `<span style="font-size:12px; color:#64748b;">Tip: Only one X button actually closes this popup.</span>`;

    const firstX = document.getElementById("info-x-first");
    const secondX = document.getElementById("info-x-second");
    const firstIsReal = Math.random() < 0.5;

    firstX.onclick = () => {
      if (firstIsReal) infoModalEl.classList.add("hidden");
      else MITAOE.RoastEngine.trigger("decoyClose", { variant: "error" });
    };

    secondX.onclick = () => {
      if (!firstIsReal) infoModalEl.classList.add("hidden");
      else MITAOE.RoastEngine.trigger("decoyClose", { variant: "error" });
    };

    infoModalEl.classList.remove("hidden");
  }

  function openCheckAttendancePopup(bypass404 = false) {
    if (!bypass404 && maybeTriggerPopup404({ type: "fn", fn: openCheckAttendancePopup })) return;
    MITAOE.RoastEngine.trigger("checkAttendance", { updateBanner: true });
    openInfoPopup({
      title: "Detailed Attendance Ledger",
      subtitle: "Academic Year 2026-27 • Semester VI",
      bodyHtml: `
        <p style="margin-top:0; font-size:14px;">
          Current Cumulative Attendance: <strong style="color:#d97706;">74.9% (149 / 199 lectures)</strong>
        </p>
        <p style="font-size:13px; color:#475569;">
          You are short by <strong>0.1%</strong> (approximately 0.2 lectures). Under MIT AOE guidelines,
          0.2 lectures cannot be attended physically, so your file has been forwarded to the
          <em>Committee of Dramatic Sighs</em>.
        </p>
        <div style="padding:10px 12px; background:#fffbeb; border:1px solid #fcd34d; border-radius:6px; font-size:12.5px; color:#78350f;">
          Pro Tip: Attending tomorrow's 8:30 AM Machine Learning class raises your attendance to 75.02%.
        </div>
      `
    });
  }

  function openApplyLeavePopup(bypass404 = false) {
    if (!bypass404 && maybeTriggerPopup404({ type: "fn", fn: openApplyLeavePopup })) return;
    openInfoPopup({
      title: "Student Leave Application",
      subtitle: "Medical & Academic Condonation Desk",
      bodyHtml: `
        <div class="form-field" style="margin-bottom:12px;">
          <label for="leave-reason-select">Select Reason for Absence</label>
          <select id="leave-reason-select" style="padding:8px 10px; border:1px solid #cbd5e1; border-radius:6px;">
            <option>8:30 AM alarm failed morally</option>
            <option>Sudden allergy to Compiler Design</option>
            <option>Official Hackathon (actually slept)</option>
            <option>Valid Medical Certificate (handwriting illegible)</option>
          </select>
        </div>
        <button id="submit-leave-btn" class="btn btn-primary" type="button">Submit to Class Teacher</button>
        <p id="leave-status-msg" style="margin:10px 0 0; font-size:12.5px; color:#475569;"></p>
      `
    });

    const submitBtn = document.getElementById("submit-leave-btn");
    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        const msgEl = document.getElementById("leave-status-msg");
        msgEl.textContent = "Status: Rejected automatically in 0.04ms. Nice try though.";
        msgEl.style.color = "#dc2626";
        MITAOE.RoastEngine.showToast(
          "📄 Leave form auto-shredded before reaching the faculty inbox.",
          "error",
          "Leave Desk"
        );
      });
    }
  }

  function openPayFeesPopup(bypass404 = false) {
    if (!bypass404 && maybeTriggerPopup404({ type: "fn", fn: openPayFeesPopup })) return;
    openInfoPopup({
      title: "Semester & Backlog Fee Ledger",
      subtitle: "Accounts Section • Online Challan",
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr><th>Fee Head</th><th>Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr><td>Semester VI Tuition Fee</td><td>&#8377;0</td><td><span class="pill pill-ok">Paid</span></td></tr>
            <tr><td>Backlog Exam Fee</td><td>&#8377;0 (For Now)</td><td><span class="pill pill-warn">Pending Results</span></td></tr>
            <tr><td>ERP Server Trauma Tax</td><td>&#8377;0</td><td><span class="pill pill-ok">Waived</span></td></tr>
          </tbody>
        </table>
        <p style="margin:12px 0 0; font-size:12.5px; color:#475569;">
          No payment due today. Keep ₹1,500 ready just in case End-Sem surprises you.
        </p>
      `
    });
  }

  function openCircularPopup(bypass404 = false) {
    if (!bypass404 && maybeTriggerPopup404({ type: "fn", fn: openCircularPopup })) return;
    openInfoPopup({
      title: "Official Circular #404",
      subtitle: "Office of the Controller of Examinations",
      bodyHtml: `
        <p style="margin-top:0; font-size:13.5px;">
          All students are hereby informed that navigation tabs describe the section you are
          <strong>leaving</strong> in reverse order (Exit 4 &rarr; Home &hellip; Exit 1 &rarr; Hall Ticket),
          Notice arrows are swapped, and Prof. Deshmukh monitors tab exits.
        </p>
        <p style="font-size:13px; color:#475569;">
          Any student caught using the correct <code>X</code> button on the first try will be suspected of
          inspecting the DOM.
        </p>
      `
    });
  }

  /**
   * -------------------------------------------------------------------------
   * Dark / Bright Mode Toggle (With Theme Switch Ragebait)
   * -------------------------------------------------------------------------
   */
  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

    const iconEl = document.getElementById("theme-toggle-icon");
    const labelEl = document.getElementById("theme-toggle-label");
    if (iconEl) iconEl.textContent = isDark ? "☀️" : "🌙";
    if (labelEl) labelEl.textContent = isDark ? "Bright Mode" : "Dark Mode";

    try {
      global.localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    } catch (_) {
      // Ignore storage failures
    }
  }

  function setupThemeToggle() {
    let savedTheme = "light";
    try {
      savedTheme = global.localStorage.getItem(THEME_STORAGE_KEY) || "light";
    } catch (_) {
      savedTheme = "light";
    }
    applyTheme(savedTheme);

    const toggleBtn = document.getElementById("btn-theme-toggle");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const currentlyDark = document.documentElement.getAttribute("data-theme") === "dark";

      if (!themeSwitchArmed && !devModeEnabled) {
        themeSwitchArmed = true;
        MITAOE.RoastEngine.trigger("themeToggleRoast", { updateBanner: true });
        return;
      }

      themeSwitchArmed = false;
      applyTheme(currentlyDark ? "light" : "dark");
      MITAOE.RoastEngine.trigger("themeToggleRoast");
    });
  }

  /**
   * -------------------------------------------------------------------------
   * Bind Quick Actions & Sidebar Navigation
   * -------------------------------------------------------------------------
   */
  function bindActions() {
    document.getElementById("btn-check-attendance").addEventListener("click", () => openCheckAttendancePopup(false));
    document.getElementById("btn-apply-leave").addEventListener("click", () => openApplyLeavePopup(false));
    document.getElementById("btn-pay-fees").addEventListener("click", () => openPayFeesPopup(false));
    document.getElementById("quick-notice-btn").addEventListener("click", () => openCircularPopup(false));

    const menuBtn = document.getElementById("mobile-menu-btn");
    const sidebarEl = document.getElementById("portal-sidebar");
    menuBtn.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        sidebarEl.classList.toggle("sidebar-open");
      } else {
        sidebarEl.classList.toggle("sidebar-collapsed");
      }
    });

    document.querySelectorAll(".sidebar-nav .nav-item").forEach((item) => {
      item.addEventListener("click", () => {
        sidebarEl.classList.remove("sidebar-open");
        const view = item.dataset.view;
        const action = item.dataset.action;
        if (view) navigateTo(view);
        else if (action === "check-attendance") openCheckAttendancePopup(false);
        else if (action === "apply-leave") openApplyLeavePopup(false);
        else if (action === "pay-fees") openPayFeesPopup(false);
        else if (action === "exam-rules") openCircularPopup(false);
      });
    });
  }

  function init() {
    setupThemeToggle();
    setupPopup404();
    setupPopupProfessor();
    setupNavigationMaze();
    setupRunawayButtons();
    setupHallTicketModal();
    setupInfoPopupModal();
    bindActions();
  }

  function setDevMode(enabled) {
    devModeEnabled = Boolean(enabled);
    if (devModeEnabled) {
      resetRunawayPosition();
      if (timetableBtnEl) timetableBtnEl.style.transform = "translate(0px, 0px)";
    }
  }

  MITAOE.PortalUI = {
    init,
    setDevMode,
    openHallTicketModal,
    navigateTo,
    resetPortal,
    refreshPersonalizedTimetable
  };
})(window);
