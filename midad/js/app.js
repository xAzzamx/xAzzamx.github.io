import { WORDS, QUOTES, UI } from "./content.js";
import {
  appendWords,
  backspace,
  chars,
  createSession,
  formatMode,
  keyStats,
  liveStats,
  maybeFinishTime,
  pickWords,
  quoteWords,
  recordSample,
  typeChar
} from "./engine.js";
import { playKey, playSpace, unlockAudio } from "./audio.js";
import { drawChart } from "./chart.js";
import { renderHeatmap, weakKeys } from "./keyboard.js";
import { saveResultCard } from "./share.js";
import {
  bestKey,
  clearHistory,
  loadBests,
  loadHistory,
  loadSettings,
  recordResult,
  saveSettings
} from "./storage.js";

const THEMES = ["ink", "sahifa", "bustan", "layl", "fajr"];
const TIME_OPTIONS = [15, 30, 60, 120];
const WORD_OPTIONS = [10, 25, 50, 100];

const els = {
  tagline: document.getElementById("tagline"),
  langAr: document.getElementById("langAr"),
  langEn: document.getElementById("langEn"),
  theme: document.getElementById("theme"),
  themeLabel: document.getElementById("themeLabel"),
  sound: document.getElementById("sound"),
  modes: document.getElementById("modes"),
  lengths: document.getElementById("lengths"),
  timer: document.getElementById("timer"),
  timerLabel: document.getElementById("timerLabel"),
  liveWpm: document.getElementById("liveWpm"),
  liveAcc: document.getElementById("liveAcc"),
  liveErr: document.getElementById("liveErr"),
  wpmLabel: document.getElementById("wpmLabel"),
  accLabel: document.getElementById("accLabel"),
  errLabel: document.getElementById("errLabel"),
  restart: document.getElementById("restart"),
  stage: document.getElementById("stage"),
  words: document.getElementById("words"),
  capture: document.getElementById("capture"),
  hint: document.getElementById("hint"),
  echo: document.getElementById("echo"),
  results: document.getElementById("results"),
  bestBadge: document.getElementById("bestBadge"),
  resultWpm: document.getElementById("resultWpm"),
  resultWpmLabel: document.getElementById("resultWpmLabel"),
  resultAcc: document.getElementById("resultAcc"),
  resultRaw: document.getElementById("resultRaw"),
  resultErr: document.getElementById("resultErr"),
  resultCon: document.getElementById("resultCon"),
  resultAccLabel: document.getElementById("resultAccLabel"),
  resultRawLabel: document.getElementById("resultRawLabel"),
  resultErrLabel: document.getElementById("resultErrLabel"),
  resultConLabel: document.getElementById("resultConLabel"),
  quoteSource: document.getElementById("quoteSource"),
  chartTitle: document.getElementById("chartTitle"),
  chart: document.getElementById("chart"),
  heatTitle: document.getElementById("heatTitle"),
  heatmap: document.getElementById("heatmap"),
  weak: document.getElementById("weak"),
  again: document.getElementById("again"),
  share: document.getElementById("share"),
  bestTitle: document.getElementById("bestTitle"),
  bestValue: document.getElementById("bestValue"),
  bestMeta: document.getElementById("bestMeta"),
  historyTitle: document.getElementById("historyTitle"),
  history: document.getElementById("history"),
  clear: document.getElementById("clear"),
  footer: document.getElementById("footer")
};

let settings = loadSettings();
let session = null;
let quoteMeta = null;
let lastResult = null;
let keydownHandledAt = 0;
let composing = false;
let handledDelete = false;
let tick = 0;
let focused = false;

function t() {
  return UI[settings.lang];
}

