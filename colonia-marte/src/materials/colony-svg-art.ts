/**
 * Pure vector SVG-style graphic library matching Colonia Marte's printed retro-aerospace
 * design system (12 pictograms, 14 technical decals, and 4 iconic monitor screen primitives).
 * Uses deterministic high-DPI Canvas2D vector geometry so atlas generation stays synchronous
 * and identical across browser and Vitest runtimes.
 */

export const ART = {
  navy: "#111C31",
  steelNavy: "#243D66",
  mist: "#8EB3D2",
  white: "#F0F5FA",
  amber: "#F2B544",
  oledBg: "#071426",
  oledGlow: "#0E2644",
  iceLine: "#CBEBFF",
  iceDim: "#7AB5DE",
  amberGlow: "#F7B93E",
} as const;

export type PictogramId =
  | "airlock" | "oxygen" | "battery" | "water"
  | "greenhouse" | "med" | "lab" | "rover"
  | "hazard" | "arrow" | "no-cargo" | "diamond";

function seededRng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Subtle printed-ink risograph micro-grain confined cleanly inside a clipped badge or plate. */
export function applyPrintGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  count = 55,
): void {
  const rand = seededRng(seed);
  for (let i = 0; i < count; i++) {
    const px = x + rand() * w;
    const py = y + rand() * h;
    const r = 0.5 + rand() * 1.1;
    ctx.fillStyle = rand() > 0.45 ? "rgba(240, 245, 250, 0.14)" : "rgba(10, 16, 28, 0.16)";
    ctx.fillRect(px, py, r, r);
  }
}

function quadTo(ctx: CanvasRenderingContext2D, cpx: number, cpy: number, x: number, y: number): void {
  if (typeof ctx.quadraticCurveTo === "function") ctx.quadraticCurveTo(cpx, cpy, x, y);
  else ctx.lineTo(x, y);
}

function cubicTo(
  ctx: CanvasRenderingContext2D,
  cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number,
): void {
  if (typeof ctx.bezierCurveTo === "function") ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y);
  else ctx.lineTo(x, y);
}

function setDash(ctx: CanvasRenderingContext2D, segs: number[]): void {
  if (typeof ctx.setLineDash === "function") ctx.setLineDash(segs);
}

export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const cr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  quadTo(ctx, x + w, y, x + w, y + cr);
  ctx.lineTo(x + w, y + h - cr);
  quadTo(ctx, x + w, y + h, x + w - cr, y + h);
  ctx.lineTo(x + cr, y + h);
  quadTo(ctx, x, y + h, x, y + h - cr);
  ctx.lineTo(x, y + cr);
  quadTo(ctx, x, y, x + cr, y);
  ctx.closePath();
}

