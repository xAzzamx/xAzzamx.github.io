export function drawChart(canvas, samples, colors) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 640;
  const height = canvas.clientHeight || 220;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const pad = { l: 36, r: 12, t: 16, b: 28 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const points = samples.length
    ? [{ second: 0, wpm: 0, raw: 0 }, ...samples]
    : [{ second: 0, wpm: 0, raw: 0 }];
  const maxX = Math.max(1, points[points.length - 1].second);
  const maxY = Math.max(20, ...points.map((p) => Math.max(p.wpm, p.raw))) * 1.15;

  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.l, pad.t);
  ctx.lineTo(pad.l, pad.t + plotH);
  ctx.lineTo(pad.l + plotW, pad.t + plotH);
  ctx.stroke();

  ctx.fillStyle = colors.muted;
  ctx.font = "12px 'JetBrains Mono', monospace";
  ctx.textAlign = "right";
  ctx.fillText(String(Math.round(maxY)), pad.l - 6, pad.t + 10);
  ctx.fillText("0", pad.l - 6, pad.t + plotH);
  ctx.textAlign = "center";
  ctx.fillText("0", pad.l, height - 8);
  ctx.fillText(String(maxX), pad.l + plotW, height - 8);

  function xy(sample, key) {
    const x = pad.l + (sample.second / maxX) * plotW;
    const y = pad.t + plotH - (sample[key] / maxY) * plotH;
    return [x, y];
  }

  function stroke(key, color, widthPx) {
    ctx.beginPath();
    points.forEach((sample, i) => {
      const [x, y] = xy(sample, key);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  stroke("raw", colors.muted, 1.5);
  stroke("wpm", colors.accent, 2.4);
}
