function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function makeResultCard(result, theme) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  const rtl = result.lang === "ar";

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = theme.sheet;
  roundRect(ctx, 48, 48, 1104, 534, 28);
  ctx.fill();
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 64, 64, 1072, 502, 22);
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.font = rtl ? "700 42px 'Noto Naskh Arabic'" : "italic 48px Newsreader";
  ctx.textAlign = rtl ? "right" : "left";
  ctx.fillText(rtl ? "مداد" : "Midad", rtl ? 1080 : 120, 140);

  ctx.fillStyle = theme.muted;
  ctx.font = rtl ? "28px 'Noto Naskh Arabic'" : "24px Newsreader";
  ctx.fillText(result.modeLabel, rtl ? 1080 : 120, 186);

  ctx.fillStyle = theme.ink;
  ctx.font = "700 120px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText(String(Math.round(result.wpm)), 600, 340);

  ctx.fillStyle = theme.muted;
  ctx.font = rtl ? "28px 'Noto Naskh Arabic'" : "26px Newsreader";
  ctx.fillText(rtl ? "كلمة في الدقيقة" : "words per minute", 600, 388);

  const stats = [
    [rtl ? "الدقة" : "accuracy", `${result.accuracy.toFixed(1)}%`],
    [rtl ? "الأخطاء" : "errors", String(result.errors)],
    [rtl ? "الخام" : "raw", String(Math.round(result.raw))]
  ];
  stats.forEach((pair, i) => {
    const x = 280 + i * 320;
    ctx.fillStyle = theme.ink;
    ctx.font = "600 36px 'JetBrains Mono', monospace";
    ctx.fillText(pair[1], x, 480);
    ctx.fillStyle = theme.muted;
    ctx.font = rtl ? "24px 'Noto Naskh Arabic'" : "22px Newsreader";
    ctx.fillText(pair[0], x, 518);
  });

  return canvas;
}

export async function saveResultCard(result, theme) {
  const canvas = await makeResultCard(result, theme);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return false;
  const file = new File([blob], "midad-result.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Midad" });
      return true;
    } catch (err) {
      if (err && err.name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "midad-result.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
