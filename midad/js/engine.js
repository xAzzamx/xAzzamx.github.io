export function chars(text) {
  return Array.from(text);
}

export function uniqueWords(list) {
  const seen = new Set();
  const out = [];
  for (const word of list) {
    const clean = word.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function pickWords(list, count, rng = Math.random) {
  const pool = uniqueWords(list);
  const words = [];
  let last = "";
  for (let i = 0; i < count; i += 1) {
    let word = pool[Math.floor(rng() * pool.length)];
    let guard = 0;
    while (word === last && pool.length > 1 && guard < 8) {
      word = pool[Math.floor(rng() * pool.length)];
      guard += 1;
    }
    words.push(word);
    last = word;
  }
  return words;
}

export function quoteWords(text) {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function createSession({ words, mode, limit }) {
  return {
    words: words.slice(),
    typed: words.map(() => ""),
    index: 0,
    startedAt: null,
    endedAt: null,
    mode,
    limit,
    strokes: [],
    samples: [],
    bucketStart: 0,
    bucketChars: 0
  };
}

export function appendWords(session, extra) {
  for (const word of extra) {
    session.words.push(word);
    session.typed.push("");
  }
}

function currentWord(session) {
  return session.words[session.index] || "";
}

function finish(session, now) {
  if (session.endedAt) return;
  session.endedAt = now;
  recordSample(session, now, true);
}

export function maybeFinishTime(session, now) {
  if (session.mode !== "time" || session.startedAt == null || session.endedAt) return false;
  if (now - session.startedAt >= session.limit * 1000) {
    finish(session, session.startedAt + session.limit * 1000);
    return true;
  }
  return false;
}

function ensureStarted(session, now) {
  if (session.startedAt == null) {
    session.startedAt = now;
    session.bucketStart = now;
  }
}

function pushStroke(session, stroke, now) {
  session.strokes.push({ ...stroke, t: now });
  session.bucketChars += 1;
}

export function recordSample(session, now, force = false) {
  if (session.startedAt == null) return;
  const end = session.endedAt || now;
  const elapsed = Math.max(0, end - session.startedAt);
  const windowMs = end - session.bucketStart;
  const second = Math.floor(elapsed / 1000);
  const last = session.samples[session.samples.length - 1];

  if (!force) {
    if (elapsed < 1000 || windowMs < 900) return;
    if (last && last.second === second) return;
  } else if (elapsed <= 0) {
    return;
  } else if (windowMs < 250 && last) {
    last.wpm = liveStats(session, end).wpm;
    return;
  }

  const stats = liveStats(session, end);
  const windowSec = Math.max(windowMs, 250) / 1000;
  const raw = (session.bucketChars / 5) / (windowSec / 60);
  const pointSecond = Math.max(second, 1);
  if (last && last.second === pointSecond) {
    last.wpm = stats.wpm;
    last.raw = raw;
    session.bucketStart = end;
    session.bucketChars = 0;
    return;
  }
  session.samples.push({
    second: pointSecond,
    wpm: stats.wpm,
    raw
  });
  session.bucketStart = end;
  session.bucketChars = 0;
}

export function typeChar(session, ch, now) {
  if (session.endedAt) return { finished: true };
  if (ch === " " || ch === "\u00a0") return typeSpace(session, now);
  if (ch === "\n" || ch === "\t") return { finished: false };
  ensureStarted(session, now);
  if (maybeFinishTime(session, now)) return { finished: true };

  const word = currentWord(session);
  const typed = session.typed[session.index];
  const typedChars = chars(typed);
  const wordChars = chars(word);
  const expected = typedChars.length < wordChars.length ? wordChars[typedChars.length] : null;
  const ok = expected !== null && ch === expected;
  session.typed[session.index] = typed + ch;
  pushStroke(session, {
    ok,
    expected: expected || "",
    typed: ch,
    kind: expected === null ? "extra" : "char"
  }, now);

  if (session.mode !== "time" && session.index === session.words.length - 1) {
    const nowTyped = chars(session.typed[session.index]);
    if (nowTyped.length >= wordChars.length) {
      finish(session, now);
      return { finished: true };
    }
  }
  return { finished: false, ok };
}

function typeSpace(session, now) {
  if (session.endedAt) return { finished: true };
  const typed = session.typed[session.index];
  if (!typed) return { finished: false };
  ensureStarted(session, now);
  if (maybeFinishTime(session, now)) return { finished: true };

  const ok = typed === currentWord(session);
  pushStroke(session, { ok, expected: " ", typed: " ", kind: "space" }, now);

  if (session.index >= session.words.length - 1) {
    if (session.mode !== "time") {
      finish(session, now);
      return { finished: true };
    }
    session.index += 1;
    if (session.index >= session.words.length) {
      session.words.push("");
      session.typed.push("");
    }
    return { finished: false, ok };
  }
  session.index += 1;
  return { finished: false, ok };
}

export function backspace(session) {
  if (session.endedAt) return;
  const typed = session.typed[session.index];
  if (typed) {
    session.typed[session.index] = chars(typed).slice(0, -1).join("");
    return;
  }
  if (session.index > 0) {
    session.index -= 1;
  }
}

export function liveStats(session, now) {
  const end = session.endedAt || now;
  const started = session.startedAt;
  const elapsedMs = started == null ? 0 : Math.max(0, end - started);
  const minutes = elapsedMs / 60000;
  let correct = 0;
  let incorrect = 0;
  for (const stroke of session.strokes) {
    if (stroke.ok) correct += 1;
    else incorrect += 1;
  }
  const total = correct + incorrect;
  const wpm = minutes > 0 ? (correct / 5) / minutes : 0;
  const raw = minutes > 0 ? (total / 5) / minutes : 0;
  const accuracy = total > 0 ? (correct / total) * 100 : 100;
  return {
    wpm,
    raw,
    accuracy,
    errors: incorrect,
    correct,
    incorrect,
    total,
    elapsedMs,
    consistency: consistency(session)
  };
}

export function consistency(session) {
  const raws = session.samples.map((sample) => sample.raw).filter((value) => value > 0);
  if (raws.length < 2) return 100;
  const mean = raws.reduce((sum, value) => sum + value, 0) / raws.length;
  if (mean <= 0) return 100;
  const variance = raws.reduce((sum, value) => sum + (value - mean) ** 2, 0) / raws.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, 100 * (1 - cv)));
}

export function keyStats(session) {
  const map = new Map();
  for (const stroke of session.strokes) {
    const key = stroke.expected || stroke.typed;
    if (!key) continue;
    const entry = map.get(key) || { key, hits: 0, misses: 0 };
    if (stroke.ok) entry.hits += 1;
    else entry.misses += 1;
    map.set(key, entry);
  }
  return [...map.values()].map((entry) => ({
    ...entry,
    total: entry.hits + entry.misses,
    errorRate: entry.hits + entry.misses ? entry.misses / (entry.hits + entry.misses) : 0
  }));
}

export function formatMode(session, lang) {
  if (session.mode === "time") return `${session.limit}${lang === "ar" ? " ث" : "s"}`;
  if (session.mode === "quote") return lang === "ar" ? "اقتباس" : "quote";
  return `${session.limit} ${lang === "ar" ? "كلمات" : "words"}`;
}
