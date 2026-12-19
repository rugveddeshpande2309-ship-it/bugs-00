/**
 * js/app.js
 * Application Bootstrapper & Developer Escape Hatch (Ctrl + Shift + D)
 * --------------------------------------------------------------------
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});
  let isDevMode = false;

  function toggleDevMode() {
    isDevMode = !isDevMode;

    const devIndicator = document.getElementById("dev-indicator");
    if (devIndicator) {
      devIndicator.classList.toggle("hidden", !isDevMode);
    }

    MITAOE.AuthGate.setDevMode(isDevMode);
    MITAOE.PortalUI.setDevMode(isDevMode);
    MITAOE.SessionTimer.setPaused(isDevMode || !MITAOE.AuthGate.isLoggedIn());

    if (isDevMode) {
      MITAOE.RoastEngine.showToast(
        "Dev Mode enabled: Auth bypassed, hidden timer paused, runaway buttons tamed.",
        "success",
        "Developer Escape Hatch"
      );
    } else {
      MITAOE.RoastEngine.showToast(
        "Dev Mode disabled. Good luck surviving the portal.",
        "roast",
        "Back to Reality"
      );
    }
  }

  function setupDevShortcut() {
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        toggleDevMode();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    MITAOE.RoastEngine.init();
    MITAOE.PortalUI.init();
    MITAOE.SessionTimer.init();
    MITAOE.AuthGate.init({
      onAuthSuccess: () => {
        if (!isDevMode) {
          MITAOE.SessionTimer.reset();
          MITAOE.SessionTimer.setPaused(false);
        }
      }
    });
    setupDevShortcut();
  });
})(window);
