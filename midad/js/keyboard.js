const EN_ROWS = [
  [
    { id: "`", label: "`", shift: "~" },
    { id: "1", label: "1", shift: "!" },
    { id: "2", label: "2", shift: "@" },
    { id: "3", label: "3", shift: "#" },
    { id: "4", label: "4", shift: "$" },
    { id: "5", label: "5", shift: "%" },
    { id: "6", label: "6", shift: "^" },
    { id: "7", label: "7", shift: "&" },
    { id: "8", label: "8", shift: "*" },
    { id: "9", label: "9", shift: "(" },
    { id: "0", label: "0", shift: ")" },
    { id: "-", label: "-", shift: "_" },
    { id: "=", label: "=", shift: "+" }
  ],
  [
    { id: "q", label: "q", shift: "Q" },
    { id: "w", label: "w", shift: "W" },
    { id: "e", label: "e", shift: "E" },
    { id: "r", label: "r", shift: "R" },
    { id: "t", label: "t", shift: "T" },
    { id: "y", label: "y", shift: "Y" },
    { id: "u", label: "u", shift: "U" },
    { id: "i", label: "i", shift: "I" },
    { id: "o", label: "o", shift: "O" },
    { id: "p", label: "p", shift: "P" },
    { id: "[", label: "[", shift: "{" },
    { id: "]", label: "]", shift: "}" },
    { id: "\\", label: "\\", shift: "|" }
  ],
  [
    { id: "a", label: "a", shift: "A" },
    { id: "s", label: "s", shift: "S" },
    { id: "d", label: "d", shift: "D" },
    { id: "f", label: "f", shift: "F" },
    { id: "g", label: "g", shift: "G" },
    { id: "h", label: "h", shift: "H" },
    { id: "j", label: "j", shift: "J" },
    { id: "k", label: "k", shift: "K" },
    { id: "l", label: "l", shift: "L" },
    { id: ";", label: ";", shift: ":" },
    { id: "'", label: "'", shift: "\"" }
  ],
  [
    { id: "z", label: "z", shift: "Z" },
    { id: "x", label: "x", shift: "X" },
    { id: "c", label: "c", shift: "C" },
    { id: "v", label: "v", shift: "V" },
    { id: "b", label: "b", shift: "B" },
    { id: "n", label: "n", shift: "N" },
    { id: "m", label: "m", shift: "M" },
    { id: ",", label: ",", shift: "<" },
    { id: ".", label: ".", shift: ">" },
    { id: "/", label: "/", shift: "?" }
  ],
  [{ id: " ", label: "space", shift: " ", wide: true }]
];

