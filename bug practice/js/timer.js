/**
 * js/timer.js
 * Global 20-Second Session Countdown & Lock Interception Module
 * -------------------------------------------------------------
 * - Counts down from 20 seconds on page load.
 * - At 00:00, arms the lock state.
 * - On the user's next click anywhere inside the portal, blurs/freezes the background
 *   and opens the non-dismissible verification modal with a random mini-game.
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});

  const SESSION_DURATION_SEC = 20;

  let remainingSeconds = SESSION_DURATION_SEC;
  let intervalId = null;
  let isLockedArmed = false;
  let isModalOpen = false;
  let isPaused = true; // Starts paused until student logs in (and paused in Dev Mode)

  let timerBoxEl = null;
  let timerDisplayEl = null;
  let timerStatusTagEl = null;
  let portalShellEl = null;
  let verificationModalEl = null;

  function formatSeconds(sec) {
    const safe = Math.max(0, sec);
    const mins = String(Math.floor(safe / 60)).padStart(2, "0");
    const secs = String(safe % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function renderTimer() {
    if (!timerDisplayEl || !timerBoxEl || !timerStatusTagEl) return;

    timerDisplayEl.textContent = formatSeconds(remainingSeconds);

    timerBoxEl.classList.remove("timer-urgent", "timer-armed", "timer-paused");

    if (isPaused) {
      timerBoxEl.classList.add("timer-paused");
      timerStatusTagEl.textContent = "DEV PAUSED";
      return;
    }

    if (isLockedArmed || isModalOpen) {
      timerBoxEl.classList.add("timer-armed");
      timerStatusTagEl.textContent = isModalOpen ? "LOCKED" : "EXPIRED • ARMED";
      return;
    }

    if (remainingSeconds <= 5) {
      timerBoxEl.classList.add("timer-urgent");
      timerStatusTagEl.textContent = "EXPIRING";
    } else if (remainingSeconds <= 10) {
      timerStatusTagEl.textContent = "HURRY UP";
    } else {
      timerStatusTagEl.textContent = "ACTIVE";
    }
  }

  function startTicking() {
    clearInterval(intervalId);
    intervalId = setInterval(() => {
      if (isPaused || isLockedArmed || isModalOpen) return;

      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        isLockedArmed = true;
      }
      renderTimer();
    }, 1000);
  }

  /**
   * Capture-phase click interceptor:
   * When timer has expired (isLockedArmed === true), intercept the next click
   * on a functional button or inside the portal, freeze the background,
   * and launch the mini-game verification modal.
   */
  function handlePortalClickCapture(e) {
    if (isPaused || !isLockedArmed || isModalOpen) return;
    if (MITAOE.AuthGate && !MITAOE.AuthGate.isLoggedIn()) return;

    // Only intercept clicks inside the portal shell or open portal modals (not verification/auth modals)
    const clickedInsideVerify = verificationModalEl && verificationModalEl.contains(e.target);
    if (clickedInsideVerify) return;
    if (e.target.closest("#auth-gate-modal")) return;

    const clickedInsidePortal =
      (portalShellEl && portalShellEl.contains(e.target)) ||
      Boolean(e.target.closest(".modal-backdrop:not(#verification-modal):not(#auth-gate-modal)"));

    if (!clickedInsidePortal) return;

    // Intercept the click so underlying button/form action does not execute
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    openVerificationLock();
  }

  function openVerificationLock() {
    if (isPaused || isModalOpen) return;
    isModalOpen = true;
    renderTimer();

    if (portalShellEl) {
      portalShellEl.classList.add("portal-frozen");
    }
    if (verificationModalEl) {
      verificationModalEl.classList.remove("hidden");
    }

    // Launch a random mini-game (never repeating the last one)
    const stageEl = document.getElementById("verify-game-stage");
    MITAOE.MiniGameSuite.launchRandomGame(stageEl, () => {
      completeVerification();
    });
  }

  function completeVerification() {
    isModalOpen = false;
    isLockedArmed = false;
    remainingSeconds = SESSION_DURATION_SEC;

    if (portalShellEl) {
      portalShellEl.classList.remove("portal-frozen");
    }
    if (verificationModalEl) {
      verificationModalEl.classList.add("hidden");
    }

    MITAOE.MiniGameSuite.cleanup();
    renderTimer();

    MITAOE.RoastEngine.trigger("miniGameWin", { updateBanner: true });
    MITAOE.RoastEngine.showToast(
      "🔓 Anti-Sleep check cleared! Enjoy the next few peaceful seconds.",
      "success",
      "Session Restored"
    );
  }

  /**
   * Public API
   */
  function init() {
    timerBoxEl = document.getElementById("session-timer-box");
    timerDisplayEl = document.getElementById("timer-display");
    timerStatusTagEl = document.getElementById("timer-status-tag");
    portalShellEl = document.getElementById("portal-shell");
    verificationModalEl = document.getElementById("verification-modal");

    // Intercept clicks in capture phase before any button handler runs
    document.addEventListener("click", handlePortalClickCapture, true);

    renderTimer();
    startTicking();
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
    if (isPaused) {
      // Dev Mode escape hatch: immediately close verification modal & disarm lock
      isLockedArmed = false;
      isModalOpen = false;
      if (portalShellEl) portalShellEl.classList.remove("portal-frozen");
      if (verificationModalEl) verificationModalEl.classList.add("hidden");
      if (MITAOE.MiniGameSuite) MITAOE.MiniGameSuite.cleanup();
    } else if (remainingSeconds <= 0) {
      remainingSeconds = SESSION_DURATION_SEC;
    }
    renderTimer();
  }

  function reset() {
    isLockedArmed = false;
    isModalOpen = false;
    remainingSeconds = SESSION_DURATION_SEC;
    renderTimer();
  }

  MITAOE.SessionTimer = {
    SESSION_DURATION_SEC,
    init,
    setPaused,
    reset,
    isModalActive: () => isModalOpen
  };
})(window);
