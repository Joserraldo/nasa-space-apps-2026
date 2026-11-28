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

const INK = "#1A2938";
const TEAL = "#0D7D98";
const CORAL = "#C64B34";
const AMBER = "#BE7A1E";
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

function renderPlanBoard(ctx: CanvasRenderingContext2D, w: number, h: number, spec: PlanBoardSpec): void {
  drawMatteBacking(
    ctx, w, h,
    spec.warm ? "#DAD5CC" : "#D2DCE5",
    spec.warm ? "#CBC4B8" : "#C3D0DC",
    14,
  );
  ctx.strokeStyle = "#3A4E62";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = spec.warm ? "#2D2A32" : "#213344";
  ctx.fillRect(8, 8, w - 16, 18);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(8, 8, 5, 18);
  ctx.fillStyle = "#E8F1F8";
  ctx.font = "bold 8.8px monospace";
  ctx.fillText(spec.title, 18, 20, w - 68);
  ctx.fillStyle = "#E2A64B";
  ctx.font = "bold 8px monospace";
  ctx.fillText(spec.tag, w - 42, 20);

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
  title: string;
  subtitle: string;
  accent: string;
  steps: readonly [string, string, string, string][];
  hazardTitle: string;
  hazardSub: string;
  hazardColor: string;
  drawSchematic: (ctx: CanvasRenderingContext2D, pw: number) => void;
}

