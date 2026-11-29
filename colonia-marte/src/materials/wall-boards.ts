import {
  ART, drawHazardStrip, drawPictogram, traceChamferRect, type PictogramId,
} from "./colony-svg-art";

export const wallBoardKeys = [
  "polar-plan",
  "polar-guide",
  "eva-plan",
  "eva-guide",
  "lab-plan",
  "lab-guide",
  "med-plan",
  "med-guide",
  "hangar-plan",
  "hangar-guide",
  "garage-plan",
  "garage-guide",
  "sat-plan",
  "sat-guide",
  "mission-plan",
  "comms-guide",
  "cabin-plan",
] as const;

export type WallBoardKey = typeof wallBoardKeys[number];

const BOARD_PICTOGRAM: Record<WallBoardKey, PictogramId> = {
  "polar-plan": "water",
  "polar-guide": "water",
  "eva-plan": "airlock",
  "eva-guide": "airlock",
  "lab-plan": "lab",
  "lab-guide": "lab",
  "med-plan": "med",
  "med-guide": "med",
  "hangar-plan": "diamond",
  "hangar-guide": "diamond",
  "garage-plan": "rover",
  "garage-guide": "rover",
  "sat-plan": "battery",
  "sat-guide": "battery",
  "mission-plan": "oxygen",
  "comms-guide": "arrow",
  "cabin-plan": "greenhouse",
};

const INK = ART.navy;
const TEAL = "#245B84";
const CORAL = "#C64B34";
const AMBER = ART.amber;
const GREEN = "#2C8A56";

function drawMatteBacking(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topHex: string,
  botHex: string,
  gridStep = 14,
): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(1, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(30, 50, 70, 0.085)";
  ctx.lineWidth = 0.65;
  for (let gx = gridStep; gx < w; gx += gridStep) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
  }
  for (let gy = gridStep; gy < h; gy += gridStep) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }
}

function drawStickyNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rot: number,
  bg: string,
  pinColor: string,
  lines: readonly string[],
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  ctx.fillStyle = "rgba(18, 28, 40, 0.18)";
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2.5, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "rgba(25, 38, 52, 0.22)";
  ctx.lineWidth = 0.7;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = pinColor;
  ctx.beginPath(); ctx.arc(0, -h / 2 + 5, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1B2836";
  ctx.font = "bold 7.1px monospace";
  lines.forEach((line, i) => {
    ctx.fillText(line, -w / 2 + 5, -h / 2 + 15 + i * 9.4, w - 9);
  });
  ctx.restore();
}

function drawCheckItem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  checked: boolean,
  label: string,
  accent: string,
): void {
  ctx.strokeStyle = "#2A3D50";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y - 6, 7, 7);
  if (checked) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, y - 2.5);
    ctx.lineTo(x + 3.2, y - 0.5);
    ctx.lineTo(x + 6.4, y - 5.4);
    ctx.stroke();
  }
  ctx.fillStyle = "#1E2D3C";
  ctx.font = "bold 7.1px monospace";
  ctx.fillText(label, x + 11, y, 76);
}

interface PlanBoardSpec {
  title: string;
  tag: string;
  accent: string;
  warm?: boolean;
  notes: readonly [readonly string[], readonly string[], readonly string[]];
  sketchTitle: string;
  sketchBox: readonly [string, string, string];
  checks: readonly [boolean, string][];
  kpiTitle: string;
  kpiValue: string;
  kpiFill: number; // 0..1
  drawSketch: (ctx: CanvasRenderingContext2D) => void;
}

function renderPlanBoard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: PlanBoardSpec,
  icon: PictogramId,
): void {
  drawMatteBacking(
    ctx, w, h,
    spec.warm ? "#DDD8CE" : "#D6DFEA",
    spec.warm ? "#CEC7BB" : "#C7D3E1",
    14,
  );
  ctx.strokeStyle = ART.navy;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = ART.navy;
  ctx.fillRect(8, 8, w - 16, 20);
  ctx.fillStyle = ART.amber;
  ctx.fillRect(8, 8, 5, 20);
  ctx.fillStyle = ART.white;
  ctx.font = "bold 8.6px monospace";
  ctx.fillText(spec.title, 18, 21, w - 92);
  ctx.fillStyle = ART.amber;
  ctx.font = "bold 8px monospace";
  ctx.fillText(spec.tag, w - 68, 21);
  drawPictogram(ctx, icon, w - 21, 18, 20);

  ctx.strokeStyle = "rgba(32, 54, 76, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(104, 30); ctx.lineTo(104, h - 10);
  ctx.moveTo(214, 30); ctx.lineTo(214, h - 10);
  ctx.stroke();

  const noteColors = spec.warm
    ? ["#EBD794", "#E6B99E", "#B8D6CE"]
    : ["#E8D592", "#AED6E6", "#E8B7A6"];
  const pins = [CORAL, TEAL, AMBER];
  const rots = [-0.03, 0.025, -0.02];
  spec.notes.forEach((lines, idx) => {
    drawStickyNote(ctx, 13 + (idx === 1 ? 3 : 0), 33 + idx * 51, 84, 41, rots[idx], noteColors[idx], pins[idx], lines);
  });
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(96, 56); ctx.quadraticCurveTo(102, 70, 96, 88);
  ctx.moveTo(96, 108); ctx.quadraticCurveTo(102, 122, 96, 138);
  ctx.stroke();

  // Center sketch zone (`x: 108..210, y: 30..178`)
  ctx.fillStyle = INK;
  ctx.font = "bold 7.6px monospace";
  ctx.fillText(spec.sketchTitle, 111, 40, 98);
  spec.drawSketch(ctx);

  ctx.fillStyle = "#203446";
  ctx.fillRect(110, 146, 98, 32);
  ctx.fillStyle = "#D8ECF8";
  ctx.font = "bold 7.1px monospace";
  ctx.fillText(spec.sketchBox[0], 115, 157, 89);
  ctx.fillStyle = "#6AD9F5";
  ctx.fillText(spec.sketchBox[1], 115, 166.5, 89);
  ctx.fillStyle = "#F5A66B";
  ctx.fillText(spec.sketchBox[2], 115, 175, 89);

  // Right checklist & KPI card (`x: 218..310`)
  ctx.fillStyle = INK;
  ctx.font = "bold 7.6px monospace";
  ctx.fillText("SHIFT CHECKLIST", 221, 40);
  spec.checks.forEach(([done, lbl], idx) => {
    drawCheckItem(ctx, 222, 56 + idx * 15, done, lbl, done ? GREEN : CORAL);
  });

  ctx.strokeStyle = "#3A4E62";
  ctx.lineWidth = 1;
  ctx.strokeRect(220, 126, 88, 52);
  ctx.fillStyle = INK;
  ctx.font = "bold 7.3px monospace";
  ctx.fillText(spec.kpiTitle, 225, 138, 78);
  ctx.fillStyle = TEAL;
  ctx.font = "bold 11.5px monospace";
  ctx.fillText(spec.kpiValue, 225, 154, 78);
  ctx.fillStyle = "rgba(30, 50, 70, 0.16)";
  ctx.fillRect(225, 161, 78, 8);
  ctx.fillStyle = TEAL;
  ctx.fillRect(225, 161, Math.round(78 * spec.kpiFill), 8);
  ctx.fillStyle = AMBER;
  ctx.fillRect(225 + Math.min(72, Math.round(78 * spec.kpiFill)), 161, 6, 8);
}

interface GuidePosterSpec {
  docCode: string;
  title: string;
  subtitle: string;
  accent: string;
  steps: readonly [string, string, string, string][];
  hazardTitle: string;
  hazardSub: string;
  hazardColor: string;
  drawSchematic: (ctx: CanvasRenderingContext2D, pw: number) => void;
}

function drawBlueprintFrame(
  ctx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  accent: string,
  docCode: string,
): void {
  // Deep midnight-navy retro-aerospace surface matching colony-monitor-screens.png
  ctx.fillStyle = "#040C18";
  ctx.fillRect(0, 0, pw, ph);
  ctx.save();
  traceChamferRect(ctx, 5, 5, pw - 10, ph - 10, 10);
  const bg = ctx.createRadialGradient(pw * 0.5, 120, 14, pw * 0.5, 150, 220);
  bg.addColorStop(0, ART.oledGlow);
  bg.addColorStop(0.6, ART.oledBg);
  bg.addColorStop(1, "#040D1B");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Subtle horizontal OLED scanlines
  ctx.fillStyle = "rgba(180, 226, 255, 0.035)";
  for (let gy = 8; gy < ph - 6; gy += 3) {
    ctx.fillRect(5, gy, pw - 10, 1);
  }
  ctx.restore();

  // Crisp chamfered octagonal ice-blue outer border
  traceChamferRect(ctx, 5, 5, pw - 10, ph - 10, 10);
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top classification strip (`y: 11..22`)
  ctx.fillStyle = "rgba(17, 28, 49, 0.90)";
  ctx.fillRect(11, 11, pw - 22, 12);
  ctx.fillStyle = ART.amber;
  ctx.beginPath(); ctx.arc(17, 17, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ART.iceLine;
  ctx.font = "bold 6.8px monospace";
  ctx.fillText(`ARES-IV // ${docCode}`, 23, 19.5, pw - 62);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < 3 ? (i === 2 ? ART.amber : ART.iceLine) : "rgba(203, 235, 255, 0.25)";
    ctx.fillRect(pw - 38 + i * 6.5, 15, 4.5, 3.8);
  }
  void accent;
}

