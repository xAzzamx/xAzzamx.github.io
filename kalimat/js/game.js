(function () {
  "use strict";

  var DATA = window.KALIMAT_WORDS;
  var ROWS = 6;
  var COLS = 5;
  var STORE = "kalimat-v1";
  var EPOCH = "2026-01-01";

  var KEY_ROWS = [
    ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج"],
    ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط"],
    ["إدخال", "ئ", "ء", "ؤ", "ر", "ة", "و", "ز", "ظ", "د", "ذ", "حذف"]
  ];

  var LATIN_MAP = {
    q: "ض", w: "ص", e: "ث", r: "ق", t: "ف", y: "غ", u: "ع", i: "ه", o: "خ", p: "ح", "[": "ج",
    a: "ش", s: "س", d: "ي", f: "ب", g: "ل", h: "ا", j: "ت", k: "ن", l: "م", ";": "ك", "'": "ط",
    z: "ئ", x: "ء", c: "ؤ", v: "ر", b: "لا", n: "ى", m: "ة", ",": "و", ".": "ز", "/": "ظ"
  };

  var AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

  var answerByNorm = {};
  var guessSet = {};
  var canonByNorm = {};
  var meaningByWord = DATA.meanings || {};

  DATA.guesses.forEach(function (word) {
    var key = normalize(word);
    guessSet[key] = true;
    if (!canonByNorm[key] || preferCanon(word, canonByNorm[key])) {
      canonByNorm[key] = word;
    }
  });

  DATA.answers.forEach(function (item) {
    answerByNorm[normalize(item.w)] = item;
  });

  var state = {
    mode: "daily",
    guesses: [],
    current: "",
    status: "playing",
    answer: null,
    revealing: false,
    practiceSeed: 0
  };

  var els = {
    board: document.getElementById("board"),
    keyboard: document.getElementById("keyboard"),
    toast: document.getElementById("toast"),
    overlay: document.getElementById("overlay"),
    status: document.getElementById("status-line"),
    puzzleNo: document.getElementById("puzzle-no"),
    modeDaily: document.getElementById("mode-daily"),
    modePractice: document.getElementById("mode-practice"),
    resultBtn: document.getElementById("btn-result")
  };

  function preferCanon(next, prev) {
    var preferred = { "جوائز": 1, "طائرة": 1, "عائلة": 1 };
    if (preferred[next]) return true;
    if (preferred[prev]) return false;
    return /[أإآةىؤئ]/.test(next) && !/[أإآةىؤئ]/.test(prev);
  }

  function normalize(word) {
    return String(word || "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي");
  }

  function lettersOf(word) {
    return Array.from(normalize(word));
  }

  function toArabicDigits(value) {
    return String(value).replace(/\d/g, function (d) { return AR_DIGITS[d]; });
  }

  function riyadhParts(date) {
    var fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    });
    var parts = {};
    fmt.formatToParts(date || new Date()).forEach(function (p) {
      if (p.type !== "literal") parts[p.type] = p.value;
    });
    return parts;
  }

  function todayKey() {
    var p = riyadhParts();
    return p.year + "-" + p.month + "-" + p.day;
  }

  function dayIndex(key) {
    var a = Date.parse(EPOCH + "T00:00:00Z");
    var b = Date.parse(key + "T00:00:00Z");
    return Math.round((b - a) / 86400000);
  }

  function dailyAnswer() {
    var idx = dayIndex(todayKey());
    var list = DATA.answers;
    var safe = ((idx % list.length) + list.length) % list.length;
    return list[safe];
  }

  function randomAnswer() {
    var list = DATA.answers;
    var i = Math.floor(Math.random() * list.length);
    return list[i];
  }

  function loadStore() {
    try {
      return JSON.parse(localStorage.getItem(STORE) || "{}") || {};
    } catch (err) {
      return {};
    }
  }

  function saveStore(data) {
    localStorage.setItem(STORE, JSON.stringify(data));
  }

  function defaultStats() {
    return { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0], lastWinDay: "", lastPlayedDay: "" };
  }

  function getStats() {
    var data = loadStore();
    return Object.assign(defaultStats(), data.stats || {});
  }

  function setStats(stats) {
    var data = loadStore();
    data.stats = stats;
    saveStore(data);
  }

  function persistGame() {
    var data = loadStore();
    if (state.mode === "daily") {
      data.daily = {
        day: todayKey(),
        guesses: state.guesses.slice(),
        status: state.status,
        answer: state.answer.w
      };
    } else {
      data.practice = {
        guesses: state.guesses.slice(),
        status: state.status,
        answer: state.answer.w,
        meaning: state.answer.m,
        en: state.answer.e
      };
    }
    saveStore(data);
  }

  function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    document.getElementById("btn-theme").textContent = next === "dark" ? "☀" : "☾";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "dark" ? "#07141c" : "#f6f0e4");
    var data = loadStore();
    data.theme = next;
    saveStore(data);
  }

  function initTheme() {
    var data = loadStore();
    if (data.theme) {
      applyTheme(data.theme);
      return;
    }
    applyTheme("dark");
  }

  function buildBoard() {
    els.board.innerHTML = "";
    for (var r = 0; r < ROWS; r++) {
      var row = document.createElement("div");
      row.className = "row";
      row.dataset.row = String(r);
      for (var c = 0; c < COLS; c++) {
        var tile = document.createElement("div");
        tile.className = "tile";
        tile.dataset.col = String(c);
        row.appendChild(tile);
      }
      els.board.appendChild(row);
    }
  }

  function buildKeyboard() {
    els.keyboard.innerHTML = "";
    KEY_ROWS.forEach(function (rowKeys) {
      var row = document.createElement("div");
      row.className = "key-row";
      rowKeys.forEach(function (label) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "key" + (label === "إدخال" || label === "حذف" ? " is-wide" : "");
        btn.textContent = label;
        btn.dataset.key = label;
        btn.addEventListener("click", function () { onKey(label); });
        row.appendChild(btn);
      });
      els.keyboard.appendChild(row);
    });
  }

  function rowEl(index) {
    return els.board.querySelector('.row[data-row="' + index + '"]');
  }

  function paintCurrent() {
    var row = rowEl(state.guesses.length);
    if (!row) return;
    var chars = Array.from(state.current);
    for (var c = 0; c < COLS; c++) {
      var tile = row.children[c];
      var ch = chars[c] || "";
      tile.textContent = ch;
      tile.classList.toggle("is-filled", Boolean(ch));
    }
  }

  function scoreGuess(guess, answer) {
    var g = lettersOf(guess);
    var a = lettersOf(answer);
    var result = ["absent", "absent", "absent", "absent", "absent"];
    var used = [false, false, false, false, false];
    var i;
    for (i = 0; i < COLS; i++) {
      if (g[i] === a[i]) {
        result[i] = "correct";
        used[i] = true;
      }
    }
    for (i = 0; i < COLS; i++) {
      if (result[i] === "correct") continue;
      for (var j = 0; j < COLS; j++) {
        if (!used[j] && g[i] === a[j]) {
          result[i] = "present";
          used[j] = true;
          break;
        }
      }
    }
    return result;
  }

  function revealRow(index, guess, answer, animate) {
    var row = rowEl(index);
    var marks = scoreGuess(guess, answer);
    var display = Array.from(canonByNorm[normalize(guess)] || guess);
    for (var c = 0; c < COLS; c++) {
      (function (col) {
        var tile = row.children[col];
        var apply = function () {
          tile.textContent = display[col] || Array.from(guess)[col] || "";
          tile.classList.remove("is-filled");
          tile.classList.add("is-" + marks[col]);
        };
        if (animate) {
          tile.classList.add("is-flip");
          setTimeout(apply, 180);
          setTimeout(function () { tile.classList.remove("is-flip"); }, 460);
        } else {
          apply();
        }
      })(c);
    }
    return marks;
  }

  function updateKeyboard() {
    var rank = { absent: 1, present: 2, correct: 3 };
    var best = {};
    state.guesses.forEach(function (guess) {
      var marks = scoreGuess(guess, state.answer.w);
      var shown = Array.from(guess);
      marks.forEach(function (mark, i) {
        var key = shown[i];
        var variants = [key, normalize(key)];
        if (key === "ا" || key === "أ" || key === "إ" || key === "آ") variants.push("ا", "أ", "إ", "آ");
        if (key === "ي" || key === "ى") variants.push("ي", "ى");
        if (key === "ه" || key === "ة") variants.push("ه", "ة");
        if (key === "و" || key === "ؤ") variants.push("و", "ؤ");
        variants.forEach(function (v) {
          if (!best[v] || rank[mark] > rank[best[v]]) best[v] = mark;
        });
      });
    });
    Array.prototype.forEach.call(els.keyboard.querySelectorAll(".key"), function (btn) {
      var label = btn.dataset.key;
      btn.classList.remove("is-correct", "is-present", "is-absent");
      if (best[label]) btn.classList.add("is-" + best[label]);
    });
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.add("is-on");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () {
      els.toast.classList.remove("is-on");
    }, 1400);
  }

  function shakeRow() {
    var row = rowEl(state.guesses.length);
    if (!row) return;
    row.classList.remove("is-shake");
    void row.offsetWidth;
    row.classList.add("is-shake");
  }

  function openSheet(id) {
    closeSheets();
    document.getElementById(id).hidden = false;
    els.overlay.hidden = false;
  }

  function closeSheets() {
    ["sheet-help", "sheet-stats", "sheet-result", "sheet-about"].forEach(function (id) {
      document.getElementById(id).hidden = true;
    });
    els.overlay.hidden = true;
  }

  function winMessage(tries) {
    return ["مذهل", "رائع", "ممتاز", "أحسنت", "جيد", "نجوت"][tries - 1] || "انتهت الجولة";
  }

  function fillResult() {
    var won = state.status === "won";
    document.getElementById("result-sticker").textContent = won ? "فزت" : "الكلمة";
    document.getElementById("result-title").textContent = won ? winMessage(state.guesses.length) : "حظ أوفر غداً";
    if (state.mode === "practice" && !won) {
      document.getElementById("result-title").textContent = "انتهت المحاولات";
    }
    document.getElementById("result-word").textContent = state.answer.w;
    document.getElementById("result-meaning").textContent = state.answer.m || meaningByWord[state.answer.w] || "";
    document.getElementById("result-en").textContent = state.answer.e || "";
    document.getElementById("btn-again").hidden = state.mode !== "practice";
    document.getElementById("btn-share").hidden = state.mode !== "daily" && state.status === "playing";
    updateCountdown();
  }

  function recordDailyStats() {
    if (state.mode !== "daily") return;
    var stats = getStats();
    var day = todayKey();
    if (stats.lastPlayedDay === day) return;
    stats.played += 1;
    stats.lastPlayedDay = day;
    if (state.status === "won") {
      stats.wins += 1;
      stats.dist[state.guesses.length - 1] += 1;
      var yesterday = dayIndex(day) - 1;
      var last = stats.lastWinDay ? dayIndex(stats.lastWinDay) : null;
      stats.streak = last === yesterday ? stats.streak + 1 : 1;
      stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
      stats.lastWinDay = day;
    } else {
      stats.streak = 0;
    }
    setStats(stats);
  }

  function finishGame() {
    recordDailyStats();
    persistGame();
    els.resultBtn.hidden = false;
    fillResult();
    setTimeout(function () { openSheet("sheet-result"); }, 700);
  }

  function submitGuess() {
    if (state.status !== "playing" || state.revealing) return;
    if (Array.from(state.current).length < COLS) {
      shakeRow();
      showToast("أكمل الحروف الخمسة");
      return;
    }
    var key = normalize(state.current);
    if (!guessSet[key]) {
      shakeRow();
      showToast("ليست في القاموس");
      return;
    }
    var canonical = canonByNorm[key] || state.current;
    state.revealing = true;
    state.guesses.push(canonical);
    state.current = "";
    var index = state.guesses.length - 1;
    revealRow(index, canonical, state.answer.w, true);
    setTimeout(function () {
      updateKeyboard();
      var won = normalize(canonical) === normalize(state.answer.w);
      if (won) {
        state.status = "won";
        rowEl(index).classList.add("is-win");
        finishGame();
      } else if (state.guesses.length >= ROWS) {
        state.status = "lost";
        finishGame();
      } else {
        persistGame();
      }
      state.revealing = false;
    }, 520);
  }

  function onKey(label) {
    if (state.status !== "playing" || state.revealing) return;
    if (label === "إدخال") {
      submitGuess();
      return;
    }
    if (label === "حذف") {
      state.current = Array.from(state.current).slice(0, -1).join("");
      paintCurrent();
      return;
    }
    if (label === "لا") return;
    if (Array.from(state.current).length >= COLS) return;
    state.current += label;
    paintCurrent();
  }

  function renderSavedGuesses() {
    state.guesses.forEach(function (guess, i) {
      revealRow(i, guess, state.answer.w, false);
    });
    updateKeyboard();
    paintCurrent();
  }

  function setModeButtons() {
    var daily = state.mode === "daily";
    els.modeDaily.classList.toggle("is-active", daily);
    els.modePractice.classList.toggle("is-active", !daily);
    els.modeDaily.setAttribute("aria-selected", daily ? "true" : "false");
    els.modePractice.setAttribute("aria-selected", daily ? "false" : "true");
  }

  function startDaily() {
    closeSheets();
    state.mode = "daily";
    state.current = "";
    state.revealing = false;
    state.answer = dailyAnswer();
    var data = loadStore();
    var saved = data.daily;
    if (saved && saved.day === todayKey() && saved.answer === state.answer.w) {
      state.guesses = saved.guesses || [];
      state.status = saved.status || "playing";
    } else {
      state.guesses = [];
      state.status = "playing";
    }
    setModeButtons();
    els.puzzleNo.textContent = toArabicDigits(dayIndex(todayKey()) + 1);
    els.status.innerHTML = "اللغز رقم <span id=\"puzzle-no\">" + toArabicDigits(dayIndex(todayKey()) + 1) + "</span> · توقيت الرياض";
    buildBoard();
    renderSavedGuesses();
    els.resultBtn.hidden = state.status === "playing";
    if (state.status !== "playing") {
      fillResult();
    }
  }

  function startPractice(fresh) {
    closeSheets();
    state.mode = "practice";
    state.current = "";
    state.revealing = false;
    var data = loadStore();
    if (!fresh && data.practice && data.practice.status === "playing" && data.practice.answer) {
      state.answer = {
        w: data.practice.answer,
        m: data.practice.meaning || meaningByWord[data.practice.answer] || "",
        e: data.practice.en || ""
      };
      state.guesses = data.practice.guesses || [];
      state.status = "playing";
    } else {
      state.answer = randomAnswer();
      state.guesses = [];
      state.status = "playing";
    }
    setModeButtons();
    els.status.textContent = "تدريب حر · كلمة عشوائية";
    buildBoard();
    renderSavedGuesses();
    els.resultBtn.hidden = true;
    persistGame();
  }

  function shareText() {
    var lines = [];
    var title = state.mode === "daily"
      ? "كلمة اليوم " + toArabicDigits(dayIndex(todayKey()) + 1)
      : "كلمة اليوم · تدريب";
    var score = state.status === "won" ? toArabicDigits(state.guesses.length) + "/٦" : "X/٦";
    lines.push(title + " " + score);
    lines.push("");
    state.guesses.forEach(function (guess) {
      var marks = scoreGuess(guess, state.answer.w);
      lines.push(marks.map(function (m) {
        if (m === "correct") return "🟩";
        if (m === "present") return "🟨";
        return "⬜";
      }).join(""));
    });
    lines.push("");
    lines.push("العب مجاناً");
    return lines.join("\n");
  }

  function shareResult() {
    if (state.status === "playing") {
      showToast("أكمل الجولة أولاً");
      return;
    }
    var text = shareText();
    var done = function () { showToast("نُسخت النتيجة"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (err) { showToast("تعذر النسخ"); }
    document.body.removeChild(area);
  }

  function renderStats() {
    var stats = getStats();
    var winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
    var grid = document.getElementById("stat-grid");
    grid.innerHTML = "";
    [
      [stats.played, "لعب"],
      [toArabicDigits(winRate) + "٪", "فوز"],
      [stats.streak, "سلسلة"],
      [stats.maxStreak, "أفضل"]
    ].forEach(function (pair) {
      var box = document.createElement("div");
      box.className = "stat";
      box.innerHTML = "<b>" + toArabicDigits(pair[0]) + "</b><span>" + pair[1] + "</span>";
      grid.appendChild(box);
    });
    var dist = document.getElementById("dist");
    dist.innerHTML = "";
    var max = Math.max.apply(null, stats.dist.concat([1]));
    stats.dist.forEach(function (count, i) {
      var row = document.createElement("div");
      row.className = "dist-row";
      var bar = document.createElement("div");
      bar.className = "dist-bar";
      bar.style.width = count ? Math.max(12, Math.round((count / max) * 100)) + "%" : "8%";
      bar.style.opacity = count ? "1" : "0.35";
      bar.textContent = toArabicDigits(count);
      row.innerHTML = "<span>" + toArabicDigits(i + 1) + "</span>";
      row.appendChild(bar);
      dist.appendChild(row);
    });
    updateCountdown();
  }

  function msUntilMidnightRiyadh() {
    var p = riyadhParts();
    var passed = ((Number(p.hour) * 60 + Number(p.minute)) * 60) + Number(p.second);
    return (86400 - passed) * 1000;
  }

  function updateCountdown() {
    var ms = msUntilMidnightRiyadh();
    var total = Math.max(0, Math.floor(ms / 1000));
    var h = String(Math.floor(total / 3600)).padStart(2, "0");
    var m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    var s = String(total % 60).padStart(2, "0");
    var text = "الكلمة التالية بعد " + toArabicDigits(h + ":" + m + ":" + s);
    var a = document.getElementById("countdown");
    var b = document.getElementById("result-countdown");
    if (a) a.textContent = state.mode === "daily" ? text : "التدريب بلا انتظار";
    if (b) b.textContent = state.mode === "daily" ? text : "";
  }

  function onPhysicalKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    var target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
    if (event.key === "Enter") {
      event.preventDefault();
      onKey("إدخال");
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      onKey("حذف");
      return;
    }
    if (event.key === "Escape") {
      closeSheets();
      return;
    }
    var ch = event.key;
    if (/^[\u0600-\u06FF]$/.test(ch)) {
      event.preventDefault();
      onKey(ch);
      return;
    }
    var mapped = LATIN_MAP[ch.toLowerCase()];
    if (mapped && mapped !== "لا") {
      event.preventDefault();
      onKey(mapped);
    }
  }

  function bind() {
    document.getElementById("btn-help").addEventListener("click", function () { openSheet("sheet-help"); });
    document.getElementById("btn-stats").addEventListener("click", function () {
      renderStats();
      openSheet("sheet-stats");
    });
    document.getElementById("btn-about").addEventListener("click", function () { openSheet("sheet-about"); });
    document.getElementById("btn-theme").addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
    els.modeDaily.addEventListener("click", startDaily);
    els.modePractice.addEventListener("click", function () { startPractice(false); });
    document.getElementById("btn-share").addEventListener("click", shareResult);
    document.getElementById("btn-share-stats").addEventListener("click", shareResult);
    document.getElementById("btn-again").addEventListener("click", function () {
      closeSheets();
      startPractice(true);
    });
    els.resultBtn.addEventListener("click", function () {
      fillResult();
      openSheet("sheet-result");
    });
    els.overlay.addEventListener("click", closeSheets);
    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", closeSheets);
    });
    document.addEventListener("keydown", onPhysicalKey);
    setInterval(updateCountdown, 1000);
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function () {});
    });
  }

  function boot() {
    initTheme();
    buildKeyboard();
    bind();
    startDaily();
    registerSW();
    var data = loadStore();
    if (!data.seenHelp) {
      openSheet("sheet-help");
      data.seenHelp = true;
      saveStore(data);
    } else if (state.status !== "playing") {
      openSheet("sheet-result");
    }
  }

  boot();
})();
