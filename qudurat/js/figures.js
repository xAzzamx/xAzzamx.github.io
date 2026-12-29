(function (global) {
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  function shapePath(kind) {
    if (kind === "circle") return null;
    if (kind === "square") return "M22 22 H78 V78 H22 Z";
    if (kind === "diamond") return "M50 16 L84 50 L50 84 L16 50 Z";
    if (kind === "triangle") return "M50 16 L86 80 L14 80 Z";
    if (kind === "arrow") return "M18 42 H58 V28 L86 50 L58 72 V58 H18 Z";
    return "M22 22 H78 V78 H22 Z";
  }

  function drawCell(spec, size) {
    const svg = el("svg", { viewBox: "0 0 100 100", width: size, height: size, "aria-hidden": "true" });
    const rot = spec.rot || 0;
    const g = el("g", { transform: `rotate(${rot} 50 50)` });
    const fill = spec.fill ? "currentColor" : "none";
    const stroke = "currentColor";
    if (spec.shape === "circle") {
      g.appendChild(el("circle", { cx: 50, cy: 50, r: 28, fill, stroke, "stroke-width": 5 }));
    } else {
      g.appendChild(el("path", { d: shapePath(spec.shape || "square"), fill, stroke, "stroke-width": 5, "stroke-linejoin": "round" }));
    }
    const dots = spec.dots || 0;
    for (let i = 0; i < dots; i += 1) {
      const x = 50 + (i - (dots - 1) / 2) * 12;
      g.appendChild(el("circle", { cx: x, cy: 50, r: 4, fill: spec.fill ? "#f3efe4" : "currentColor" }));
    }
    svg.appendChild(g);
    return svg;
  }

  function drawNet(spec, size) {
    const svg = el("svg", { viewBox: "0 0 160 160", width: size * 1.6, height: size * 1.6, "aria-hidden": "true" });
    (spec.faces || []).forEach((face) => {
      const x = 20 + face.c * 40;
      const y = 20 + face.r * 40;
      svg.appendChild(el("rect", { x, y, width: 38, height: 38, fill: "none", stroke: "currentColor", "stroke-width": 3 }));
      const t = el("text", { x: x + 19, y: y + 25, "text-anchor": "middle", fill: "currentColor", "font-size": "16", "font-family": "IBM Plex Sans Arabic, sans-serif" });
      t.textContent = face.t;
      svg.appendChild(t);
    });
    return svg;
  }

  function renderFigure(spec, size) {
    const wrap = document.createElement("div");
    wrap.className = "fig";
    wrap.style.color = "var(--ink)";
    if (!spec) return wrap;
    if (spec.kind === "cell") wrap.appendChild(drawCell(spec, size || 72));
    else if (spec.kind === "row") {
      const row = document.createElement("div");
      row.className = "fig-row";
      (spec.items || []).forEach((item) => row.appendChild(drawCell(item, size || 64)));
      wrap.appendChild(row);
    } else if (spec.kind === "net") wrap.appendChild(drawNet(spec, size || 72));
    else if (spec.kind === "text") {
      wrap.textContent = spec.text || "";
      wrap.style.padding = "8px";
    }
    return wrap;
  }

  global.QuduratFigures = { renderFigure };
})(window);
