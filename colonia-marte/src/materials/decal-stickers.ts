import {
  applyPrintGrain, ART, drawBarcodeLabel, drawChamferNameplate, drawChargeBarLabel,
  drawCheckerStrip, drawChevronStrip, drawCornerReticleBadge, drawDialBank, drawHazardStrip,
  drawMarsGlobeBadge, drawPictogram, drawPressureGauge, drawRadarBadge, drawSineScopeLabel,
  type PictogramId,
} from "./colony-svg-art";

export const decalTypes = [
  "hab-01",
  "hab-02",
  "hab-03",
  "hab-04",
  "hub-crest",
  "hazard-airlock",
  "tower-comm",
  "bay-utility",
  "sector-03",
  "bay-01",
  "bay-02",
  "bay-03",
  "sign-airlock-o2",
  "sign-bio-water",
  "sign-med-lab",
  "sign-ops-rover",
  "sign-bridge-comms",
  "sign-bridge-route",
  "sign-bridge-stowage",
  "sign-bridge-airlock",
  "sign-bridge-ops-board",
  "sign-bridge-mars-topo",
  "sign-bridge-hazard-step",
] as const;

export type DecalType = typeof decalTypes[number];

function drawPanelPlate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: string,
  seed: number,
): void {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  applyPrintGrain(ctx, 0, 0, w, h, seed, 75);
  // Crisp aerospace panel border + subtle corner mounting rivets
  ctx.strokeStyle = bg === ART.navy ? "rgba(240, 245, 250, 0.24)" : "rgba(17, 28, 49, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  for (const [rx, ry] of [[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]] as const) {
    ctx.fillStyle = bg === ART.navy ? "#334D75" : "#445773";
    ctx.beginPath(); ctx.arc(rx, ry, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawDecalSticker(
  ctx: CanvasRenderingContext2D,
  type: DecalType,
  w: number,
  h: number,
): void {
  // 1. Exterior Habitat Modules HAB-01..04 (printed pictogram + chamfered nameplate + gauge + barcode)
  if (type.startsWith("hab-")) {
    const num = type.slice(4);
    const config: Record<string, { icon: PictogramId; sub: string; charge: number }> = {
      "01": { icon: "airlock", sub: "HAB-ALPHA // CREW", charge: 6 },
      "02": { icon: "greenhouse", sub: "HAB-BETA // BIO", charge: 7 },
      "03": { icon: "med", sub: "HAB-GAMMA // MED", charge: 5 },
      "04": { icon: "oxygen", sub: "HAB-DELTA // OPS", charge: 6 },
    };
    const c = config[num] ?? config["01"];
    drawPanelPlate(ctx, w, h, "#CFD9E5", Number(num) * 11);
    drawPictogram(ctx, c.icon, 66, h * 0.50, 108);
    drawChamferNameplate(ctx, 130, 18, 174, 52, `HAB-${num}`, c.sub);
    drawChargeBarLabel(ctx, 130, 82, 112, 34, c.charge);
    drawCornerReticleBadge(ctx, 252, 78, 52, num);
    drawHazardStrip(ctx, 130, 128, 92, 26);
    drawBarcodeLabel(ctx, 228, 128, 76, 26);
    return;
  }

  // 2. Central Hub Crest (Mars globe emblem + ARES-IV chamfered nameplate + radar + barcode)
  if (type === "hub-crest") {
    drawPanelPlate(ctx, w, h, ART.navy, 19);
    drawMarsGlobeBadge(ctx, 68, h * 0.50, 50);
    drawChamferNameplate(ctx, 130, 18, 174, 54, "ARES-IV", "JEZERO HUB // 101 kPa");
    drawRadarBadge(ctx, 162, 124, 34);
    drawChargeBarLabel(ctx, 206, 86, 98, 28, 6);
    drawBarcodeLabel(ctx, 206, 124, 98, 32);
    return;
  }

  // 3. Pressurized Airlock Safety Plate (Airlock <-|-> + No-Cargo + nameplate + pressure gauge)
  if (type === "hazard-airlock") {
    drawPanelPlate(ctx, w, h, "#CED8E3", 27);
    drawHazardStrip(ctx, 16, 12, w - 32, 22);
    drawPictogram(ctx, "airlock", 62, 84, 78);
    drawPictogram(ctx, "no-cargo", 148, 84, 74);
    drawPressureGauge(ctx, 250, 110, 40, 0.72);
    drawChamferNameplate(ctx, 16, 130, 178, 46, "AIRLOCK", "PRESSURE 101 kPa");
    drawBarcodeLabel(ctx, 202, 138, 102, 32);
    return;
  }

  // 4. Orbital Comms Tower Plate (Radar + Sine Oscilloscope + T-07 chamfered nameplate)
  if (type === "tower-comm") {
    drawPanelPlate(ctx, w, h, ART.navy, 37);
    drawRadarBadge(ctx, 68, 96, 50);
    drawChamferNameplate(ctx, 130, 18, 174, 48, "T-07 RELAY", "X / Ka ORBIT LINK");
    drawSineScopeLabel(ctx, 130, 74, 174, 58);
    drawCheckerStrip(ctx, 130, 140, 96, 26);
    drawBarcodeLabel(ctx, 232, 140, 72, 26);
    return;
  }

  // 5. Sector 03 Atmospheric & Directional Hull Plate
  if (type === "sector-03") {
    drawPanelPlate(ctx, w, h, "#D2DCE7", 61);
    drawPictogram(ctx, "diamond", 64, 96, 98);
    drawChamferNameplate(ctx, 126, 20, 178, 56, "SECTOR 03", "ATMOS // PRESSURIZED");
    drawPictogram(ctx, "arrow", 160, 128, 62);
    drawPressureGauge(ctx, 252, 152, 42, 0.62);
    return;
  }

  // 6. Rover & Cargo Bays 01..03 (Rover pictogram + Bay chamfered nameplate + chevrons + checker)
  if (type.startsWith("bay-0")) {
    const bayNum = type.slice(4);
    drawPanelPlate(ctx, w, h, ART.navy, 70 + Number(bayNum));
    drawPictogram(ctx, "rover", 68, 96, 104);
    drawChamferNameplate(ctx, 130, 18, 174, 54, `BAY ${bayNum}`, "ROVER CHARGE // EVA");
    drawChevronStrip(ctx, 130, 84, 174, 28);
    drawCheckerStrip(ctx, 130, 124, 100, 30);
    drawCornerReticleBadge(ctx, 244, 118, 48, bayNum);
    return;
  }

  // 7. Utility / Solar Power Plate (Battery lightning + 4 rotary dials + charge meter)
  if (type === "bay-utility") {
    drawPanelPlate(ctx, w, h, "#CFD9E5", 53);
    drawPictogram(ctx, "battery", 64, 96, 106);
    drawChamferNameplate(ctx, 128, 16, 176, 46, "PWR-04", "SOLAR // BUS 480V");
    drawDialBank(ctx, 128, 70, 176, 46);
    drawChargeBarLabel(ctx, 128, 126, 112, 34, 6);
    drawBarcodeLabel(ctx, 246, 126, 58, 34);
    return;
  }

  if (type === "sign-bridge-comms" || type === "sign-bridge-stowage") {
    const stowage = type === "sign-bridge-stowage";
    drawPanelPlate(ctx, w, h, ART.navy, stowage ? 87 : 85);
    if (stowage) drawPictogram(ctx, "no-cargo", 67, 81, 97);
    else drawRadarBadge(ctx, 67, 83, 46);
    ctx.fillStyle = ART.amber;
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(stowage ? "CARGA" : "RADIO TIERRA", 129, 61, 164);
    ctx.fillStyle = ART.white;
    ctx.font = "bold 19px sans-serif";
    ctx.fillText(stowage ? "Sujeta el equipo" : "Enlace de misión", 129, 91, 164);
    ctx.font = "16px sans-serif";
    ctx.fillText(stowage ? "Secure equipment" : "Earth link", 129, 116, 164);
    drawHazardStrip(ctx, 18, 149, w - 36, 19);
    return;
  }

  if (type === "sign-bridge-route") {
    drawPanelPlate(ctx, w, h, ART.navy, 86);
    ctx.fillStyle = ART.white;
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("RUTA · FLIGHT PLAN", 21, 32, 272);
    drawPictogram(ctx, "diamond", 53, 86, 54);
    drawMarsGlobeBadge(ctx, 264, 86, 27);
    ctx.strokeStyle = ART.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const omt = 1 - t;
      const px = omt * omt * 84 + 2 * omt * t * 157 + t * t * 233;
      const py = omt * omt * 90 + 2 * omt * t * 42 + t * t * 89;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = ART.amber;
    ctx.beginPath();
    ctx.arc(168, 68, 5.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = ART.white;
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("TIERRA", 28, 127, 84);
    ctx.fillText("MARTE", 239, 127, 54);
    ctx.font = "16px sans-serif";
    ctx.fillText("La señal tarda en llegar", 21, 151, 272);
    ctx.fillText("The signal takes time to arrive", 21, 171, 272);
    return;
  }

  if (type === "sign-bridge-airlock") {
    // Sarang/NASA high-contrast bulkhead header + analog pressure gauge + EVA seal checklist (mars-base-three Hangar/Main Hall style)
    drawPanelPlate(ctx, w, h, "#EAE6DC", 87);
    ctx.fillStyle = "#1E232A";
    ctx.fillRect(8, 8, w - 16, 44);
    ctx.fillStyle = "#E8A828";
    ctx.fillRect(8, 8, 10, 44);
    ctx.fillStyle = "#F2EFE6";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText("DECK 01 · BRIDGE AIRLOCK", 26, 37, 260);

    // Left: high-contrast analog kPa pressure gauge dial
    drawPressureGauge(ctx, 64, 108, 42, 0.72);
    ctx.fillStyle = "#1D242C";
    ctx.font = "bold 11px monospace";
    ctx.fillText("101.3 kPa OK", 22, 165, 92);

    // Right: checklist box + keypad indicators + hazard stripe
    ctx.fillStyle = "#F0B429";
    ctx.fillRect(124, 62, 172, 26);
    ctx.fillStyle = "#1B1D20";
    ctx.font = "bold 14px monospace";
    ctx.fillText("SEAL CHECKLIST", 134, 80, 156);
    ctx.fillStyle = "#222A34";
    ctx.font = "bold 11px monospace";
    ctx.fillText("1. VERIFY HATCH LOCK", 128, 106, 162);
    ctx.fillText("2. CABIN O2 > 20.9%", 128, 124, 162);
    ctx.fillText("3. PRESSURE NOMINAL", 128, 142, 162);
    drawHazardStrip(ctx, 124, 154, 172, 22);
    return;
  }

  if (type === "sign-bridge-ops-board") {
    // Iconic Sarang / mars-base-three Amber LED Dot-Matrix Colony & Transit Status Board
    ctx.fillStyle = "#14161A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#3E444D";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#E4DFD2";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("ARES-IV · TRANSIT OPS", 18, 32, 188);
    ctx.fillStyle = "#FFB838";
    ctx.font = "bold 22px monospace";
    ctx.fillText("SOL 01", 214, 34, 80);

    ctx.fillStyle = "#22201C";
    ctx.fillRect(14, 46, w - 28, 130);
    const rows: [string, string, string][] = [
      ["DECK 01 · BRIDGE", "GNC LOCK 99.4%", "#FFB838"],
      ["DECK 02 · HABITAT", "O2 21.1% · 21 C", "#FFC95C"],
      ["BAY 03 · AIRLOCK", "SEALED · 101 kPa", "#5EF09A"],
      ["HALL DRIVE · BUS", "LOAD 64% · OK", "#FFA036"],
    ];
    ctx.font = "bold 11px monospace";
    rows.forEach(([left, right, col], i) => {
      const y = 72 + i * 28;
      ctx.fillStyle = col;
      ctx.fillText(left, 22, y, 132);
      ctx.fillText(right, 162, y, 128);
    });
    return;
  }

  if (type === "sign-bridge-mars-topo") {
    // High-craft dark-navy NASA Orbital MOLA Hypsometric & Jezero Landing Corridor Chart (Territory Studio / Hermes aesthetic)
    drawPanelPlate(ctx, w, h, "#111C2A", 88);
    ctx.fillStyle = "#1B2C40";
    ctx.fillRect(8, 8, w - 16, 24);
    ctx.fillStyle = "#E8EEF5";
    ctx.font = "bold 12px monospace";
    ctx.fillText("MOLA MARS ORBITAL CHART // JEZERO", 16, 24, 272);

    // Subtle precision orbital lat/lon graticule grid across dark navy map field
    ctx.strokeStyle = "rgba(130, 178, 224, 0.16)";
    ctx.lineWidth = 0.8;
    for (let gx = 16; gx <= 216; gx += 20) {
      ctx.beginPath(); ctx.moveTo(gx, 38); ctx.lineTo(gx, 152); ctx.stroke();
    }
    for (let gy = 40; gy <= 150; gy += 22) {
      ctx.beginPath(); ctx.moveTo(14, gy); ctx.lineTo(218, gy); ctx.stroke();
    }

    // Layered scientific hypsometric terrain contours (muted dark slate lowlands -> slate-teal plains -> muted rust/ochre highlands)
    const tracePoly = (pts: readonly [number, number][], fill: string, stroke?: string) => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    };
    tracePoly([[20, 96], [42, 64], [92, 50], [156, 52], [198, 68], [212, 96], [196, 128], [148, 144], [84, 142], [36, 124]], "#1C3147", "rgba(140,192,232,0.38)");
    tracePoly([[34, 102], [60, 78], [108, 72], [164, 78], [196, 98], [176, 126], [122, 134], [64, 126]], "#2D5266");
    tracePoly([[48, 104], [78, 84], [126, 86], [174, 94], [184, 114], [142, 124], [86, 118]], "#735846");
    tracePoly([[64, 100], [94, 88], [134, 92], [158, 106], [128, 116], [84, 112]], "#A66341", "rgba(242,196,154,0.35)");
    tracePoly([[144, 76], [168, 72], [184, 86], [164, 94]], "#8C4C34");
    tracePoly([[84, 52], [148, 52], [136, 61], [96, 61]], "#C4D4E4");

    // Orbital ground-track transfer curve + Jezero LZ-01 target crosshair
    ctx.strokeStyle = "#6AD8FF";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const tx = 20 + t * 192;
      const ty = 114 - Math.sin(t * Math.PI * 1.15) * 34;
      if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    // Precision Jezero Crater target reticle
    ctx.strokeStyle = "#F0B44A";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(154, 84, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(140, 84); ctx.lineTo(149, 84);
    ctx.moveTo(159, 84); ctx.lineTo(168, 84);
    ctx.moveTo(154, 70); ctx.lineTo(154, 79);
    ctx.moveTo(154, 89); ctx.lineTo(154, 98);
    ctx.stroke();

    // Right sidebar: Jezero elevation scale & orbital telemetry data card
    ctx.fillStyle = "#162436";
    ctx.fillRect(224, 38, 78, 114);
    ctx.strokeStyle = "rgba(130, 178, 224, 0.35)";
    ctx.strokeRect(224, 38, 78, 114);
    ctx.fillStyle = "#9ED2F5";
    ctx.font = "bold 9px monospace";
    ctx.fillText("LZ-01 DATA", 230, 52, 64);
    ctx.fillStyle = "#DCE8F4";
    ctx.font = "8.5px monospace";
    ctx.fillText("18.38 N", 230, 68, 64);
    ctx.fillText("77.58 E", 230, 80, 64);
    ctx.fillText("ELV -2.6k", 230, 94, 64);
    ctx.fillStyle = "#F0B44A";
    ctx.fillText("INC 24.8", 230, 108, 64);
    // Clean elevation color legend bar
    const scaleCols = ["#1C3147", "#2D5266", "#735846", "#A66341", "#C4D4E4"];
    scaleCols.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(230 + idx * 13, 124, 12, 16);
    });

    ctx.fillStyle = "#A9C4DC";
    ctx.font = "bold 9.5px monospace";
    ctx.fillText("JEZERO DELTA CORRIDOR · CAPTURE ORBIT 412 KM", 16, 172, 276);
    return;
  }

  if (type === "sign-bridge-hazard-step") {
    // Crisp Sarang/Moon "MIND STEP ///////" floor airlock threshold stencil
    ctx.fillStyle = "#262B33";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#EAE5DA";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("MIND STEP · DECK 01", 34, 42, 250);
    drawHazardStrip(ctx, 18, 62, w - 36, 56);
    ctx.fillStyle = "#D4CFC4";
    ctx.font = "bold 16px monospace";
    ctx.fillText("PRESSURIZED BULKHEAD", 48, 156, 224);
    return;
  }

  // 8. Interior Wall Plaque A: Airlock + Oxygen Safety + Pressure Gauge + Chevrons
  if (type === "sign-airlock-o2") {
    drawPanelPlate(ctx, w, h, ART.navy, 81);
    drawPictogram(ctx, "airlock", 58, 60, 80);
    drawPictogram(ctx, "oxygen", 148, 60, 80);
    drawPressureGauge(ctx, 250, 88, 42, 0.74);
    drawChevronStrip(ctx, 16, 108, 130, 24);
    drawChamferNameplate(ctx, 154, 106, 148, 44, "AIRLOCK O2", "SEAL 101 kPa");
    drawBarcodeLabel(ctx, 16, 142, 130, 32);
    drawHazardStrip(ctx, 154, 156, 148, 18);
    return;
  }

  // 9. Interior Wall Plaque B: Hydroponics + Water + Charge Bar + Rotary Dials
  if (type === "sign-bio-water") {
    drawPanelPlate(ctx, w, h, ART.navy, 82);
    drawPictogram(ctx, "greenhouse", 58, 58, 80);
    drawPictogram(ctx, "water", 146, 58, 78);
    drawChamferNameplate(ctx, 194, 16, 108, 44, "BIO H2O", "HYDRO LOOP");
    drawChargeBarLabel(ctx, 194, 68, 108, 28, 6);
    drawDialBank(ctx, 16, 108, 166, 44);
    drawBarcodeLabel(ctx, 194, 108, 108, 28);
    drawCheckerStrip(ctx, 16, 158, 286, 18);
    return;
  }

  // 10. Interior Wall Plaque C: Medical + Science Lab + Oscilloscope + Barcode
  if (type === "sign-med-lab") {
    drawPanelPlate(ctx, w, h, ART.navy, 83);
    drawPictogram(ctx, "med", 56, 60, 80);
    drawPictogram(ctx, "lab", 144, 60, 80);
    drawSineScopeLabel(ctx, 194, 18, 110, 74);
    drawChamferNameplate(ctx, 18, 110, 168, 46, "MED // BIO-LAB", "ISO CLEAN BAY");
    drawChargeBarLabel(ctx, 194, 102, 110, 28, 7);
    drawBarcodeLabel(ctx, 194, 138, 110, 28);
    return;
  }

  // 11. Interior Wall Plaque D: Rover Ops + Radar + Mars Globe + No-Cargo
  drawPanelPlate(ctx, w, h, ART.navy, 84);
  drawPictogram(ctx, "rover", 56, 56, 78);
  drawMarsGlobeBadge(ctx, 148, 56, 37);
  drawRadarBadge(ctx, 246, 56, 37);
  drawPictogram(ctx, "no-cargo", 52, 140, 60);
  drawChamferNameplate(ctx, 94, 106, 148, 44, "ROVER OPS", "JEZERO // EVA");
  drawChevronStrip(ctx, 94, 156, 148, 20);
  drawCornerReticleBadge(ctx, 250, 112, 52, "04");
}
