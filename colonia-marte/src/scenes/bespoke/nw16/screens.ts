import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";

export interface CommonRoomScreens {
  northPlanBoard: MeshStandardMaterial;
  tableBlueprint: MeshStandardMaterial;
  eastWhiteboard: MeshStandardMaterial;
  irisDockScreen: MeshStandardMaterial;
  berthLabelMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawNorthPlanBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 448);
  const W = 1024;
  const H = 448;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0b1a2a");
  bg.addColorStop(0.55, "#132c44");
  bg.addColorStop(1, "#0a1624");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(170, 214, 248, 0.075)";
  ctx.lineWidth = 1;
  for (let x = 32; x < W; x += 32) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke();
  }
  for (let y = 32; y < H; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
  }

  ctx.strokeStyle = "rgba(216, 236, 252, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14.5, 14.5, W - 29, H - 29);

  ctx.beginPath(); ctx.moveTo(24, 52.5); ctx.lineTo(W - 24, 52.5); ctx.stroke();
  ctx.fillStyle = "#e8f4ff";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText("ARES-IV   CUBIERTA DE HABITACIÓN   PLAN DE TRÁNSITO A MARTE", 30, 38);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("NASA-STD-3001   120 m³", W - 30, 38);
  ctx.textAlign = "left";

  // Ship longitudinal cross-section wireframe (Cabina / Centro / Fondo)
  ctx.strokeStyle = "rgba(205, 235, 255, 0.78)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(64, 156);
  ctx.lineTo(134, 112);
  ctx.lineTo(548, 112);
  ctx.lineTo(598, 140);
  ctx.lineTo(598, 266);
  ctx.lineTo(548, 294);
  ctx.lineTo(134, 294);
  ctx.lineTo(64, 250);
  ctx.closePath();
  ctx.stroke();

  const zones: [number, number, string, string, string][] = [
    [138, 132, "ZONA 1: CABINA", "Puente y vista", "#86c8ff"],
    [274, 146, "ZONA 2: CENTRO", "Refugio Agua H2O", "#6ce4b8"],
    [424, 122, "ZONA 3: FONDO", "Propulsión y carga", "#f0b454"],
  ];
  for (const [zx, zw, title, sub, col] of zones) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(zx, 128, zw, 150);
    ctx.fillStyle = col;
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText(title, zx + 8, 152);
    ctx.fillStyle = "#cfe2f2";
    ctx.font = `500 11px ${FONT_MONO}`;
    ctx.fillText(sub, zx + 8, 172);
    ctx.strokeStyle = "rgba(200, 228, 248, 0.16)";
    ctx.beginPath();
    ctx.moveTo(zx, 202); ctx.lineTo(zx + zw, 202);
    ctx.moveTo(zx, 240); ctx.lineTo(zx + zw, 240);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(140, 210, 255, 0.56)";
  ctx.strokeRect(272, 68, 148, 34);
  ctx.strokeRect(272, 304, 148, 34);
  ctx.fillStyle = "#98c8ea";
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText("PANELES SOLARES   4.84 kW", 272, 358);
  ctx.fillText("ESCALA 1:50   TRÁNSITO HOHMANN 7 MESES", 64, 400);

  const rx = 640;
  ctx.strokeStyle = "rgba(216, 236, 252, 0.22)";
  ctx.beginPath(); ctx.moveTo(rx - 18.5, 68); ctx.lineTo(rx - 18.5, H - 28); ctx.stroke();
  ctx.fillStyle = "#86c8ff";
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("MÓDULOS DISPONIBLES   PLAN C1", rx, 86);

  const mods: [string, string, string][] = [
    ["PANEL SOLAR", "+Energía continua (Sol)", "#6ce4b8"],
    ["BATERÍA Li-Ion", "+Reserva en sombra y pico", "#86c8ff"],
    ["RECICLADOR H2O", "98% agua reciclada (ISS WPA)", "#72d8ff"],
    ["ESCUDO HDPE", "-Dosis en tormenta solar", "#f0b454"],
    ["ANTENA BANDA X", "Enlace NASA DSN 70 m", "#dcebf8"],
  ];
  mods.forEach(([name, desc, col], idx) => {
    const y = 126 + idx * 59;
    ctx.fillStyle = col;
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText(name, rx, y);
    ctx.fillStyle = "#b4c8da";
    ctx.font = `500 12px ${FONT_MONO}`;
    ctx.fillText(desc, rx, y + 20);
    ctx.strokeStyle = "rgba(216, 236, 252, 0.10)";
    ctx.beginPath(); ctx.moveTo(rx, y + 34); ctx.lineTo(W - 28, y + 34); ctx.stroke();
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.88);
}

