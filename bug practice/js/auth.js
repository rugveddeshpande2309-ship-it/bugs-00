/**
 * js/auth.js
 * Mandatory Student Login & Persistent Account Gate (With Auth Ragebait)
 * ----------------------------------------------------------------------
 * - Persists created student accounts ({ name, prn, password }) in localStorage.
 * - Next time the user visits (or right after signup), they must log in with
 *   their saved PRN & password to access the portal.
 * - Includes header Login/Logout icon button & auth ragebait mechanics.
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});
  const STORAGE_KEY = "mitaoe_portal_accounts_v1";
  const LAST_PRN_KEY = "mitaoe_portal_last_prn_v1";

  let isAuthenticated = false;
  let currentUser = null;
  let devModeEnabled = false;
  let onAuthSuccessCallback = null;

  // DOM references
  let portalShellEl = null;
  let authModalEl = null;
  let tabLoginBtn = null;
  let tabSignupBtn = null;
  let loginFormEl = null;
  let signupFormEl = null;
  let headerAuthBtn = null;
  let headerAuthLabel = null;

  // Sabotage state
  let loginBtnDodged = false;
  let loginGaslit = false;
  let signupGaslit = false;
  let unlockedRuleStage = 1;
  let termsSabotagedOnce = false;
  let loginEyeSabotaged = false;
  let signupEyeSabotaged = false;

  function loadAccounts() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveAccount(account) {
    const accounts = loadAccounts().filter((a) => a.prn !== account.prn);
    accounts.push(account);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
      global.localStorage.setItem(LAST_PRN_KEY, account.prn);
    } catch (_) {
      // Ignore storage quota issues
    }
  }

  function getLastPrn() {
    try {
      return global.localStorage.getItem(LAST_PRN_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function saveLastPrn(prn) {
    try {
      global.localStorage.setItem(LAST_PRN_KEY, prn);
    } catch (_) {
      // Ignore storage quota issues
    }
  }

  function updateSavedAccountsHint() {
    const hintEl = document.getElementById("saved-accounts-hint");
    if (!hintEl) return;
    const accounts = loadAccounts();
    if (accounts.length === 0) {
      hintEl.classList.add("hidden");
      return;
    }
    const latest = accounts[accounts.length - 1];
    hintEl.classList.remove("hidden");
    hintEl.textContent = `Saved accounts on this browser: ${accounts.length} (Latest PRN: ${latest.prn})`;

    const loginPrnInput = document.getElementById("login-prn");
    const lastPrn = getLastPrn() || latest.prn;
    if (loginPrnInput && !loginPrnInput.value && lastPrn) {
      loginPrnInput.value = lastPrn;
    }
  }

  function getInitials(name) {
    const parts = String(name || "ST").trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function updateHeaderProfile() {
    const avatarEl = document.getElementById("header-avatar");
    const nameEl = document.getElementById("header-student-name");
    const prnEl = document.getElementById("header-student-prn");

    if (isAuthenticated && currentUser) {
      if (avatarEl) avatarEl.textContent = getInitials(currentUser.name);
      if (nameEl) nameEl.textContent = currentUser.name;
      if (prnEl) prnEl.textContent = `PRN: ${currentUser.prn}`;
      if (headerAuthLabel) headerAuthLabel.textContent = "Logout";
      if (headerAuthBtn) headerAuthBtn.title = `Signed in as ${currentUser.name} (Click to Logout)`;

      const htPrn = document.getElementById("ht-prn");
      const htName = document.getElementById("ht-name");
      if (htPrn && !htPrn.value) htPrn.value = currentUser.prn;
      if (htName && !htName.value) htName.value = currentUser.name;
    } else {
      if (avatarEl) avatarEl.textContent = "?";
      if (nameEl) nameEl.textContent = "Guest Student";
      if (prnEl) prnEl.textContent = "Not Signed In";
      if (headerAuthLabel) headerAuthLabel.textContent = "Login";
      if (headerAuthBtn) headerAuthBtn.title = "Student Login / Create Account";
    }
  }

  function switchTab(mode) {
    const isLogin = mode === "login";
    tabLoginBtn.classList.toggle("active", isLogin);
    tabSignupBtn.classList.toggle("active", !isLogin);
    tabLoginBtn.setAttribute("aria-selected", String(isLogin));
    tabSignupBtn.setAttribute("aria-selected", String(!isLogin));

    loginFormEl.classList.toggle("hidden", !isLogin);
    signupFormEl.classList.toggle("hidden", isLogin);
    hideError("login-error-box");
    hideError("signup-error-box");
    updateSavedAccountsHint();
  }

  function showError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function hideError(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("hidden");
  }

  function evaluatePasswordRules(pw) {
    const hasLenAndDigit = pw.length >= 8 && /\d/.test(pw);
    const hasUpperAndSym = /[A-Z]/.test(pw) && /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw);
    const has75 = pw.includes("75");

    const ruleLen = document.getElementById("rule-len");
    const ruleUpper = document.getElementById("rule-upper");
    const rule75 = document.getElementById("rule-75");

    if (hasLenAndDigit && unlockedRuleStage < 2) unlockedRuleStage = 2;
    if (hasLenAndDigit && hasUpperAndSym && unlockedRuleStage < 3) unlockedRuleStage = 3;

    ruleUpper.classList.toggle("hidden", unlockedRuleStage < 2);
    rule75.classList.toggle("hidden", unlockedRuleStage < 3);

    ruleLen.className = hasLenAndDigit ? "rule-pass" : pw ? "rule-fail" : "";
    ruleUpper.className = hasUpperAndSym ? "rule-pass" : unlockedRuleStage >= 2 ? "rule-fail" : "";
    rule75.className = has75 ? "rule-pass" : unlockedRuleStage >= 3 ? "rule-fail" : "";

    return hasLenAndDigit && hasUpperAndSym && has75;
  }

  function completeLogin(user) {
    isAuthenticated = true;
    currentUser = user;
    loginGaslit = false;
    signupGaslit = false;

    if (user && user.prn) {
      saveLastPrn(user.prn);
    }
    if (MITAOE.RoastEngine && MITAOE.RoastEngine.resetVisitLimits) {
      MITAOE.RoastEngine.resetVisitLimits();
    }
    if (MITAOE.MiniGameSuite && MITAOE.MiniGameSuite.resetVisitLimits) {
      MITAOE.MiniGameSuite.resetVisitLimits();
    }

    if (portalShellEl) portalShellEl.classList.remove("portal-locked");
    if (authModalEl) authModalEl.classList.add("hidden");

    updateHeaderProfile();
    if (MITAOE.PortalUI && MITAOE.PortalUI.refreshPersonalizedTimetable) {
      MITAOE.PortalUI.refreshPersonalizedTimetable();
    }

    MITAOE.RoastEngine.showToast(
      `🎓 Signed in as ${user.name}. Good luck decoding the campus navigation maze!`,
      "success",
      "Login Successful"
    );

    if (typeof onAuthSuccessCallback === "function") {
      onAuthSuccessCallback(user);
    }
  }

  function logout() {
    isAuthenticated = false;
    currentUser = null;
    if (portalShellEl) portalShellEl.classList.add("portal-locked");
    if (authModalEl) authModalEl.classList.remove("hidden");
    updateHeaderProfile();
    updateSavedAccountsHint();
    switchTab("login");
    MITAOE.SessionTimer.setPaused(true);
    MITAOE.RoastEngine.showToast(
      "🚪 Logged out! Sign back in with your saved PRN & password anytime.",
      "roast",
      "Session Ended"
    );
  }

  function setupLoginBehavior() {
    const loginBtn = document.getElementById("login-submit-btn");
    const loginEye = document.getElementById("login-eye-btn");
    const loginPwInput = document.getElementById("login-password");

    loginBtn.addEventListener("mouseenter", () => {
      if (devModeEnabled || loginBtnDodged) return;
      loginBtnDodged = true;
      loginBtn.style.transform = "translateX(26px) translateY(-6px)";
      MITAOE.RoastEngine.showToast(
        "🏃 Even the login button has commitment issues—catch it!",
        "roast",
        "Auth Hesitation"
      );
      setTimeout(() => {
        loginBtn.style.transform = "translate(0, 0)";
      }, 650);
    });

    loginEye.addEventListener("click", () => {
      if (!loginEyeSabotaged && !devModeEnabled) {
        loginEyeSabotaged = true;
        MITAOE.RoastEngine.showToast(
          "👀 Double-checking your own password? Confidence at an all-time low today.",
          "roast",
          "Password Check"
        );
        return;
      }
      loginPwInput.type = loginPwInput.type === "password" ? "text" : "password";
    });

    loginFormEl.addEventListener("submit", (e) => {
      e.preventDefault();
      hideError("login-error-box");

      const prn = document.getElementById("login-prn").value.trim();
      const pw = loginPwInput.value;

      if (!prn || !pw) {
        showError("login-error-box", "Enter both PRN and Password.");
        MITAOE.RoastEngine.trigger("authLoginRoast", { variant: "error" });
        return;
      }

      const accounts = loadAccounts();
      const match = accounts.find((a) => a.prn === prn && a.password === pw);

      if (!match) {
        const prnExists = accounts.some((a) => a.prn === prn);
        const hint =
          accounts.length === 0
            ? "No saved student account yet! Switch to 'Create Account' to register first."
            : prnExists
              ? "Wrong password for this saved PRN. Try again!"
              : "PRN not found in saved accounts. Double-check or create an account.";
        showError("login-error-box", hint);
        MITAOE.RoastEngine.trigger("authLoginRoast", { variant: "error" });
        return;
      }

      if (!loginGaslit && !devModeEnabled) {
        loginGaslit = true;
        showError(
          "login-error-box",
          "Error: You typed your password too confidently. Please click Login again."
        );
        MITAOE.RoastEngine.showToast(
          "🧐 Typed way too calmly for someone with 74.9% attendance. Click Login again!",
          "error",
          "Auth Check"
        );
        return;
      }

      completeLogin(match);
    });
  }

  function setupSignupBehavior() {
    const pwInput = document.getElementById("signup-password");
    const confirmInput = document.getElementById("signup-confirm");
    const signupEye = document.getElementById("signup-eye-btn");
    const termsCheckbox = document.getElementById("signup-terms");
    const termsRow = document.getElementById("signup-terms-row");

    pwInput.addEventListener("input", () => {
      evaluatePasswordRules(pwInput.value);
    });

    confirmInput.addEventListener("paste", (e) => {
      e.preventDefault();
      MITAOE.RoastEngine.trigger("authSignupRoast", { variant: "error" });
    });

    signupEye.addEventListener("click", () => {
      if (!signupEyeSabotaged && !devModeEnabled) {
        signupEyeSabotaged = true;
        MITAOE.RoastEngine.showToast(
          "🫣 Checking your password mid-signup? Not inspiring confidence for finals.",
          "roast",
          "Signup Security"
        );
        return;
      }
      pwInput.type = pwInput.type === "password" ? "text" : "password";
    });

    termsCheckbox.addEventListener("change", () => {
      if (termsCheckbox.checked && !termsSabotagedOnce && !devModeEnabled) {
        termsSabotagedOnce = true;
        termsRow.style.transform = "translateX(8px)";
        setTimeout(() => {
          termsCheckbox.checked = false;
          termsRow.style.transform = "translateX(0)";
          MITAOE.RoastEngine.showToast(
            "📜 Skipped reading the fine print, right? Re-check to prove commitment.",
            "roast",
            "Terms & Conditions"
          );
        }, 160);
      }
    });

    signupFormEl.addEventListener("submit", (e) => {
      e.preventDefault();
      hideError("signup-error-box");

      const name = document.getElementById("signup-name").value.trim();
      const prn = document.getElementById("signup-prn").value.trim();
      const pw = pwInput.value;
      const confirmPw = confirmInput.value;

      if (!name || !prn) {
        showError("signup-error-box", "Full Name and PRN are mandatory.");
        MITAOE.RoastEngine.trigger("authSignupRoast", { variant: "error" });
        return;
      }

      const existing = loadAccounts().find((a) => a.prn === prn);
      if (existing) {
        showError(
          "signup-error-box",
          `PRN ${prn} is already registered! Switch to Student Login to access your saved account.`
        );
        return;
      }

      const rulesOk = evaluatePasswordRules(pw);
      if (!rulesOk) {
        showError(
          "signup-error-box",
          "Password does not satisfy the newly revealed Exam Cell criteria."
        );
        MITAOE.RoastEngine.trigger("authSignupRoast", { variant: "error" });
        return;
      }

      if (pw !== confirmPw) {
        showError("signup-error-box", "Passwords do not match. Maybe slow down and actually read.");
        return;
      }

      if (!termsCheckbox.checked) {
        showError("signup-error-box", "You must accept the ERP blame waiver checkbox.");
        return;
      }

      if (!signupGaslit && !devModeEnabled) {
        signupGaslit = true;
        showError(
          "signup-error-box",
          "Account creation timed out because the server doubted your sleep schedule. Click Create Student Account again."
        );
        MITAOE.RoastEngine.showToast(
          "💤 Exam server yawned and timed out—hit Create Student Account once more.",
          "error",
          "Signup Timeout"
        );
        return;
      }

      const newAccount = { name, prn, password: pw, createdAt: Date.now() };
      saveAccount(newAccount);
      signupGaslit = false;

      // Clear signup password fields & switch to Login so they log in with their saved account
      signupFormEl.reset();
      switchTab("login");
      document.getElementById("login-prn").value = prn;
      document.getElementById("login-password").value = "";
      document.getElementById("login-password").focus();

      MITAOE.RoastEngine.showToast(
        `💾 Account saved for PRN ${prn}! Now log in with your credentials to enter.`,
        "success",
        "Account Saved"
      );
    });
  }

  function init(options = {}) {
    onAuthSuccessCallback = options.onAuthSuccess || null;

    portalShellEl = document.getElementById("portal-shell");
    authModalEl = document.getElementById("auth-gate-modal");
    tabLoginBtn = document.getElementById("tab-login");
    tabSignupBtn = document.getElementById("tab-signup");
    loginFormEl = document.getElementById("login-form");
    signupFormEl = document.getElementById("signup-form");
    headerAuthBtn = document.getElementById("header-auth-btn");
    headerAuthLabel = document.getElementById("header-auth-label");

    tabLoginBtn.addEventListener("click", () => switchTab("login"));
    tabSignupBtn.addEventListener("click", () => switchTab("signup"));

    headerAuthBtn.addEventListener("click", () => {
      if (isAuthenticated) {
        logout();
      } else {
        authModalEl.classList.remove("hidden");
      }
    });

    setupLoginBehavior();
    setupSignupBehavior();
    updateHeaderProfile();
    updateSavedAccountsHint();
  }

  function setDevMode(enabled) {
    devModeEnabled = Boolean(enabled);
    if (devModeEnabled && !isAuthenticated) {
      completeLogin({ name: "Aarav Sharma (Dev)", prn: "202401040042" });
    }
  }

  MITAOE.AuthGate = {
    init,
    setDevMode,
    logout,
    isLoggedIn: () => isAuthenticated,
    getCurrentUser: () => currentUser
  };
})(window);
