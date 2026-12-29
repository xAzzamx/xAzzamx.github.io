(function () {
  const TEST_AT = new Date("2027-01-04T00:00:00+03:00").getTime();
  const STORE_KEY = "qudurat-jamiyin-v1";
  const LETTERS = ["أ", "ب", "ج", "د"];
  const COMPONENTS = {
    verbal: { name: "اللفظي", mark: "ل", blurb: "علاقات دلالية، وتراكيب، واستيعاب مقروء" },
    quant: { name: "الكمي", mark: "ك", blurb: "حساب وهندسة وتحليل بيانات، بلا آلة حاسبة" },
    critical: { name: "التفكير الناقد", mark: "ن", blurb: "افتراضات، وتقوية الحجة أو إضعافها، وأحكام" },
    figures: { name: "الأشكال", mark: "ش", blurb: "تسلسل، ودوران، وطي، وعلاقات مكانية" },
    logic: { name: "المنطق", mark: "ط", blurb: "استدلال، وترتيب، وشروط، واستبعاد" }
  };
  const TOPICS = {
    analogy: "التناظر اللفظي",
    completion: "إكمال الجمل",
    error: "الخطأ السياقي",
    reading: "استيعاب المقروء",
    arithmetic: "الحساب",
    algebra: "الجبر",
    geometry: "الهندسة",
    stats: "الإحصاء والبيانات",
    comparison: "مقارنة القيم",
    assumption: "الافتراضات",
    strengthen: "تقوية الحجة وإضعافها",
    judge: "الاستنتاج والحكم",
    sequence: "تسلسل الأشكال",
    odd: "الشكل المختلف",
    spatial: "التصور المكاني",
    syllogism: "القياس المنطقي",
    order: "الترتيب",
    condition: "الشروط والاستبعاد"
  };

  const app = document.getElementById("app");
  let bank = { passages: {}, questions: [] };
  let session = null;
  let tick = null;

  function loadStore() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    } catch (err) {
      return {};
    }
  }
  function saveStore(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }
  function store() {
    const data = loadStore();
    data.theme = data.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    data.attempts = data.attempts || {};
    data.wrong = data.wrong || [];
    data.sessions = data.sessions || [];
    data.streak = data.streak || { day: "", count: 0 };
    return data;
  }
  function applyTheme() {
    const theme = store().theme;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').setAttribute("content", theme === "dark" ? "#121612" : "#0e3b36");
  }
  function todayKey() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  }
  function touchStreak() {
    const data = store();
    const today = todayKey();
    if (data.streak.day === today) return;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = y.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
    data.streak.count = data.streak.day === yesterday ? data.streak.count + 1 : 1;
    data.streak.day = today;
    saveStore(data);
  }
  function recordAnswer(qid, correct) {
    const data = store();
    const row = data.attempts[qid] || { seen: 0, correct: 0, wrong: 0 };
    row.seen += 1;
    if (correct) {
      row.correct += 1;
      data.wrong = data.wrong.filter((id) => id !== qid);
    } else {
      row.wrong += 1;
      if (!data.wrong.includes(qid)) data.wrong.push(qid);
    }
    row.lastCorrect = correct;
    data.attempts[qid] = row;
    saveStore(data);
    touchStreak();
  }
  function byId(id) {
    return bank.questions.find((q) => q.id === id);
  }
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function pick(filter, n) {
    return shuffle(bank.questions.filter(filter)).slice(0, n);
  }
  function route() {
    const hash = location.hash.replace(/^#/, "") || "/";
    const parts = hash.split("/").filter(Boolean);
    return { name: parts[0] || "home", a: parts[1], b: parts[2] };
  }
  function setNav() {
    const name = route().name;
    const map = { home: "home", practice: "practice", topic: "practice", run: "practice", mock: "mock", review: "review", stats: "stats", about: "home", result: "mock" };
    document.querySelectorAll(".dock a").forEach((a) => a.classList.toggle("active", a.dataset.nav === map[name]));
  }
  function h(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "disabled") { if (v) node.setAttribute("disabled", ""); }
      else if (v !== undefined && v !== null) node.setAttribute(k, v);
    });
    (children || []).forEach((child) => {
      if (child == null) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }
  function countdownParts() {
    const diff = Math.max(0, TEST_AT - Date.now());
    const sec = Math.floor(diff / 1000);
    return {
      done: diff === 0,
      d: Math.floor(sec / 86400),
      h: Math.floor((sec % 86400) / 3600),
      m: Math.floor((sec % 3600) / 60),
      s: sec % 60
    };
  }
  function renderCountdown(root) {
    const box = root.querySelector("[data-count]");
    if (!box) return;
    const p = countdownParts();
    box.innerHTML = "";
    if (p.done) {
      box.appendChild(h("p", { text: "اليوم موعد الاختبار. راجع بهدوء، ولا آلة حاسبة." }));
      return;
    }
    [["يوم", p.d], ["ساعة", p.h], ["دقيقة", p.m], ["ثانية", p.s]].forEach(([label, value]) => {
      box.appendChild(h("div", {}, [h("b", { text: String(value) }), h("span", { text: label })]));
    });
  }

  function home() {
    const data = store();
    const answered = Object.keys(data.attempts).length;
    const wrap = h("div");
    const hero = h("section", { class: "hero" }, [
      h("p", { class: "kicker", text: "اختبار القدرات العامة للجامعيين" }),
      h("h2", { text: "تدريب عزم قبل ٤ يناير ٢٠٢٧" }),
      h("p", { text: "هذا التطبيق لاختبار الخريجين، لا لاختبار القدرات العامة للثانوي. المكونات خمسة: لفظي، وكمي، وتفكير ناقد، وأشكال، ومنطق." }),
      h("div", { class: "count", "data-count": "" }),
      h("div", { class: "meta-row" }, [
        h("span", { class: "pill", text: "١٢٠ سؤالاً" }),
        h("span", { class: "pill", text: "ستة أقسام" }),
        h("span", { class: "pill", text: "١٢٥ دقيقة" }),
        h("span", { class: "pill", text: "عربي ورقمي" }),
        h("span", { class: "pill", text: "بلا آلة حاسبة" })
      ])
    ]);
    wrap.appendChild(hero);
    wrap.appendChild(h("div", { class: "section-title" }, [h("h3", { text: "المكونات الخمسة" }), h("span", { text: bank.questions.length + " سؤالاً تدريبياً" })]));
    const tiles = h("div", { class: "tiles" });
    Object.entries(COMPONENTS).forEach(([id, c]) => {
      const n = bank.questions.filter((q) => q.component === id).length;
      tiles.appendChild(h("a", { class: "tile", href: "#/practice/" + id }, [
        h("span", { class: "mark", text: c.mark }),
        h("span", {}, [h("b", { text: c.name }), h("small", { text: c.blurb })]),
        h("span", { class: "muted", text: String(n) })
      ]));
    });
    wrap.appendChild(tiles);
    wrap.appendChild(h("div", { class: "actions", style: "margin-top:12px" }, [
      h("a", { class: "btn", href: "#/mock", text: "ابدأ محاكاة" }),
      h("a", { class: "btn secondary", href: "#/about", text: "صيغة الاختبار" })
    ]));
    wrap.appendChild(h("p", { class: "note", text: "أجبت عن " + answered + " سؤالاً مختلفاً. السلسلة الحالية: " + (data.streak.count || 0) + " يوم." }));
    return wrap;
  }

  function about() {
    return h("div", {}, [
      h("section", { class: "card" }, [
        h("h2", { text: "صيغة قدرات الجامعيين" }),
        h("p", { text: "الاسم الرسمي: اختبار القدرات العامة للجامعيين. تقدمه هيئة تقويم التعليم والتدريب عبر المركز الوطني للقياس، ويستهدف خريجي الجامعات وطلاب السنة الأخيرة، ويُطلب للدراسات العليا ولبعض الوظائف." }),
        h("p", { text: "المكونات كما تصفها صفحة الاختبار: اللفظي للعلاقات الدلالية والتراكيب والاستيعاب، والكمي للحساب والهندسة وتحليل البيانات، والتفكير الناقد للتحقق من الافتراضات وإصدار الأحكام، والمنطق لطرق الاستدلال الصحيح، والأشكال للتصور المكاني والعلاقات بين الأشكال." }),
        h("p", { text: "المنشور عن العدد والزمن: ١٢٠ سؤالاً، وستة أقسام، و٢٤ سؤالاً في كل قسم، وساعتان وخمس دقائق. ستة في أربعة وعشرين يساوي ١٤٤، لذلك تعتمد المحاكاة الكاملة هنا على المجموع والزمن المنشورين: ١٢٠ سؤالاً في ١٢٥ دقيقة، موزعة على ستة أقسام، مع ٢٤ سؤالاً من كل مكون حتى تظهر المكونات الخمسة كلها." }),
        h("p", { text: "يختلف عن اختبار الثانوي في الجمهور والغرض والمكونات. اختبار الثانوي لفظي وكمي فقط، بنسختين علمية ونظرية، ويُقدَّم بالعربية أو الإنجليزية، ورقياً أو رقمياً. اختبار الجامعيين يضيف التفكير الناقد والأشكال والمنطق، وهو رقمي وبالعربية فقط." }),
        h("p", { class: "note", text: "الأسئلة هنا أصلية للتدريب، وليست أسئلة قياس. راجع صفحة الهيئة قبل التسجيل، فقد تتغير التفاصيل." })
      ])
    ]);
  }

  function practiceHome() {
    const wrap = h("div");
    wrap.appendChild(h("h2", { text: "تدريب حسب الموضوع" }));
    wrap.appendChild(h("p", { class: "muted", text: "اختر مكوناً ثم موضوعاً. تظهر الإجابة والشرح بعد كل سؤال." }));
    Object.entries(COMPONENTS).forEach(([id, c]) => {
      const topics = [...new Set(bank.questions.filter((q) => q.component === id).map((q) => q.topic))];
      const card = h("section", { class: "card" }, [h("h3", { text: c.name })]);
      const chips = h("div", { class: "chips", style: "margin-top:8px" });
      chips.appendChild(h("a", { class: "btn secondary", href: "#/practice/" + id, text: "كل الموضوع" }));
      topics.forEach((topic) => {
        chips.appendChild(h("a", { class: "btn secondary", href: "#/practice/" + id + "/" + topic, text: TOPICS[topic] || topic }));
      });
      card.appendChild(chips);
      wrap.appendChild(card);
    });
    return wrap;
  }

  function mockHome() {
    return h("div", {}, [
      h("h2", { text: "اختبارات موقوتة" }),
      h("p", { class: "muted", text: "المحاكاة الكاملة تتبع العدد والزمن المنشورين لاختبار الجامعيين. لا يظهر التصحيح قبل التسليم." }),
      h("section", { class: "card" }, [
        h("h3", { text: "محاكاة كاملة" }),
        h("p", { text: "١٢٠ سؤالاً، ٢٤ من كل مكون، في ستة أقسام، خلال ١٢٥ دقيقة." }),
        h("button", { class: "btn block", type: "button", text: "ابدأ المحاكاة الكاملة", onClick: () => startMock("full") })
      ]),
      h("section", { class: "card" }, [
        h("h3", { text: "قسم موقوت" }),
        h("p", { text: "٢٤ سؤالاً من مكون واحد في ٢٥ دقيقة، وهو إيقاع القسم إذا قُسم الزمن على خمسة." }),
        h("div", { class: "chips" }, Object.keys(COMPONENTS).map((id) => h("button", {
          class: "btn secondary", type: "button", text: COMPONENTS[id].name, onClick: () => startMock("section", id)
        })))
      ]),
      h("section", { class: "card" }, [
        h("h3", { text: "اختبار قصير" }),
        h("p", { text: "١٢ سؤالاً مختلطاً في ١٢ دقيقة، للتدريب اليومي." }),
        h("button", { class: "btn secondary block", type: "button", text: "ابدأ الاختبار القصير", onClick: () => startMock("short") })
      ])
    ]);
  }

  function startPractice(component, topic) {
    const questions = pick((q) => q.component === component && (!topic || q.topic === topic), 12);
    session = { mode: "practice", questions, index: 0, answers: {}, locked: false, started: Date.now() };
    if (location.hash !== "#/run/live") location.hash = "#/run/live";
    else render();
  }
  function startMock(kind, component) {
    let questions = [];
    let minutes = 12;
    let sections = 1;
    if (kind === "full") {
      Object.keys(COMPONENTS).forEach((id) => {
        questions = questions.concat(pick((q) => q.component === id, 24));
      });
      questions = shuffle(questions);
      minutes = 125;
      sections = 6;
    } else if (kind === "section") {
      questions = pick((q) => q.component === component, 24);
      minutes = 25;
    } else {
      questions = pick(() => true, 12);
    }
    session = {
      mode: "mock",
      kind,
      questions,
      index: 0,
      answers: {},
      started: Date.now(),
      ends: Date.now() + minutes * 60 * 1000,
      sections,
      sectionSize: Math.ceil(questions.length / sections)
    };
    if (location.hash !== "#/run/live") location.hash = "#/run/live";
    else render();
  }
  function startReview() {
    const ids = store().wrong;
    const questions = ids.map(byId).filter(Boolean);
    if (!questions.length) {
      location.hash = "#/review";
      return;
    }
    session = { mode: "practice", review: true, questions, index: 0, answers: {}, locked: false, started: Date.now() };
    if (location.hash !== "#/run/live") location.hash = "#/run/live";
    else render();
  }

  function currentSection() {
    if (!session || session.mode !== "mock" || session.sections < 2) return null;
    return Math.floor(session.index / session.sectionSize) + 1;
  }

  function finishSession() {
    if (!session) return;
    let score = 0;
    session.questions.forEach((q) => {
      const chosen = session.answers[q.id];
      const correct = chosen === q.answer;
      if (correct) score += 1;
      if (chosen !== undefined) recordAnswer(q.id, correct);
    });
    const data = store();
    data.sessions.unshift({
      at: Date.now(),
      mode: session.mode,
      kind: session.kind || (session.review ? "review" : "practice"),
      score,
      total: session.questions.length
    });
    data.sessions = data.sessions.slice(0, 40);
    saveStore(data);
    const result = { score, total: session.questions.length, questions: session.questions, answers: session.answers };
    session = null;
    sessionStorage.setItem("last-result", JSON.stringify({
      score: result.score,
      total: result.total,
      ids: result.questions.map((q) => q.id),
      answers: result.answers
    }));
    location.hash = "#/result";
  }

  function renderQuestion() {
    const q = session.questions[session.index];
    const wrap = h("div");
    const top = h("div", { class: "section-title" }, [
      h("h3", { text: (COMPONENTS[q.component] || {}).name + " · " + (TOPICS[q.topic] || q.topic) }),
      h("span", { text: "السؤال " + (session.index + 1) + " من " + session.questions.length })
    ]);
    wrap.appendChild(top);
    if (session.mode === "mock") {
      const left = Math.max(0, session.ends - Date.now());
      const mm = String(Math.floor(left / 60000)).padStart(2, "0");
      const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
      const sec = currentSection();
      wrap.appendChild(h("p", { class: "timer", "data-timer": "", text: (sec ? "القسم " + sec + " من " + session.sections + " · " : "") + mm + ":" + ss }));
    }
    const bar = h("div", { class: "progress" }, [h("i", { style: "width:" + (((session.index) / session.questions.length) * 100) + "%" })]);
    wrap.appendChild(bar);
    const card = h("section", { class: "qcard" });
    if (q.passageId && bank.passages[q.passageId]) {
      const p = bank.passages[q.passageId];
      card.appendChild(h("div", { class: "passage" }, [h("b", { text: p.title }), h("p", { text: p.text })]));
    }
    if (q.table) {
      const table = h("table", { class: "data" });
      q.table.forEach((row, i) => {
        const tr = h("tr");
        row.forEach((cell) => tr.appendChild(h(i === 0 ? "th" : "td", { text: cell })));
        table.appendChild(tr);
      });
      card.appendChild(table);
    }
    if (q.figure) card.appendChild(window.QuduratFigures.renderFigure(q.figure, 70));
    card.appendChild(h("p", { class: "stem", text: q.stem }));
    const choices = h("div", { class: "choices" });
    q.choices.forEach((choice, i) => {
      const btn = h("button", { class: "choice", type: "button" });
      btn.appendChild(h("span", { class: "ltr", text: LETTERS[i] }));
      if (q.choiceFigures && q.choiceFigures[i]) {
        const fig = window.QuduratFigures.renderFigure(q.choiceFigures[i], 56);
        fig.style.justifySelf = "center";
        btn.appendChild(fig);
      }
      else btn.appendChild(h("span", { text: choice }));
      const picked = session.answers[q.id] === i;
      if (picked) btn.classList.add("picked");
      if (session.mode === "practice" && session.locked) {
        if (i === q.answer) btn.classList.add("good");
        else if (picked) btn.classList.add("bad");
      }
      btn.addEventListener("click", () => {
        if (session.mode === "practice" && session.locked) return;
        session.answers[q.id] = i;
        if (session.mode === "practice") {
          session.locked = true;
          recordAnswer(q.id, i === q.answer);
        }
        render();
      });
      choices.appendChild(btn);
    });
    card.appendChild(choices);
    if (session.mode === "practice" && session.locked) {
      card.appendChild(h("div", { class: "explain", text: q.explanation }));
    }
    wrap.appendChild(card);
    const actions = h("div", { class: "actions", style: "margin-top:12px" });
    if (session.index > 0 && session.mode === "mock") {
      actions.appendChild(h("button", { class: "btn secondary", type: "button", text: "السابق", onClick: () => { session.index -= 1; render(); } }));
    }
    const last = session.index === session.questions.length - 1;
    if (session.mode === "practice") {
      actions.appendChild(h("button", {
        class: "btn",
        type: "button",
        text: last ? "إنهاء التدريب" : "التالي",
        disabled: !session.locked,
        onClick: () => {
          if (last) finishSession();
          else { session.index += 1; session.locked = false; render(); }
        }
      }));
    } else {
      actions.appendChild(h("button", {
        class: "btn",
        type: "button",
        text: last ? "تسليم الاختبار" : "التالي",
        onClick: () => {
          if (last) finishSession();
          else { session.index += 1; render(); }
        }
      }));
    }
    wrap.appendChild(actions);
    if (session.mode === "quant-note" || q.component === "quant") {
      wrap.appendChild(h("p", { class: "note", text: "حل الكمي بلا آلة حاسبة، كما في الاختبار." }));
    }
    return wrap;
  }

  function reviewPage() {
    const ids = store().wrong;
    const wrap = h("div");
    wrap.appendChild(h("h2", { text: "مراجعة الأخطاء" }));
    if (!ids.length) {
      wrap.appendChild(h("p", { class: "empty", text: "لا توجد أخطاء محفوظة بعد. عندما تخطئ في سؤال يظهر هنا." }));
      return wrap;
    }
    wrap.appendChild(h("p", { class: "muted", text: ids.length + " سؤالاً بانتظار المراجعة." }));
    wrap.appendChild(h("button", { class: "btn block", type: "button", text: "أعد حل الأخطاء", onClick: startReview }));
    const list = h("div", { class: "list", style: "margin-top:10px" });
    ids.map(byId).filter(Boolean).forEach((q) => {
      list.appendChild(h("div", { class: "card" }, [
        h("b", { text: (COMPONENTS[q.component] || {}).name }),
        h("p", { text: q.stem })
      ]));
    });
    wrap.appendChild(list);
    return wrap;
  }

  function statsPage() {
    const data = store();
    const wrap = h("div");
    wrap.appendChild(h("h2", { text: "التقدم المحفوظ" }));
    const attempts = Object.values(data.attempts);
    const seen = attempts.reduce((s, r) => s + r.seen, 0);
    const correct = attempts.reduce((s, r) => s + r.correct, 0);
    wrap.appendChild(h("div", { class: "statgrid" }, [
      h("div", {}, [h("b", { text: String(Object.keys(data.attempts).length) }), h("span", { class: "muted", text: "أسئلة مختلفة" })]),
      h("div", {}, [h("b", { text: seen ? Math.round((correct / seen) * 100) + "%" : "0%" }), h("span", { class: "muted", text: "نسبة الصواب" })]),
      h("div", {}, [h("b", { text: String(data.wrong.length) }), h("span", { class: "muted", text: "أخطاء للمراجعة" })]),
      h("div", {}, [h("b", { text: String(data.streak.count || 0) }), h("span", { class: "muted", text: "أيام متتالية" })])
    ]));
    Object.entries(COMPONENTS).forEach(([id, c]) => {
      const qs = bank.questions.filter((q) => q.component === id);
      let s = 0, crr = 0;
      qs.forEach((q) => {
        const row = data.attempts[q.id];
        if (!row) return;
        s += row.seen;
        crr += row.correct;
      });
      const pct = s ? Math.round((crr / s) * 100) : 0;
      wrap.appendChild(h("section", { class: "card" }, [
        h("b", { text: c.name }),
        h("div", { class: "muted", text: s ? pct + "% من المحاولات" : "لم يبدأ بعد" }),
        h("div", { class: "bar" }, [h("i", { style: "width:" + pct + "%" })])
      ]));
    });
    if (data.sessions.length) {
      wrap.appendChild(h("div", { class: "section-title" }, [h("h3", { text: "آخر الجلسات" })]));
      data.sessions.slice(0, 8).forEach((s) => {
        wrap.appendChild(h("p", { class: "note", text: new Date(s.at).toLocaleString("ar-SA") + " · " + s.score + " من " + s.total }));
      });
    }
    wrap.appendChild(h("button", {
      class: "btn secondary block",
      type: "button",
      text: "مسح التقدم المحفوظ",
      onClick: () => {
        if (confirm("مسح كل التقدم من هذا الجهاز؟")) {
          const theme = store().theme;
          saveStore({ theme });
          render();
        }
      }
    }));
    return wrap;
  }

  function resultPage() {
    let raw = null;
    try { raw = JSON.parse(sessionStorage.getItem("last-result") || "null"); } catch (err) { raw = null; }
    if (!raw) return h("p", { class: "empty", text: "لا توجد نتيجة حديثة." });
    const wrap = h("div");
    wrap.appendChild(h("section", { class: "hero" }, [
      h("h2", { text: "النتيجة " + raw.score + " من " + raw.total }),
      h("p", { text: "هذه نتيجة تدريب، وليست درجة قياس." })
    ]));
    raw.ids.forEach((id, idx) => {
      const q = byId(id);
      if (!q) return;
      const chosen = raw.answers[id];
      const ok = chosen === q.answer;
      wrap.appendChild(h("section", { class: "card" }, [
        h("b", { text: (idx + 1) + ". " + (ok ? "صواب" : "خطأ") }),
        h("p", { text: q.stem }),
        h("p", { class: "muted", text: "إجابتك: " + (chosen === undefined ? "بلا إجابة" : q.choices[chosen]) }),
        h("p", { text: "الصواب: " + q.choices[q.answer] }),
        h("p", { class: "note", text: q.explanation })
      ]));
    });
    wrap.appendChild(h("a", { class: "btn block", href: "#/", text: "العودة للرئيسية" }));
    return wrap;
  }

  function render() {
    setNav();
    const r = route();
    app.innerHTML = "";
    if (r.name === "run" && session) app.appendChild(renderQuestion());
    else if (r.name === "practice" && r.a) { startPractice(r.a, r.b); return; }
    else if (r.name === "practice") app.appendChild(practiceHome());
    else if (r.name === "mock") app.appendChild(mockHome());
    else if (r.name === "review") app.appendChild(reviewPage());
    else if (r.name === "stats") app.appendChild(statsPage());
    else if (r.name === "about") app.appendChild(about());
    else if (r.name === "result") app.appendChild(resultPage());
    else app.appendChild(home());
    renderCountdown(app);
    app.focus();
  }

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const data = store();
    data.theme = data.theme === "dark" ? "light" : "dark";
    saveStore(data);
    applyTheme();
  });

  window.addEventListener("hashchange", () => {
    render();
  });

  applyTheme();
  fetch("data/bank.json").then((res) => res.json()).then((data) => {
    bank = data;
    render();
  }).catch(() => {
    app.textContent = "تعذر تحميل بنك الأسئلة.";
  });

  tick = setInterval(() => {
    renderCountdown(document);
    if (session && session.mode === "mock") {
      if (Date.now() >= session.ends) finishSession();
      else {
        const timer = document.querySelector("[data-timer]");
        if (timer) {
          const left = Math.max(0, session.ends - Date.now());
          const mm = String(Math.floor(left / 60000)).padStart(2, "0");
          const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
          const sec = currentSection();
          timer.textContent = (sec ? "القسم " + sec + " من " + session.sections + " · " : "") + mm + ":" + ss;
        }
      }
    }
  }, 1000);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {});
  }
})();
