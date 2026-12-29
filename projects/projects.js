(function () {
  "use strict";
  var root = document.documentElement;
  var mount = document.getElementById("project-grid");
  var data = window.NEW_PROJECTS || [];
  if (!mount || !data.length) return;

  function isAr() { return root.lang === "ar"; }
  function t(obj) { return obj ? (isAr() ? obj.ar : obj.en) : ""; }
  function bi(en, ar) {
    return '<span class="l-en" lang="en">' + en + '</span><span class="l-ar" lang="ar">' + ar + "</span>";
  }
  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function carousel(project) {
    if (!project.shots || !project.shots.length) {
      return '<div class="soon-art">' + bi("Coming soon", "قريبًا") + "</div>";
    }
    var slides = project.shots.map(function (shot, i) {
      return '<img src="' + esc(shot.src) + '" alt="' + esc(t(shot.alt)) + '" data-alt-en="' + esc(shot.alt.en) + '" data-alt-ar="' + esc(shot.alt.ar) + '" width="1280" height="860" ' + (i ? 'loading="lazy"' : "") + " decoding=\"async\">";
    }).join("");
    var dots = project.shots.map(function (_, i) {
      return '<button type="button" data-dot="' + i + '" aria-label="' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : "") + "></button>";
    }).join("");
    return '<div class="carousel-box" data-carousel>' +
      '<div class="carousel-track">' + slides + "</div>" +
      '<button class="car-btn prev" type="button" aria-label="Previous screenshot">&#8249;</button>' +
      '<button class="car-btn next" type="button" aria-label="Next screenshot">&#8250;</button>' +
      '<div class="car-dots">' + dots + "</div></div>";
  }

  function card(project) {
    var features = (isAr() ? project.features.ar : project.features.en).map(function (item, i) {
      return "<li>" + bi(esc(project.features.en[i]), esc(project.features.ar[i])) + "</li>";
    }).join("");
    var action = project.status === "live"
      ? '<a class="btn primary sm" href="' + esc(project.href) + '" target="_blank" rel="noopener noreferrer">' + bi("Open", "افتح") + "</a>"
      : '<span class="soon-badge">' + bi("Coming soon", "قريبًا") + "</span>";
    return '<article class="proj-card ' + esc(project.size) + '" id="' + esc(project.id) + '">' +
      carousel(project) +
      '<div class="proj-copy">' +
      '<p class="proj-kicker">' + (project.status === "live" ? bi("Live project", "مشروع متاح") : bi("In progress", "قيد العمل")) + "</p>" +
      "<h2>" + bi(esc(project.name.en), esc(project.name.ar)) + "</h2>" +
      '<p class="proj-about">' + bi(esc(project.about.en), esc(project.about.ar)) + "</p>" +
      '<ul class="proj-features">' + features + "</ul>" +
      '<div class="proj-actions">' + action + "</div>" +
      "</div></article>";
  }

  function render() {
    mount.innerHTML = data.map(card).join("");
    mount.querySelectorAll("[data-carousel]").forEach(bindCarousel);
  }

  function bindCarousel(box) {
    var track = box.querySelector(".carousel-track");
    var dots = [].slice.call(box.querySelectorAll("[data-dot]"));
    var index = 0;
    function go(i) {
      var n = track.children.length;
      index = (i + n) % n;
      var child = track.children[index];
      track.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
      dots.forEach(function (d, j) { d.setAttribute("aria-current", j === index ? "true" : "false"); });
    }
    box.querySelector(".prev").addEventListener("click", function () { go(index - 1); });
    box.querySelector(".next").addEventListener("click", function () { go(index + 1); });
    dots.forEach(function (d) {
      d.addEventListener("click", function () { go(Number(d.getAttribute("data-dot"))); });
    });
    track.addEventListener("scroll", function () {
      var w = track.clientWidth || 1;
      var i = Math.round(track.scrollLeft / w);
      if (root.dir === "rtl") i = Math.round(Math.abs(track.scrollLeft) / w);
      if (i !== index && i >= 0 && i < track.children.length) {
        index = i;
        dots.forEach(function (d, j) { d.setAttribute("aria-current", j === index ? "true" : "false"); });
      }
    }, { passive: true });
  }

  render();
  if (window.Portfolio && window.Portfolio.onLang) window.Portfolio.onLang(render);
})();
