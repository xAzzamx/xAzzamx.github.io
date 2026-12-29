const SETTINGS_KEY = "midad.settings";
const HISTORY_KEY = "midad.history";
const BESTS_KEY = "midad.bests";

const DEFAULTS = {
  lang: "ar",
  theme: "ink",
  sound: false,
  mode: "time",
  time: 30,
  words: 25
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSettings() {
  return { ...DEFAULTS, ...read(SETTINGS_KEY, {}) };
}

export function saveSettings(settings) {
  write(SETTINGS_KEY, settings);
}

export function loadHistory() {
  const history = read(HISTORY_KEY, []);
  return Array.isArray(history) ? history : [];
}

export function loadBests() {
  const bests = read(BESTS_KEY, {});
  return bests && typeof bests === "object" ? bests : {};
}

export function bestKey(entry) {
  return [entry.lang, entry.mode, entry.limit, entry.content].join("|");
}

export function recordResult(entry) {
  const history = loadHistory();
  history.unshift(entry);
  write(HISTORY_KEY, history.slice(0, 60));

  const bests = loadBests();
  const key = bestKey(entry);
  const prev = bests[key];
  const isBest = !prev || entry.wpm > prev.wpm + 0.05;
  if (isBest) {
    bests[key] = {
      wpm: entry.wpm,
      accuracy: entry.accuracy,
      at: entry.at
    };
    write(BESTS_KEY, bests);
  }
  return { isBest, best: bests[key] };
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  localStorage.removeItem(BESTS_KEY);
}