function renderGuidePoster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: GuidePosterSpec,
  icon: PictogramId,
): void {
  ctx.save();
  ctx.translate(w, 0);
  ctx.rotate(Math.PI / 2);
  const pw = h; // 192
  const ph = w; // 320

  drawBlueprintFrame(ctx, pw, ph, spec.accent, spec.docCode);

  // Header typography + official die-cut printed pictogram badge (`y: 26..56`)
  ctx.fillStyle = ART.white;
  ctx.font = "bold 9.6px monospace";
  ctx.fillText(spec.title, 12, 37, pw - 52);
  ctx.fillStyle = ART.amber;
  ctx.font = "bold 7.0px monospace";
  ctx.fillText(spec.subtitle, 12, 48, pw - 52);
  drawPictogram(ctx, icon, pw - 26, 40, 26);
  ctx.fillStyle = "rgba(203, 235, 255, 0.24)";
  ctx.fillRect(12, 54, pw - 24, 1);
  ctx.fillStyle = ART.amber;
  ctx.fillRect(12, 53.5, 42, 2);

  // Expanded high-precision CAD schematic viewport (`x: 12..180, y: 58..184`, 168x126 logical px)
  ctx.fillStyle = "rgba(4, 15, 26, 0.88)";
  ctx.fillRect(12, 58, pw - 24, 126);
  ctx.strokeStyle = "rgba(203, 235, 255, 0.45)";
  ctx.lineWidth = 1.0;
  ctx.strokeRect(12, 58, pw - 24, 126);

  // Subtle schematic registration crosshairs at inner corners
  ctx.strokeStyle = "rgba(120, 224, 255, 0.35)";
  ctx.lineWidth = 0.7;
  for (const [rx, ry] of [[18, 64], [pw - 18, 64], [18, 178], [pw - 18, 178]]) {
    ctx.beginPath();
    ctx.moveTo(rx - 3, ry); ctx.lineTo(rx + 3, ry);
    ctx.moveTo(rx, ry - 3); ctx.lineTo(rx, ry + 3);
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(13, 59, pw - 26, 124);
  ctx.clip();
  spec.drawSchematic(ctx, pw);
  ctx.restore();

  // 3-step precision operational protocol cards (`y: 190..275`)
  ctx.fillStyle = "#8CD6EE";
  ctx.font = "bold 7.1px monospace";
  ctx.fillText("FLIGHT / BAY PROCEDURE", 12, 196);
  ctx.fillStyle = "rgba(72, 206, 245, 0.24)";
  ctx.fillRect(12, 199, pw - 24, 0.8);

  spec.steps.forEach(([num, title, sub, col], idx) => {
    const sy = 203 + idx * 24;
    ctx.fillStyle = "rgba(10, 32, 50, 0.78)";
    ctx.fillRect(12, sy, pw - 24, 21);
    ctx.strokeStyle = "rgba(72, 206, 245, 0.22)";
    ctx.lineWidth = 0.7;
    ctx.strokeRect(12, sy, pw - 24, 21);
    ctx.fillStyle = col;
    ctx.fillRect(12, sy, 3, 21);
    ctx.fillStyle = "rgba(63, 216, 255, 0.14)";
    ctx.fillRect(17, sy + 3, 18, 15);
    ctx.fillStyle = "#EAF8FF";
    ctx.font = "bold 8.4px monospace";
    ctx.fillText(num, 20, sy + 13.5);
    ctx.fillStyle = "#E8F6FF";
    ctx.font = "bold 7.8px monospace";
    ctx.fillText(title, 40, sy + 9.5, pw - 56);
    ctx.fillStyle = "#88B8CE";
    ctx.font = "bold 6.6px monospace";
    ctx.fillText(sub, 40, sy + 18, pw - 56);
  });

  // Sleek aerospace critical-limit telemetry footer (`y: 279..308`) with amber hazard strip
  ctx.fillStyle = "rgba(17, 28, 49, 0.96)";
  ctx.fillRect(12, 279, pw - 24, 29);
  ctx.strokeStyle = ART.amber;
  ctx.lineWidth = 1.1;
  ctx.strokeRect(12, 279, pw - 24, 29);
  drawHazardStrip(ctx, 14, 282, 22, 23);

  ctx.fillStyle = ART.amber;
  ctx.font = "bold 7.4px monospace";
  ctx.fillText(spec.hazardTitle, 42, 291, pw - 56);
  ctx.fillStyle = ART.iceLine;
  ctx.font = "bold 6.6px monospace";
  ctx.fillText(spec.hazardSub, 42, 302, pw - 56);
  ctx.restore();
}

const PLAN_SPECS: Record<Exclude<WallBoardKey, `${string}-guide`>, PlanBoardSpec> = {
  "polar-plan": {
    title: "SOL 142 // POLAR EXTRACTION PLAN & NOTES",
    tag: "NW-19",
    accent: "#48C4E0",
    notes: [
      ["01 CORE CHECK", "SEAL -68C OK", "BIT DEPTH 14m"],
      ["02 MELT CYCLE", "FILTER H2O", "PURITY > 92%"],
      ["NOTE: Z-02!", "THICK GLACIER", "EXTRA BATTERY"],
    ],
    sketchTitle: "NORTH RIDGE MAP",
    sketchBox: ["CORE YIELD EST:", "Z-01: 180 L (LOW kWh)", "Z-02: 420 L (PEAK!)"],
    checks: [
      [true, "08:00 SEAL CHECK"],
      [true, "10:30 CORE DRILL"],
      [true, "13:00 MELT & UV"],
      [false, "15:30 TANK LOG"],
      [false, "17:00 ROVER CHG"],
    ],
    kpiTitle: "DAILY H2O QUOTA",
    kpiValue: "310 / 420 L",
    kpiFill: 0.74,
    drawSketch: (ctx) => {
      ctx.strokeStyle = "rgba(13, 125, 152, 0.45)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(158, 100, 44, 28, -0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(166, 94, 28, 17, -0.18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(174, 86, 14, 9, -0.12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillRect(116, 122, 7, 7);
      ctx.font = "bold 7px monospace"; ctx.fillText("BASE", 112, 138);
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(123, 124); ctx.lineTo(148, 102); ctx.stroke();
      ctx.strokeStyle = CORAL;
      ctx.beginPath(); ctx.moveTo(124, 126); ctx.quadraticCurveTo(160, 118, 176, 86); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(148, 102, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = TEAL; ctx.fillText("Z-01", 136, 92);
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(176, 86, 13, 10, -0.15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = CORAL; ctx.fillText("Z-02 ★", 162, 72);
    },
  },
  "eva-plan": {
    title: "SOL 142 // EVA SORTIE ROSTER & AIRLOCK LOG",
    tag: "NW-06",
    accent: "#48C4E0",
    notes: [
      ["TEAM ALPHA", "SOLAR DUSTING", "SECTOR EAST"],
      ["TEAM BETA", "ROVER BATTERY", "PAD MI-07"],
      ["CHECK SEALS!", "DUST STORM", "BY 16:00 SOL"],
    ],
    sketchTitle: "EVA ROUTE // JEZERO",
    sketchBox: ["AIRLOCK CYCLE:", "PRE-BREATHE 45m", "O2 RESERVE: 4.5h"],
    checks: [
      [true, "SUIT 01 PRESS OK"],
      [true, "SUIT 02 PLSS OK"],
      [true, "HELMET UV LOCK"],
      [false, "RADIO CH-04 TEST"],
      [false, "DUST BRUSH KIT"],
    ],
    kpiTitle: "O2 PACK CHARGE",
    kpiValue: "3 / 3 FULL",
    kpiFill: 0.92,
    drawSketch: (ctx) => {
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.2;
      ctx.strokeRect(114, 52, 24, 24);
      ctx.fillStyle = INK; ctx.font = "bold 7px monospace"; ctx.fillText("HUB", 118, 67);
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(138, 64); ctx.quadraticCurveTo(164, 56, 188, 78); ctx.stroke();
      ctx.strokeStyle = CORAL;
      ctx.beginPath(); ctx.moveTo(126, 76); ctx.quadraticCurveTo(140, 114, 178, 120); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = TEAL; ctx.beginPath(); ctx.arc(188, 78, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = TEAL; ctx.fillText("SOLAR", 174, 96);
      ctx.strokeStyle = CORAL; ctx.beginPath(); ctx.arc(178, 120, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = CORAL; ctx.fillText("ROVER", 162, 138);
    },
  },
  "lab-plan": {
    title: "GEO-BIO RESEARCH LOG // SAMPLE NOTES",
    tag: "NW-10",
    accent: "#48C4E0",
    notes: [
      ["ICE-01 CORE", "94.2% PURE H2O", "ZERO PERCHL."],
      ["ROCK-02 DELTA", "CLAY + Fe2O3", "ANCIENT LAKE"],
      ["RETEST -70C", "CHECK RAMAN", "PEAK 3400cm-1"],
    ],
    sketchTitle: "CRYSTAL & SPECTRA",
    sketchBox: ["HYPOTHESIS:", "DELTA SILICA + ICE", "BIO-SAFE VERIFIED"],
    checks: [
      [true, "GLOVEBOX STERILE"],
      [true, "400X OPTIC SCAN"],
      [true, "RAMAN PEAK LOG"],
      [false, "ISOTOPE ARCHIVE"],
      [false, "SEND TO EARTH"],
    ],
    kpiTitle: "SAMPLES LOGGED",
    kpiValue: "14 / 18 OK",
    kpiFill: 0.78,
    drawSketch: (ctx) => {
      // Hand-drawn hexagonal ice lattice + quick Raman peak sketch
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = 136 + Math.cos(a) * 18, y = 78 + Math.sin(a) * 18;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = TEAL; ctx.font = "bold 7px monospace"; ctx.fillText("HEX-Ih", 122, 106);
      // Hand-sketched curve
      ctx.strokeStyle = CORAL; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(162, 126); ctx.lineTo(172, 124); ctx.lineTo(179, 64); ctx.lineTo(186, 122);
      ctx.lineTo(194, 92); ctx.lineTo(202, 126);
      ctx.stroke();
      ctx.fillStyle = CORAL; ctx.fillText("H2O!", 172, 58);
    },
  },
  "med-plan": {
    title: "CREW MEDICAL LOG // 0.38g ADAPTATION",
    tag: "NW-07",
    accent: "#4CD48C",
    notes: [
      ["DAILY VIT-D", "ALL 4 CREW OK", "BONE DENSITY"],
      ["RAD DOSIMETRY", "0.18 mSv/DAY", "WELL IN SAFE"],
      ["EVA RECOVERY", "HYDRATE +1.5L", "SLEEP 8 HRS"],
    ],
    sketchTitle: "WEEKLY CREW VITALS",
    sketchBox: ["MEDBAY STATUS:", "TRIAGE CLEAR", "O2 + MEDKIT 100%"],
    checks: [
      [true, "ECG BASELINE OK"],
      [true, "RAD BADGE SYNC"],
      [true, "WATER UV ASSAY"],
      [false, "GYM LOAD CHECK"],
      [false, "SOL 142 REPORT"],
    ],
    kpiTitle: "CREW READINESS",
    kpiValue: "98% NOMINAL",
    kpiFill: 0.94,
    drawSketch: (ctx) => {
      // Neat 5-bar crew fitness chart + sketched heartbeat pulse
      const bars = [48, 56, 52, 62, 58];
      bars.forEach((bh, i) => {
        ctx.fillStyle = i === 3 ? GREEN : TEAL;
        ctx.fillRect(116 + i * 18, 128 - bh, 11, bh);
      });
      ctx.strokeStyle = CORAL; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(114, 60); ctx.lineTo(138, 60); ctx.lineTo(145, 48); ctx.lineTo(152, 70);
      ctx.lineTo(159, 54); ctx.lineTo(168, 60); ctx.lineTo(202, 60);
      ctx.stroke();
      ctx.fillStyle = INK; ctx.font = "bold 7px monospace"; ctx.fillText("72 BPM // 99% O2", 116, 139);
    },
  },
  "hangar-plan": {
    title: "FLIGHT OPS // PAD MI-07 CARGO MANIFEST",
    tag: "NW-04",
    accent: "#48C4E0",
    notes: [
      ["MV-12 LANDER", "LOX/CH4 100%", "LEGS LOCKED"],
      ["CRANE BAY 15T", "HOIST CLEAR", "BEACONS GREEN"],
      ["PAYLOAD 4.2 T", "ICE TANKS +", "HAB SPARES"],
    ],
    sketchTitle: "PAD APPROACH VECTOR",
    sketchBox: ["FLIGHT WINDOW:", "WIND 4 m/s NE", "CLEAR TO LAND"],
    checks: [
      [true, "PAD DEBRIS CLEAR"],
      [true, "BEACONS ARMED"],
      [true, "FUEL VALVE LOCK"],
      [false, "GANTRY PARKED"],
      [false, "COMM LOCK TOWER"],
    ],
    kpiTitle: "LANDER FUEL LOAD",
    kpiValue: "96% LOX/CH4",
    kpiFill: 0.96,
    drawSketch: (ctx) => {
      // Hand-drawn octagonal pad + glide path arrow
      const cx = 160, cy = 96;
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = cx + Math.cos(a) * 26, y = cy + Math.sin(a) * 26;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = CORAL; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(116, 54); ctx.lineTo(cx, cy); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = CORAL; ctx.font = "bold 7.2px monospace"; ctx.fillText("14° GLIDE", 114, 50);
      ctx.fillStyle = INK; ctx.fillText("MI-07", 148, 100);
    },
  },
  "garage-plan": {
    title: "FLEET MAINTENANCE // ROVER CHARGE PLAN",
    tag: "NW-03",
    accent: "#48C4E0",
    notes: [
      ["MV-01 TRUCK", "SEAL AXLE #3", "BATTERY 92%"],
      ["MV-03 ON LIFT", "SUSPENSION OK", "DUST FILTER"],
      ["SPAREPARTS", "HUB MOTOR x2", "VALVE KIT OK"],
    ],
    sketchTitle: "BAY ALLOCATION",
    sketchBox: ["CHARGE RATE:", "800V FAST BUS", "2 ROVERS READY"],
    checks: [
      [true, "LIFT HYDR. LOCK"],
      [true, "TIRE MESH CHECK"],
      [true, "SOLAR ROOF WIPE"],
      [false, "MV-03 TORQUE OK"],
      [false, "BAY SEAL TEST"],
    ],
    kpiTitle: "FLEET BATTERY",
    kpiValue: "88% AVG",
    kpiFill: 0.88,
    drawSketch: (ctx) => {
      // 2 sketched garage bays with rover boxes & charge bolts
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.3;
      ctx.strokeRect(114, 52, 42, 74); ctx.strokeRect(162, 52, 42, 74);
      ctx.fillStyle = "rgba(13, 125, 152, 0.20)";
      ctx.fillRect(120, 62, 30, 52); ctx.fillRect(168, 66, 30, 44);
      ctx.fillStyle = INK; ctx.font = "bold 7.2px monospace";
      ctx.fillText("MV-01", 123, 90); ctx.fillText("MV-03", 171, 90);
      ctx.fillStyle = CORAL; ctx.fillText("LIFT", 174, 103);
      ctx.fillStyle = GREEN; ctx.fillText("92%", 126, 137); ctx.fillText("84%", 174, 137);
    },
  },
  "sat-plan": {
    title: "MV-09 ORBITAL DEPLOY // INSERTION PLAN",
    tag: "NW-18",
    accent: "#48C4E0",
    notes: [
      ["TARGET ORBIT", "400 KM POLAR", "INC 92.6 DEG"],
      ["HGA COMMS SAT", "RELAY EARTH", "100% TESTED"],
      ["BAY VACUUM!", "DEPRESSURIZE", "BEFORE HATCH"],
    ],
    sketchTitle: "INSERTION ELLIPSE",
    sketchBox: ["RELEASE WINDOW:", "APOAPSIS T-08m", "ARRAYS +12m"],
    checks: [
      [true, "PAF CLAMP LOCK"],
      [true, "ARRAYS FOLDED"],
      [true, "GLASS SEAL 101kPa"],
      [false, "VENT BAY 0 kPa"],
      [false, "DEPLOY SAT-01"],
    ],
    kpiTitle: "DEPLOY READINESS",
    kpiValue: "92% ARMED",
    kpiFill: 0.92,
    drawSketch: (ctx) => {
      const mx = 159, my = 94;
      ctx.strokeStyle = CORAL; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(198, 75, 52, 0.25)"; ctx.fill();
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.ellipse(mx, my, 42, 20, -0.25, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = INK; ctx.fillRect(190, 76, 8, 6);
      ctx.fillStyle = TEAL; ctx.font = "bold 7px monospace"; ctx.fillText("SAT-01", 176, 68);
      ctx.fillStyle = CORAL; ctx.fillText("MARS", 149, 97);
    },
  },
  "mission-plan": {
    title: "ARES-IV COLONY // MASTER MISSION PLAN",
    tag: "OPS",
    accent: "#48C4E0",
    notes: [
      ["PHASE 1-2", "LAND JEZERO", "POWER + AIR"],
      ["PHASE 3", "BIO-DOME +", "COMMS RELAY"],
      ["PHASE 4-5", "NORTH POLE", "WATER SUPPLY"],
    ],
    sketchTitle: "COLONY HUB LAYOUT",
    sketchBox: ["CREW GOAL:", "SELF-SUSTAINING", "JEZERO + POLE"],
    checks: [
      [true, "C1 ORBIT ARRIVAL"],
      [true, "C2 JEZERO BASE"],
      [true, "C3 SOLAR + BIO"],
      [false, "C4 SAT RELAY"],
      [false, "C5 POLAR ICE"],
    ],
    kpiTitle: "MISSION PROGRESS",
    kpiValue: "SOL 142 // 65%",
    kpiFill: 0.65,
    drawSketch: (ctx) => {
      // Hand-drawn connected hub modules diagram
      const nodes: [number, number, string, string][] = [
        [158, 86, "HUB", TEAL],
        [124, 62, "BIO", GREEN],
        [192, 66, "COM", TEAL],
        [126, 118, "PWR", AMBER],
        [192, 118, "ICE", CORAL],
      ];
      ctx.strokeStyle = "rgba(30, 50, 70, 0.50)"; ctx.lineWidth = 1.4;
      for (let i = 1; i < nodes.length; i++) {
        ctx.beginPath(); ctx.moveTo(nodes[0][0], nodes[0][1]); ctx.lineTo(nodes[i][0], nodes[i][1]); ctx.stroke();
      }
      nodes.forEach(([x, y, lbl, col]) => {
        ctx.fillStyle = "#E6EFF6"; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.font = "bold 6.8px monospace"; ctx.fillText(lbl, x - 7, y + 2.5);
      });
    },
  },
  "cabin-plan": {
    title: "PERSONAL LOG // SOL 142 NOTES & GOALS",
    tag: "CABIN",
    accent: "#E08B52",
    warm: true,
    notes: [
      ["CALL EARTH", "DELAY 12:40", "SEND PHOTOS!"],
      ["BIO-DOME", "TOMATO SPROUT", "DAY 18 OK"],
      ["NEXT EVA", "JEZERO RIM", "ROCK SAMPLES"],
    ],
    sketchTitle: "JEZERO SKETCH",
    sketchBox: ["CREW JOURNAL:", "SUNSET 18:42 SOL", "CLEAR SKY -42C"],
    checks: [
      [true, "MORNING WORKOUT"],
      [true, "LAB SAMPLE LOG"],
      [true, "CHECK GREENHOUSE"],
      [false, "VIDEO TO EARTH"],
      [false, "READ STAR CHART"],
    ],
    kpiTitle: "MISSION DAYS",
    kpiValue: "SOL 142 / 365",
    kpiFill: 0.42,
    drawSketch: (ctx) => {
      // Warm hand-sketched Jezero crater horizon & dome silhouette
      ctx.fillStyle = "rgba(224, 139, 82, 0.25)";
      ctx.fillRect(112, 50, 94, 78);
      ctx.strokeStyle = CORAL; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(112, 108); ctx.lineTo(132, 82); ctx.lineTo(154, 96); ctx.lineTo(180, 74); ctx.lineTo(206, 102);
      ctx.stroke();
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(158, 116, 14, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(140, 116); ctx.lineTo(176, 116); ctx.stroke();
      ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(182, 62, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = INK; ctx.font = "bold 7px monospace"; ctx.fillText("OUR BASE", 142, 137);
    },
  },
};

const GUIDE_SPECS: Record<Extract<WallBoardKey, `${string}-guide`>, GuidePosterSpec> = {
  "polar-guide": {
    docCode: "DOC-19",
    title: "CRYO-CORE DRILL",
    subtitle: "NORTH POLE STATION // NW-19",
    accent: "#3FD8FF",
    steps: [
      ["01", "PRESSURIZE SEAL", "VERIFY 101 kPa CHAMBER", "#3FD8FF"],
      ["02", "AUGER EXTRACTION", "TORQUE LIMIT < 120 RPM", "#3FD8FF"],
      ["03", "THERMAL MELT", "UV STERILIZE TO STORAGE", "#F0A848"],
    ],
    hazardTitle: "CRYO HAZARD // -68°C",
    hazardSub: "INSULATED GLOVES & VISOR LOCK",
    hazardColor: "#F0A848",
    drawSchematic: (ctx, pw) => {
      // Depth scale ruler on left (`x: 16..34`)
      ctx.fillStyle = "rgba(140, 220, 245, 0.72)";
      ctx.font = "bold 6.2px monospace";
      ctx.strokeStyle = "rgba(72, 206, 245, 0.45)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(33, 68); ctx.lineTo(33, 176); ctx.stroke();
      [["0m", 70], ["4m", 98], ["9m", 132], ["14m", 172]].forEach(([lbl, y]) => {
        ctx.beginPath(); ctx.moveTo(29, Number(y)); ctx.lineTo(33, Number(y)); ctx.stroke();
        ctx.fillText(String(lbl), 16, Number(y) + 2);
      });

      // Geological polar borehole cross-section (`x: 34..116, y: 68..176`)
      const bx = 34, bw = 82;
      ctx.fillStyle = "#6F3E2D"; ctx.fillRect(bx, 68, bw, 14);
      ctx.fillStyle = "#7EA5B8"; ctx.fillRect(bx, 82, bw, 16);
      ctx.fillStyle = "#246B8C"; ctx.fillRect(bx, 98, bw, 42);
      ctx.fillStyle = "#14425E"; ctx.fillRect(bx, 140, bw, 36);
      // Stippled regolith & crystalline frost texture
      ctx.fillStyle = "rgba(240, 180, 140, 0.45)";
      for (let i = 0; i < 18; i++) ctx.fillRect(bx + 3 + ((i * 19) % 74), 70 + ((i * 7) % 10), 1.5, 1.5);
      ctx.strokeStyle = "rgba(210, 246, 255, 0.30)"; ctx.lineWidth = 0.7;
      for (const fy of [90, 108, 122, 134, 152, 165]) {
        ctx.beginPath();
        ctx.moveTo(bx, fy); ctx.lineTo(bx + 26, fy + 2); ctx.lineTo(bx + 54, fy - 1.5); ctx.lineTo(bx + bw, fy + 1);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(72, 206, 245, 0.45)"; ctx.strokeRect(bx, 68, bw, 108);

      // Titanium double-flute helical core drill (`cx = 75`)
      const dx = 68, dw = 14;
      ctx.fillStyle = "rgba(18, 42, 58, 0.9)"; ctx.fillRect(dx - 2, 62, dw + 4, 106);
      const augerGrad = ctx.createLinearGradient(dx, 0, dx + dw, 0);
      augerGrad.addColorStop(0, "#7AA4BC");
      augerGrad.addColorStop(0.5, "#E4F6FF");
      augerGrad.addColorStop(1, "#55829C");
      ctx.fillStyle = augerGrad;
      ctx.fillRect(dx, 64, dw, 96);
      ctx.strokeStyle = "#163044"; ctx.lineWidth = 1.1;
      for (let sy = 70; sy < 156; sy += 8.5) {
        ctx.beginPath(); ctx.moveTo(dx, sy); ctx.lineTo(dx + dw, sy + 5.5); ctx.stroke();
      }
      // Carbide cutting crown tip + cyan cryo-sensor glow
      ctx.fillStyle = "#3FD8FF";
      ctx.beginPath(); ctx.moveTo(dx, 160); ctx.lineTo(dx + dw, 160); ctx.lineTo(dx + dw / 2, 171); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#E4FAFF"; ctx.lineWidth = 0.9; ctx.stroke();

      // Right strata callouts (`x: 121..177`)
      ctx.font = "bold 6.6px monospace";
      [
        ["REGOLITH", "0.5m", 74, "#E6A688"],
        ["CO2 FROST", "2.0m", 91, "#D0ECF8"],
        ["H2O ICE", "6-14m", 118, "#7EE6FF"],
        ["DEEP CORE", "94% H2O", 154, "#3FD8FF"],
      ].forEach(([l1, l2, y, col]) => {
        ctx.fillStyle = String(col);
        ctx.fillText(String(l1), 121, Number(y), pw - 135);
        ctx.fillStyle = "#A2C8DC";
        ctx.fillText(String(l2), 121, Number(y) + 8.5, pw - 135);
      });
    },
  },
  "eva-guide": {
    docCode: "DOC-06",
    title: "MARK-IV EVA SUIT",
    subtitle: "PRESSURE SUIT BAY // NW-06",
    accent: "#3FD8FF",
    steps: [
      ["01", "PRESSURE SEALS", "CHECK NECK & WRIST RINGS", "#3FD8FF"],
      ["02", "PLSS LIFE PACK", "O2 30 kPa + LiOH SCRUB", "#3FD8FF"],
      ["03", "VISOR & COMMS", "GOLD UV SHIELD + CH-04", "#F0A848"],
    ],
    hazardTitle: "AMBIENT 0.6 kPa // CO2",
    hazardSub: "VERIFY ZERO LEAK BEFORE DEPRESS.",
    hazardColor: "#F0A848",
    drawSchematic: (ctx, pw) => {
      const sx = 54;
      // Subtle radial CAD glow behind suit
      const g = ctx.createRadialGradient(sx, 118, 6, sx, 118, 48);
      g.addColorStop(0, "rgba(63, 216, 255, 0.22)");
      g.addColorStop(1, "rgba(63, 216, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(14, 62, 82, 118);

      // Rear PLSS backpack dotted silhouette + whip antenna
      ctx.strokeStyle = "rgba(120, 220, 255, 0.45)"; ctx.lineWidth = 0.9; ctx.setLineDash([2, 2]);
      ctx.strokeRect(sx - 18, 82, 36, 40);
      ctx.setLineDash([]);
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(sx + 15, 82); ctx.lineTo(sx + 15, 64); ctx.stroke();
      ctx.fillStyle = "#3FD8FF"; ctx.beginPath(); ctx.arc(sx + 15, 64, 1.5, 0, Math.PI * 2); ctx.fill();

      // Spherical pressurized bubble helmet + reflective gold-cyan visor
      ctx.fillStyle = "rgba(18, 52, 76, 0.85)";
      ctx.beginPath(); ctx.arc(sx, 77, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.2; ctx.stroke();
      const vg = ctx.createLinearGradient(sx - 8, 70, sx + 8, 82);
      vg.addColorStop(0, "#F5C469");
      vg.addColorStop(0.55, "#B07D32");
      vg.addColorStop(1, "#3FD8FF");
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.ellipse(sx, 77, 8, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      // Neck disconnect metallic ring
      ctx.fillStyle = "#3FD8FF"; ctx.fillRect(sx - 10, 88, 20, 3.2);

      // Sculpted Hard Upper Torso (HUT) shell + waist bearing ring + DCM chest module
      ctx.fillStyle = "rgba(22, 62, 88, 0.88)";
      ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx - 15, 92); ctx.lineTo(sx + 15, 92);
      ctx.lineTo(sx + 13, 124); ctx.lineTo(sx - 13, 124); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Shoulder scye bearings & contoured articulated arms with elbow convolutes
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx + dir * 15, 93);
        ctx.quadraticCurveTo(sx + dir * 24, 96, sx + dir * 24, 108);
        ctx.lineTo(sx + dir * 22, 126);
        ctx.lineTo(sx + dir * 15, 126);
        ctx.lineTo(sx + dir * 16, 108);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Elbow joint rings & pressurized glove cuff
        ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(sx + dir * 16, 110); ctx.lineTo(sx + dir * 24, 110); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + dir * 15, 121); ctx.lineTo(sx + dir * 23, 121); ctx.stroke();
        ctx.fillStyle = "#6AD9F5";
        ctx.beginPath(); ctx.arc(sx + dir * 18.5, 129, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.1;
      }
      // DCM chest telemetry control unit
      ctx.fillStyle = "#081C2C"; ctx.fillRect(sx - 7, 97, 14, 11);
      ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 0.8; ctx.strokeRect(sx - 7, 97, 14, 11);
      ctx.fillStyle = "#58E8A4"; ctx.fillRect(sx - 5, 99.5, 4, 2.5);
      ctx.fillStyle = "#F0A848"; ctx.fillRect(sx + 1, 99.5, 4, 2.5);
      ctx.fillStyle = "#3FD8FF"; ctx.fillRect(sx - 5, 104, 10, 2);
      // Waist bearing ring
      ctx.fillStyle = "#3FD8FF"; ctx.fillRect(sx - 13, 124, 26, 3);

      // Articulated legs + knee bellows + reinforced planetary boots
      ctx.fillStyle = "rgba(20, 56, 80, 0.88)";
      ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.1;
      for (const dir of [-1, 1]) {
        const lx = dir < 0 ? sx - 12 : sx + 2;
        ctx.fillRect(lx, 128, 10, 38);
        ctx.strokeRect(lx, 128, 10, 38);
        // Knee bellows
        ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(lx, 145); ctx.lineTo(lx + 10, 145); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lx, 149); ctx.lineTo(lx + 10, 149); ctx.stroke();
        // Lugged dust boot
        ctx.fillStyle = "#6AD9F5";
        ctx.fillRect(lx - (dir < 0 ? 2 : 0), 166, 12, 7);
        ctx.fillStyle = "rgba(20, 56, 80, 0.88)";
        ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.1;
      }

      // Precision CAD callout leader lines with dot anchors
      ctx.font = "bold 6.5px monospace";
      [
        [sx + 11, 76, "GOLD VISOR", "#F5C469"],
        [sx + 18, 92, "PLSS O2/CO2", "#E4FAFF"],
        [sx + 7, 106, "DCM 30 kPa", "#3FD8FF"],
        [sx + 21, 129, "GLOVE LOCK", "#B8E8FA"],
        [sx + 13, 169, "DUST GAITER", "#8CD6EE"],
      ].forEach(([ax, ay, lbl, col]) => {
        const y = Number(ay);
        ctx.strokeStyle = "rgba(120, 224, 255, 0.55)"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(Number(ax), y); ctx.lineTo(100, y); ctx.stroke();
        ctx.fillStyle = String(col);
        ctx.beginPath(); ctx.arc(Number(ax), y, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(String(lbl), 103, y + 2.2, pw - 117);
      });
    },
  },
  "lab-guide": {
    docCode: "DOC-10",
    title: "JEZERO STRATIGRAPHY",
    subtitle: "GEO-BIO LAB // NW-10",
    accent: "#3FD8FF",
    steps: [
      ["01", "GLOVEBOX SEAL", "POSITIVE N2 PURGE LOCK", "#3FD8FF"],
      ["02", "RAMAN + 400X", "MAP MINERAL SPECTRA", "#3FD8FF"],
      ["03", "CRYO ARCHIVE", "ENCAPSULATE AT -68°C", "#F0A848"],
    ],
    hazardTitle: "PERCHLORATE REGOLITH",
    hazardSub: "HEPA CONTAINMENT // NO SKIN CONTACT",
    hazardColor: "#F0A848",
    drawSchematic: (ctx, pw) => {
      // Metric borehole depth scale (`x: 16..34`)
      ctx.fillStyle = "rgba(140, 220, 245, 0.72)"; ctx.font = "bold 6px monospace";
      ctx.strokeStyle = "rgba(72, 206, 245, 0.45)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(33, 66); ctx.lineTo(33, 176); ctx.stroke();
      [["0m", 68], ["-1m", 91], ["-2m", 114], ["-3m", 137], ["-4m", 160]].forEach(([lbl, y]) => {
        ctx.beginPath(); ctx.moveTo(29, Number(y)); ctx.lineTo(33, Number(y)); ctx.stroke();
        ctx.fillText(String(lbl), 15, Number(y) + 2);
      });

      const layers: [string, string, number, number, string][] = [
        ["#8C4730", "Fe2O3 DUST", 20, 0.85, "#FF8A65"],
        ["#6E503B", "CLAY DELTA", 22, 0.68, "#E0B482"],
        ["#4E6476", "CARBONATE", 22, 0.76, "#8CD6EE"],
        ["#2F5973", "HYD. SILICA", 22, 0.92, "#3FD8FF"],
        ["#1C3246", "BASALT BED", 24, 0.54, "#88A8C0"],
      ];
      let ly = 66;
      layers.forEach(([col, lbl, lh, peak, barCol], idx) => {
        ctx.fillStyle = col; ctx.fillRect(35, ly, 58, lh);
        // Geological texture pattern per stratum
        ctx.strokeStyle = "rgba(220, 242, 255, 0.22)"; ctx.lineWidth = 0.6;
        if (idx === 0) {
          ctx.fillStyle = "rgba(255, 200, 170, 0.38)";
          for (let k = 0; k < 14; k++) ctx.fillRect(38 + ((k * 17) % 52), ly + 3 + ((k * 7) % 14), 1.4, 1.4);
        } else if (idx === 1) {
          for (const dy of [6, 12, 17]) {
            ctx.beginPath(); ctx.moveTo(35, ly + dy); ctx.quadraticCurveTo(64, ly + dy + 2.5, 93, ly + dy - 1); ctx.stroke();
          }
        } else if (idx === 2) {
          for (let kx = 39; kx < 90; kx += 9) {
            ctx.beginPath(); ctx.moveTo(kx, ly + 2); ctx.lineTo(kx + 5, ly + lh - 2); ctx.stroke();
          }
        } else if (idx === 3) {
          ctx.fillStyle = "rgba(130, 238, 255, 0.55)";
          for (let k = 0; k < 8; k++) ctx.fillRect(40 + k * 6.5, ly + 6 + (k % 3) * 4, 2.5, 2.5);
        } else {
          for (let kx = 38; kx < 92; kx += 12) {
            ctx.beginPath(); ctx.moveTo(kx, ly); ctx.lineTo(kx - 4, ly + lh); ctx.stroke();
          }
        }
        ctx.strokeStyle = "rgba(120, 215, 245, 0.35)"; ctx.strokeRect(35, ly, 58, lh);

        // Right mineral readout + Raman signature bar (`x: 98..176`)
        ctx.fillStyle = "#E8F6FF"; ctx.font = "bold 6.6px monospace";
        ctx.fillText(lbl, 99, ly + 9, pw - 113);
        ctx.fillStyle = "rgba(63, 216, 255, 0.14)";
        ctx.fillRect(99, ly + 12.5, 74, 3.8);
        ctx.fillStyle = barCol;
        ctx.fillRect(99, ly + 12.5, Math.round(74 * peak), 3.8);
        ly += lh;
      });
    },
  },
  "med-guide": {
    docCode: "DOC-07",
    title: "0.38g BIOTELEMETRY",
    subtitle: "INFIRMARY BAY // NW-07",
    accent: "#58E8A4",
    steps: [
      ["01", "VITAL TRIAGE", "12-LEAD ECG + SpO2 + TEMP", "#58E8A4"],
      ["02", "RAD DOSIMETRY", "LOG DAILY mSv EXPOSURE", "#3FD8FF"],
      ["03", "0.38g COUNTER", "HYDRATION + RESISTANCE", "#F0A848"],
    ],
    hazardTitle: "SOLAR SPE LIMIT // X1.0",
    hazardSub: "ENTER REGOLITH SHELTER ON ALERT",
    hazardColor: "#58E8A4",
    drawSchematic: (ctx, pw) => {
      // Sculpted holographic biometric torso & head wireframe scan (cx = 46, ZERO stick-figure lines)
      const cx = 46;
      const glow = ctx.createRadialGradient(cx, 114, 4, cx, 114, 42);
      glow.addColorStop(0, "rgba(88, 232, 164, 0.24)");
      glow.addColorStop(1, "rgba(88, 232, 164, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(14, 62, 66, 118);

      ctx.fillStyle = "rgba(24, 92, 74, 0.34)";
      ctx.strokeStyle = "#58E8A4"; ctx.lineWidth = 1.1;
      // Sculpted cranium + neck
      ctx.beginPath();
      ctx.ellipse(cx, 78, 8.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Contoured anatomical shoulders, ribcage & waist silhouette
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, 88);
      ctx.quadraticCurveTo(cx - 8, 93, cx - 20, 98);
      ctx.quadraticCurveTo(cx - 24, 108, cx - 22, 134);
      ctx.lineTo(cx - 16, 134);
      ctx.lineTo(cx - 14, 112);
      ctx.lineTo(cx - 12, 152);
      ctx.quadraticCurveTo(cx, 158, cx + 12, 152);
      ctx.lineTo(cx + 14, 112);
      ctx.lineTo(cx + 16, 134);
      ctx.lineTo(cx + 22, 134);
      ctx.quadraticCurveTo(cx + 24, 108, cx + 20, 98);
      ctx.quadraticCurveTo(cx + 8, 93, cx + 4.5, 88);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Internal biometric wireframe (spinal axis + curved ribcage arcs)
      ctx.strokeStyle = "rgba(88, 232, 164, 0.45)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(cx, 91); ctx.lineTo(cx, 148); ctx.stroke();
      for (const ry of [102, 109, 116, 123, 130]) {
        ctx.beginPath(); ctx.ellipse(cx, ry, 10 - (ry - 102) * 0.08, 2.8, 0, 0, Math.PI); ctx.stroke();
      }
      // Pulsing cardiac sensor target reticle
      ctx.strokeStyle = "#FF7E5F"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(cx + 3.5, 111, 5.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#FF7E5F";
      ctx.beginPath(); ctx.arc(cx + 3.5, 111, 2.2, 0, Math.PI * 2); ctx.fill();
      // Horizontal biometric scanline across torso
      ctx.strokeStyle = "rgba(180, 255, 224, 0.55)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(18, 138); ctx.lineTo(74, 138); ctx.stroke();
      ctx.fillStyle = "#8CD6EE"; ctx.font = "bold 6px monospace";
      ctx.fillText("BIO-SCAN NOMINAL", 17, 172);

      // Right top: Live P-QRS-T ECG lead trace (`x: 82..176, y: 66..102`)
      ctx.fillStyle = "rgba(6, 26, 38, 0.90)"; ctx.fillRect(82, 66, 94, 34);
      ctx.strokeStyle = "rgba(88, 232, 164, 0.38)"; ctx.lineWidth = 0.8; ctx.strokeRect(82, 66, 94, 34);
      ctx.strokeStyle = "#58E8A4"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      const ecgPts: [number, number][] = [
        [85, 89], [96, 89], [100, 86], [104, 89], [108, 91], [112, 77], [116, 96], [120, 89],
        [127, 85], [134, 89], [148, 89], [152, 86], [156, 89], [160, 78], [164, 95], [168, 89], [174, 89],
      ];
      ecgPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.fillStyle = "#E4FAFF"; ctx.font = "bold 6.4px monospace";
      ctx.fillText("ECG // 72 BPM", 86, 74);

      // Right bottom: 4 clinical 0.38g adaptation metric cards (`y: 106..176`)
      [
        ["GRAV", "0.38 g", "#3FD8FF", 0.38],
        ["SpO2", "99.1 %", "#58E8A4", 0.96],
        ["RAD", "0.18 mSv", "#F0A848", 0.22],
        ["BONE", "NOMINAL", "#58E8A4", 0.88],
      ].forEach(([lbl, val, col, fill], i) => {
        const y = 105 + i * 18;
        ctx.fillStyle = "rgba(8, 28, 42, 0.82)"; ctx.fillRect(82, y, 94, 15);
        ctx.fillStyle = String(col); ctx.fillRect(82, y, 2.5, 15);
        ctx.fillStyle = "#9AC8DC"; ctx.font = "bold 6.2px monospace"; ctx.fillText(String(lbl), 88, y + 8.5);
        ctx.fillStyle = String(col); ctx.fillText(String(val), 124, y + 8.5, pw - 138);
        ctx.fillStyle = "rgba(63, 216, 255, 0.14)"; ctx.fillRect(88, y + 11, 82, 2);
        ctx.fillStyle = String(col); ctx.fillRect(88, y + 11, Math.round(82 * Number(fill)), 2);
      });
    },
  },
  "hangar-guide": {
    docCode: "DOC-04",
    title: "MV-12 DESCENT PAD",
    subtitle: "LANDING HANGAR // NW-04",
    accent: "#3FD8FF",
    steps: [
      ["01", "BLAST CLEARANCE", "EVACUATE 12m PAD RING", "#3FD8FF"],
      ["02", "CRYO GROUNDING", "BOND LOX/CH4 UMBILICAL", "#3FD8FF"],
      ["03", "GANTRY INTERLOCK", "SAFE LOAD LIMIT 15 TON", "#F0A848"],
    ],
    hazardTitle: "LOX / CH4 PROPELLANT",
    hazardSub: "STATIC GROUNDING // NO IGNITION",
    hazardColor: "#F0A848",
    drawSchematic: (ctx, pw) => {
      // Precision orthographic plan-view CAD of octagonal MV-12 lander + 12m blast ring (`cx = 64, cy = 121`)
      const cx = 64, cy = 121;
      // Outer 12m dashed exclusion zone + azimuth degree ticks
      ctx.strokeStyle = "#FF8450"; ctx.lineWidth = 1.1; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.35)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(cx, cy, 32, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 43, cy + Math.sin(a) * 43);
        ctx.lineTo(cx + Math.cos(a) * 49, cy + Math.sin(a) * 49);
        ctx.stroke();
      }
      // 4 articulated landing gear struts + shock footpads at 45 deg diagonals
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
        ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
        ctx.stroke();
        ctx.fillStyle = "#163B54";
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 1; ctx.stroke();
      }
      // 4 cardinal RCS thruster pods
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.fillStyle = "#F0A848";
        ctx.fillRect(cx + Math.cos(a) * 21 - 2.5, cy + Math.sin(a) * 21 - 2.5, 5, 5);
      }
      // Faceted octagonal MV-12 lander hull + structural ribs + central docking hatch
      ctx.fillStyle = "rgba(18, 56, 82, 0.92)";
      ctx.strokeStyle = "#E4FAFF"; ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = cx + Math.cos(a) * 20, py = cy + Math.sin(a) * 20;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(63, 216, 255, 0.45)"; ctx.lineWidth = 0.7;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
        ctx.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); ctx.stroke();
      }
      ctx.fillStyle = "#081C2E"; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = "#58E8A4"; ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();

      // Azimuth tag + right engineering spec column (`x: 118..177`)
      ctx.fillStyle = "#8CD6EE"; ctx.font = "bold 5.8px monospace";
      ctx.fillText("000° N", cx - 11, 69);
      ctx.font = "bold 6.6px monospace";
      [
        ["CRAFT", "MV-12", "#E4FAFF"],
        ["BLAST", "12.0 m", "#FF8450"],
        ["FUEL", "LOX/CH4", "#3FD8FF"],
        ["GANTRY", "15 TON", "#F0A848"],
        ["LEGS", "4x LOCK", "#58E8A4"],
      ].forEach(([lbl, val, col], idx) => {
        const y = 76 + idx * 21;
        ctx.fillStyle = "#7EA8BE"; ctx.fillText(String(lbl), 119, y, pw - 133);
        ctx.fillStyle = String(col); ctx.fillText(String(val), 119, y + 9, pw - 133);
      });
    },
  },
  "garage-guide": {
    docCode: "DOC-03",
    title: "MV-01/03 ROVER CAD",
    subtitle: "VEHICLE GARAGE // NW-03",
    accent: "#3FD8FF",
    steps: [
      ["01", "HYDRAULIC LOCK", "ENGAGE MECHANICAL PINS", "#3FD8FF"],
      ["02", "800V ISOLATION", "OPEN HIGH-VOLT BREAKER", "#3FD8FF"],
      ["03", "HUB DUST SEALS", "PURGE REGOLITH BEARINGS", "#F0A848"],
    ],
    hazardTitle: "HIGH VOLTAGE // 800V DC",
    hazardSub: "LOCKOUT BATTERY BUS BEFORE SERVICE",
    hazardColor: "#F0A848",
    drawSchematic: (ctx) => {
      // Top telemetry banner inside CAD box
      ctx.fillStyle = "#8CD6EE"; ctx.font = "bold 6.4px monospace";
      ctx.fillText("6x6 HUB DRIVE // 800V Li-S", 18, 70);
      ctx.fillStyle = "#58E8A4"; ctx.fillText("101 kPa", 142, 70);

      // Roof solar array & UHF comm dish mast
      ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 1;
      ctx.strokeRect(52, 82, 68, 4.5);
      ctx.beginPath(); ctx.moveTo(126, 86); ctx.lineTo(126, 75); ctx.stroke();
      ctx.beginPath(); ctx.arc(131, 75, 5, Math.PI * 0.65, Math.PI * 1.45); ctx.stroke();

      // Aerodynamic pressurized Mars rover hull (sloped windshield + cabin + rear utility deck)
      ctx.fillStyle = "rgba(18, 56, 82, 0.90)";
      ctx.strokeStyle = "#E4FAFF"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(24, 126);
      ctx.lineTo(28, 108);
      ctx.lineTo(44, 88);
      ctx.lineTo(148, 88);
      ctx.lineTo(158, 96);
      ctx.lineTo(158, 128);
      ctx.lineTo(24, 128);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Angled cockpit glazed viewport + side pressurized portholes
      ctx.fillStyle = "rgba(63, 216, 255, 0.34)";
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(33, 108); ctx.lineTo(46, 92); ctx.lineTo(64, 92); ctx.lineTo(64, 108); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillRect(72, 95, 22, 12); ctx.strokeRect(72, 95, 22, 12);
      ctx.fillRect(100, 95, 22, 12); ctx.strokeRect(100, 95, 22, 12);

      // Under-belly 800V Li-S battery pack glowing cutaway
      ctx.fillStyle = "rgba(63, 216, 255, 0.25)";
      ctx.fillRect(54, 114, 72, 11);
      ctx.strokeStyle = "#3FD8FF"; ctx.strokeRect(54, 114, 72, 11);
      for (let bx = 62; bx < 122; bx += 10) {
        ctx.fillStyle = "#3FD8FF"; ctx.fillRect(bx, 116.5, 6, 6);
      }

      // Articulated rocker-bogie suspension struts linking all 3 wheel hubs
      ctx.strokeStyle = "#F0A848"; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(42, 146); ctx.lineTo(54, 132); ctx.lineTo(92, 132); ctx.lineTo(92, 146);
      ctx.moveTo(92, 132); ctx.lineTo(126, 132); ctx.lineTo(140, 146);
      ctx.stroke();

      // 3 multi-spoke titanium mesh rover wheels (outer chevron tire + 6 spokes + hub motor)
      for (const wx of [42, 92, 140]) {
        const wy = 146;
        ctx.fillStyle = "#081826";
        ctx.beginPath(); ctx.arc(wx, wy, 14.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.strokeStyle = "rgba(63, 216, 255, 0.65)"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(wx, wy, 9.5, 0, Math.PI * 2); ctx.stroke();
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * 13.5, wy + Math.sin(a) * 13.5); ctx.stroke();
        }
        ctx.fillStyle = "#3FD8FF"; ctx.beginPath(); ctx.arc(wx, wy, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      // Ground plane + CAD dimension baseline
      ctx.strokeStyle = "rgba(140, 228, 255, 0.40)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(18, 162); ctx.lineTo(174, 162); ctx.stroke();
      ctx.fillStyle = "#A2C8DC"; ctx.font = "bold 6.2px monospace";
      ctx.fillText("WHEELBASE 4.8m // CLEAR 0.45m", 24, 174);
    },
  },
  "sat-guide": {
    docCode: "DOC-18",
    title: "MRO-CLASS ORBITER",
    subtitle: "VACUUM BAY // MV-09 NW-18",
    accent: "#3FD8FF",
    steps: [
      ["01", "DECK INTERLOCK", "VERIFY 101 kPa GLASS SEAL", "#3FD8FF"],
      ["02", "VENT BAY TO 0 kPa", "EQUALIZE TO ORBIT VACUUM", "#3FD8FF"],
      ["03", "RELEASE PAF RING", "DEPLOY AT APOAPSIS T-0", "#F0A848"],
    ],
    hazardTitle: "VACUUM BAY // 0.00 kPa",
    hazardSub: "NO CREW ENTRY DURING DEPLOY",
    hazardColor: "#F0A848",
    drawSchematic: (ctx, pw) => {
      const cx = 56;
      // Parabolic High-Gain Antenna dish + tripod feedhorn (`y: 66..94`)
      ctx.fillStyle = "rgba(63, 216, 255, 0.16)";
      ctx.strokeStyle = "#E4FAFF"; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, 91, 20, Math.PI * 1.12, Math.PI * 1.88);
      ctx.lineTo(cx + 18, 84);
      ctx.quadraticCurveTo(cx, 95, cx - 18, 84);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Feedhorn tripod struts
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - 12, 85); ctx.lineTo(cx, 66); ctx.lineTo(cx + 12, 85);
      ctx.moveTo(cx, 89); ctx.lineTo(cx, 66);
      ctx.stroke();
      ctx.fillStyle = "#3FD8FF"; ctx.beginPath(); ctx.arc(cx, 66, 2.2, 0, Math.PI * 2); ctx.fill();
      // Dish gimbal mast
      ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 91); ctx.lineTo(cx, 99); ctx.stroke();

      // Kapton-gold octagonal spacecraft bus (`y: 99..146`)
      ctx.fillStyle = "rgba(218, 158, 62, 0.34)";
      ctx.strokeStyle = "#F5C469"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 13, 99); ctx.lineTo(cx + 13, 99);
      ctx.lineTo(cx + 18, 105); ctx.lineTo(cx + 18, 140);
      ctx.lineTo(cx + 13, 146); ctx.lineTo(cx - 13, 146);
      ctx.lineTo(cx - 18, 140); ctx.lineTo(cx - 18, 105);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Optical payload aperture & thermal louvres inside bus
      ctx.fillStyle = "#061828"; ctx.beginPath(); ctx.arc(cx, 122, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#3FD8FF"; ctx.beginPath(); ctx.arc(cx, 122, 2.8, 0, Math.PI * 2); ctx.fill();

      // Folded dual solar array panels with PV cell grid & hinge pins
      for (const dir of [-1, 1]) {
        const px = dir < 0 ? cx - 32 : cx + 22;
        ctx.fillStyle = "rgba(38, 114, 178, 0.42)";
        ctx.fillRect(px, 104, 10, 38);
        ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 1; ctx.strokeRect(px, 104, 10, 38);
        ctx.strokeStyle = "rgba(140, 228, 255, 0.45)"; ctx.lineWidth = 0.6;
        for (let py = 111; py < 140; py += 7.5) {
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 10, py); ctx.stroke();
        }
        // Deployment hinge arm
        ctx.fillStyle = "#E4FAFF";
        ctx.fillRect(dir < 0 ? px + 10 : px - 4, 120, 4, 5);
      }

      // Engine nozzle bell + Payload Attach Fitting (PAF) clamp ring (`y: 146..172`)
      ctx.strokeStyle = "#B8F0FF"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 6, 146); ctx.lineTo(cx - 10, 159); ctx.lineTo(cx + 10, 159); ctx.lineTo(cx + 6, 146);
      ctx.stroke();
      ctx.fillStyle = "rgba(63, 216, 255, 0.28)"; ctx.fillRect(cx - 22, 161, 44, 7);
      ctx.strokeStyle = "#3FD8FF"; ctx.strokeRect(cx - 22, 161, 44, 7);
      ctx.fillStyle = "#A2C8DC"; ctx.font = "bold 5.8px monospace";
      ctx.fillText("PAF CLAMP", cx - 18, 176);

      // Right fixed-physics orbital deployment callouts (`x: 100..177`)
      ctx.font = "bold 6.5px monospace";
      [
        ["HGA DISH", "2.8m X-BAND", "#E4FAFF"],
        ["BUS", "KAPTON MLI", "#F5C469"],
        ["ARRAYS", "STOWED 2x", "#8CE4FF"],
        ["ALTITUDE", "400 KM", "#3FD8FF"],
        ["INCLIN.", "92.6° POLAR", "#58E8A4"],
      ].forEach(([lbl, val, col], idx) => {
        const y = 73 + idx * 21;
        ctx.fillStyle = "#7EA8BE"; ctx.fillText(String(lbl), 102, y, pw - 115);
        ctx.fillStyle = String(col); ctx.fillText(String(val), 102, y + 8.5, pw - 115);
      });
    },
  },
  "comms-guide": {
    docCode: "DOC-13",
    title: "EARTH-MARS DSN",
    subtitle: "DEEP SPACE RELAY // NW-13",
    accent: "#3FD8FF",
    steps: [
      ["01", "HGA TRACKING", "LOCK EARTH EPHEMERIS", "#3FD8FF"],
      ["02", "X-BAND 8.4 GHz", "CARRIER SNR > 90%", "#3FD8FF"],
      ["03", "DTN PACKET QUEUE", "BUFFER LIGHT-TIME LAG", "#F0A848"],
    ],
    hazardTitle: "SOLAR CONJUNCTION",
    hazardSub: "RF BLACKOUT WHEN SUN ALIGNS",
    hazardColor: "#F0A848",
    drawSchematic: (ctx) => {
      // Top dedicated metric strip (`y: 64..76`, completely clear of orbits)
      ctx.fillStyle = "#3FD8FF"; ctx.font = "bold 6.6px monospace";
      ctx.fillText("OPP: 3.1 MIN", 18, 71);
      ctx.fillStyle = "#FF8450";
      ctx.fillText("CONJ: 22.4 MIN", 104, 71);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.22)"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(16, 76); ctx.lineTo(176, 76); ctx.stroke();

      // Tilted 3D heliocentric orbital ellipses centered at (96, 117), cleanly bounded in y: 86..148
      const cx = 96, cy = 117;
      const sunGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
      sunGlow.addColorStop(0, "rgba(255, 220, 120, 0.95)");
      sunGlow.addColorStop(0.4, "rgba(245, 168, 62, 0.32)");
      sunGlow.addColorStop(1, "rgba(245, 168, 62, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(cx - 24, cy - 24, 48, 48);

      // Faint radial azimuth lines
      ctx.strokeStyle = "rgba(63, 216, 255, 0.14)"; ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(22, cy); ctx.lineTo(170, cy);
      ctx.moveTo(cx, 84); ctx.lineTo(cx, 150);
      ctx.stroke();

      // Earth orbit (1.0 AU) and Mars orbit (1.52 AU)
      ctx.strokeStyle = "rgba(63, 216, 255, 0.55)"; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(cx, cy, 38, 16, -0.08, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 132, 80, 0.52)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, 66, 28, -0.08, 0, Math.PI * 2); ctx.stroke();

      // Sun, Earth (1.0 AU), Mars (1.52 AU)
      ctx.fillStyle = "#FFD56B"; ctx.beginPath(); ctx.arc(cx, cy, 6.2, 0, Math.PI * 2); ctx.fill();
      const ex = cx - 35, ey = cy + 6;
      const mx = cx + 61, my = cy - 11;
      ctx.strokeStyle = "rgba(63, 216, 255, 0.5)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(ex, ey, 7.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#3FD8FF"; ctx.beginPath(); ctx.arc(ex, ey, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 132, 80, 0.5)";
      ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#FF7E5F"; ctx.beginPath(); ctx.arc(mx, my, 4.0, 0, Math.PI * 2); ctx.fill();

      // Curved glowing X-Band relay beam between Earth & Mars
      ctx.strokeStyle = "#E4FAFF"; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(ex + 5, ey - 3); ctx.quadraticCurveTo(cx + 8, cy - 28, mx - 5, my + 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#B8F0FF"; ctx.font = "bold 5.8px monospace";
      ctx.fillText("EARTH", ex - 12, ey + 15);
      ctx.fillStyle = "#FFB494"; ctx.fillText("MARS", mx - 10, my + 15);

      // Bottom dedicated RF X-Band carrier strip (`y: 155..179`, zero overlap with orbits)
      ctx.fillStyle = "rgba(6, 24, 38, 0.88)"; ctx.fillRect(16, 155, 160, 24);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.34)"; ctx.lineWidth = 0.7; ctx.strokeRect(16, 155, 160, 24);
      ctx.strokeStyle = "#3FD8FF"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let s = 0; s <= 74; s += 2) {
        const y = 167 + Math.sin(s * 0.28) * 6.5 * Math.sin((s / 74) * Math.PI);
        if (s === 0) ctx.moveTo(22 + s, y); else ctx.lineTo(22 + s, y);
      }
      ctx.stroke();
      ctx.fillStyle = "#E4FAFF"; ctx.font = "bold 6.3px monospace";
      ctx.fillText("X-BAND 8.4 GHz", 104, 165);
      ctx.fillStyle = "#8CD6EE"; ctx.fillText("LIGHT-TIME LAG", 104, 174);
    },
  },
};

/**
 * Render physical matte wall planning whiteboards and technical wall guides onto a 320x192 cell.
 * Portrait posters rotate into a 192x320 logical coordinate space matching a +90deg Z mesh rotation
 * so every pixel remains 1:1 square with zero text stretching.
 */
export function drawWallBoard(
  ctx: CanvasRenderingContext2D,
  key: WallBoardKey,
  w = 320,
  h = 192,
): void {
  const icon = BOARD_PICTOGRAM[key];
  if (key.endsWith("-guide")) {
    renderGuidePoster(ctx, w, h, GUIDE_SPECS[key as Extract<WallBoardKey, `${string}-guide`>], icon);
  } else {
    renderPlanBoard(ctx, w, h, PLAN_SPECS[key as Exclude<WallBoardKey, `${string}-guide`>], icon);
  }
}
