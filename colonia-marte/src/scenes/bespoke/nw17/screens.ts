import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";

export interface ShelterScreens {
  solarStormBoard: MeshStandardMaterial;
  orionDosimeterBoard: MeshStandardMaterial;
  waterWallPlacard: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";

function drawSolarStormBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(896, 512);
  const W = 896;
  const H = 512;

  ctx.fillStyle = "#080d16";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(242, 166, 58, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16.5, 16.5, W - 33, H - 33);

  // Top storm alert ribbon
  ctx.fillStyle = "#eca23c";
  ctx.fillRect(16, 16, W - 32, 46);
  ctx.fillStyle = "#10151e";
  ctx.font = `800 17px ${FONT_MONO}`;
  ctx.fillText("ALERTA TORMENTA SOLAR   NASA DONKI (10 MAYO 2024)", 30, 44);
  ctx.textAlign = "right";
  ctx.fillText("REFUGIO ORION SELLADO", W - 30, 44);
  ctx.textAlign = "left";

  // Left panel: Solar proton flux curve
  const gx = 36;
  const gy = 86;
  const gw = 410;
  const gh = 196;
  ctx.strokeStyle = "rgba(190, 214, 238, 0.24)";
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.fillStyle = "#8aa8c4";
  ctx.font = `600 12px ${FONT_MONO}`;
  ctx.fillText("FLUJO DE PROTONES SOLARES (SPE)   G5 EXTREMA", gx + 12, gy + 22);

  ctx.strokeStyle = "rgba(190, 214, 238, 0.08)";
  for (let y = gy + 44; y < gy + gh; y += 34) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
  }

  ctx.strokeStyle = "#f2a63a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const x = gx + 12 + u * (gw - 24);
    const peak =
      Math.exp(-Math.pow((u - 0.56) / 0.14, 2)) * 118 +
      Math.exp(-Math.pow((u - 0.72) / 0.10, 2)) * 56;
    const y = gy + gh - 22 - peak - Math.sin(i * 0.8) * 3;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Right panel: Physics diagram — why H2O stops solar protons
  const dx = 468;
  const dy = 86;
  const dw = 392;
  const dh = 196;
  ctx.strokeStyle = "rgba(116, 204, 252, 0.34)";
  ctx.strokeRect(dx, dy, dw, dh);
  ctx.fillStyle = "#8ce0ff";
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("¿POR QUÉ EL AGUA FRENA LOS RAYOS?", dx + 14, dy + 24);

  ctx.strokeStyle = "#f2a63a";
  ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    const ry = dy + 62 + r * 30;
    ctx.beginPath(); ctx.moveTo(dx + 18, ry); ctx.lineTo(dx + 120, ry); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx + 112, ry - 5);
    ctx.lineTo(dx + 122, ry);
    ctx.lineTo(dx + 112, ry + 5);
    ctx.stroke();
  }
  ctx.fillStyle = "#f2a63a";
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillText("PROTONES", dx + 18, dy + 48);

  ctx.fillStyle = "rgba(77, 162, 212, 0.34)";
  ctx.fillRect(dx + 132, dy + 46, 118, 128);
  ctx.strokeStyle = "#5ec4f8";
  ctx.lineWidth = 2;
  ctx.strokeRect(dx + 132, dy + 46, 118, 128);
  ctx.fillStyle = "#e8f6ff";
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("AGUA H2O", dx + 150, dy + 94);
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText("+ VÍVERES", dx + 148, dy + 116);
  ctx.fillStyle = "#8ce0ff";
  ctx.fillText("22 g/cm2", dx + 152, dy + 140);

  ctx.fillStyle = "rgba(82, 232, 154, 0.14)";
  ctx.fillRect(dx + 266, dy + 46, 108, 128);
  ctx.strokeStyle = "#6ce4b8";
  ctx.strokeRect(dx + 266, dy + 46, 108, 128);
  ctx.fillStyle = "#6ce4b8";
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("ZONA", dx + 298, dy + 98);
  ctx.fillText("SEGURA", dx + 288, dy + 120);

  // Bottom real NASA radiation comparison
  const by = 310;
  ctx.strokeStyle = "rgba(190, 214, 238, 0.22)";
  ctx.strokeRect(36, by, W - 72, 162);
  ctx.fillStyle = "#dce8f4";
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.fillText("DATOS REALES NASA   DOSIS EQUIVALENTE Y REFUGIO ORION", 54, by + 30);

  const facts: [string, string, string][] = [
    ["VIAJE A MARTE (RAD)", "1.84 +- 0.30 mSv/día (casi 3x más que en Marte)", "#f2a63a"],
    ["SUPERFICIE MARTE (RAD)", "0.64 +- 0.12 mSv/día (Curiosity, Reitz et al.)", "#8ce0ff"],
    ["ESCUDO NASA ORION", "Bolsas de agua y víveres densos ricos en hidrógeno", "#6ce4b8"],
  ];
  facts.forEach(([k, v, col], idx) => {
    const y = by + 68 + idx * 34;
    ctx.fillStyle = col;
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(k, 54, y);
    ctx.fillStyle = "#d4e2ef";
    ctx.font = `500 13px ${FONT_MONO}`;
    ctx.fillText(v, 286, y);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.88);
}

function drawOrionDosimeterBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  const W = 768;
  const H = 448;

  ctx.fillStyle = "#070d16";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(160, 206, 242, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16.5, 16.5, W - 33, H - 33);

  ctx.fillStyle = "#dceaf6";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText("REFUGIO NW-17   DOSÍMETRO HERA Y SOPORTE VITAL", 32, 48);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("COMPUERTA SELLADA   101.3 kPa", W - 32, 48);
  ctx.textAlign = "left";

  ctx.strokeStyle = "rgba(160, 206, 242, 0.20)";
  ctx.beginPath(); ctx.moveTo(32, 64.5); ctx.lineTo(W - 32, 64.5); ctx.stroke();

  const rows: [string, string, string][] = [
    ["PRESIÓN INTERNA", "101.3 kPa (NOMINAL)", "#6ce4b8"],
    ["OXÍGENO (O2)", "20.95 %   FILTRO CDRA", "#6ce4b8"],
    ["DIÓXIDO CARBONO", "0.04 %   LIMPIO", "#86c8ff"],
    ["PARED DE AGUA H2O", "2,400 L   22 g/cm2 ACTIVA", "#5ec4f8"],
    ["VÍVERES DENSOS", "18 BOLSAS CTB SELLADAS", "#e8eef5"],
    ["DOSÍMETRO HERA", "DOSIS SEGURA (BAJO LÍMITE)", "#6ce4b8"],
    ["RESERVA ENERGÍA", "PRIORIDAD: AIRE Y ESCUDO", "#f2a63a"],
  ];
  rows.forEach(([k, v, col], idx) => {
    const y = 104 + idx * 46;
    ctx.fillStyle = "#7e96ac";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(k, 34, y);
    ctx.fillStyle = col;
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, W - 34, y);
    ctx.textAlign = "left";
    ctx.strokeStyle = "rgba(160, 206, 242, 0.10)";
    ctx.beginPath(); ctx.moveTo(34, y + 14); ctx.lineTo(W - 34, y + 14); ctx.stroke();
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.88);
}

function drawWaterWallPlacard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = "#102d44";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#5ec4f5";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#eef7ff";
  ctx.font = `800 26px ${FONT_MONO}`;
  ctx.fillText("H2O RADIATION SHIELD", 28, 54);
  ctx.fillStyle = "#8ce0ff";
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText("PARED DE AGUA   22 g/cm2 ORION", 28, 92);

  return new MeshStandardMaterial({
    map: makeScreenTex(c, tracked),
    roughness: 0.44,
    metalness: 0.08,
    envMapIntensity: 0.48,
  });
}

/** Anti-glare NASA radiation & Orion water-shield displays for nw-17 Storm Shelter. */
export function createShelterScreens(): ShelterScreens {
  const trackedTex: Texture[] = [];
  const solarStormBoard = drawSolarStormBoard(trackedTex);
  const orionDosimeterBoard = drawOrionDosimeterBoard(trackedTex);
  const waterWallPlacard = drawWaterWallPlacard(trackedTex);
  const mats = [solarStormBoard, orionDosimeterBoard, waterWallPlacard];

  return {
    solarStormBoard,
    orionDosimeterBoard,
    waterWallPlacard,
    dispose: () => {
      trackedTex.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