export function traceChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): void {
  const c = Math.min(cut, w * 0.45, h * 0.45);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

/**
 * Draw any of the 12 official Colonia Marte printed pictograms centered at (cx, cy) inside `size × size`.
 */
export function drawPictogram(
  ctx: CanvasRenderingContext2D,
  id: PictogramId,
  cx: number,
  cy: number,
  size: number,
): void {
  const half = size * 0.5;
  const isCircle = id === "oxygen" || id === "water" || id === "med" || id === "arrow" || id === "no-cargo" || id === "diamond";
  const borderW = Math.max(2.2, size * 0.048);
  const s = size * 0.01;
  const X = (u: number) => cx + u * s;
  const Y = (v: number) => cy + v * s;

  ctx.save();

  // Outer die-cut white sticker backing + deep navy interior
  if (id === "greenhouse") {
    ctx.beginPath();
    ctx.arc(cx, cy + half * 0.08, half * 0.94, Math.PI, 0, false);
    ctx.lineTo(cx + half * 0.94, cy + half * 0.76);
    quadTo(ctx, cx + half * 0.94, cy + half * 0.92, cx + half * 0.76, cy + half * 0.92);
    ctx.lineTo(cx - half * 0.76, cy + half * 0.92);
    quadTo(ctx, cx - half * 0.94, cy + half * 0.92, cx - half * 0.94, cy + half * 0.76);
    ctx.closePath();
    ctx.fillStyle = ART.white;
    ctx.fill();
    ctx.save();
    ctx.clip();
  } else if (isCircle) {
    ctx.beginPath();
    ctx.arc(cx, cy, half * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = ART.white;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, half * 0.96 - borderW, 0, Math.PI * 2);
    ctx.fillStyle = id === "no-cargo" ? ART.white : ART.navy;
    ctx.fill();
    ctx.save();
    ctx.clip();
  } else {
    traceRoundedRect(ctx, cx - half * 0.96, cy - half * 0.96, size * 0.96, size * 0.96, size * 0.18);
    ctx.fillStyle = ART.white;
    ctx.fill();
    traceRoundedRect(ctx, cx - half * 0.96 + borderW, cy - half * 0.96 + borderW, size * 0.96 - borderW * 2, size * 0.96 - borderW * 2, size * 0.14);
    ctx.fillStyle = ART.navy;
    ctx.fill();
    ctx.save();
    ctx.clip();
  }

  if (id === "airlock") {
    traceChamferRect(ctx, X(-38), Y(-36), 76 * s, 64 * s, 14 * s);
    ctx.fillStyle = ART.white; ctx.fill();
    traceChamferRect(ctx, X(-31), Y(-29), 62 * s, 54 * s, 10 * s);
    ctx.fillStyle = ART.navy; ctx.fill();
    traceChamferRect(ctx, X(-28), Y(-26), 56 * s, 50 * s, 8 * s);
    ctx.fillStyle = ART.white; ctx.fill();
    ctx.fillStyle = ART.navy;
    ctx.fillRect(X(-1.5), Y(-27), 3 * s, 52 * s);
    ctx.fillStyle = ART.mist;
    ctx.beginPath();
    ctx.moveTo(X(-26), Y(26)); ctx.lineTo(X(26), Y(26));
    ctx.lineTo(X(38), Y(40)); ctx.lineTo(X(-38), Y(40));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = ART.amber;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(X(dir * 24), Y(0));
      ctx.lineTo(X(dir * 13), Y(-10));
      ctx.lineTo(X(dir * 13), Y(-4));
      ctx.lineTo(X(dir * 5), Y(-4));
      ctx.lineTo(X(dir * 5), Y(4));
      ctx.lineTo(X(dir * 13), Y(4));
      ctx.lineTo(X(dir * 13), Y(10));
      ctx.closePath(); ctx.fill();
    }
  } else if (id === "oxygen") {
    ctx.fillStyle = ART.white;
    ctx.fillRect(X(-3.2), Y(-34), 6.4 * s, 28 * s);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(X(side * 4), Y(-14));
      cubicTo(ctx, X(side * 24), Y(-24), X(side * 34), Y(2), X(side * 32), Y(22));
      cubicTo(ctx, X(side * 30), Y(34), X(side * 14), Y(30), X(side * 6), Y(20));
      cubicTo(ctx, X(side * 4), Y(12), X(side * 4), Y(-4), X(side * 4), Y(-14));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ART.navy;
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(X(0), Y(-10));
      quadTo(ctx, X(side * 12), Y(-4), X(side * 18), Y(14));
      ctx.moveTo(X(side * 12), Y(2));
      ctx.lineTo(X(side * 24), Y(4));
      ctx.moveTo(X(side * 14), Y(8));
      ctx.lineTo(X(side * 11), Y(20));
      ctx.stroke();
    }
  } else if (id === "battery") {
    traceRoundedRect(ctx, X(-11), Y(-38), 22 * s, 9 * s, 3 * s);
    ctx.fillStyle = ART.white; ctx.fill();
    traceRoundedRect(ctx, X(-26), Y(-30), 52 * s, 68 * s, 8 * s);
    ctx.fillStyle = ART.white; ctx.fill();
    traceRoundedRect(ctx, X(-21), Y(-25), 42 * s, 58 * s, 5 * s);
    ctx.fillStyle = ART.mist; ctx.fill();
    if (typeof ctx.createLinearGradient === "function") {
      const bGrad = ctx.createLinearGradient(0, Y(-25), 0, Y(33));
      bGrad.addColorStop(0, "rgba(255,255,255,0.16)");
      bGrad.addColorStop(1, "rgba(17,28,49,0.52)");
      ctx.fillStyle = bGrad;
      ctx.fillRect(X(-21), Y(-25), 42 * s, 58 * s);
    }
    ctx.fillStyle = ART.amber;
    ctx.beginPath();
    ctx.moveTo(X(9), Y(-21));
    ctx.lineTo(X(-15), Y(6));
    ctx.lineTo(X(-1), Y(6));
    ctx.lineTo(X(-8), Y(28));
    ctx.lineTo(X(15), Y(-2));
    ctx.lineTo(X(2), Y(-2));
    ctx.closePath(); ctx.fill();
  } else if (id === "water") {
    ctx.fillStyle = ART.mist;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-34));
    cubicTo(ctx, X(20), Y(-8), X(28), Y(6), X(24), Y(20));
    ctx.arc(cx, Y(14), 24.5 * s, 0.24, Math.PI - 0.24, false);
    cubicTo(ctx, X(-28), Y(6), X(-20), Y(-8), X(0), Y(-34));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ART.white;
    ctx.lineWidth = 4.2 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(X(-2), Y(14), 15.5 * s, Math.PI * 0.66, Math.PI * 0.96);
    ctx.stroke();
  } else if (id === "greenhouse") {
    ctx.fillStyle = ART.navy;
    ctx.beginPath();
    ctx.ellipse(cx, Y(42), 48 * s, 16 * s, 0, Math.PI, 0);
    ctx.lineTo(X(48), Y(48)); ctx.lineTo(X(-48), Y(48));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ART.navy;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(cx, Y(4), 42 * s, Math.PI, 0);
    ctx.moveTo(X(-42), Y(4)); ctx.lineTo(X(-42), Y(40));
    ctx.moveTo(X(42), Y(4)); ctx.lineTo(X(42), Y(40));
    ctx.moveTo(X(0), Y(-38)); ctx.lineTo(X(0), Y(34));
    ctx.moveTo(X(-38), Y(-12)); quadTo(ctx, X(0), Y(-16), X(38), Y(-12));
    ctx.moveTo(X(-42), Y(8)); quadTo(ctx, X(0), Y(4), X(42), Y(8));
    ctx.moveTo(X(-24), Y(-30)); quadTo(ctx, X(-29), Y(2), X(-29), Y(34));
    ctx.moveTo(X(24), Y(-30)); quadTo(ctx, X(29), Y(2), X(29), Y(34));
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.fillStyle = ART.amber;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(22));
      quadTo(ctx, X(dir * 4), Y(-6), X(dir * 32), Y(-6));
      quadTo(ctx, X(dir * 26), Y(22), X(0), Y(22));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ART.navy;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(24)); quadTo(ctx, X(dir * 10), Y(10), X(dir * 22), Y(2));
      ctx.stroke();
    }
    ctx.fillStyle = ART.navy;
    ctx.fillRect(X(-2), Y(18), 4 * s, 18 * s);
  } else if (id === "med") {
    ctx.fillStyle = ART.amber;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(28));
    cubicTo(ctx, X(-34), Y(4), X(-36), Y(-22), X(-16), Y(-26));
    cubicTo(ctx, X(-5), Y(-28), X(0), Y(-18), X(0), Y(-14));
    cubicTo(ctx, X(0), Y(-18), X(5), Y(-28), X(16), Y(-26));
    cubicTo(ctx, X(36), Y(-22), X(34), Y(4), X(0), Y(28));
    ctx.closePath(); ctx.fill();
  } else if (id === "lab") {
    ctx.strokeStyle = ART.white;
    ctx.lineWidth = 5.5 * s;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(X(-12), Y(-32)); ctx.lineTo(X(12), Y(-32));
    ctx.moveTo(X(-8), Y(-32)); ctx.lineTo(X(-8), Y(-10));
    ctx.lineTo(X(-30), Y(28));
    quadTo(ctx, X(-33), Y(34), X(-26), Y(34));
    ctx.lineTo(X(26), Y(34));
    quadTo(ctx, X(33), Y(34), X(30), Y(28));
    ctx.lineTo(X(8), Y(-10)); ctx.lineTo(X(8), Y(-32));
    ctx.stroke();
    ctx.fillStyle = ART.mist;
    ctx.beginPath();
    ctx.moveTo(X(-14), Y(4)); ctx.lineTo(X(14), Y(4));
    ctx.lineTo(X(27), Y(29)); ctx.lineTo(X(-27), Y(29));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = ART.white;
    for (const [bx, by, br] of [[-1, 12, 3.6], [-8, 20, 2.5], [2, 23, 2.0]] as const) {
      ctx.beginPath(); ctx.arc(X(bx), Y(by), br * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === "rover") {
    ctx.fillStyle = ART.amber;
    ctx.beginPath();
    ctx.moveTo(X(-46), Y(24));
    quadTo(ctx, X(0), Y(18), X(46), Y(24));
    ctx.lineTo(X(46), Y(46)); ctx.lineTo(X(-46), Y(46));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = ART.navy;
    ctx.beginPath(); ctx.moveTo(X(-36), Y(34)); ctx.lineTo(X(-29), Y(29)); ctx.lineTo(X(-22), Y(34)); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(2), Y(32)); ctx.lineTo(X(8), Y(26)); ctx.lineTo(X(14), Y(32)); ctx.fill();
    ctx.fillStyle = ART.white;
    ctx.fillRect(X(14), Y(-22), 4.5 * s, 24 * s);
    traceRoundedRect(ctx, X(8), Y(-32), 20 * s, 12 * s, 2.5 * s);
    ctx.fill();
    ctx.fillStyle = ART.navy;
    ctx.beginPath(); ctx.arc(X(23), Y(-26), 2.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ART.white;
    ctx.beginPath();
    ctx.moveTo(X(-34), Y(4)); ctx.lineTo(X(-26), Y(-8));
    ctx.lineTo(X(18), Y(-8)); ctx.lineTo(X(36), Y(0));
    ctx.lineTo(X(30), Y(6)); ctx.lineTo(X(-34), Y(6));
    ctx.closePath(); ctx.fill();
    for (const wx of [-25, -2, 24]) {
      ctx.fillStyle = ART.white;
      ctx.beginPath(); ctx.arc(X(wx), Y(18), 9.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ART.navy;
      ctx.beginPath(); ctx.arc(X(wx), Y(18), 4.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === "hazard") {
    ctx.fillStyle = ART.navy;
    ctx.fillRect(cx - half, cy - half, size, size);
    ctx.fillStyle = ART.amber;
    for (let sx = -size; sx < size; sx += 30 * s) {
      ctx.beginPath();
      ctx.moveTo(cx + sx, cy + half); ctx.lineTo(cx + sx + 16 * s, cy + half);
      ctx.lineTo(cx + sx + 16 * s + size, cy - half); ctx.lineTo(cx + sx + size, cy - half);
      ctx.closePath(); ctx.fill();
    }
  } else if (id === "arrow") {
    ctx.fillStyle = ART.white;
    ctx.beginPath();
    ctx.moveTo(X(-30), Y(-11)); ctx.lineTo(X(2), Y(-11));
    ctx.lineTo(X(2), Y(-26)); ctx.lineTo(X(34), Y(0));
    ctx.lineTo(X(2), Y(26)); ctx.lineTo(X(2), Y(11));
    ctx.lineTo(X(-30), Y(11));
    ctx.closePath(); ctx.fill();
  } else if (id === "no-cargo") {
    ctx.fillStyle = ART.navy;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-18)); ctx.lineTo(X(26), Y(-8)); ctx.lineTo(X(0), Y(2)); ctx.lineTo(X(-26), Y(-8));
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(X(-26), Y(-5)); ctx.lineTo(X(-1), Y(5)); ctx.lineTo(X(-1), Y(24)); ctx.lineTo(X(-26), Y(13));
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(X(26), Y(-5)); ctx.lineTo(X(1), Y(5)); ctx.lineTo(X(1), Y(24)); ctx.lineTo(X(26), Y(13));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ART.amber;
    ctx.lineWidth = 8.5 * s;
    ctx.beginPath(); ctx.arc(cx, cy, 38 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(-27), Y(-27)); ctx.lineTo(X(27), Y(27)); ctx.stroke();
  } else if (id === "diamond") {
    ctx.fillStyle = ART.white;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-34)); ctx.lineTo(X(34), Y(0)); ctx.lineTo(X(0), Y(34)); ctx.lineTo(X(-34), Y(0));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = ART.mist;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-19)); ctx.lineTo(X(19), Y(0)); ctx.lineTo(X(0), Y(19)); ctx.lineTo(X(-19), Y(0));
    ctx.closePath(); ctx.fill();
  }

  applyPrintGrain(ctx, cx - half, cy - half, size, size, id.length * 37 + Math.round(size), 28);
  ctx.restore();
  ctx.restore();
}

