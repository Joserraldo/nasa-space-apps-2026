import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface InfirmaryScreens {
  vitalsWallBoard: MeshStandardMaterial;
  cartVitalsScreen: MeshStandardMaterial;
  triageDeskScreen: MeshStandardMaterial;
  medGuideBoard: MeshStandardMaterial;
  medPlanBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawVitalsWallBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#07111a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0e2434";
  ctx.fillRect(16, 16, 992, 48);
  ctx.fillStyle = "#e8f8ff";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("ENFERMERÍA COLONIA JEZERO NW-07   TELEMETRÍA BIOMÉDICA", 30, 46);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("TRIPULACIÓN 6/6 ESTABLE", 990, 46);
  ctx.textAlign = "left";

  // Crisp ECG waveform trace
  ctx.strokeStyle = "#5ce6a0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const x = 36 + t * 580;
    const phase = (t * 4) % 1;
    let dy = 0;
    if (phase > 0.38 && phase < 0.44) dy = -16;
    else if (phase >= 0.44 && phase < 0.48) dy = 86;
    else if (phase >= 0.48 && phase < 0.52) dy = -26;
    else if (phase >= 0.62 && phase < 0.72) dy = 20;
    const y = 210 - dy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // SpO2 plethysmograph trace
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const x = 36 + t * 580;
    const y = 364 - Math.sin(t * Math.PI * 10) * 30 - Math.sin(t * Math.PI * 20) * 10;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = "#88acc4";
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillText("MONITOR CARDÍACO ECG   68 BPM", 36, 108);
  ctx.fillText("SATURACIÓN OXÍGENO SpO2   99%", 36, 304);

  const kpis: [string, string, string][] = [
    ["ESCÁNER BIO-CT", "LISTO / ESTÉRIL", "#56d6ff"],
    ["DOSIS RADIACIÓN ACUM.", "4.2 mSv (BAJO)", "#6ce4b8"],
    ["DENSIDAD ÓSEA 0.38g", "NOMINAL 98%", "#6ce4b8"],
    ["SUMINISTRO MÉDICO", "STOCK 100%", "#86c8ff"],
  ];
  kpis.forEach(([k, v, col], idx) => {
    const y = 106 + idx * 92;
    ctx.fillStyle = "rgba(18, 36, 52, 0.76)";
    ctx.fillRect(654, y - 16, 336, 72);
    ctx.fillStyle = "#88aac4";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText(k, 670, y + 8);
    ctx.fillStyle = col;
    ctx.font = `800 22px ${FONT_MONO}`;
    ctx.fillText(v, 670, y + 40);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawSmallVitalsScreen(tracked: Texture[], title: string): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = "#06101a";
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = "#5ce6a0";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 492, 300);
  ctx.fillStyle = "#e4f8ff";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText(title, 22, 38);

  const rows: [string, string, string][] = [
    ["PULSO HR", "68 bpm", "#5ce6a0"],
    ["SpO2", "99 %", "#56d6ff"],
    ["PRESIÓN", "118/76", "#dceefb"],
    ["TEMP", "36.6 C", "#f2ac3e"],
  ];
  rows.forEach(([k, v, col], i) => {
    const y = 96 + i * 54;
    ctx.fillStyle = "#88aac4";
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillText(k, 26, y);
    ctx.fillStyle = col;
    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 484, y);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.88);
}

function drawWhiteboard(
  tracked: Texture[],
  header: string,
  items: [string, string][],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#19303c";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(header, 24, 35);

  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#c23b42";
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

export function createInfirmaryScreens(): InfirmaryScreens {
  const tracked: Texture[] = [];
  const vitalsWallBoard = drawVitalsWallBoard(tracked);
  const cartVitalsScreen = drawSmallVitalsScreen(tracked, "MONITOR SIGNOS VITALES");
  const triageDeskScreen = drawSmallVitalsScreen(tracked, "TRIAJE MÉDICO COLONIA");
  const medGuideBoard = drawWhiteboard(tracked, "PROTOCOLO DE SALUD EN MARTE", [
    ["1. CHEQUEO SEMANAL", "Escaneo óseo y cardiovascular por gravedad 0.38g."],
    ["2. DESCONTAMINACIÓN", "Verificar trajes en esclusa NW-05 por polvo perclorato."],
    ["3. EXPOSICIÓN SOLAR", "Registrar dosímetro personal tras cada actividad EVA."],
    ["4. TELEMEDICINA DSN", "Enviar diagnósticos en vivo al centro médico en Tierra."],
  ]);
  const medPlanBoard = drawWhiteboard(tracked, "PLAN CLÍNICO Y BOTIQUÍN NW-07", [
    ["CAMA 01 — ESCÁNER BIO-CT", "Diagnóstico de imagen y seguimiento post-EVA."],
    ["CAMA 02 — RECUPERACIÓN", "Hidratación IV, oxigenoterapia y reposo supervisado."],
    ["ESTACIÓN DE TRAUMA", "Desfibrilador, extintor y kits de primeros auxilios."],
    ["CONTROL ESTERILIZACIÓN", "Filtrado HEPA + luz UV automática cada 6 horas."],
  ]);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [vitalsWallBoard, cartVitalsScreen, triageDeskScreen, medGuideBoard, medPlanBoard, marsVistaMat];

  return {
    vitalsWallBoard,
    cartVitalsScreen,
    triageDeskScreen,
    medGuideBoard,
    medPlanBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
