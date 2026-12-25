export const UI_MONO = "'Consolas', 'SFMono-Regular', 'Cascadia Mono', monospace";
export const UI_SANS = "'Segoe UI', system-ui, -apple-system, sans-serif";

/**
 * Draw a crisp SpaceX Crew Dragon / ISS dark-obsidian glass cockpit frame:
 * deep slate-navy gradient, subtle technical micro-grid, top telemetry bar & bottom softkey strip.
 */
export function drawObsidianFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  moduleTag: string,
  statusText: string,
  accentHex = "#38bdf8",
  softkeys: readonly string[] = ["SISTEMA", "TELEMETRÍA", "DIAGNÓSTICO", "REGISTRO", "OK"],
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#050b14");
  bg.addColorStop(0.55, "#07101c");
  bg.addColorStop(1, "#040810");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine aerospace CAD micro-grid (low opacity so foreground vectors pop sharply)
  ctx.strokeStyle = "rgba(96, 178, 232, 0.055)";
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 76);
    ctx.lineTo(x + 0.5, h - 62);
    ctx.stroke();
  }
  for (let y = 76; y < h - 62; y += step) {
    ctx.beginPath();
    ctx.moveTo(20, y + 0.5);
    ctx.lineTo(w - 20, y + 0.5);
    ctx.stroke();
  }

  // Outer crisp hairline frame with corner L-brackets
  ctx.strokeStyle = "rgba(128, 196, 240, 0.24)";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  const b = 26;
  for (const [cx, cy, sx, sy] of [
    [18, 18, 1, 1],
    [w - 18, 18, -1, 1],
    [18, h - 18, 1, -1],
    [w - 18, h - 18, -1, -1],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * b, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * b);
    ctx.stroke();
  }

  // Top telemetry header bar
  ctx.fillStyle = "rgba(14, 28, 44, 0.92)";
  ctx.fillRect(20, 20, w - 40, 56);
  ctx.fillStyle = accentHex;
  ctx.fillRect(20, 20, 8, 56);

  ctx.fillStyle = "#eef6ff";
  ctx.font = `800 24px ${UI_SANS}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(title, 44, 48);

  // Module tag pill + live status indicator on right
  ctx.font = `700 18px ${UI_MONO}`;
  const statusW = Math.max(180, ctx.measureText(statusText).width + 44);
  ctx.fillStyle = "rgba(18, 38, 56, 0.95)";
  ctx.fillRect(w - statusW - 34, 30, statusW, 36);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w - statusW - 34, 30, statusW, 36);

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(w - statusW - 14, 48, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e8f6ff";
  ctx.textAlign = "right";
  ctx.fillText(statusText, w - 46, 49);

  ctx.fillStyle = "#7da2c2";
  ctx.fillText(moduleTag, w - statusW - 54, 49);
  ctx.textAlign = "left";

  // Bottom Crew Dragon softkey strip
  const barY = h - 58;
  ctx.fillStyle = "rgba(10, 20, 32, 0.92)";
  ctx.fillRect(20, barY, w - 40, 38);
  ctx.strokeStyle = "rgba(128, 196, 240, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, barY);
  ctx.lineTo(w - 20, barY);
  ctx.stroke();

  const keyW = (w - 64) / softkeys.length;
  softkeys.forEach((key, idx) => {
    const kx = 32 + idx * keyW;
    if (idx === 0) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fillRect(kx + 4, barY + 5, keyW - 8, 28);
      ctx.fillStyle = accentHex;
      ctx.fillRect(kx + 4, barY + 5, keyW - 8, 3);
    }
    ctx.fillStyle = idx === 0 ? "#eef7ff" : "#7e9cb8";
    ctx.font = `700 15px ${UI_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(key, kx + keyW / 2, barY + 20);
  });
  ctx.textAlign = "left";
}