/* ── 14 Official Technical Label Primitives (from technical-label-decals.png) ── */

export function drawChamferNameplate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  subtext?: string,
): void {
  const cut = Math.min(h * 0.24, 12);
  ctx.save();
  traceChamferRect(ctx, x, y, w, h, cut);
  ctx.fillStyle = ART.white; ctx.fill();
  traceChamferRect(ctx, x + 3, y + 3, w - 6, h - 6, Math.max(3, cut - 2));
  ctx.fillStyle = ART.amber; ctx.fill();
  traceChamferRect(ctx, x + 6, y + 6, w - 12, h - 12, Math.max(2, cut - 4));
  ctx.fillStyle = ART.navy; ctx.fill();
  ctx.clip();
  applyPrintGrain(ctx, x, y, w, h, text.length * 19, 24);
  ctx.fillStyle = ART.white;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const tx = x + 13;
  const maxW = Math.max(24, Math.min(w - 26, 295 - tx));
  const mainPx = subtext ? Math.min(h * 0.34, 15.5) : Math.min(h * 0.42, 17);
  ctx.font = `bold ${mainPx}px monospace`;
  ctx.fillText(text, tx, subtext ? y + h * 0.39 : y + h * 0.52, maxW);
  if (subtext) {
    ctx.fillStyle = ART.mist;
    ctx.font = `bold ${Math.min(h * 0.22, 10)}px monospace`;
    ctx.fillText(subtext, tx, y + h * 0.72, maxW);
  }
  ctx.restore();
}