function formatWhen(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function themeColors() {
  const style = getComputedStyle(document.documentElement);
  return {
    bg: style.getPropertyValue("--bg").trim(),
    sheet: style.getPropertyValue("--sheet").trim(),
    ink: style.getPropertyValue("--ink").trim(),
    muted: style.getPropertyValue("--muted").trim(),
    accent: style.getPropertyValue("--accent").trim(),
    line: style.getPropertyValue("--line").trim()
  };
}

function applyChrome() {
  const copy = t();
  const rtl = settings.lang === "ar";
  document.documentElement.lang = settings.lang;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.documentElement.dataset.theme = settings.theme;
  document.title = rtl ? "مداد" : "Midad";
  els.tagline.textContent = copy.tagline;
  els.themeLabel.textContent = copy.theme;
  els.sound.textContent = settings.sound ? copy.soundOn : copy.soundOff;
  els.sound.setAttribute("aria-pressed", settings.sound ? "true" : "false");
  els.langAr.setAttribute("aria-pressed", settings.lang === "ar" ? "true" : "false");
  els.langEn.setAttribute("aria-pressed", settings.lang === "en" ? "true" : "false");
  els.langAr.classList.toggle("active", settings.lang === "ar");
  els.langEn.classList.toggle("active", settings.lang === "en");
  els.wpmLabel.textContent = copy.wpm;
  els.accLabel.textContent = copy.accuracy;
  els.errLabel.textContent = copy.errors;
  els.restart.textContent = copy.restart;
  els.hint.textContent = focused ? copy.hint : copy.tap;
  els.again.textContent = copy.again;
  els.share.textContent = copy.share;
  els.bestTitle.textContent = copy.personalBest;
  els.historyTitle.textContent = copy.history;
  els.clear.textContent = copy.clear;
  els.footer.textContent = copy.footer;
  els.chartTitle.textContent = copy.chart;
  els.heatTitle.textContent = copy.heatmap;
  els.resultWpmLabel.textContent = copy.wpm;
  els.resultAccLabel.textContent = copy.accuracy;
  els.resultRawLabel.textContent = copy.raw;
  els.resultErrLabel.textContent = copy.errors;
  els.resultConLabel.textContent = copy.consistency;
  els.capture.lang = settings.lang;
  els.capture.dir = rtl ? "rtl" : "ltr";
  els.words.dir = rtl ? "rtl" : "ltr";

  els.theme.replaceChildren();
  for (const theme of THEMES) {
    const option = document.createElement("option");
    option.value = theme;
    option.textContent = copy.themes[theme];
    option.selected = theme === settings.theme;
    els.theme.append(option);
  }

  const modeButtons = els.modes.querySelectorAll("button");
  modeButtons[0].textContent = copy.time;
  modeButtons[1].textContent = copy.words;
  modeButtons[2].textContent = copy.quotes;
  modeButtons.forEach((button) => {
    const on = button.dataset.mode === settings.mode;
    button.classList.toggle("active", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });

  renderLengths();
  renderLedger();
}

function renderLengths() {
  els.lengths.replaceChildren();
  if (settings.mode === "quote") return;
  const options = settings.mode === "time" ? TIME_OPTIONS : WORD_OPTIONS;
  const current = settings.mode === "time" ? settings.time : settings.words;
  for (const value of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip" + (value === current ? " active" : "");
    button.textContent = settings.mode === "time" ? `${value}${t().seconds}` : String(value);
    button.addEventListener("click", () => {
      if (settings.mode === "time") settings.time = value;
      else settings.words = value;
      saveSettings(settings);
      startTest();
    });
    els.lengths.append(button);
  }
}

function buildWords() {
  quoteMeta = null;
  if (settings.mode === "quote") {
    const list = QUOTES[settings.lang];
    quoteMeta = list[Math.floor(Math.random() * list.length)];
    return quoteWords(quoteMeta.text);
  }
  const count = settings.mode === "time" ? 40 : settings.words;
  return pickWords(WORDS[settings.lang], count);
}

function startTest() {
  stopTick();
  const words = buildWords();
  const limit = settings.mode === "time" ? settings.time : words.length;
  session = createSession({ words, mode: settings.mode, limit });
  lastResult = null;
  els.results.hidden = true;
  els.stage.hidden = false;
  document.body.classList.remove("typing");
  renderWords();
  updateLive(performance.now());
  applyChrome();
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (!coarse || focused) focusCapture();
}

function ensureWordBuffer() {
  if (!session || settings.mode !== "time" || session.endedAt) return;
  const remaining = session.words.length - session.index;
  if (remaining < 16) {
    appendWords(session, pickWords(WORDS[settings.lang], 24));
  }
}

function textWidth(text, font) {
  const canvas = textWidth.canvas || (textWidth.canvas = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  ctx.font = font;
  return ctx.measureText(text).width;
}

function prefixMatches(typed, target) {
  const n = Math.min(typed.length, target.length);
  for (let i = 0; i < n; i += 1) {
    if (typed[i] !== target[i]) return false;
  }
  return typed.length <= target.length;
}

function renderWords() {
  if (!session) return;
  els.words.replaceChildren();
  const rtl = settings.lang === "ar";
  session.words.forEach((word, wordIndex) => {
    if (!word) return;
    const wordEl = document.createElement("span");
    const current = wordIndex === session.index;
    wordEl.className = "word" + (current ? " current" : "") + (wordIndex < session.index ? " done" : "");
    const typed = chars(session.typed[wordIndex] || "");
    const target = chars(word);

    if (rtl) {
      const text = document.createElement("span");
      text.className = "word-text";
      const extras = typed.length > target.length ? typed.slice(target.length).join("") : "";
      text.textContent = word + extras;
      if (wordIndex < session.index || current) {
        const typedWord = session.typed[wordIndex] || "";
        if (wordIndex < session.index && typedWord === word) text.classList.add("ok");
        else if ((wordIndex < session.index || current) && typedWord && !prefixMatches(typed, target)) text.classList.add("bad");
        else if (current && typedWord && prefixMatches(typed, target)) text.classList.add("ok");
      }
      wordEl.append(text);
      if (current) {
        const caret = document.createElement("span");
        caret.className = "caret";
        wordEl.append(caret);
        const extras = typed.length > target.length ? typed.slice(target.length).join("") : "";
        const caretText = typed.length <= target.length
          ? target.slice(0, typed.length).join("")
          : word + extras;
        requestAnimationFrame(() => placeJoinedCaret(wordEl, text, caret, caretText, true));
      }
    } else {
      const max = Math.max(typed.length, target.length);
      for (let i = 0; i < max; i += 1) {
        const letter = document.createElement("span");
        letter.className = "letter";
        if (i < typed.length && i < target.length) {
          letter.textContent = target[i];
          letter.classList.add(typed[i] === target[i] ? "ok" : "bad");
        } else if (i < typed.length) {
          letter.textContent = typed[i];
          letter.classList.add("extra");
        } else {
          letter.textContent = target[i];
          if (wordIndex < session.index) letter.classList.add("bad");
        }
        wordEl.append(letter);
      }
      if (current) {
        const caret = document.createElement("span");
        caret.className = "caret";
        wordEl.append(caret);
        placeLetterCaret(wordEl, caret, typed.length);
      }
    }
    els.words.append(wordEl);
  });

  const currentTyped = session.typed[session.index] || "";
  const currentTarget = session.words[session.index] || "";
  const typedChars = chars(currentTyped);
  const targetChars = chars(currentTarget);
  const mismatch = typedChars.some((ch, i) => ch !== targetChars[i]);
  if (mismatch && currentTyped) {
    els.echo.hidden = false;
    els.echo.textContent = currentTyped;
  } else {
    els.echo.hidden = true;
    els.echo.textContent = "";
  }

  const currentEl = els.words.querySelector(".word.current");
  if (currentEl) {
    els.words.scrollTop = Math.max(0, currentEl.offsetTop - 8);
  }
}

function placeJoinedCaret(wordEl, textEl, caret, typed, rtl) {
  const font = getComputedStyle(textEl).font;
  const typedWidth = textWidth(typed, font);
  if (rtl) {
    caret.style.left = `${textEl.offsetLeft + textEl.offsetWidth - typedWidth}px`;
  } else {
    caret.style.left = `${textEl.offsetLeft + typedWidth}px`;
  }
}

function placeLetterCaret(wordEl, caret, offset) {
  const letters = [...wordEl.querySelectorAll(".letter")];
  if (!letters.length) {
    caret.style.left = "0px";
    return;
  }
  if (offset <= 0) {
    caret.style.left = `${letters[0].offsetLeft}px`;
    return;
  }
  const prev = letters[Math.min(offset, letters.length) - 1];
  if (offset >= letters.length) {
    caret.style.left = `${prev.offsetLeft + prev.offsetWidth}px`;
  } else {
    caret.style.left = `${letters[offset].offsetLeft}px`;
  }
}

function updateLive(now) {
  if (!session) return;
  maybeFinishTime(session, now);
  if (session.startedAt != null && !session.endedAt) recordSample(session, now);
  const stats = liveStats(session, now);
  els.liveWpm.textContent = String(Math.round(stats.wpm));
  els.liveAcc.textContent = String(Math.round(stats.accuracy));
  els.liveErr.textContent = String(stats.errors);
  if (settings.mode === "time") {
    const left = session.startedAt != null
      ? Math.max(0, Math.ceil(settings.time - stats.elapsedMs / 1000))
      : settings.time;
    els.timer.textContent = String(left);
    els.timerLabel.textContent = t().time;
  } else {
    const shown = session.endedAt ? session.words.length : Math.min(session.index, session.words.length);
    els.timer.textContent = `${shown}/${session.words.length}`;
    els.timerLabel.textContent = settings.mode === "quote" ? t().quotes : t().words;
  }
  document.body.classList.toggle("typing", session.startedAt != null && !session.endedAt);
  if (session.endedAt) showResults();
}

function startTick() {
  stopTick();
  tick = window.setInterval(() => updateLive(performance.now()), 200);
}

function stopTick() {
  if (tick) window.clearInterval(tick);
  tick = 0;
}

function onChar(ch) {
  if (!session || session.endedAt || els.results.hidden === false) return;
  unlockAudio();
  const now = performance.now();
  const before = session.startedAt;
  const result = typeChar(session, ch, now);
  if (before == null && session.startedAt != null) startTick();
  if (ch === " " || ch === "\u00a0") playSpace(settings.sound);
  else playKey(result.ok !== false, settings.sound);
  ensureWordBuffer();
  renderWords();
  updateLive(now);
}

function onBackspace() {
  if (!session || session.endedAt) return;
  backspace(session);
  renderWords();
}

function showResults() {
  if (!session || !session.endedAt || lastResult) return;
  stopTick();
  const stats = liveStats(session, session.endedAt);
  const entry = {
    at: Date.now(),
    lang: settings.lang,
    mode: settings.mode,
    limit: settings.mode === "time" ? settings.time : session.words.length,
    content: settings.mode === "quote" ? "quote" : "words",
    wpm: stats.wpm,
    raw: stats.raw,
    accuracy: stats.accuracy,
    errors: stats.errors,
    consistency: stats.consistency
  };
  const saved = recordResult(entry);
  lastResult = { ...entry, modeLabel: formatMode(session, settings.lang), samples: session.samples.slice() };
  els.stage.hidden = true;
  els.results.hidden = false;
  els.capture.blur();
  els.resultWpm.textContent = String(Math.round(stats.wpm));
  els.resultAcc.textContent = `${stats.accuracy.toFixed(0)}%`;
  els.resultRaw.textContent = String(Math.round(stats.raw));
  els.resultErr.textContent = String(stats.errors);
  els.resultCon.textContent = `${Math.round(stats.consistency)}%`;
  els.bestBadge.hidden = !saved.isBest;
  els.bestBadge.textContent = t().newBest;
  if (quoteMeta) {
    els.quoteSource.hidden = false;
    els.quoteSource.textContent = `${t().source}: ${quoteMeta.source}`;
  } else {
    els.quoteSource.hidden = true;
  }
  drawChart(els.chart, session.samples, themeColors());
  const statsByKey = keyStats(session);
  renderHeatmap(els.heatmap, statsByKey, settings.lang);
  const weak = weakKeys(statsByKey, settings.lang);
  els.weak.textContent = weak.length
    ? `${t().weak}: ${weak.map((item) => `${item.label} (${item.misses})`).join(" · ")}`
    : "";
  renderLedger();
  document.body.classList.remove("typing");
}

function renderLedger() {
  const copy = t();
  const bests = loadBests();
  const probe = {
    lang: settings.lang,
    mode: settings.mode,
    limit: settings.mode === "time" ? settings.time : settings.mode === "quote" ? 0 : settings.words,
    content: settings.mode === "quote" ? "quote" : "words"
  };
  let best = bests[bestKey(probe)];
  if (settings.mode === "quote") {
    best = Object.entries(bests)
      .filter(([key]) => key.startsWith(`${settings.lang}|quote|`))
      .map(([, value]) => value)
      .sort((a, b) => b.wpm - a.wpm)[0];
  }
  if (best) {
    els.bestValue.textContent = String(Math.round(best.wpm));
    els.bestMeta.textContent = `${Math.round(best.accuracy)}% · ${formatWhen(best.at)}`;
    els.bestMeta.dir = "ltr";
  } else {
    els.bestValue.textContent = "0";
    els.bestMeta.textContent = copy.noBest;
  }

  const history = loadHistory();
  els.history.replaceChildren();
  if (!history.length) {
    const empty = document.createElement("li");
    empty.textContent = copy.emptyHistory;
    els.history.append(empty);
    return;
  }
  for (const item of history.slice(0, 12)) {
    const li = document.createElement("li");
    const mode = item.mode === "time"
      ? `${item.limit}${copy.seconds}`
      : item.mode === "quote"
        ? copy.modeQuote
        : `${item.limit} ${copy.words}`;
    li.innerHTML = "";
    const left = document.createElement("span");
    left.textContent = `${Math.round(item.wpm)} ${copy.wpm}`;
    const right = document.createElement("span");
    right.className = "meta";
    right.dir = "ltr";
    right.textContent = `${Math.round(item.accuracy)}% · ${mode} · ${item.lang === "ar" ? copy.langAr : copy.langEn}`;
    li.append(left, right);
    els.history.append(li);
  }
}

function focusCapture() {
  els.capture.focus({ preventScroll: true });
}

function fitKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty("--kb", `${covered}px`);
  if (covered > 80 && session && !session.endedAt) {
    els.words.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function bindInput() {
  els.capture.addEventListener("focus", () => {
    focused = true;
    els.hint.textContent = t().hint;
  });
  els.capture.addEventListener("blur", () => {
    focused = false;
    if (els.results.hidden) els.hint.textContent = t().tap;
  });

  els.stage.addEventListener("pointerdown", (event) => {
    if (event.target === els.capture) return;
    event.preventDefault();
    focusCapture();
  });

  els.capture.addEventListener("keydown", (event) => {
    if (event.key === "Tab") return;
    if (event.key === "Escape") {
      event.preventDefault();
      startTest();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Backspace") {
      event.preventDefault();
      keydownHandledAt = performance.now();
      onBackspace();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      return;
    }
    if (event.key.length === 1) {
      event.preventDefault();
      keydownHandledAt = performance.now();
      onChar(event.key);
    }
  });

  els.capture.addEventListener("compositionstart", () => {
    composing = true;
  });
  els.capture.addEventListener("compositionend", (event) => {
    composing = false;
    const text = event.data || "";
    els.capture.value = "";
    for (const ch of chars(text)) onChar(ch);
  });

  els.capture.addEventListener("beforeinput", (event) => {
    if (event.inputType === "insertFromPaste" || event.inputType === "insertFromDrop") {
      event.preventDefault();
      return;
    }
    if (performance.now() - keydownHandledAt < 80) return;
    if (event.inputType === "deleteContentBackward" || event.inputType === "deleteContentForward") {
      event.preventDefault();
      handledDelete = true;
      onBackspace();
    }
  });

  els.capture.addEventListener("input", () => {
    if (composing) return;
    if (performance.now() - keydownHandledAt < 80 || handledDelete) {
      handledDelete = false;
      els.capture.value = "";
      return;
    }
    const value = els.capture.value;
    els.capture.value = "";
    if (!value) return;
    for (const ch of chars(value)) onChar(ch);
  });

  els.capture.addEventListener("paste", (event) => event.preventDefault());
}

function bindChrome() {
  els.langAr.addEventListener("click", () => {
    settings.lang = "ar";
    saveSettings(settings);
    startTest();
  });
  els.langEn.addEventListener("click", () => {
    settings.lang = "en";
    saveSettings(settings);
    startTest();
  });
  els.theme.addEventListener("change", () => {
    settings.theme = els.theme.value;
    saveSettings(settings);
    applyChrome();
    if (lastResult) drawChart(els.chart, lastResult.samples, themeColors());
  });
  els.sound.addEventListener("click", () => {
    settings.sound = !settings.sound;
    saveSettings(settings);
    applyChrome();
    if (settings.sound) {
      unlockAudio();
      playKey(true, true);
    }
  });
  els.modes.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-mode]");
    if (!button) return;
    settings.mode = button.dataset.mode;
    saveSettings(settings);
    startTest();
  });
  els.restart.addEventListener("click", () => {
    startTest();
    focusCapture();
  });
  els.again.addEventListener("click", () => {
    startTest();
    focusCapture();
  });
  els.share.addEventListener("click", async () => {
    if (!lastResult) return;
    const ok = await saveResultCard(lastResult, themeColors());
    if (ok) els.share.textContent = t().shared;
  });
  els.clear.addEventListener("click", () => {
    if (!loadHistory().length) return;
    if (window.confirm(t().clearConfirm)) {
      clearHistory();
      renderLedger();
    }
  });
  window.addEventListener("resize", () => {
    if (lastResult) drawChart(els.chart, lastResult.samples, themeColors());
    fitKeyboard();
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitKeyboard);
    window.visualViewport.addEventListener("scroll", fitKeyboard);
  }
}

applyChrome();
bindChrome();
bindInput();
startTest();
document.fonts.ready.then(() => renderWords());

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  });
}
