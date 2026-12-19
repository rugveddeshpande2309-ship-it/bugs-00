/**
 * js/roasts.js
 * Harmless Personal Teasing & Vast Sarcastic Roast Library
 * --------------------------------------------------------
 * - 2.5 second (2500ms) toast duration.
 * - Strict cap: no single message repeats more than 2 times per login/visit.
 * - Vast, varied library of college & personal teasing messages with emojis.
 */

(function (global) {
  "use strict";

  const MITAOE = (global.MITAOE = global.MITAOE || {});
  const MAX_REPEATS_PER_VISIT = 2;
  const TOAST_DURATION_MS = 2500;

  /**
   * Vast categorized roast library (100+ unique messages).
   */
  const ROAST_BANK = {
    fakeBadge: [
      "🏷️ Just a label! Shiny gradients distract you faster than Reels at 1 AM.",
      "✨ Just a label! You tapped the prettiest pill with zero hesitation.",
      "💎 Just a label! Hunting shortcuts instead of reading—very end-sem of you.",
      "🪄 Just a label! Sadly, shiny CSS does not add +5% to your attendance.",
      "🎀 Just a label! Plain text links do the heavy lifting, like your quiet lab partner.",
      "🪩 Just a label! Fooled again by a bright button, just like 'easy paper' rumors.",
      "🪙 Just a label! Decorative badge #42 says hi—keep looking for real links!",
      "🍭 Just a label! Eye candy isn't clickable functionality, bestie."
    ],
    mazeWrongWay: [
      "🧭 Wrong turn! Good thing campus buildings have signs, or you'd live in Block A.",
      "🚪 That door only loops backwards—just like your sleep schedule since Sem 1.",
      "🌀 Lost in 4 tabs? Imagine navigating Unit 5 notes the night before finals.",
      "🗺️ Reading the label first saves time. Tell that to your MCQ bubbling hand.",
      "🙃 Going in circles again—same vibe as opening VS Code and checking memes instead.",
      "🚦 Dead end! Reverse Navigation means the label tells you what you're leaving.",
      "🧱 Bonk! That tab points straight back to where you're already standing."
    ],
    backTrap: [
      "🪤 Back Button Trap! Thought Back meant undo? Welcome to an unexpected past stop!",
      "⏪ Plot twist: Back warped you to an older tab you visited earlier—surprise!",
      "🃏 Back Trap sprung! Just like changing your correct MCQ answer at the last minute.",
      "🌀 Temporal portal glitch: Back picked a random stop from your history!",
      "🎭 Never trust Back in a college ERP—it holds grudges from 3 clicks ago."
    ],
    intermediateHome: [
      "🏡 Home Sweet Confusion! This is only the Pre-Home Lobby—keep walking!",
      "🛎️ Welcome to the Campus Transit Hub! Actual Home is one awkward click further.",
      "🚧 Detour! You thought one click on Home skips straight to comfort?",
      "☕ Holding Lobby unlocked! Take a breath before entering the real Home page."
    ],
    themeToggleRoast: [
      "🌙 Dark Mode? Trying to match the vibe of your 74.9% attendance sheet?",
      "☀️ Bright Mode?! Burning your retinas won't wake you up for 8:30 AM class.",
      "🌗 Switching themes won't brighten your CGPA projection, but go off!",
      "😎 Dark Mode active—perfect for pretending to code at 2 AM while scrolling.",
      "🔦 Light Mode on! Now everyone in the back row can see your 74.9% clearly.",
      "🎨 Changing colors like changing electives after week one—indecisive much?",
      "🦇 Entering Batman mode won't finish your lab journal any faster.",
      "🌞 Sunlight mode! Something you haven't seen since exam prep started."
    ],
    swappedArrow: [
      "🔀 Swapped arrows! Left means forward here—directions really aren't your forte.",
      "⬅️➡️ Plot twist: arrows are reversed, just like your productivity after midnight.",
      "🧩 Wrong way! At least now you know how your code feels during a dry run.",
      "🔄 Boundary hit! Try the opposite arrow—like doing the opposite of your gut in viva."
    ],
    missMovingButton: [
      "🎯 Aim shakier than your post-graduation career plan right now.",
      "🫠 Missing buttons the exact same way you miss every internship deadline.",
      "🥤 Caffeine shakes from iced coffee or pure end-sem panic?",
      "🕹️ Reflexes like a sleepy sloth in the back row—lock in!",
      "📉 Whiffed again! Good thing gaming rank isn't printed on your marksheet.",
      "⚡ Too slow! Even the department printer warms up faster than that click.",
      "💻 This cursor accuracy explains why your DSA streak is still at zero.",
      "☕ 3 AM Maggi energy isn't helping your hand-eye coordination today.",
      "📵 You dodge clickable targets better than you dodge 'Any doubts?' in class."
    ],
    wrongMath: [
      "🧮 Wrong! Your scientific calculator just quietly powered itself off in shame.",
      "📐 Math ain't mathing—hoping for step-marking on mental arithmetic?",
      "😵‍💫 Zero logic, 100% blind optimism—pure viva energy right there.",
      "🧾 Incorrect! Your engineering degree is squinting hard at your screen.",
      "📉 Off by a mile! Stop guessing like there are 10 seconds left in an MCQ test.",
      "🤦 Even the friend who borrows pens every exam solved that faster.",
      "🥲 Parents brag about you being an engineer. Let that sink in for a second.",
      "🧠 Imposter syndrome just texted: 'Actually, you might be right to worry.'",
      "📚 Even the 'I studied nothing' topper is side-eyeing that answer."
    ],
    slowTyping: [
      "⏳ Taking forever? Even the campus server went for chai and came back.",
      "🦥 Typing at 2 WPM—hope your project report isn't due tonight.",
      "🕰️ Tick-tock! Your group teammates already submitted without your part.",
      "🐢 Move those fingers! This isn't a 3-hour handwritten theory exam.",
      "😴 Wake up! College Wi-Fi on a rainy Monday responds faster than this.",
      "📅 Moving at the exact speed of your 'I'll start Monday' study plan."
    ],
    hoverHallTicket: [
      "🤨 Bold move hovering here with 74.9% attendance and zero medical notes.",
      "👀 Staring at the button won't magically mint extra lecture hours.",
      "🎟️ Nice hover! Still need to survive the maze and verification first."
    ],
    checkAttendance: [
      "📊 74.9%—forever trapped 0.1% away from inner peace and eligibility.",
      "🥲 Missing 75% by 0.1% hurts worse than a missing semicolon in viva.",
      "📉 One single snoozed 8:30 AM lecture stands between you and happiness."
    ],
    frustrationClicks: [
      "🖱️ Rage-clicking won't boost your Wi-Fi, your CGPA, or your attendance!",
      "😤 Mash that mouse harder—maybe the Exam Cell will feel bad and round up 74.9%.",
      "🧘 Breathe! Aggressive clicking is not an approved academic grievance."
    ],
    miniGameWin: [
      "🏆 Somehow you survived! Screenshot this before the next popup humbles you.",
      "🎉 Passed! That's the highest focus you've shown since orientation week.",
      "👏 Verification cleared! Don't celebrate too hard—another timer is already ticking."
    ],
    decoyClose: [
      "🤡 Fake X! You trust every shiny close button without checking twice, huh?",
      "🚫 Wrong X! Just like changing your correct MCQ answer at the last second.",
      "🎭 Decorative X only—as reliable as 'lecture cancelled' rumors in the class chat.",
      "🔍 Missed the real X! Careful reading clearly isn't on today's agenda.",
      "🚩 Red flag detector broken again? Try the other X button."
    ],
    captchaFail: [
      "🤖 Even the fake bot detector is questioning your guessing strategy.",
      "🎲 Random clicking detected—is this how you handled internal MCQs too?",
      "😵 Wrong tiles! Your confidence-to-accuracy ratio is truly bold.",
      "🫠 Captcha says 'No'—honestly, it felt awkward watching you guess."
    ],
    precisionMiss: [
      "📏 Missed 75% again! Story of every attendance sheet since semester one.",
      "😬 Not quite—stop relying on luck like you rely on grace marks.",
      "🎢 Overcorrected! Steady hands, you're not parking a bike near Gate 2.",
      "📉 Still short of 75%! Maybe ask the slider nicely next time."
    ],
    gaslightError: [
      "😈 Correct! Unfortunately, the server woke up petty and rejected it—do one more!",
      "⚡ Wait—that looked suspiciously competent. Prove it wasn't a lucky guess!",
      "🙃 Right answer, wrong vibe. The portal demands a dramatic encore!",
      "🫠 System Glitch: Answer accepted spiritually, rejected digitally. Try again!"
    ],
    authLoginRoast: [
      "🔐 Wrong credentials! You remember 20 meme handles but forget your PRN password?",
      "🫠 Empty fields? Bringing the exact effort of an empty practical file.",
      "🫣 Login rejected—check Caps Lock or switch to Create Account.",
      "🧠 Memory check failed! Was that password from another semester?"
    ],
    authSignupRoast: [
      "🆕 New account won't erase backlog anxiety or fix that 2 AM sleep schedule.",
      "🔋 Weak password alert—folds faster than your resolve before an 8:30 AM lab.",
      "⌨️ Paste blocked! Type it manually like you actually wrote your own code.",
      "😬 Even your password is procrastinating on meeting all the criteria."
    ],
    phoneCipher: [
      "🔢 Digits scrambled! Finally, a use for all that pattern-matching prep.",
      "🕵️‍♂️ Every key lies except the hints—decode your own phone number!",
      "🧩 Cipher active! Backspace is your only honest friend here."
    ],
    loadingTrap: [
      "😵 Stalled at 99% and blinked out! Authentic campus ERP experience.",
      "🔌 99% timeout! Someone probably tripped over the server room extension cord."
    ],
    portalReset: [
      "🔄 Portal wiped clean! Too bad life lacks a 'Reset Attendance' button too.",
      "🧹 Back to square one—at least this reset didn't cost an exam form fine."
    ],
    error404Roast: [
      "🚧 Error 404! Even the requested page skipped class today.",
      "🔌 404 Not Found! The ERP server wandered off for canteen samosas.",
      "👻 Poof! That page vanished faster than your motivation after mid-sems.",
      "🧻 404! Looks like the server misplaced that page—hit Retry to drag it back."
    ],
    newGameFail: [
      "🫠 Flinched right at the finish line! Steady yourself and try again.",
      "⌨️ Wrong backwards spelling! Reading right-to-left clearly isn't your cheat code.",
      "🧠 Memory slipped faster than formulas 5 minutes into the exam hall!",
      "📜 You didn't scroll to the bottom—classic 'I read the terms' energy."
    ],
    timetableCorrect: [
      "🕵️ Congratulations! You have discovered a scheduling error that the administration has ignored since 2019."
    ],
    timetableWrong: [
      "📅 Your timetable has more confidence than accuracy."
    ],
    sureTrap: [
      "🤨 Hesitating on 'Are you really sure?'—classic syllabus-checking panic!",
      "🧐 Think twice! Once that PDF hits your Downloads folder, there's no pretending you forgot exam dates."
    ],
    professorRoast: [
      "👨‍🏫 Prof. Deshmukh noticed you sneaking out of the tab early!",
      "📋 Attendance radar pinged: attempting to leave without a valid excuse?"
    ],
    generalOverflow: [
      "🫠 Portal is silently judging from the background—keep pushing!",
      "☕ Sip some water and read the labels slowly this time.",
      "📚 Half the maze is just reading what the buttons actually say!",
      "🙃 Another minor inconvenience unlocked. Very authentic college ERP vibes.",
      "📝 Pro tip: Real links look boring; traps look shiny.",
      "⏳ Patience is an engineering elective nobody signs up for."
    ]
  };

  let toastContainerEl = null;
  let bannerTextEl = null;
  let lastClickTarget = null;
  let rapidClickCount = 0;
  let rapidClickTimer = null;
  let slowTypingTimer = null;
  let lastToastTime = 0;

  // Tracks exact message counts per login/visit so nothing repeats > 2 times
  const visitMessageCounts = new Map();

  function getRemainingPool(list) {
    if (!Array.isArray(list) || list.length === 0) return [];
    return list.filter((msg) => (visitMessageCounts.get(msg) || 0) < MAX_REPEATS_PER_VISIT);
  }

  function pickRandom(list) {
    let available = getRemainingPool(list);
    if (available.length === 0) {
      available = getRemainingPool(ROAST_BANK.generalOverflow);
    }
    if (available.length === 0) return "";
    return available[Math.floor(Math.random() * available.length)];
  }

  function resetVisitLimits() {
    visitMessageCounts.clear();
  }

  function init() {
    toastContainerEl = document.getElementById("toast-container");
    bannerTextEl = document.getElementById("roast-banner-text");

    setupFrustrationDetector();
    setupSlowTypingDetector();
  }

  /**
   * Show toast notification (~2.5s) while capping any single message
   * to MAX_REPEATS_PER_VISIT (2) per login/visit.
   */
  function showToast(message, variant = "roast", title, durationMs = TOAST_DURATION_MS) {
    if (!toastContainerEl || !message) return false;

    const currentCount = visitMessageCounts.get(message) || 0;
    if (currentCount >= MAX_REPEATS_PER_VISIT) {
      return false;
    }
    visitMessageCounts.set(message, currentCount + 1);

    const titles = {
      roast: "MIT AOE Portal • Reality Check",
      error: "ERP Alert • Mild Panic",
      success: "System Notice"
    };
    const icons = {
      roast: "😏",
      error: "⚠️",
      success: "✅"
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${variant}`;

    const iconSpan = document.createElement("span");
    iconSpan.className = "toast-icon";
    iconSpan.textContent = icons[variant] || "💬";

    const contentDiv = document.createElement("div");
    contentDiv.className = "toast-content";

    const titleDiv = document.createElement("div");
    titleDiv.className = "toast-title";
    titleDiv.textContent = title || titles[variant] || "Portal Notice";

    const msgDiv = document.createElement("div");
    msgDiv.className = "toast-message";
    msgDiv.textContent = message;

    contentDiv.appendChild(titleDiv);
    contentDiv.appendChild(msgDiv);
    toast.appendChild(iconSpan);
    toast.appendChild(contentDiv);

    while (toastContainerEl.children.length >= 3) {
      toastContainerEl.removeChild(toastContainerEl.firstElementChild);
    }

    toastContainerEl.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(14px)";
      toast.style.transition = "opacity 0.2s, transform 0.2s";
      setTimeout(() => toast.remove(), 220);
    }, durationMs);

    return true;
  }

  function setBanner(message) {
    if (bannerTextEl && message) {
      bannerTextEl.textContent = message;
    }
  }

  function setVerifySubtitle(message) {
    const el = document.getElementById("verify-modal-roast");
    if (el && message) {
      el.textContent = message;
    }
  }

  function trigger(category, options = {}) {
    const msg = pickRandom(ROAST_BANK[category]);
    if (!msg) return "";

    const now = Date.now();
    if (options.throttleMs && now - lastToastTime < options.throttleMs) {
      return msg;
    }
    lastToastTime = now;

    if (options.showToast !== false) {
      showToast(msg, options.variant || "roast", options.title);
    }
    if (options.updateBanner) {
      setBanner(msg);
    }
    if (options.updateVerifySubtitle) {
      setVerifySubtitle(msg);
    }
    return msg;
  }

  function setupFrustrationDetector() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) {
        rapidClickCount = 0;
        lastClickTarget = null;
        return;
      }

      if (btn === lastClickTarget) {
        rapidClickCount += 1;
      } else {
        lastClickTarget = btn;
        rapidClickCount = 1;
      }

      clearTimeout(rapidClickTimer);
      rapidClickTimer = setTimeout(() => {
        rapidClickCount = 0;
        lastClickTarget = null;
      }, 1400);

      if (rapidClickCount === 4) {
        trigger("frustrationClicks", { updateBanner: true });
        rapidClickCount = 0;
      }
    });
  }

  function setupSlowTypingDetector() {
    let lastSlowRoastAt = 0;

    document.addEventListener("input", (e) => {
      const target = e.target;
      if (!target || !target.matches("input[type='text'], input[type='date'], input[type='password']")) {
        return;
      }
      if (target.readOnly) return;

      clearTimeout(slowTypingTimer);
      slowTypingTimer = setTimeout(() => {
        const modal = target.closest(".modal-backdrop");
        if (modal && modal.classList.contains("hidden")) return;
        if (target.value.trim().length > 0 && Date.now() - lastSlowRoastAt > 18000) {
          lastSlowRoastAt = Date.now();
          trigger("slowTyping", { updateBanner: true });
        }
      }, 5500);
    });
  }

  MITAOE.RoastEngine = {
    ROAST_BANK,
    init,
    trigger,
    showToast,
    setBanner,
    setVerifySubtitle,
    resetVisitLimits
  };
})(window);
