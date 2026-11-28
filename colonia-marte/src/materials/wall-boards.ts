export const wallBoardKeys = [
  "polar-plan",
  "polar-guide",
] as const;

export type WallBoardKey = typeof wallBoardKeys[number];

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

  // Subtle physical engineering grid (matte daylight tone so it never glows like an emissive screen)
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
  // Subtle physical drop shadow on whiteboard
  ctx.fillStyle = "rgba(18, 28, 40, 0.18)";
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2.5, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "rgba(25, 38, 52, 0.22)";
  ctx.lineWidth = 0.7;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  // Top magnet / pin dot
  ctx.fillStyle = pinColor;
  ctx.beginPath(); ctx.arc(0, -h / 2 + 5, 2.3, 0, Math.PI * 2); ctx.fill();
  // Crisp marker annotations
  ctx.fillStyle = "#1B2836";
  ctx.font = "bold 7.2px monospace";
  lines.forEach((line, i) => {
    ctx.fillText(line, -w / 2 + 5, -h / 2 + 15 + i * 9.5);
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
  ctx.font = "bold 7.2px monospace";
  ctx.fillText(label, x + 11, y);
}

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
  const ink = "#1A2938";
  const teal = "#0D7D98";
  const coral = "#C64B34";
  const amber = "#BE7A1E";
  const green = "#2C8A56";

  if (key === "polar-plan") {
    // Horizontal annotated magnetic planning whiteboard for NW-19 Polar Ice Station
    drawMatteBacking(ctx, w, h, "#D2DCE5", "#C3D0DC", 14);

    // Subtle outer border & charcoal title banner
    ctx.strokeStyle = "#3A4E62";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#213344";
    ctx.fillRect(8, 8, w - 16, 18);
    ctx.fillStyle = "#48C4E0";
    ctx.fillRect(8, 8, 5, 18);
    ctx.fillStyle = "#E6F0F8";
    ctx.font = "bold 9px monospace";
    ctx.fillText("SOL 142 // POLAR EXTRACTION PLAN & NOTES", 18, 20);
    ctx.fillStyle = "#D89A3C";
    ctx.font = "bold 8px monospace";
    ctx.fillText("NW-19", w - 42, 20);

    // Column dividers (hand-ruled dry-erase lines)
    ctx.strokeStyle = "rgba(32, 54, 76, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(104, 30); ctx.lineTo(104, h - 10);
    ctx.moveTo(214, 30); ctx.lineTo(214, h - 10);
    ctx.stroke();

    // 1. Left Column: Pinned mission sticky notes + hand-drawn workflow arrows
    drawStickyNote(ctx, 13, 33, 84, 40, -0.03, "#E8D592", coral, [
      "01 CORE CHECK",
      "SEAL -68C OK",
      "BIT DEPTH 14m",
    ]);
    drawStickyNote(ctx, 16, 84, 82, 40, 0.025, "#AED6E6", teal, [
      "02 MELT CYCLE",
      "FILTER H2O",
      "PURITY > 92%",
    ]);
    drawStickyNote(ctx, 14, 136, 84, 42, -0.02, "#E8B7A6", amber, [
      "NOTE: Z-02!",
      "THICK GLACIER",
      "EXTRA BATTERY",
    ]);
    // Curved dry-erase connector arrows between sticky notes
    ctx.strokeStyle = teal;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(96, 56); ctx.quadraticCurveTo(102, 70, 96, 88);
    ctx.moveTo(96, 110); ctx.quadraticCurveTo(102, 124, 96, 140);
    ctx.stroke();

    // 2. Center Column: Hand-drawn marker tactical polar route sketch & annotations
    ctx.fillStyle = ink;
    ctx.font = "bold 7.8px monospace";
    ctx.fillText("NORTH RIDGE MAP", 112, 40);

    // Hand-sketched topographic contours in teal dry-erase marker
    ctx.strokeStyle = "rgba(13, 125, 152, 0.45)";
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(158, 100, 44, 28, -0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(166, 94, 28, 17, -0.18, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(174, 86, 14, 9, -0.12, 0, Math.PI * 2); ctx.stroke();

    // Base square & hand-dashed route to Z-01 and circled Z-02
    ctx.fillStyle = ink;
    ctx.fillRect(116, 122, 7, 7);
    ctx.font = "bold 7px monospace";
    ctx.fillText("BASE", 112, 138);

    ctx.strokeStyle = teal;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(123, 124); ctx.lineTo(148, 102); ctx.stroke();
    ctx.strokeStyle = coral;
    ctx.beginPath(); ctx.moveTo(124, 126); ctx.quadraticCurveTo(160, 118, 176, 86); ctx.stroke();
    ctx.setLineDash([]);

    // Marker highlight circles around Z-01 & Z-02
    ctx.strokeStyle = teal; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(148, 102, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = teal; ctx.fillText("Z-01", 136, 92);

    ctx.strokeStyle = coral; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(176, 86, 13, 10, -0.15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = coral; ctx.font = "bold 7.5px monospace";
    ctx.fillText("Z-02 ★", 162, 72);

    // Quick hand-written equation & ice-depth callout at bottom of center sketch
    ctx.fillStyle = "#203446";
    ctx.fillRect(110, 146, 98, 32);
    ctx.fillStyle = "#D8ECF8";
    ctx.font = "bold 7.2px monospace";
    ctx.fillText("CORE YIELD EST:", 115, 157);
    ctx.fillStyle = "#6AD9F5";
    ctx.fillText("Z-01: 180 L  (LOW kWh)", 115, 166.5);
    ctx.fillStyle = "#F5A66B";
    ctx.fillText("Z-02: 420 L  (PEAK!)", 115, 175);

    // 3. Right Column: Crew shift checklist & water quota bar tracker
    ctx.fillStyle = ink;
    ctx.font = "bold 7.8px monospace";
    ctx.fillText("SHIFT CHECKLIST", 221, 40);

    drawCheckItem(ctx, 222, 56, true, "08:00 SEAL CHECK", green);
    drawCheckItem(ctx, 222, 71, true, "10:30 CORE DRILL", green);
    drawCheckItem(ctx, 222, 86, true, "13:00 MELT & UV", green);
    drawCheckItem(ctx, 222, 101, false, "15:30 TANK LOG", coral);
    drawCheckItem(ctx, 222, 116, false, "17:00 ROVER CHG", coral);

    // Hand-drawn water quota progress box circled in coral
    ctx.strokeStyle = "#3A4E62";
    ctx.lineWidth = 1;
    ctx.strokeRect(220, 126, 88, 52);
    ctx.fillStyle = ink;
    ctx.font = "bold 7.5px monospace";
    ctx.fillText("DAILY H2O QUOTA", 225, 138);
    ctx.fillStyle = teal;
    ctx.font = "bold 12px monospace";
    ctx.fillText("310 / 420 L", 225, 154);

    // Bar gauge
    ctx.fillStyle = "rgba(30, 50, 70, 0.16)";
    ctx.fillRect(225, 161, 78, 8);
    ctx.fillStyle = teal;
    ctx.fillRect(225, 161, 58, 8);
    ctx.fillStyle = amber;
    ctx.fillRect(283, 161, 6, 8);
    return;
  }

  // "polar-guide" — Portrait Technical Wall Guide & Cryo Safety Poster (`192 x 320` rotated +90deg on mesh)
  ctx.save();
  ctx.translate(w, 0);
  ctx.rotate(Math.PI / 2);
  const pw = h; // 192
  const ph = w; // 320

  drawMatteBacking(ctx, pw, ph, "#CBD6E0", "#BCC9D5", 12);

  // Outer industrial border + corner mounting marks
  ctx.strokeStyle = "#2A3B4C";
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, pw - 12, ph - 12);

  // Top NASA-style dark slate poster header
  ctx.fillStyle = "#1A2A3A";
  ctx.fillRect(10, 10, pw - 20, 38);
  ctx.fillStyle = "#3CC6E8";
  ctx.fillRect(10, 44, pw - 20, 4);
  ctx.fillStyle = "#E8F2FA";
  ctx.font = "bold 10px monospace";
  ctx.fillText("CRYO-DRILL GUIDE", 18, 26);
  ctx.fillStyle = "#8CD6EE";
  ctx.font = "bold 7.5px monospace";
  ctx.fillText("NORTH POLE STATION // NW-19", 18, 39);

  // Section 1: Polar Layered Ice Stratigraphy & Core Tube Cross-Section Schematic (`y: 56..158`)
  ctx.fillStyle = "#1E3042";
  ctx.fillRect(14, 56, pw - 28, 100);
  ctx.strokeStyle = "#3E5B74";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(14, 56, pw - 28, 100);

  // Regolith dust top layer + CO2 frost + deep crystalline H2O strata
  ctx.fillStyle = "#9C5B42";
  ctx.fillRect(16, 72, pw - 32, 14);
  ctx.fillStyle = "#A9C8D9";
  ctx.fillRect(16, 86, pw - 32, 16);
  ctx.fillStyle = "#3E92B0";
  ctx.fillRect(16, 102, pw - 32, 26);
  ctx.fillStyle = "#236482";
  ctx.fillRect(16, 128, pw - 32, 26);

  // Subtle horizontal ice-band stratification lines
  ctx.strokeStyle = "rgba(220, 245, 255, 0.35)";
  ctx.lineWidth = 0.8;
  for (const ly of [94, 110, 120, 138, 146]) {
    ctx.beginPath(); ctx.moveTo(16, ly); ctx.lineTo(pw - 16, ly); ctx.stroke();
  }

  // Central vertical sealed core-drill auger tube schematic
  ctx.fillStyle = "#D8E4EE";
  ctx.fillRect(58, 60, 16, 82);
  ctx.strokeStyle = "#1A2938";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(58, 60, 16, 82);
  // Helical auger grooves
  ctx.strokeStyle = "#3E566E";
  for (let sy = 68; sy < 138; sy += 9) {
    ctx.beginPath(); ctx.moveTo(59, sy); ctx.lineTo(73, sy + 5); ctx.stroke();
  }
  // Core tip arrow
  ctx.fillStyle = "#48D8FF";
  ctx.beginPath(); ctx.moveTo(58, 142); ctx.lineTo(74, 142); ctx.lineTo(66, 152); ctx.closePath(); ctx.fill();

  // Crisp right-side stratum labels with leader ticks
  ctx.fillStyle = "#E8F4FC";
  ctx.font = "bold 7.2px monospace";
  ctx.fillText("REGOLITH 0.5m", 84, 81);
  ctx.fillText("CO2 FROST 2m", 84, 96);
  ctx.fillStyle = "#B8F2FF";
  ctx.fillText("H2O ICE  6-14m", 84, 118);
  ctx.fillStyle = "#7AD6F2";
  ctx.fillText("DEEP CORE 94%", 84, 143);

  // Section 2: 3-Step Visual Operating Protocol (`y: 166..264`)
  ctx.fillStyle = ink;
  ctx.font = "bold 8.5px monospace";
  ctx.fillText("OPERATING PROTOCOL", 16, 174);
  ctx.fillStyle = teal;
  ctx.fillRect(16, 178, pw - 32, 1.5);

  const steps: [string, string, string, string][] = [
    ["01", "SEAL CHAMBER", "VERIFY 101 kPa LOCK", teal],
    ["02", "EXTRACT CORE", "AUGER RPM < 120", teal],
    ["03", "THERMAL MELT", "UV FILTER TO TANK", amber],
  ];
  steps.forEach(([num, title, sub, col], idx) => {
    const sy = 188 + idx * 28;
    ctx.fillStyle = col;
    ctx.fillRect(16, sy, 22, 20);
    ctx.fillStyle = "#F0F8FF";
    ctx.font = "bold 10px monospace";
    ctx.fillText(num, 20, sy + 14);
    ctx.fillStyle = ink;
    ctx.font = "bold 8.5px monospace";
    ctx.fillText(title, 44, sy + 9);
    ctx.fillStyle = "#3E5266";
    ctx.font = "bold 7px monospace";
    ctx.fillText(sub, 44, sy + 19);
  });

  // Section 3: Bottom industrial cryogenic safety strip (`y: 274..308`)
  ctx.fillStyle = "#C68324";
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
  ctx.font = "bold 8px monospace";
  ctx.fillText("! CRYO HAZARD -68C", 20, 294);
  ctx.fillStyle = "#D4DEE8";
  ctx.font = "bold 7px monospace";
  ctx.fillText("SEAL GLOVES & VISOR", 20, 303);

  ctx.restore();
}