export function drawCornerReticleBadge(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, code = "A1"): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, size, size, size * 0.14);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, size - 5, size - 5, size * 0.11);
  ctx.fillStyle = ART.navy; ctx.fill();
  const m = size * 0.18;
  const arm = size * 0.22;
  ctx.strokeStyle = ART.amber;
  ctx.lineWidth = Math.max(2.5, size * 0.085);
  ctx.lineCap = "square";
  for (const [cx, cy, dx, dy] of [
    [x + m, y + m, arm, arm], [x + size - m, y + m, -arm, arm],
    [x + m, y + size - m, arm, -arm], [x + size - m, y + size - m, -arm, -arm],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
    ctx.stroke();
  }
  ctx.fillStyle = ART.white;
  ctx.font = `bold ${Math.round(size * 0.27)}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = Math.min(x + size * 0.5, 276);
  const mw = Math.max(14, Math.min(size * 0.44, 295 - cx));
  ctx.fillText(code, cx, y + size * 0.52, mw);
  ctx.restore();
}

export function drawChevronStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.2);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.15);
  ctx.fillStyle = ART.navy; ctx.fill();
  ctx.clip();
  ctx.fillStyle = ART.amber;
  const step = h * 0.72;
  for (let cx = x - h * 0.3; cx < x + w + step; cx += step) {
    ctx.beginPath();
    ctx.moveTo(cx, y); ctx.lineTo(cx + step * 0.54, y);
    ctx.lineTo(cx + step * 0.54 + h * 0.45, y + h * 0.5);
    ctx.lineTo(cx + step * 0.54, y + h); ctx.lineTo(cx, y + h);
    ctx.lineTo(cx + h * 0.45, y + h * 0.5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawHazardStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.2);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.15);
  ctx.fillStyle = ART.navy; ctx.fill();
  ctx.clip();
  ctx.fillStyle = ART.amber;
  const step = h * 0.95;
  for (let sx = x - h; sx < x + w + h; sx += step) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h); ctx.lineTo(sx + step * 0.52, y + h);
    ctx.lineTo(sx + step * 0.52 + h * 0.85, y); ctx.lineTo(sx + h * 0.85, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawCheckerStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.2);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.15);
  ctx.fillStyle = ART.white; ctx.fill();
  ctx.clip();
  const rows = 3;
  const ch = (h - 5) / rows;
  const cols = Math.max(7, Math.round((w - 5) / Math.max(5, ch * 1.15)));
  const cw = (w - 5) / cols;
  ctx.fillStyle = ART.navy;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) ctx.fillRect(x + 2.5 + c * cw, y + 2.5 + r * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.restore();
}

export function drawBarcodeLabel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.18);
  ctx.fillStyle = ART.white; ctx.fill();
  const pattern = [4, 2, 1.5, 3, 1.5, 1.5, 4.5, 2, 1.5, 3.5, 1.5, 2, 4, 1.5, 2.5, 1.5, 3.5];
  const total = pattern.reduce((a, b) => a + b, 0);
  const scale = (w - 12) / total;
  let cx = x + 6;
  ctx.fillStyle = ART.navy;
  pattern.forEach((u, i) => {
    const bw = u * scale;
    if (i % 2 === 0) ctx.fillRect(cx, y + 4, Math.max(1, bw), h - 8);
    cx += bw;
  });
  ctx.restore();
}

export function drawPressureGauge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, needleRatio = 0.68): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, Math.PI, 0);
  ctx.lineTo(cx + r + 3, cy + 5); ctx.lineTo(cx - r - 3, cy + 5);
  ctx.closePath();
  ctx.fillStyle = ART.white; ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.lineTo(cx + r, cy + 2); ctx.lineTo(cx - r, cy + 2);
  ctx.closePath();
  ctx.fillStyle = ART.navy; ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = ART.white; ctx.fill();
  // Amber lower pressure zone
  ctx.fillStyle = ART.amber;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r - 4, r * 0.24, 0, Math.PI, 0);
  ctx.closePath(); ctx.fill();
  // Radial ticks
  ctx.strokeStyle = ART.navy;
  ctx.lineWidth = Math.max(1.2, r * 0.045);
  for (let i = 1; i <= 9; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    const len = i % 2 === 0 ? r * 0.22 : r * 0.14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineTo(cx + Math.cos(a) * (r - 5 - len), cy + Math.sin(a) * (r - 5 - len));
    ctx.stroke();
  }
  // Needle + pivot
  const na = Math.PI + Math.max(0.1, Math.min(0.9, needleRatio)) * Math.PI;
  ctx.strokeStyle = ART.navy;
  ctx.lineWidth = Math.max(2, r * 0.075);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r * 0.72), cy + Math.sin(na) * (r * 0.72));
  ctx.stroke();
  ctx.fillStyle = ART.navy;
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, r * 0.13), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawRadarBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = ART.white; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = ART.navy; ctx.fill();
  ctx.strokeStyle = ART.white;
  ctx.lineWidth = 1.2;
  setDash(ctx, [2, 2.5]);
  for (const frac of [0.32, 0.62, 0.88]) {
    ctx.beginPath(); ctx.arc(cx, cy, r * frac, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.9, cy); ctx.lineTo(cx + r * 0.9, cy);
  ctx.moveTo(cx, cy - r * 0.9); ctx.lineTo(cx, cy + r * 0.9);
  ctx.stroke();
  setDash(ctx, []);
  // Amber target pips
  ctx.fillStyle = ART.amber;
  for (const [dx, dy, pr] of [[0, 0, 3.6], [0.38, -0.46, 2.8], [0.34, 0.28, 2.5], [-0.42, 0.50, 2.4]] as const) {
    ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, pr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawMarsGlobeBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = ART.white; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = ART.steelNavy; ctx.fill();
  ctx.save();
  ctx.clip();
  // Warm amber Martian highlands / continents
  ctx.fillStyle = ART.amber;
  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy - r * 0.22, r * 0.42, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.15, cy + r * 0.25, r * 0.34, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.56, cy - r * 0.14, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ART.steelNavy;
  ctx.beginPath();
  ctx.arc(cx + r * 0.04, cy - r * 0.06, r * 0.20, 0, Math.PI * 2);
  ctx.fill();
  // Crisp white meridians & equator
  ctx.strokeStyle = ART.white;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.ellipse(cx, cy, r * 0.52, r, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ART.navy;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawDialBank(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.2);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.15);
  ctx.fillStyle = ART.steelNavy; ctx.fill();
  const r = Math.min(h * 0.26, w * 0.095);
  const angles = [-2.2, -1.6, -0.9, -1.3];
  for (let i = 0; i < 4; i++) {
    const cx = x + (w / 4) * (i + 0.5);
    const cy = y + h * 0.58;
    ctx.fillStyle = ART.amber;
    ctx.beginPath(); ctx.arc(cx, cy, r + 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ART.white;
    ctx.beginPath(); ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ART.navy;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angles[i]) * (r * 0.72), cy + Math.sin(angles[i]) * (r * 0.72));
    ctx.stroke();
    // Top ticks
    ctx.strokeStyle = ART.white;
    ctx.lineWidth = 1.1;
    for (const ta of [-2.1, -1.57, -1.04]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ta) * (r + 4), cy + Math.sin(ta) * (r + 4));
      ctx.lineTo(cx + Math.cos(ta) * (r + 7.5), cy + Math.sin(ta) * (r + 7.5));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawChargeBarLabel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, filled = 5): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.22);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.16);
  ctx.fillStyle = ART.steelNavy; ctx.fill();
  const segs = 8;
  const pad = 6;
  const gap = 2.5;
  const sw = (w - pad * 2 - gap * (segs - 1)) / segs;
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i < filled ? ART.amber : ART.white;
    ctx.fillRect(x + pad + i * (sw + gap), y + pad, sw, h - pad * 2);
  }
  ctx.restore();
}

export function drawSineScopeLabel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, h * 0.16);
  ctx.fillStyle = ART.white; ctx.fill();
  traceRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, h * 0.12);
  ctx.fillStyle = ART.steelNavy; ctx.fill();
  const gx = x + 7, gy = y + 7, gw = w - 14, gh = h - 14;
  ctx.strokeStyle = "rgba(240, 245, 250, 0.38)";
  ctx.lineWidth = 0.9;
  for (let c = 0; c <= 6; c++) {
    ctx.beginPath(); ctx.moveTo(gx + (gw * c) / 6, gy); ctx.lineTo(gx + (gw * c) / 6, gy + gh); ctx.stroke();
  }
  for (let r = 0; r <= 4; r++) {
    ctx.beginPath(); ctx.moveTo(gx, gy + (gh * r) / 4); ctx.lineTo(gx + gw, gy + (gh * r) / 4); ctx.stroke();
  }
  ctx.strokeStyle = ART.amber;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const px = gx + t * gw;
    const py = gy + gh * 0.5 - Math.sin(t * Math.PI * 3.4) * (gh * 0.34);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/* ── Official Monitor Screen Primitives (matching colony-monitor-screens.png 1:1) ── */

/** Deep midnight-blue scanlined OLED canvas + crisp chamfered octagonal ice-blue outer bezel frame. */
export function drawMonitorShell(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label?: string,
): void {
  ctx.fillStyle = "#040C18";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  traceChamferRect(ctx, 7, 7, w - 14, h - 14, 11);
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0, ART.oledGlow);
  bg.addColorStop(0.65, ART.oledBg);
  bg.addColorStop(1, "#040D1B");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Subtle horizontal CRT/OLED scanlines (exact texture of colony-monitor-screens.png)
  ctx.fillStyle = "rgba(180, 226, 255, 0.038)";
  for (let y = 8; y < h - 8; y += 3) {
    ctx.fillRect(7, y, w - 14, 1);
  }
  ctx.restore();

  // Crisp chamfered octagonal ice-blue outer screen border with subtle luminous halo
  traceChamferRect(ctx, 7, 7, w - 14, h - 14, 11);
  ctx.strokeStyle = "rgba(155, 222, 255, 0.28)";
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 2.1;
  ctx.stroke();

  if (label) {
    ctx.fillStyle = "rgba(203, 235, 255, 0.80)";
    ctx.font = "bold 7.8px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(label, 24, 14);
  }
}

export function drawAmberBeaconDot(ctx: CanvasRenderingContext2D, x: number, y: number, r = 4.2): void {
  const glow = ctx.createRadialGradient(x, y, 0.5, x, y, r * 3.0);
  glow.addColorStop(0, "rgba(247, 185, 62, 0.90)");
  glow.addColorStop(0.45, "rgba(247, 185, 62, 0.30)");
  glow.addColorStop(1, "rgba(247, 185, 62, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 3.0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ART.amberGlow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

/** Monitor Pattern 1: Crisp thin ice-blue grid + luminous telemetry polyline + glowing amber peak dot. */
export function drawMonitorGraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  points: readonly number[],
  cols = 10,
  rows = 5,
  beaconIndex?: number,
): void {
  ctx.save();
  ctx.strokeStyle = "rgba(170, 220, 255, 0.28)";
  ctx.lineWidth = 0.8;
  for (let c = 0; c <= cols; c++) {
    const gx = x + (w * c) / cols;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    const gy = y + (h * r) / rows;
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(203, 235, 255, 0.65)";
  ctx.lineWidth = 1.1;
  ctx.strokeRect(x, y, w, h);

  // Soft glow pass + razor-sharp foreground telemetry polyline
  const traceLine = () => {
    ctx.beginPath();
    points.forEach((v, i) => {
      const px = x + (i / Math.max(1, points.length - 1)) * w;
      const py = y + h * (1 - Math.max(0.05, Math.min(0.95, v)));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
  };
  ctx.strokeStyle = "rgba(130, 210, 255, 0.35)";
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  traceLine(); ctx.stroke();
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.9;
  traceLine(); ctx.stroke();

  const bIdx = beaconIndex ?? (points.length - 1);
  const bx = x + (bIdx / Math.max(1, points.length - 1)) * w;
  const bVal = points[bIdx] ?? 0.7;
  drawAmberBeaconDot(ctx, Math.min(x + w - 2, Math.max(x + 2, bx)), y + h * (1 - bVal), 3.8);
  ctx.restore();
}

/** Monitor Pattern 2: Concentric dotted ice-blue radar rings + radial sweep beam + amber contacts. */
export function drawMonitorRadar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sweepRad = -0.82,
  contacts: readonly [number, number][] = [[0.34, -0.38]],
): void {
  ctx.save();
  // Soft luminous sweep cone behind the leading ray
  const span = 0.68;
  for (let i = 0; i < 14; i++) {
    const t0 = i / 14;
    const t1 = (i + 1) / 14;
    ctx.fillStyle = `rgba(155, 222, 255, ${(0.015 + t0 * t0 * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.96, sweepRad - span * (1 - t0), sweepRad - span * (1 - t1));
    ctx.closePath(); ctx.fill();
  }
  // Concentric dotted range circles
  ctx.fillStyle = ART.iceLine;
  for (const [frac, dots] of [[0.24, 24], [0.48, 44], [0.72, 66], [0.96, 88]] as const) {
    const rr = r * frac;
    for (let d = 0; d < dots; d++) {
      const a = (d / dots) * Math.PI * 2;
      ctx.fillRect(cx + Math.cos(a) * rr - 0.7, cy + Math.sin(a) * rr - 0.7, 1.4, 1.4);
    }
  }
  // Crisp bright radar sweep line
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweepRad) * r * 0.96, cy + Math.sin(sweepRad) * r * 0.96);
  ctx.stroke();
  for (const [dx, dy] of contacts) {
    drawAmberBeaconDot(ctx, cx + dx * r, cy + dy * r, 3.6);
  }
  ctx.restore();
}