function drawTableBlueprint(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#081420";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(150, 204, 242, 0.10)";
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 48) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 24); ctx.lineTo(x + 0.5, 488); ctx.stroke();
  }
  for (let y = 24; y < 488; y += 48) {
    ctx.beginPath(); ctx.moveTo(24, y + 0.5); ctx.lineTo(1000, y + 0.5); ctx.stroke();
  }

  ctx.strokeStyle = "rgba(200, 232, 255, 0.48)";
  ctx.lineWidth = 1.8;
  ctx.strokeRect(24.5, 24.5, 975, 463);

  ctx.fillStyle = "#e6f4ff";
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.fillText("MESA DE PLANIFICACIÓN   CUBIERTA PRINCIPAL ARES-IV", 44, 60);
  ctx.fillStyle = "#86c8ff";
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillText("PUENTE (NW-15)   ---   SALA COMÚN (NW-16)   ---   REFUGIO ORION H2O (NW-17)", 44, 86);

  const decks: [number, number, string, string, string][] = [
    [56, 260, "NW-15   PUENTE", "Cabina, mandos y Marte", "#86c8ff"],
    [352, 330, "NW-16   SALA COMÚN", "Tripulación, módulos e Iris", "#6ce4b8"],
    [718, 250, "NW-17   REFUGIO", "Pared de agua y víveres", "#f0b454"],
  ];
  for (const [dx, dw, title, sub, col] of decks) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, 130, dw, 250);
    ctx.fillStyle = "rgba(120, 190, 240, 0.08)";
    ctx.fillRect(dx + 4, 134, dw - 8, 242);
    ctx.fillStyle = col;
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText(title, dx + 18, 168);
    ctx.fillStyle = "#cfe0ee";
    ctx.font = `500 13px ${FONT_MONO}`;
    ctx.fillText(sub, dx + 18, 194);
  }

  ctx.fillStyle = "#f0b454";
  ctx.fillRect(316, 224, 36, 62);
  ctx.fillRect(682, 224, 36, 62);

  ctx.fillStyle = "#dce8f4";
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText("PROTOCOLO TORMENTA SOLAR: 1) PLAN DE PROTECCIÓN   2) ZONA SEGURA   3) ENERGÍA Y AIRE", 44, 442);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.84);
}

function drawEastWhiteboard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);

  ctx.strokeStyle = "rgba(42, 56, 70, 0.055)";
  ctx.lineWidth = 1;
  for (let x = 24; x < 768; x += 36) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 64); ctx.lineTo(x + 0.5, 424); ctx.stroke();
  }
  for (let y = 64; y < 424; y += 36) {
    ctx.beginPath(); ctx.moveTo(24, y + 0.5); ctx.lineTo(744, y + 0.5); ctx.stroke();
  }

  ctx.fillStyle = "#1d2936";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText("TABLERO DE TRIPULACIÓN   MISIÓN 1 (VIAJE A MARTE)", 24, 35);

  const notes: [string, string, string][] = [
    ["VERA (Sol)", "Vigilar tormentas solares reales (NASA DONKI). Decidir: Refugio o Escudo.", "#b8461c"],
    ["TESS (Ing.)", "Elegir 2 módulos clave y dónde trabajará y dormirá el equipo.", "#1f5686"],
    ["NIA (Med.)", "Aire limpio (20.9% O2), agua reciclada 98% y ejercicio diario.", "#1b6b48"],
    ["IRIS (IA)", "Revisar siempre sus lecturas en tormenta con el medidor real.", "#4f3a7d"],
  ];
  notes.forEach(([who, line, col], i) => {
    const y = 98 + i * 80;
    ctx.fillStyle = col;
    ctx.fillRect(24, y - 16, 8, 54);
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(who, 44, y + 4);
    ctx.fillStyle = "#2b3540";
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(line, 44, y + 28);
  });

  return new MeshStandardMaterial({
    map: makeScreenTex(c, tracked),
    roughness: 0.48,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });
}

function drawIrisDockScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = "#07121e";
  ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = "rgba(116, 216, 255, 0.36)";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 608);

  ctx.fillStyle = "#8ee0ff";
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.fillText("IRIS-04   ESTACIÓN DE CARGA", 34, 58);
  ctx.fillStyle = "#6ce4b8";
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.fillText("ESTADO: EN LÍNEA   BATERÍA 98%", 34, 92);

  ctx.strokeStyle = "rgba(116, 216, 255, 0.24)";
  ctx.beginPath(); ctx.moveTo(34, 114); ctx.lineTo(478, 114); ctx.stroke();

  const rows: [string, string][] = [
    ["ROL", "ASISTENTE DE TRIPULACIÓN"],
    ["CARGA INDUCTIVA", "24.0 V   1.8 A NOMINAL"],
    ["MEMORIA MISIÓN", "DATOS NASA DONKI Y MOLA"],
    ["ALERTA RADIACIÓN", "VERIFICAR CON MEDIDOR"],
    ["UBICACIÓN", "CUBIERTA 01   SALA COMÚN"],
  ];
  rows.forEach(([k, v], idx) => {
    const y = 162 + idx * 82;
    ctx.fillStyle = "#7a98b0";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(k, 34, y);
    ctx.fillStyle = "#edf6fc";
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(v, 34, y + 28);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawBerthLabel(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = "#1d252e";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#6a7b8e";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = "#eef4fa";
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.fillText("CABINA DE DESCANSO", 28, 56);
  ctx.fillStyle = "#78c8f2";
  ctx.font = `600 17px ${FONT_MONO}`;
  ctx.fillText("AISLAMIENTO ACÚSTICO   O2 ACTIVO", 28, 94);

  return new MeshStandardMaterial({
    map: makeScreenTex(c, tracked),
    roughness: 0.46,
    metalness: 0.08,
    envMapIntensity: 0.45,
  });
}

/** Anti-glare Mission 1 displays and boards for nw-16 Transit Ship Common Room. */
export function createCommonRoomScreens(): CommonRoomScreens {
  const trackedTex: Texture[] = [];
  const northPlanBoard = drawNorthPlanBoard(trackedTex);
  const tableBlueprint = drawTableBlueprint(trackedTex);
  const eastWhiteboard = drawEastWhiteboard(trackedTex);
  const irisDockScreen = drawIrisDockScreen(trackedTex);
  const berthLabelMat = drawBerthLabel(trackedTex);
  const mats = [northPlanBoard, tableBlueprint, eastWhiteboard, irisDockScreen, berthLabelMat];

  return {
    northPlanBoard,
    tableBlueprint,
    eastWhiteboard,
    irisDockScreen,
    berthLabelMat,
    dispose: () => {
      trackedTex.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
