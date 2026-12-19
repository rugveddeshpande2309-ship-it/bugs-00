/**
 * js/minigames.js
 * Expanded Academic Integrity & Anti-Sleep Verification Mini-Game Suite (8 Games)
 * -------------------------------------------------------------------------------
 * - 8 distinct irritating mini-games.
 * - Per-visit play cap:
 *     * "catchButton" (sliding/dodging button): max 4 times per visit.
 *     * All other 7 mini-games: strictly max 2 times per visit.
 * - Never repeats the exact same game twice in a row (unless it is the last eligible one).
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});

  const MAX_SLIDING_PLAYS = 4;
  const MAX_STANDARD_PLAYS = 2;

  let lastGameKey = null;
  let activeCleanup = null;
  let slowGameTimer = null;
  const gamePlayCounts = new Map();

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getMaxPlaysForGame(key) {
    return key === "catchButton" ? MAX_SLIDING_PLAYS : MAX_STANDARD_PLAYS;
  }

  function resetVisitLimits() {
    gamePlayCounts.clear();
    lastGameKey = null;
  }

  /**
   * -------------------------------------------------------------------------
   * 1. Catch the Attendance Button (Sliding/Dodging Button - up to 4x/visit)
   * -------------------------------------------------------------------------
   */
  function renderCatchButtonGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Click the sliding button 4 times. Try not to let your hand shake like during a viva."
    );

    let hits = 0;
    const requiredHits = 4;
    const scales = [1, 0.82, 0.68, 0.56];
    let lastDodgeAt = 0;
    let hasGaslit = false;

    stageEl.innerHTML = `
      <div class="catch-header">
        <span>Task: Click <strong>"I Attended All Lectures"</strong></span>
        <span id="catch-progress" class="badge badge-blue">0 / 4 Hits</span>
      </div>
      <div id="catch-arena" class="catch-arena">
        <button id="catch-target-btn" class="catch-target-btn" type="button">
          I Attended All Lectures
        </button>
      </div>
    `;

    const arenaEl = document.getElementById("catch-arena");
    const btnEl = document.getElementById("catch-target-btn");
    const progressEl = document.getElementById("catch-progress");

    function moveButtonRandomly() {
      const arenaRect = arenaEl.getBoundingClientRect();
      const btnWidth = btnEl.offsetWidth || 165;
      const btnHeight = btnEl.offsetHeight || 38;
      const pad = 10;

      const maxX = Math.max(pad, arenaRect.width - btnWidth - pad);
      const maxY = Math.max(pad, arenaRect.height - btnHeight - pad);

      btnEl.style.left = `${Math.round(pad + Math.random() * (maxX - pad))}px`;
      btnEl.style.top = `${Math.round(pad + Math.random() * (maxY - pad))}px`;
    }

    requestAnimationFrame(() => {
      btnEl.style.left = "28%";
      btnEl.style.top = "42%";
    });

    function onArenaMouseMove(e) {
      const now = Date.now();
      if (now - lastDodgeAt < 260) return;

      const btnRect = btnEl.getBoundingClientRect();
      const dist = Math.hypot(
        e.clientX - (btnRect.left + btnRect.width / 2),
        e.clientY - (btnRect.top + btnRect.height / 2)
      );

      if (dist < 92) {
        lastDodgeAt = now;
        moveButtonRandomly();
      }
    }

    function onArenaClick(e) {
      if (e.target === btnEl) return;
      MITAOE.RoastEngine.trigger("missMovingButton");
    }

    function onTargetClick(e) {
      e.stopPropagation();
      hits += 1;

      if (hits >= requiredHits && !hasGaslit && Math.random() < 0.5) {
        hasGaslit = true;
        hits = requiredHits - 1;
        progressEl.textContent = `${hits} / ${requiredHits} Hits`;
        MITAOE.RoastEngine.showToast(
          "😤 Click #4 felt emotionally insincere—the Exam Cell demands one more!",
          "error",
          "Verification Rejected"
        );
        lastDodgeAt = Date.now();
        moveButtonRandomly();
        return;
      }

      progressEl.textContent = `${hits} / ${requiredHits} Hits`;
      if (hits >= requiredHits) {
        onWin();
        return;
      }

      btnEl.style.transform = `scale(${scales[hits] || 0.56})`;
      lastDodgeAt = Date.now();
      moveButtonRandomly();
    }

    arenaEl.addEventListener("mousemove", onArenaMouseMove);
    arenaEl.addEventListener("click", onArenaClick);
    btnEl.addEventListener("click", onTargetClick);

    return () => {
      arenaEl.removeEventListener("mousemove", onArenaMouseMove);
      arenaEl.removeEventListener("click", onArenaClick);
      btnEl.removeEventListener("click", onTargetClick);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 2. Scrambled Math Numpad
   * -------------------------------------------------------------------------
   */
  function renderScrambledMathGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Basic engineering sanity check. Try not to embarrass your branch."
    );

    let currentAnswer = 0;
    let enteredValue = "";
    let digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
    let swapControls = false;
    let hasGaslit = false;

    function generateProblem() {
      const mode = Math.floor(Math.random() * 3);
      let a, b, c;
      if (mode === 0) {
        a = 12 + Math.floor(Math.random() * 9);
        b = 4 + Math.floor(Math.random() * 6);
        c = 5 + Math.floor(Math.random() * 14);
        currentAnswer = a * b + c;
        return `(${a} × ${b}) + ${c} = ?`;
      }
      if (mode === 1) {
        a = 115 + Math.floor(Math.random() * 80);
        b = 37 + Math.floor(Math.random() * 52);
        currentAnswer = a - b;
        return `${a} - ${b} = ?`;
      }
      a = 14 + Math.floor(Math.random() * 12);
      b = 6 + Math.floor(Math.random() * 7);
      currentAnswer = a * b;
      return `${a} × ${b} = ?`;
    }

    stageEl.innerHTML = `
      <div class="math-prompt-box">
        <div id="math-equation" class="math-equation"></div>
        <input
          id="math-answer-input"
          class="math-answer-input"
          type="text"
          readonly
          placeholder="Use numpad below"
          aria-label="Math answer"
        />
      </div>
      <div id="numpad-grid" class="numpad-grid"></div>
    `;

    const eqEl = document.getElementById("math-equation");
    const inputEl = document.getElementById("math-answer-input");
    const gridEl = document.getElementById("numpad-grid");

    eqEl.textContent = generateProblem();

    function renderNumpad() {
      gridEl.innerHTML = "";
      digits.forEach((digit) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "numpad-btn";
        btn.textContent = String(digit);
        btn.addEventListener("click", () => {
          if (enteredValue.length < 6) {
            enteredValue += String(digit);
            inputEl.value = enteredValue;
          }
          digits = shuffleArray(digits);
          swapControls = Math.random() < 0.45;
          renderNumpad();
        });
        gridEl.appendChild(btn);
      });

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "numpad-btn numpad-btn-clear";
      clearBtn.textContent = "Clear";
      clearBtn.addEventListener("click", () => {
        enteredValue = "";
        inputEl.value = "";
      });

      const submitBtn = document.createElement("button");
      submitBtn.type = "button";
      submitBtn.className = "numpad-btn numpad-btn-submit";
      submitBtn.textContent = "Submit";
      submitBtn.addEventListener("click", () => {
        const isCorrect = enteredValue !== "" && Number(enteredValue) === currentAnswer;
        if (isCorrect) {
          if (!hasGaslit && Math.random() < 0.45) {
            hasGaslit = true;
            enteredValue = "";
            inputEl.value = "";
            MITAOE.RoastEngine.trigger("gaslightError", { variant: "error" });
            eqEl.textContent = generateProblem();
            digits = shuffleArray(digits);
            renderNumpad();
            return;
          }
          onWin();
        } else {
          enteredValue = "";
          inputEl.value = "";
          MITAOE.RoastEngine.trigger("wrongMath", { variant: "error" });
          eqEl.textContent = generateProblem();
          digits = shuffleArray(digits);
          renderNumpad();
        }
      });

      if (swapControls) {
        gridEl.appendChild(submitBtn);
        gridEl.appendChild(clearBtn);
      } else {
        gridEl.appendChild(clearBtn);
        gridEl.appendChild(submitBtn);
      }
    }

    function blockKeyboard(e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") return;
      if (e.key !== "Tab") e.preventDefault();
    }

    document.addEventListener("keydown", blockKeyboard);
    renderNumpad();

    return () => {
      document.removeEventListener("keydown", blockKeyboard);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 3. Absurd Fake Captcha
   * -------------------------------------------------------------------------
   */
  function renderFakeCaptchaGame(stageEl, onWin) {
    const prompts = [
      "Select all squares that contain 'will to attend 8:30 AM lectures'",
      "Select all squares that look like a valid medical certificate",
      "Select all squares containing genuine optimism about placements"
    ];
    const chosenPrompt = prompts[Math.floor(Math.random() * prompts.length)];

    MITAOE.RoastEngine.setVerifySubtitle(
      "Anti-bot verification calibrated by the Department of Emotional Damage."
    );

    let tiles = [
      { emoji: "☕", label: "3rd Cold Coffee" },
      { emoji: "⏰", label: "7:59 AM Snooze" },
      { emoji: "🩺", label: "Sus Doctor Note" },
      { emoji: "😭", label: "Pre-Exam Tears" },
      { emoji: "📊", label: "74.9% Sheet" },
      { emoji: "🛏️", label: "Warm Blanket" },
      { emoji: "🎒", label: "Empty Bag" },
      { emoji: "🧮", label: "Dead Calculator" },
      { emoji: "🌧️", label: "Monday Rain" }
    ];

    let attempts = 0;
    const maxFails = Math.random() < 0.5 ? 2 : 1;
    const selectedIndices = new Set();

    stageEl.innerHTML = `
      <div class="captcha-header-box">
        <small>MIT-CAPTCHA v0.02</small>
        <strong>${chosenPrompt}</strong>
      </div>
      <div id="captcha-grid" class="captcha-grid"></div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:11.5px; color:#64748b;">Select at least 2 squares</span>
        <button id="captcha-verify-btn" class="btn btn-primary" type="button">Verify</button>
      </div>
    `;

    const gridEl = document.getElementById("captcha-grid");
    const verifyBtn = document.getElementById("captcha-verify-btn");

    function renderGrid() {
      gridEl.innerHTML = "";
      tiles.forEach((tile, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "captcha-tile";
        if (selectedIndices.has(idx)) btn.classList.add("selected");
        btn.innerHTML = `
          <span class="captcha-emoji">${tile.emoji}</span>
          <span class="captcha-label">${tile.label}</span>
        `;
        btn.addEventListener("click", () => {
          if (selectedIndices.has(idx)) {
            selectedIndices.delete(idx);
            btn.classList.remove("selected");
          } else {
            selectedIndices.add(idx);
            btn.classList.add("selected");
          }
        });
        gridEl.appendChild(btn);
      });
    }

    function onVerifyClick() {
      if (selectedIndices.size < 2) {
        MITAOE.RoastEngine.showToast(
          "🦥 Pick at least 2 tiles—minimum effort won't unlock the portal today.",
          "error",
          "Insufficient Selection"
        );
        return;
      }

      attempts += 1;
      if (attempts <= maxFails) {
        if (attempts === 1) {
          MITAOE.RoastEngine.trigger("captchaFail", { variant: "error" });
        } else {
          MITAOE.RoastEngine.trigger("gaslightError", { variant: "error" });
        }
        selectedIndices.clear();
        tiles = shuffleArray(tiles);
        renderGrid();
        return;
      }
      onWin();
    }

    verifyBtn.addEventListener("click", onVerifyClick);
    renderGrid();

    return () => {
      verifyBtn.removeEventListener("click", onVerifyClick);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 4. Un-cooperative Precision Slider
   * -------------------------------------------------------------------------
   */
  function renderPrecisionSliderGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Steady hands required. Narrower margin than your passing grade."
    );

    const TARGET_MIN = 73.5;
    const TARGET_MAX = 76.5;
    let currentValue = 28.0;
    let isDragging = false;
    let hasGaslit = false;

    stageEl.innerHTML = `
      <div class="precision-box">
        <div class="precision-readout">
          <span style="font-size:13px; font-weight:600; color:#334155;">
            Align your attendance to EXACTLY 75%
          </span>
          <span id="precision-val" class="precision-val">28.0%</span>
        </div>
        <div class="precision-track-wrap">
          <div class="precision-target-zone" style="left: 73.5%; width: 3%;">
            <span class="precision-target-label">75%</span>
          </div>
          <input
            id="precision-slider"
            class="precision-slider"
            type="range"
            min="0"
            max="100"
            step="0.1"
            value="28"
          />
        </div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; margin-top:6px;">
          <span>0% (Detained)</span>
          <span>50% (Praying)</span>
          <span>100% (Mythical)</span>
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; margin-top:14px;">
        <button id="precision-lock-btn" class="btn btn-primary" type="button">Lock In</button>
      </div>
    `;

    const sliderEl = document.getElementById("precision-slider");
    const valEl = document.getElementById("precision-val");
    const lockBtn = document.getElementById("precision-lock-btn");

    function updateReadout(v) {
      currentValue = Math.max(0, Math.min(100, Number(v)));
      sliderEl.value = currentValue.toFixed(1);
      valEl.textContent = `${currentValue.toFixed(1)}%`;
    }

    function onSliderInput() {
      let raw = parseFloat(sliderEl.value);
      if (Math.random() < 0.48) {
        raw = Math.max(0, Math.min(100, raw + (Math.random() - 0.5) * 3.4));
      }
      updateReadout(raw);
    }

    function onPointerDown() {
      isDragging = true;
    }

    function onPointerUp() {
      isDragging = false;
    }

    const driftInterval = setInterval(() => {
      if (isDragging) return;
      if (currentValue > 45) {
        const pull = currentValue >= TARGET_MIN && currentValue <= TARGET_MAX ? -0.35 : -0.75;
        updateReadout(currentValue + pull);
      }
    }, 170);

    function onLockInClick() {
      if (currentValue >= TARGET_MIN && currentValue <= TARGET_MAX) {
        if (!hasGaslit && Math.random() < 0.45) {
          hasGaslit = true;
          MITAOE.RoastEngine.showToast(
            "📏 Too accurate! Server suspects a protractor—slide to 75% one more time.",
            "error",
            "Precision Rejected"
          );
          updateReadout(24);
          return;
        }
        onWin();
      } else {
        MITAOE.RoastEngine.trigger("precisionMiss", { variant: "error" });
        updateReadout(currentValue < 75 ? currentValue - 9 : currentValue + 9);
      }
    }

    sliderEl.addEventListener("input", onSliderInput);
    sliderEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    lockBtn.addEventListener("click", onLockInClick);

    return () => {
      clearInterval(driftInterval);
      sliderEl.removeEventListener("input", onSliderInput);
      sliderEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      lockBtn.removeEventListener("click", onLockInClick);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 5. Impossible Terms Scroll & Jumping Checkbox
   * -------------------------------------------------------------------------
   */
  function renderTermsScrollGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Scroll all the way to the bottom of Academic Clause 99-B to unlock the checkbox."
    );

    let scrolledToBottom = false;
    let dodgedCheckbox = false;

    const legalFiller = Array.from({ length: 14 }, (_, idx) => {
      return `<p><strong>Clause ${idx + 1}:</strong> Student agrees that 8:30 AM fog, hostel alarm betrayal, and canteen samosa queues do not constitute valid grounds for 0.1% attendance condonation.</p>`;
    }).join("");

    stageEl.innerHTML = `
      <div id="terms-scroll-box" class="terms-scroll-box">
        ${legalFiller}
        <p style="color:#16a34a; font-weight:700;">End of Document. You actually scrolled—respect.</p>
      </div>
      <label id="terms-jump-row" class="terms-check-row" style="margin-top:0;">
        <input id="terms-game-checkbox" type="checkbox" disabled />
        <span id="terms-game-status">Scroll to the bottom first to enable this box.</span>
      </label>
      <div style="display:flex; justify-content:flex-end; margin-top:12px;">
        <button id="terms-game-submit" class="btn btn-primary" type="button">Accept &amp; Unlock</button>
      </div>
    `;

    const boxEl = document.getElementById("terms-scroll-box");
    const rowEl = document.getElementById("terms-jump-row");
    const cbEl = document.getElementById("terms-game-checkbox");
    const statusEl = document.getElementById("terms-game-status");
    const submitBtn = document.getElementById("terms-game-submit");

    function onScroll() {
      if (boxEl.scrollTop + boxEl.clientHeight >= boxEl.scrollHeight - 8) {
        scrolledToBottom = true;
        cbEl.disabled = false;
        statusEl.textContent = "I solemnly promise to stop snoozing at 7:55 AM.";
      }
    }

    function onRowHover() {
      if (!scrolledToBottom || dodgedCheckbox) return;
      dodgedCheckbox = true;
      rowEl.style.transform = "translateX(28px)";
      setTimeout(() => {
        rowEl.style.transform = "translateX(0)";
      }, 360);
    }

    function onSubmit() {
      if (!scrolledToBottom || !cbEl.checked) {
        MITAOE.RoastEngine.trigger("newGameFail", { variant: "error" });
        return;
      }
      onWin();
    }

    boxEl.addEventListener("scroll", onScroll);
    rowEl.addEventListener("mouseenter", onRowHover);
    submitBtn.addEventListener("click", onSubmit);

    return () => {
      boxEl.removeEventListener("scroll", onScroll);
      rowEl.removeEventListener("mouseenter", onRowHover);
      submitBtn.removeEventListener("click", onSubmit);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 6. Hold Button for 3 Seconds (Don't Flinch!)
   * -------------------------------------------------------------------------
   */
  function renderHoldToVerifyGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Hold the button continuously for 3 seconds without releasing early."
    );

    const HOLD_TARGET_MS = 3000;
    let holdStart = 0;
    let rafId = null;
    let isHolding = false;

    stageEl.innerHTML = `
      <div style="text-align:center;">
        <div id="hold-status-text" style="font-size:13.5px; font-weight:700; color:#334155;">
          Press &amp; hold below (0.0s / 3.0s)
        </div>
        <div class="hold-progress-track">
          <div id="hold-progress-fill" class="hold-progress-fill"></div>
        </div>
        <button id="hold-action-btn" class="btn btn-primary" type="button" style="width:100%;">
          Hold to Prove Consciousness
        </button>
      </div>
    `;

    const statusEl = document.getElementById("hold-status-text");
    const fillEl = document.getElementById("hold-progress-fill");
    const holdBtn = document.getElementById("hold-action-btn");

    function tick() {
      if (!isHolding) return;
      const elapsed = Date.now() - holdStart;
      const pct = Math.min(100, (elapsed / HOLD_TARGET_MS) * 100);
      fillEl.style.width = `${pct.toFixed(1)}%`;
      statusEl.textContent =
        pct > 75
          ? `Hold steady... don't flinch! (${(elapsed / 1000).toFixed(1)}s / 3.0s)`
          : `Charging brain cells... (${(elapsed / 1000).toFixed(1)}s / 3.0s)`;

      if (elapsed >= HOLD_TARGET_MS) {
        isHolding = false;
        onWin();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function startHold() {
      if (isHolding) return;
      isHolding = true;
      holdStart = Date.now();
      rafId = requestAnimationFrame(tick);
    }

    function cancelHold() {
      if (!isHolding) return;
      const elapsed = Date.now() - holdStart;
      isHolding = false;
      cancelAnimationFrame(rafId);
      fillEl.style.width = "0%";
      statusEl.textContent = "Released early! Reset to 0.0s / 3.0s";
      if (elapsed > 700) {
        MITAOE.RoastEngine.trigger("newGameFail", { variant: "error" });
      }
    }

    holdBtn.addEventListener("pointerdown", startHold);
    window.addEventListener("pointerup", cancelHold);
    holdBtn.addEventListener("pointerleave", cancelHold);

    return () => {
      cancelAnimationFrame(rafId);
      holdBtn.removeEventListener("pointerdown", startHold);
      window.removeEventListener("pointerup", cancelHold);
      holdBtn.removeEventListener("pointerleave", cancelHold);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 7. Type Campus Phrase Backwards
   * -------------------------------------------------------------------------
   */
  function renderBackwardsTypingGame(stageEl, onWin) {
    const phrases = ["NO SLEEP", "75 PERCENT", "VIVA PAIN", "CHAI BREAK"];
    const targetPhrase = phrases[Math.floor(Math.random() * phrases.length)];
    const expectedReversed = targetPhrase.split("").reverse().join("");

    MITAOE.RoastEngine.setVerifySubtitle(
      "Anti-sleep cognitive check: type the phrase below completely BACKWARDS."
    );

    stageEl.innerHTML = `
      <div class="math-prompt-box">
        <div style="font-size:12px; color:#64748b; margin-bottom:4px;">Phrase to reverse:</div>
        <div class="math-equation" style="font-size:24px;">${targetPhrase}</div>
      </div>
      <input
        id="backwards-input"
        class="backwards-input"
        type="text"
        placeholder="Type backwards here..."
        autocomplete="off"
      />
      <div style="display:flex; justify-content:flex-end; margin-top:12px;">
        <button id="backwards-submit-btn" class="btn btn-primary" type="button">Verify Spelling</button>
      </div>
    `;

    const inputEl = document.getElementById("backwards-input");
    const submitBtn = document.getElementById("backwards-submit-btn");

    function onPaste(e) {
      e.preventDefault();
      MITAOE.RoastEngine.trigger("authSignupRoast", { variant: "error" });
    }

    function onSubmit() {
      if (inputEl.value.trim().toUpperCase() === expectedReversed) {
        onWin();
      } else {
        inputEl.value = "";
        MITAOE.RoastEngine.trigger("newGameFail", { variant: "error" });
      }
    }

    inputEl.addEventListener("paste", onPaste);
    submitBtn.addEventListener("click", onSubmit);

    return () => {
      inputEl.removeEventListener("paste", onPaste);
      submitBtn.removeEventListener("click", onSubmit);
    };
  }

  /**
   * -------------------------------------------------------------------------
   * 8. 4-Step Exam Bell Memory Sequence
   * -------------------------------------------------------------------------
   */
  function renderBellMemoryGame(stageEl, onWin) {
    MITAOE.RoastEngine.setVerifySubtitle(
      "Watch the 4-step campus panic sequence, then click the tiles in the EXACT order."
    );

    const pads = [
      { id: 0, label: "⏰ 8:30 AM" },
      { id: 1, label: "🎤 Viva" },
      { id: 2, label: "💻 Lab Quiz" },
      { id: 3, label: "☕ Chai" }
    ];

    let sequence = [];
    let userIndex = 0;
    let isPlayingBack = true;
    const timeouts = [];

    stageEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span id="memory-status" style="font-size:13px; font-weight:700; color:#334155;">
          Watch closely...
        </span>
        <button id="memory-replay-btn" class="btn btn-outline btn-sm" type="button">Replay</button>
      </div>
      <div id="memory-grid" class="memory-grid"></div>
    `;

    const statusEl = document.getElementById("memory-status");
    const replayBtn = document.getElementById("memory-replay-btn");
    const gridEl = document.getElementById("memory-grid");
    const padButtons = [];

    pads.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "memory-pad";
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        if (isPlayingBack) return;
        btn.classList.add("lit");
        setTimeout(() => btn.classList.remove("lit"), 160);

        if (p.id === sequence[userIndex]) {
          userIndex += 1;
          statusEl.textContent = `Good! ${userIndex} / ${sequence.length}`;
          if (userIndex >= sequence.length) {
            onWin();
          }
        } else {
          MITAOE.RoastEngine.trigger("newGameFail", { variant: "error" });
          playSequence();
        }
      });
      padButtons.push(btn);
      gridEl.appendChild(btn);
    });

    function generateSequence() {
      sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
    }

    function playSequence() {
      timeouts.forEach(clearTimeout);
      timeouts.length = 0;
      isPlayingBack = true;
      userIndex = 0;
      statusEl.textContent = "Watch closely...";

      sequence.forEach((padId, step) => {
        const t1 = setTimeout(() => {
          padButtons[padId].classList.add("lit");
        }, 350 + step * 550);
        const t2 = setTimeout(() => {
          padButtons[padId].classList.remove("lit");
        }, 350 + step * 550 + 320);
        timeouts.push(t1, t2);
      });

      const tDone = setTimeout(() => {
        isPlayingBack = false;
        statusEl.textContent = "Your turn! Repeat the 4 steps.";
      }, 350 + sequence.length * 550);
      timeouts.push(tDone);
    }

    replayBtn.addEventListener("click", playSequence);
    generateSequence();
    playSequence();

    return () => {
      timeouts.forEach(clearTimeout);
      replayBtn.removeEventListener("click", playSequence);
    };
  }

  const MINI_GAMES = {
    catchButton: renderCatchButtonGame,
    scrambledMath: renderScrambledMathGame,
    fakeCaptcha: renderFakeCaptchaGame,
    precisionSlider: renderPrecisionSliderGame,
    termsScroll: renderTermsScrollGame,
    holdConsciousness: renderHoldToVerifyGame,
    backwardsTyping: renderBackwardsTypingGame,
    bellMemory: renderBellMemoryGame
  };

  function cleanup() {
    clearTimeout(slowGameTimer);
    slowGameTimer = null;
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function launchRandomGame(stageEl, onComplete) {
    cleanup();
    if (!stageEl) return;

    const allKeys = Object.keys(MINI_GAMES);
    // Eligible games that haven't reached their per-visit limit
    let eligible = allKeys.filter(
      (k) => (gamePlayCounts.get(k) || 0) < getMaxPlaysForGame(k)
    );

    if (eligible.length === 0) {
      // Mercy pass if user exhausted every game cap in one marathon visit
      MITAOE.RoastEngine.setVerifySubtitle(
        "You survived every verification challenge in this visit. Claim your mercy pass!"
      );
      stageEl.innerHTML = `
        <div style="text-align:center; padding:18px;">
          <p style="margin-top:0; font-size:13.5px;">All 8 anti-sleep trials exhausted for this visit.</p>
          <button id="mercy-pass-btn" class="btn btn-primary" type="button">Unlock Portal</button>
        </div>
      `;
      const btn = document.getElementById("mercy-pass-btn");
      btn.addEventListener("click", () => {
        if (typeof onComplete === "function") onComplete("mercyPass");
      });
      return;
    }

    // Avoid repeating the immediate previous game if another eligible game exists
    const nonRepeat = eligible.filter((k) => k !== lastGameKey);
    if (nonRepeat.length > 0) {
      eligible = nonRepeat;
    }

    const pickedKey = eligible[Math.floor(Math.random() * eligible.length)];
    lastGameKey = pickedKey;
    gamePlayCounts.set(pickedKey, (gamePlayCounts.get(pickedKey) || 0) + 1);

    const factory = MINI_GAMES[pickedKey];
    activeCleanup = factory(stageEl, () => {
      cleanup();
      if (typeof onComplete === "function") onComplete(pickedKey);
    });

    slowGameTimer = setTimeout(() => {
      MITAOE.RoastEngine.trigger("slowTyping");
    }, 10000);
  }

  MITAOE.MiniGameSuite = {
    MINI_GAMES,
    launchRandomGame,
    cleanup,
    resetVisitLimits
  };
})(window);
