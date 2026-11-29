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