/** High-legibility Crew Dragon radial arc gauge with bold hero readout. */
export function drawRadialGauge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  frac: number,
  valueText: string,
  unitText: string,
  label: string,
  accentHex: string,
): void {
  const start = Math.PI * 0.78;
  const end = Math.PI * 2.22;
  const sweep = end - start;

  // Subtle tick ring
  ctx.strokeStyle = "rgba(120, 178, 224, 0.24)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 16; i++) {
    const a = start + (i / 16) * sweep;
    const inner = r + 7;
    const outer = r + (i % 4 === 0 ? 15 : 11);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  // Background track
  ctx.strokeStyle = "rgba(28, 48, 68, 0.92)";
  ctx.lineWidth = Math.max(12, r * 0.17);
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, end);
  ctx.stroke();

  // Active luminous sweep
  const clamped = Math.max(0.02, Math.min(1, frac));
  ctx.strokeStyle = accentHex;
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, start + sweep * clamped);
  ctx.stroke();

  // Center readout
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f2f8ff";
  ctx.font = `800 ${Math.round(r * 0.44)}px ${UI_MONO}`;
  ctx.fillText(valueText, cx, cy - r * 0.06);

  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.round(r * 0.20)}px ${UI_MONO}`;
  ctx.fillText(unitText, cx, cy + r * 0.30);

  ctx.fillStyle = "#94b4d0";
  ctx.font = `700 ${Math.round(Math.max(15, r * 0.19))}px ${UI_SANS}`;
  ctx.fillText(label, cx, cy + r + 32);
  ctx.textAlign = "left";
}

/** Crisp dark-glass telemetry KPI tile with bold hero value and optional segmented bar. */
export function drawKpiTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accentHex: string,
  barFrac?: number,
): void {
  ctx.fillStyle = "rgba(14, 26, 40, 0.86)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(116, 182, 232, 0.20)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = accentHex;
  ctx.fillRect(x, y, 6, h);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#8caac6";
  ctx.font = `700 17px ${UI_MONO}`;
  ctx.fillText(label, x + 22, y + 32);

  ctx.fillStyle = "#f0f7ff";
  ctx.font = `800 ${h >= 110 ? 38 : 30}px ${UI_MONO}`;
  ctx.fillText(value, x + 22, y + (barFrac !== undefined ? h - 32 : h - 22));

  if (barFrac !== undefined) {
    const bw = w - 44;
    const by = y + h - 18;
    ctx.fillStyle = "#142436";
    ctx.fillRect(x + 22, by, bw, 8);
    ctx.fillStyle = accentHex;
    ctx.fillRect(x + 22, by, bw * Math.max(0.02, Math.min(1, barFrac)), 8);
  }
}

/** Crisp coordinate plot with dashed gridlines, luminous curve & shaded gradient area. */
export function drawVectorGraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  samples: readonly number[],
  accentHex: string,
  fillRgba: string,
  title: string,
  peakLabel?: string,
): void {
  ctx.fillStyle = "rgba(10, 20, 32, 0.82)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(116, 182, 232, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = "#90b2ce";
  ctx.font = `700 17px ${UI_MONO}`;
  ctx.fillText(title, x + 18, y + 30);

  const px0 = x + 20;
  const py0 = y + 48;
  const pw = w - 40;
  const ph = h - 72;

  ctx.strokeStyle = "rgba(120, 180, 224, 0.14)";
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);
  for (let i = 0; i <= 4; i++) {
    const gy = py0 + (i / 4) * ph;
    ctx.beginPath();
    ctx.moveTo(px0, gy);
    ctx.lineTo(px0 + pw, gy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  let peakIdx = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i]! > samples[peakIdx]!) peakIdx = i;
  }

  ctx.beginPath();
  samples.forEach((v, i) => {
    const sx = px0 + (i / Math.max(1, samples.length - 1)) * pw;
    const sy = py0 + ph - Math.max(0, Math.min(1, v)) * ph;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.lineTo(px0 + pw, py0 + ph);
  ctx.lineTo(px0, py0 + ph);
  ctx.closePath();
  ctx.fillStyle = fillRgba;
  ctx.fill();

  if (peakLabel) {
    const pkX = px0 + (peakIdx / Math.max(1, samples.length - 1)) * pw;
    const pkY = py0 + ph - samples[peakIdx]! * ph;
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(pkX, pkY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `800 16px ${UI_MONO}`;
    ctx.fillStyle = "#eef7ff";
    ctx.fillText(peakLabel, Math.min(px0 + pw - 160, pkX + 14), Math.max(py0 + 18, pkY - 10));
  }
}

/** Crisp checklist/status row with step badge, readable 22px label & status pill. */
export function drawStatusRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  code: string,
  label: string,
  status: string,
  accentHex: string,
): void {
  ctx.fillStyle = "rgba(14, 26, 40, 0.80)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = accentHex;
  ctx.fillRect(x, y, 5, h);

  ctx.textBaseline = "middle";
  ctx.fillStyle = accentHex;
  ctx.font = `800 20px ${UI_MONO}`;
  ctx.fillText(code, x + 18, y + h / 2);

  ctx.fillStyle = "#e6f2fc";
  ctx.font = `600 21px ${UI_SANS}`;
  ctx.fillText(label, x + 70, y + h / 2);

  ctx.font = `800 18px ${UI_MONO}`;
  const pillW = Math.max(152, ctx.measureText(status).width + 28);
  ctx.fillStyle = "rgba(8, 18, 28, 0.95)";
  ctx.fillRect(x + w - pillW - 14, y + 10, pillW, h - 20);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + w - pillW - 14, y + 10, pillW, h - 20);

  ctx.fillStyle = accentHex;
  ctx.textAlign = "center";
  ctx.fillText(status, x + w - pillW / 2 - 14, y + h / 2 + 1);
  ctx.textAlign = "left";
}