/** Monitor Pattern 3: 3D Wireframe Planet / Mars Globe with latitude/longitude lines + amber Jezero beacon. */
export function drawMonitorGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  marker: [number, number] = [0.46, -0.18],
): void {
  ctx.save();
  // Subtle planetary rim glow
  const halo = ctx.createRadialGradient(cx, cy, r * 0.75, cx, cy, r * 1.15);
  halo.addColorStop(0, "rgba(130, 200, 255, 0.14)");
  halo.addColorStop(1, "rgba(130, 200, 255, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();

  // Latitude parallels & longitude meridians
  ctx.strokeStyle = "rgba(182, 224, 255, 0.42)";
  ctx.lineWidth = 0.85;
  for (const rx of [0.28, 0.56, 0.82]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, r * rx, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.stroke();
  for (const ly of [-0.62, -0.32, 0.32, 0.62]) {
    const halfW = Math.sqrt(Math.max(0, 1 - ly * ly)) * r;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ly * r, halfW, r * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp Mars highland / crater contour silhouettes
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, cy - r * 0.18);
  ctx.bezierCurveTo(cx - r * 0.45, cy - r * 0.58, cx - r * 0.05, cy - r * 0.52, cx - r * 0.12, cy - r * 0.18);
  ctx.bezierCurveTo(cx - r * 0.18, cy + r * 0.08, cx - r * 0.58, cy + r * 0.14, cx - r * 0.72, cy - r * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.05, cy + r * 0.04);
  ctx.bezierCurveTo(cx + r * 0.38, cy - r * 0.24, cx + r * 0.74, cy + r * 0.12, cx + r * 0.52, cy + r * 0.54);
  ctx.bezierCurveTo(cx + r * 0.24, cy + r * 0.72, cx - r * 0.26, cy + r * 0.46, cx - r * 0.05, cy + r * 0.04);
  ctx.stroke();
  // Hellas / Jezero circular crater rings
  ctx.beginPath(); ctx.ellipse(cx + r * 0.34, cy + r * 0.34, r * 0.18, r * 0.12, 0.18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + r * 0.34, cy + r * 0.34, r * 0.09, r * 0.06, 0.18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx - r * 0.42, cy - r * 0.20, r * 0.08, r * 0.05, -0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Crisp outer sphere perimeter
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.65;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

  // Single glowing amber Jezero target beacon
  drawAmberBeaconDot(ctx, cx + marker[0] * r, cy + marker[1] * r, 3.8);
  ctx.restore();
}

/** Monitor Pattern 4: Horizontal segmented ice-blue status bars paired with glowing amber dots. */
export function drawMonitorBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fills: readonly number[],
  segments = 11,
  labels?: readonly string[],
): void {
  const rowCount = fills.length;
  const rowPitch = h / Math.max(1, rowCount);
  const barH = Math.min(22, rowPitch * 0.52);
  const dotSpace = 22;
  const barW = w - dotSpace;
  const cellW = barW / segments;

  ctx.save();
  for (let r = 0; r < rowCount; r++) {
    const ry = y + r * rowPitch + (rowPitch - barH) * 0.5;
    if (labels?.[r]) {
      ctx.fillStyle = "rgba(203, 235, 255, 0.76)";
      ctx.font = "bold 7.5px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(labels[r], x, ry - 2);
    }
    ctx.strokeStyle = ART.iceLine;
    ctx.lineWidth = 1.35;
    ctx.strokeRect(x, ry, barW, barH);
    const filledCount = Math.round(fills[r] * segments);
    for (let s = 0; s < segments; s++) {
      const cx = x + s * cellW;
      if (s > 0) {
        ctx.strokeStyle = "rgba(155, 215, 255, 0.52)";
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(cx, ry); ctx.lineTo(cx, ry + barH); ctx.stroke();
      }
      if (s < filledCount) {
        ctx.fillStyle = ART.iceLine;
        ctx.fillRect(cx + 2.0, ry + 2.0, Math.max(1.5, cellW - 4.0), Math.max(2, barH - 4.0));
        // Subtle OLED scanline pass over filled block matching colony-monitor-screens.png
        ctx.fillStyle = "rgba(7, 20, 38, 0.14)";
        for (let sy = ry + 3; sy < ry + barH - 2; sy += 3) {
          ctx.fillRect(cx + 2.0, sy, Math.max(1.5, cellW - 4.0), 1);
        }
      }
    }
    drawAmberBeaconDot(ctx, x + barW + dotSpace * 0.62, ry + barH * 0.5, Math.min(5.6, barH * 0.32));
  }
  ctx.restore();
}
