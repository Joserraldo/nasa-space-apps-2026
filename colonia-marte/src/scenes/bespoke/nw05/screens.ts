import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";

export interface AirlockScreens {
  pressureWall: MeshStandardMaterial;
  kioskScreen: MeshStandardMaterial;
  deconGuideBoard: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawPressureWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#07101a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.38)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0f2234";
  ctx.fillRect(16, 16, 992, 50);
  ctx.fillStyle = "#e8f6ff";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("ESCLUSA Y DESCONTAMINACIÓN NW-05   CONTROL BAROMÉTRICO", 30, 48);
  ctx.fillStyle = "#f2ac3e";
  ctx.textAlign = "right";
  ctx.fillText("EXTERIOR JEZERO: 0.68 kPa", 990, 48);
  ctx.textAlign = "left";

  // Left: Chamber pressure gauge ring
  const cx = 230;
  const cy = 285;
  ctx.strokeStyle = "#1d3850";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 128, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();

  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 128, Math.PI * 0.75, Math.PI * 2.02);
  ctx.stroke();

  ctx.fillStyle = "#eef8ff";
  ctx.font = `800 44px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.fillText("101.3", cx, cy + 4);
  ctx.fillStyle = "#88b2cc";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText("kPa PRESIÓN INTERNA", cx, cy + 36);
  ctx.fillStyle = "#6ce4b8";
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.fillText("SELLO EXTERIOR CERRADO", cx, cy + 88);
  ctx.textAlign = "left";

  // Right: Decontamination & dust-filtration telemetry rows
  const rows: [string, string, string, number][] = [
    ["CICLO DE NEBLINA UV-C", "LISTO / ESTÉRIL", "#56d6ff", 1.0],
    ["FILTRACIÓN POLVO MARCIANO", "HEPA 99.98%", "#6ce4b8", 0.96],
    ["ALERTA RADIACIÓN SOLAR", "NOMINAL 0.24 mSv/d", "#f2ac3e", 0.34],
    ["RESERVA DE AIRE COMPRIMIDO", "4 TANQUES 98%", "#56d6ff", 0.98],
  ];
  rows.forEach(([label, val, col, pct], i) => {
    const y = 114 + i * 94;
    ctx.fillStyle = "rgba(18, 36, 54, 0.78)";
    ctx.fillRect(426, y - 16, 554, 72);
    ctx.fillStyle = "#95b2ca";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(label, 444, y + 8);
    ctx.fillStyle = col;
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(val, 964, y + 8);
    ctx.textAlign = "left";

    ctx.fillStyle = "#16293d";
    ctx.fillRect(444, y + 26, 520, 12);
    ctx.fillStyle = col;
    ctx.fillRect(444, y + 26, 520 * pct, 12);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawKioskScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = "#06101c";
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 360);

  ctx.fillStyle = "#102438";
  ctx.fillRect(14, 14, 484, 48);
  ctx.fillStyle = "#e8f6ff";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("PANEL INTERBLOQUEO ESCLUSA", 28, 44);

  const items: [string, string, string][] = [
    ["COMPUERTA EXTERIOR", "SELLADA", "#f2ac3e"],
    ["COMPUERTA INTERIOR", "DESBLOQUEADA", "#6ce4b8"],
    ["DUCHA DE POLVO UV", "EN ESPERA", "#56d6ff"],
    ["PRESIÓN DE CÁMARA", "101.3 kPa", "#6ce4b8"],
  ];
  items.forEach(([k, v, col], idx) => {
    const y = 104 + idx * 62;
    ctx.fillStyle = "#94b0c8";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(k, 28, y);
    ctx.fillStyle = col;
    ctx.font = `800 17px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 482, y);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawDeconGuideBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#1b2a3a";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText("PROTOCOLO DE DESCONTAMINACIÓN EVA   NW-05", 24, 35);

  const steps: [string, string][] = [
    ["1. SELLO EXTERIOR", "Verificar cierre hermético antes de iniciar presurización."],
    ["2. DUCHA ELECTROSTÁTICA", "Activar neblina y lámparas UV-C durante 45 segundos."],
    ["3. REVISIÓN DE PERCLORATOS", "Confirmar lector de partículas por debajo del umbral verde."],
    ["4. INGRESO AL HÁBITAT", "Solo abrir compuerta interior con presión nominal de 101.3 kPa."],
  ];
  steps.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#226898";
    ctx.fillRect(24, y - 16, 8, 50);
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(h, 44, y + 4);
    ctx.fillStyle = "#2d3742";
    ctx.font = `500 14px ${FONT_SANS}`;
    ctx.fillText(d, 44, y + 28);
  });

  return new MeshStandardMaterial({
    map: makeScreenTex(c, tracked),
    roughness: 0.48,
    metalness: 0.02,
    envMapIntensity: 0.40,
  });
}

export function createAirlockScreens(): AirlockScreens {
  const tracked: Texture[] = [];
  const pressureWall = drawPressureWall(tracked);
  const kioskScreen = drawKioskScreen(tracked);
  const deconGuideBoard = drawDeconGuideBoard(tracked);
  const mats = [pressureWall, kioskScreen, deconGuideBoard];

  return {
    pressureWall,
    kioskScreen,
    deconGuideBoard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