const AR_ROWS = [
  [
    { id: "ذ", label: "ذ", shift: "ّ" },
    { id: "1", label: "1", shift: "!" },
    { id: "2", label: "2", shift: "@" },
    { id: "3", label: "3", shift: "#" },
    { id: "4", label: "4", shift: "$" },
    { id: "5", label: "5", shift: "%" },
    { id: "6", label: "6", shift: "^" },
    { id: "7", label: "7", shift: "&" },
    { id: "8", label: "8", shift: "*" },
    { id: "9", label: "9", shift: ")" },
    { id: "0", label: "0", shift: "(" },
    { id: "-", label: "-", shift: "_" },
    { id: "=", label: "=", shift: "+" }
  ],
  [
    { id: "ض", label: "ض", shift: "َ" },
    { id: "ص", label: "ص", shift: "ً" },
    { id: "ث", label: "ث", shift: "ُ" },
    { id: "ق", label: "ق", shift: "ٌ" },
    { id: "ف", label: "ف", shift: "لإ" },
    { id: "غ", label: "غ", shift: "إ" },
    { id: "ع", label: "ع", shift: "`" },
    { id: "ه", label: "ه", shift: "÷" },
    { id: "خ", label: "خ", shift: "×" },
    { id: "ح", label: "ح", shift: "؛" },
    { id: "ج", label: "ج", shift: "<" },
    { id: "د", label: "د", shift: ">" }
  ],
  [
    { id: "ش", label: "ش", shift: "ِ" },
    { id: "س", label: "س", shift: "ٍ" },
    { id: "ي", label: "ي", shift: "]" },
    { id: "ب", label: "ب", shift: "[" },
    { id: "ل", label: "ل", shift: "لأ" },
    { id: "ا", label: "ا", shift: "أ" },
    { id: "ت", label: "ت", shift: "ـ" },
    { id: "ن", label: "ن", shift: "،" },
    { id: "م", label: "م", shift: "/" },
    { id: "ك", label: "ك", shift: ":" },
    { id: "ط", label: "ط", shift: "\"" }
  ],
  [
    { id: "ئ", label: "ئ", shift: "~" },
    { id: "ء", label: "ء", shift: "ْ" },
    { id: "ؤ", label: "ؤ", shift: "}" },
    { id: "ر", label: "ر", shift: "{" },
    { id: "لا", label: "لا", shift: "لآ" },
    { id: "ى", label: "ى", shift: "آ" },
    { id: "ة", label: "ة", shift: "’" },
    { id: "و", label: "و", shift: "," },
    { id: "ز", label: "ز", shift: "." },
    { id: "ظ", label: "ظ", shift: "؟" }
  ],
  [{ id: " ", label: "مسافة", shift: " ", wide: true }]
];

export function layoutFor(lang) {
  return lang === "ar" ? AR_ROWS : EN_ROWS;
}

export function keyIdForChar(ch, lang) {
  if (!ch) return "";
  if (ch === " ") return " ";
  const rows = layoutFor(lang);
  for (const row of rows) {
    for (const key of row) {
      if (key.id === ch || key.label === ch || key.shift === ch) return key.id;
      if (lang === "en" && key.id === ch.toLowerCase()) return key.id;
    }
  }
  if (lang === "ar") {
    if (ch === "أ" || ch === "إ" || ch === "آ" || ch === "ٱ") return "ا";
    if (ch === "،") return "ن";
    if (ch === "؟") return "ظ";
    if (ch === "؛") return "ح";
  }
  return ch;
}

export function renderHeatmap(container, stats, lang) {
  container.replaceChildren();
  container.dir = lang === "ar" ? "rtl" : "ltr";
  const byKey = new Map();
  for (const item of stats) {
    const id = keyIdForChar(item.key, lang);
    const prev = byKey.get(id) || { hits: 0, misses: 0 };
    prev.hits += item.hits;
    prev.misses += item.misses;
    byKey.set(id, prev);
  }

  for (const row of layoutFor(lang)) {
    const rowEl = document.createElement("div");
    rowEl.className = "kb-row";
    for (const key of row) {
      const cell = document.createElement("div");
      cell.className = "kb-key" + (key.wide ? " wide" : "");
      const data = byKey.get(key.id);
      const total = data ? data.hits + data.misses : 0;
      const rate = total ? data.misses / total : 0;
      if (!total) cell.classList.add("idle");
      else if (rate === 0) cell.classList.add("clean");
      else if (rate < 0.15) cell.classList.add("warm");
      else if (rate < 0.35) cell.classList.add("hot");
      else cell.classList.add("miss");
      cell.textContent = key.label;
      cell.title = total ? `${key.label}: ${data.misses}/${total}` : key.label;
      rowEl.append(cell);
    }
    container.append(rowEl);
  }
}

export function weakKeys(stats, lang, limit = 5) {
  return stats
    .filter((item) => item.misses > 0)
    .sort((a, b) => b.errorRate - a.errorRate || b.misses - a.misses)
    .slice(0, limit)
    .map((item) => ({
      label: item.key === " " ? (lang === "ar" ? "مسافة" : "space") : item.key,
      misses: item.misses,
      total: item.total
    }));
}