function renderGuidePoster(ctx: CanvasRenderingContext2D, w: number, h: number, spec: GuidePosterSpec): void {
  ctx.save();
  ctx.translate(w, 0);
  ctx.rotate(Math.PI / 2);
  const pw = h; // 192
  const ph = w; // 320

  drawMatteBacking(ctx, pw, ph, "#CBD6E0", "#BCC9D5", 12);
  ctx.strokeStyle = "#2A3B4C";
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, pw - 12, ph - 12);

  ctx.fillStyle = "#1A2A3A";
  ctx.fillRect(10, 10, pw - 20, 38);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(10, 44, pw - 20, 4);
  ctx.fillStyle = "#E8F2FA";
  ctx.font = "bold 9.8px monospace";
  ctx.fillText(spec.title, 16, 26, pw - 32);
  ctx.fillStyle = "#8CD6EE";
  ctx.font = "bold 7.4px monospace";
  ctx.fillText(spec.subtitle, 16, 39, pw - 32);

  // Blueprint diagram frame (`y: 56..156`)
  ctx.fillStyle = "#1E3042";
  ctx.fillRect(14, 56, pw - 28, 100);
  ctx.strokeStyle = "#3E5B74";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(14, 56, pw - 28, 100);
  spec.drawSchematic(ctx, pw);

  // 3-step visual protocol (`y: 166..264`)
  ctx.fillStyle = INK;
  ctx.font = "bold 8.4px monospace";
  ctx.fillText("OPERATING PROTOCOL", 16, 174);
  ctx.fillStyle = TEAL;
  ctx.fillRect(16, 178, pw - 32, 1.5);
  spec.steps.forEach(([num, title, sub, col], idx) => {
    const sy = 188 + idx * 28;
    ctx.fillStyle = col;
    ctx.fillRect(16, sy, 22, 20);
    ctx.fillStyle = "#F0F8FF";
    ctx.font = "bold 10px monospace";
    ctx.fillText(num, 20, sy + 14);
    ctx.fillStyle = INK;
    ctx.font = "bold 8.3px monospace";
    ctx.fillText(title, 44, sy + 9, pw - 58);
    ctx.fillStyle = "#3E5266";
    ctx.font = "bold 7px monospace";
    ctx.fillText(sub, 44, sy + 19, pw - 58);
  });

  // Bottom industrial caution / safety band (`y: 274..308`)
  ctx.fillStyle = spec.hazardColor;
  ctx.fillRect(12, 274, pw - 24, 34);
  ctx.fillStyle = "#1A2430";
  for (let sx = 12; sx < pw - 16; sx += 16) {
    ctx.beginPath();
    ctx.moveTo(sx, 274); ctx.lineTo(sx + 8, 274); ctx.lineTo(sx + 2, 282); ctx.lineTo(sx - 6, 282);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#18222C";
  ctx.fillRect(14, 283, pw - 28, 23);
  ctx.fillStyle = "#F2C063";
  ctx.font = "bold 7.8px monospace";
  ctx.fillText(spec.hazardTitle, 19, 294, pw - 38);
  ctx.fillStyle = "#D4DEE8";
  ctx.font = "bold 7px monospace";
  ctx.fillText(spec.hazardSub, 19, 303, pw - 38);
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
    title: "CRYO-DRILL GUIDE",
    subtitle: "NORTH POLE STATION // NW-19",
    accent: "#3CC6E8",
    steps: [
      ["01", "SEAL CHAMBER", "VERIFY 101 kPa LOCK", TEAL],
      ["02", "EXTRACT CORE", "AUGER RPM < 120", TEAL],
      ["03", "THERMAL MELT", "UV FILTER TO TANK", AMBER],
    ],
    hazardTitle: "! CRYO HAZARD -68C",
    hazardSub: "SEAL GLOVES & VISOR",
    hazardColor: "#C68324",
    drawSchematic: (ctx, pw) => {
      ctx.fillStyle = "#9C5B42"; ctx.fillRect(16, 72, pw - 32, 14);
      ctx.fillStyle = "#A9C8D9"; ctx.fillRect(16, 86, pw - 32, 16);
      ctx.fillStyle = "#3E92B0"; ctx.fillRect(16, 102, pw - 32, 26);
      ctx.fillStyle = "#236482"; ctx.fillRect(16, 128, pw - 32, 26);
      ctx.strokeStyle = "rgba(220, 245, 255, 0.35)"; ctx.lineWidth = 0.8;
      for (const ly of [94, 110, 120, 138, 146]) {
        ctx.beginPath(); ctx.moveTo(16, ly); ctx.lineTo(pw - 16, ly); ctx.stroke();
      }
      ctx.fillStyle = "#D8E4EE"; ctx.fillRect(58, 60, 16, 82);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(58, 60, 16, 82);
      ctx.strokeStyle = "#3E566E";
      for (let sy = 68; sy < 138; sy += 9) {
        ctx.beginPath(); ctx.moveTo(59, sy); ctx.lineTo(73, sy + 5); ctx.stroke();
      }
      ctx.fillStyle = "#48D8FF";
      ctx.beginPath(); ctx.moveTo(58, 142); ctx.lineTo(74, 142); ctx.lineTo(66, 152); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      ctx.fillText("REGOLITH 0.5m", 84, 81); ctx.fillText("CO2 FROST 2m", 84, 96);
      ctx.fillStyle = "#B8F2FF"; ctx.fillText("H2O ICE  6-14m", 84, 118);
      ctx.fillStyle = "#7AD6F2"; ctx.fillText("DEEP CORE 94%", 84, 143);
    },
  },
  "eva-guide": {
    title: "EVA SUIT CHECKLIST",
    subtitle: "PRESSURE SUIT BAY // NW-06",
    accent: "#3CC6E8",
    steps: [
      ["01", "PRESSURE SEAL", "NECK & GLOVE RINGS", TEAL],
      ["02", "PLSS BACKPACK", "O2 100% + CO2 SCRUB", TEAL],
      ["03", "VISOR & RADIO", "UV SHIELD + CH-04", AMBER],
    ],
    hazardTitle: "! LOW PRESSURE 0.6 kPa",
    hazardSub: "VERIFY SEAL BEFORE EXIT",
    hazardColor: "#C68324",
    drawSchematic: (ctx) => {
      // Technical wireframe pressurized EVA suit diagram on left (`x=52`) + callouts on right
      const sx = 52;
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(sx, 73, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(63, 216, 255, 0.30)";
      ctx.beginPath(); ctx.arc(sx, 73, 7, -Math.PI * 0.8, 0.1); ctx.fill();
      ctx.strokeRect(sx - 13, 86, 26, 32);
      ctx.strokeRect(sx - 23, 88, 9, 26); ctx.strokeRect(sx + 14, 88, 9, 26);
      ctx.strokeRect(sx - 11, 120, 9, 28); ctx.strokeRect(sx + 2, 120, 9, 28);
      ctx.fillStyle = "#48D8FF"; ctx.fillRect(sx - 6, 94, 12, 8);
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      [["HELMET LOCK", 76], ["PLSS 100%", 96], ["GLOVE SEAL", 114], ["BOOT TREAD", 140]].forEach(([lbl, y]) => {
        ctx.strokeStyle = "rgba(140, 228, 255, 0.55)"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(76, Number(y) - 2); ctx.lineTo(94, Number(y) - 2); ctx.stroke();
        ctx.fillText(String(lbl), 96, Number(y));
      });
    },
  },
  "lab-guide": {
    title: "MARS STRATIGRAPHY",
    subtitle: "JEZERO CRATER // NW-10",
    accent: "#3CC6E8",
    steps: [
      ["01", "STERILE ENTRY", "SEAL GLOVEBOX PORTS", TEAL],
      ["02", "RAMAN + 400X", "LOG MINERAL BANDS", TEAL],
      ["03", "CRYO ARCHIVE", "STORE AT -68°C", AMBER],
    ],
    hazardTitle: "! PERCHLORATE DUST",
    hazardSub: "KEEP REGOLITH CONTAINED",
    hazardColor: "#C68324",
    drawSchematic: (ctx, pw) => {
      const layers: [string, string, number][] = [
        ["#A85A3F", "OXIDE DUST", 18],
        ["#8C664C", "CLAY DELTA", 20],
        ["#687886", "CARBONATE", 20],
        ["#486A7D", "SILICA BED", 18],
        ["#2D4F68", "BEDROCK", 20],
      ];
      let ly = 58;
      layers.forEach(([col, lbl, lh]) => {
        ctx.fillStyle = col; ctx.fillRect(18, ly, 68, lh);
        ctx.strokeStyle = "rgba(220, 240, 255, 0.3)"; ctx.strokeRect(18, ly, 68, lh);
        ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
        ctx.fillText(lbl, 94, ly + 12, pw - 110);
        ly += lh;
      });
    },
  },
  "med-guide": {
    title: "MARS MED PROTOCOL",
    subtitle: "INFIRMARY BAY // NW-07",
    accent: "#4CD48C",
    steps: [
      ["01", "VITAL TRIAGE", "ECG + SpO2 + TEMP", GREEN],
      ["02", "RAD SCREENING", "CHECK SPE DOSIMETER", TEAL],
      ["03", "0.38g CARE", "FLUIDS + RESISTANCE", AMBER],
    ],
    hazardTitle: "! RADIATION LIMIT",
    hazardSub: "SHELTER IF FLUX > X1.0",
    hazardColor: "#2C8A56",
    drawSchematic: (ctx) => {
      // Wireframe biometric silhouette + cardiac pulse monitor on right
      const sx = 46;
      ctx.strokeStyle = "#58E8A4"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(sx, 72, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(sx - 10, 83, 20, 32);
      ctx.beginPath();
      ctx.moveTo(sx - 10, 86); ctx.lineTo(sx - 18, 110);
      ctx.moveTo(sx + 10, 86); ctx.lineTo(sx + 18, 110);
      ctx.moveTo(sx - 5, 115); ctx.lineTo(sx - 8, 146);
      ctx.moveTo(sx + 5, 115); ctx.lineTo(sx + 8, 146);
      ctx.stroke();
      ctx.fillStyle = "#FF7E5F"; ctx.beginPath(); ctx.arc(sx + 2, 94, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      ctx.fillText("GRAVITY 0.38g", 82, 78);
      ctx.fillText("O2 SAT > 96%", 82, 98);
      ctx.fillText("RAD < 20 mSv", 82, 118);
      ctx.fillStyle = "#58E8A4"; ctx.fillText("STATUS: SAFE", 82, 138);
    },
  },
  "hangar-guide": {
    title: "MV-12 PAD SAFETY",
    subtitle: "LANDING HANGAR // NW-04",
    accent: "#3CC6E8",
    steps: [
      ["01", "CLEAR BLAST 12m", "EVACUATE PAD ZONE", TEAL],
      ["02", "GROUND LOX/CH4", "CHECK CRYO VALVES", TEAL],
      ["03", "LOCK GANTRY", "MAX LOAD 15 TON", AMBER],
    ],
    hazardTitle: "! PROPELLANT ZONE",
    hazardSub: "NO SPARKS // GROUND SUIT",
    hazardColor: "#C68324",
    drawSchematic: (ctx) => {
      // Top-down MV-12 lander silhouette + 12m exclusion ring
      const cx = 64, cy = 106;
      ctx.strokeStyle = "#FF8C42"; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
        ctx.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); ctx.stroke();
      }
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      ctx.fillText("MV-12", 112, 82); ctx.fillText("CLEAR 12m", 112, 102);
      ctx.fillStyle = "#7AD6F2"; ctx.fillText("LOX/CH4", 112, 122);
      ctx.fillStyle = "#F5A66B"; ctx.fillText("SWL 15T", 112, 140);
    },
  },
  "garage-guide": {
    title: "ROVER SERVICE GUIDE",
    subtitle: "VEHICLE GARAGE // NW-03",
    accent: "#3CC6E8",
    steps: [
      ["01", "LOCK HYDR. LIFT", "ENGAGE SAFETY PINS", TEAL],
      ["02", "800V BATTERY", "ISOLATE BEFORE WORK", TEAL],
      ["03", "WHEEL DUST SEAL", "CLEAR REGOLITH GRIT", AMBER],
    ],
    hazardTitle: "! HIGH VOLTAGE 800V",
    hazardSub: "LOCKOUT BUS BEFORE SERVICE",
    hazardColor: "#C68324",
    drawSchematic: (ctx) => {
      // Side wireframe schematic of Mars rover chassis + 4 hub-motor wheels
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 1.3;
      ctx.strokeRect(26, 86, 86, 26);
      ctx.strokeRect(42, 70, 44, 16);
      ctx.fillStyle = "rgba(63, 216, 255, 0.35)"; ctx.fillRect(46, 92, 46, 14);
      for (const wx of [40, 70, 98]) {
        ctx.beginPath(); ctx.arc(wx, 118, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(wx, 118, 4, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7px monospace";
      ctx.fillText("Li-S 800V", 120, 82); ctx.fillText("HUB DRIVE", 120, 104);
      ctx.fillStyle = "#7AD6F2"; ctx.fillText("PRESS CAB", 120, 126);
      ctx.fillStyle = "#F5A66B"; ctx.fillText("TORQ OK", 120, 144);
    },
  },
  "sat-guide": {
    title: "ORBITER DEPLOY SEQ",
    subtitle: "VACUUM BAY // MV-09 NW-18",
    accent: "#3CC6E8",
    steps: [
      ["01", "SEAL DECK GLASS", "VERIFY 101 kPa DECK", TEAL],
      ["02", "VENT BAY 0 kPa", "CHECK VACUUM GAUGE", TEAL],
      ["03", "RELEASE PAF", "OPEN SPACE HATCH", AMBER],
    ],
    hazardTitle: "! VACUUM BAY 0 kPa",
    hazardSub: "NO ENTRY DURING DEPLOY",
    hazardColor: "#C68324",
    drawSchematic: (ctx) => {
      // Wireframe MRO/MAVEN orbiter schematic (dish + bus + folded solar wings)
      const cx = 62, cy = 108;
      ctx.strokeStyle = "#8CE4FF"; ctx.lineWidth = 1.3;
      ctx.strokeRect(cx - 14, cy - 14, 28, 32);
      ctx.strokeRect(cx - 26, cy - 10, 10, 26); ctx.strokeRect(cx + 16, cy - 10, 10, 26);
      ctx.beginPath(); ctx.arc(cx, cy - 22, 14, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 14, cy - 22); ctx.lineTo(cx + 14, cy - 22); ctx.stroke();
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      ctx.fillText("HGA DISH", 104, 80); ctx.fillText("FOLD ARRAYS", 104, 102);
      ctx.fillStyle = "#7AD6F2"; ctx.fillText("PAF CLAMP", 104, 124);
      ctx.fillStyle = "#F5A66B"; ctx.fillText("400 KM INC", 104, 144);
    },
  },
  "comms-guide": {
    title: "EARTH-MARS DSN LINK",
    subtitle: "DEEP SPACE RELAY // NW-13",
    accent: "#3CC6E8",
    steps: [
      ["01", "ALIGN HGA DISH", "TRACK EARTH VECTOR", TEAL],
      ["02", "X-BAND 8.4 GHz", "LOCK CARRIER > 90%", TEAL],
      ["03", "QUEUE PACKETS", "WAIT LIGHT-TIME", AMBER],
    ],
    hazardTitle: "! SOLAR CONJUNCTION",
    hazardSub: "BLACKOUT WHEN SUN IN LINE",
    hazardColor: "#C68324",
    drawSchematic: (ctx) => {
      // Earth-Sun-Mars light-time delay visual scale (4 min..22 min)
      ctx.strokeStyle = "rgba(140, 228, 255, 0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(96, 106, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(96, 106, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#F5B841"; ctx.beginPath(); ctx.arc(96, 106, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#48C4E0"; ctx.beginPath(); ctx.arc(70, 106, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#E06D4A"; ctx.beginPath(); ctx.arc(138, 106, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8CE4FF"; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(75, 102); ctx.quadraticCurveTo(104, 80, 134, 102); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#E8F4FC"; ctx.font = "bold 7.2px monospace";
      ctx.fillText("MIN DELAY:  4 MIN", 22, 68);
      ctx.fillStyle = "#F5A66B"; ctx.fillText("MAX DELAY: 22 MIN", 22, 150);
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
  if (key.endsWith("-guide")) {
    renderGuidePoster(ctx, w, h, GUIDE_SPECS[key as Extract<WallBoardKey, `${string}-guide`>]);
  } else {
    renderPlanBoard(ctx, w, h, PLAN_SPECS[key as Exclude<WallBoardKey, `${string}-guide`>]);
  }
}
