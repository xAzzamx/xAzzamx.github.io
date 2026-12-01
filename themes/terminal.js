ThemeEngine.register("terminal", function(root){
  var E = ThemeEngine, S = E.site, reduce = E.reduce;
  var cmds = [
    ["whoami", {en:"whoami", ar:"من أنا"}],
    ["about", {en:"about", ar:"نبذة"}],
    ["education", {en:"education", ar:"تعليم"}],
    ["experience", {en:"experience", ar:"خبرة"}],
    ["projects", {en:"projects", ar:"مشاريع"}],
    ["skills", {en:"skills", ar:"مهارات"}],
    ["certificates", {en:"certificates", ar:"شهادات"}],
    ["contact", {en:"contact", ar:"تواصل"}]
  ];
  var cmd = E.page === "certs" ? "certificates" : "whoami";
  var bar = E.h("nav", "term-cmds");
  var screen = E.h("div", "term-screen");
  var prompt = E.h("p", "term-prompt");
  var out = E.h("div", "term-out");
  var fxTimer = null;
  var cmdsDone = false;
  var GLYPH_EN = "abcdefghijklmnopqrstuvwxyz";
  var GLYPH_ENU = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var GLYPH_AR = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
  function stopFx(){ if (fxTimer){ clearInterval(fxTimer); fxTimer = null; } }
  function graphemes(str){
    try {
      if (window.Intl && Intl.Segmenter) {
        return Array.from(new Intl.Segmenter(undefined, {granularity:"grapheme"}).segment(str), function(part){ return part.segment; });
      }
    } catch (err) {}
    return Array.from(str);
  }
  function scramble(ch){
    var pool = GLYPH_EN;
    if (/[\u0600-\u06FF]/.test(ch)) pool = GLYPH_AR;
    else if (/[A-Z]/.test(ch)) pool = GLYPH_ENU;
    var pick = pool.charAt(Math.floor(Math.random() * pool.length));
    return pick === ch.charAt(0) ? pool.charAt((pool.indexOf(pick) + 3) % pool.length) : pick;
  }
  function arm(el){
    var real = el.textContent;
    if (!real || !/[A-Za-z\u0600-\u06FF]/.test(real)) return null;
    var chars = graphemes(real);
    var wrap = document.createElement("span");
    wrap.className = "term-decrypt";
    var hold = document.createElement("span");
    hold.className = "term-hold";
    hold.textContent = real;
    hold.setAttribute("aria-hidden", "true");
    var ghost = document.createElement("span");
    ghost.className = "term-ghost";
    ghost.setAttribute("aria-hidden", "true");
    var sr = document.createElement("span");
    sr.className = "term-sr";
    sr.textContent = real;
    wrap.appendChild(hold);
    wrap.appendChild(ghost);
    wrap.appendChild(sr);
    el.textContent = "";
    el.appendChild(wrap);
    return {el:el, ghost:ghost, real:real, chars:chars};
  }
  function visible(el){
    if (el.classList.contains("l-en")) return !E.isAr();
    if (el.classList.contains("l-ar")) return E.isAr();
    return true;
  }
  function collect(includeCmds){
    var nodes = [];
    var sel = ".term-prompt, .term-line, .term-out h2, .term-go .l-en, .term-go .l-ar, .term-row h3 .l-en, .term-row h3 .l-ar, .term-screen form button .l-en, .term-screen form button .l-ar";
    if (includeCmds) sel += ", .term-cmd .l-en, .term-cmd .l-ar";
    root.querySelectorAll(sel).forEach(function(el){ if (visible(el)) nodes.push(el); });
    return nodes;
  }
  function play(nodes){
    stopFx();
    if (reduce) return;
    var jobs = [];
    nodes.forEach(function(el){ var job = arm(el); if (job) jobs.push(job); });
    if (!jobs.length) return;
    var start = Date.now();
    var dur = 1500;
    function tick(){
      if (!root.isConnected){ stopFx(); return; }
      var t = Math.min(1, (Date.now() - start) / dur);
      var i, j, s, ch, n;
      for (i = 0; i < jobs.length; i++){
        if (t >= 1){ jobs[i].el.textContent = jobs[i].real; continue; }
        n = Math.floor(t * jobs[i].chars.length);
        s = "";
        for (j = 0; j < jobs[i].chars.length; j++){
          ch = jobs[i].chars[j];
          s += (j < n || !/[A-Za-z\u0600-\u06FF]/.test(ch)) ? ch : scramble(ch);
        }
        jobs[i].ghost.textContent = s;
      }
      if (t >= 1) stopFx();
    }
    tick();
    fxTimer = setInterval(tick, 50);
  }
  function setPrompt(){
    prompt.textContent = "azzam@portfolio:~$ " + cmd;
  }
  function line(text){ return E.h("p", "term-line", text); }
  function show(){
    stopFx();
    out.textContent = "";
    setPrompt();
    if (cmd === "whoami"){
      out.appendChild(line(E.t(S.name)));
      out.appendChild(line(E.t(S.role)));
      out.appendChild(line(E.t(S.lead)));
      out.appendChild(line(E.t(S.status) + "  |  STEP " + S.step.n));
      out.appendChild(line((E.isAr() ? "الشهادات " : "certificates ") + E.count()));
    } else if (cmd === "about"){
      out.appendChild(E.h("h2", "", E.t(S.aboutTitle)));
      S.about.forEach(function(p){ out.appendChild(line(E.t(p))); });
    } else if (cmd === "education"){
      out.appendChild(line(E.t(S.edu.when) + "  " + E.t(S.edu.title)));
      out.appendChild(line(E.t(S.edu.where)));
      out.appendChild(line(E.t(S.edu.note)));
      out.appendChild(line(E.t(S.msc) + "  " + E.t(S.msc.where)));
      S.msc.pills.forEach(function(p){ out.appendChild(line("  " + E.t(p))); });
    } else if (cmd === "experience"){
      out.appendChild(line(E.t(S.job.when) + "  " + E.t(S.job.title)));
      out.appendChild(line(E.t(S.job.where)));
      S.job.bullets.forEach(function(b){ out.appendChild(line("• " + E.t(b))); });
      out.appendChild(line("SUSTAIN 2026  " + E.t(S.research)));
    } else if (cmd === "projects"){
      S.projects.forEach(function(p){
        var art = E.h("article", "term-proj");
        if (p.img){ var im = E.h("img"); im.src = p.img; im.alt = ""; art.appendChild(im); }
        art.appendChild(E.h("h2", "", E.t(p.title)));
        art.appendChild(line(E.t(p.body)));
        art.appendChild(line(E.t(p.role)));
        out.appendChild(art);
      });
    } else if (cmd === "skills"){
      S.skills.forEach(function(g){
        out.appendChild(E.h("h2", "", E.t(g)));
        out.appendChild(line(g.items.join("   ")));
      });
    } else if (cmd === "certificates"){
      if (E.page === "certs") out.appendChild(E.backLink("term-go"));
      out.appendChild(line((E.isAr() ? "عدد الشهادات " : "certificates ") + E.count()));
      var link = E.h("a", "term-go");
      link.href = "certificates.html";
      link.appendChild(E.bi("Open the full archive", "افتح الأرشيف كاملًا"));
      if (E.page !== "certs") out.appendChild(link);
      E.rails(out, {rowClass:"term-row", railClass:"term-rail", cardClass:"term-card"});
    } else if (cmd === "contact"){
      out.appendChild(line(S.links.email));
      out.appendChild(line("github.com/xAzzamx"));
      out.appendChild(line(E.t(S.contactNote)));
      out.appendChild(E.form());
    }
    var withCmds = !cmdsDone;
    cmdsDone = true;
    play(collect(withCmds));
  }
  cmds.forEach(function(c){
    var b = E.h("button", "term-cmd");
    b.type = "button";
    b.appendChild(E.bi(c[1].en, c[1].ar));
    b.addEventListener("click", function(){ cmd = c[0]; show(); });
    bar.appendChild(b);
  });
  root.appendChild(bar);
  screen.appendChild(prompt);
  screen.appendChild(out);
  root.appendChild(screen);
  show();
});
