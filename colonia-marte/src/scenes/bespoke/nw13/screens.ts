import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface CommsRoomScreens {
  dsnWallDisplay: MeshStandardMaterial;
  arcLeftScreen: MeshStandardMaterial;
  arcCenterScreen: MeshStandardMaterial;
  arcRightScreen: MeshStandardMaterial;
  commsGuideBoard: MeshStandardMaterial;
  missionPlanBoard: MeshStandardMaterial;
  marsBackdropMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawDsnWallDisplay(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#060e1a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(96, 198, 250, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0e2236";
  ctx.fillRect(16, 16, 992, 46);
  ctx.fillStyle = "#e4f4ff";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("RED DE ESPACIO PROFUNDO DSN   ENLACE MARTE - TIERRA NW-13", 30, 45);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("PORTADORA BANDA Ka BLOQUEADA", 990, 45);
  ctx.textAlign = "left";

  // Mars -> Earth deep-space link arc diagram
  ctx.fillStyle = "#c85d36";
  ctx.beginPath(); ctx.arc(136, 210, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#dceefb";
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText("MARTE (JEZERO)", 82, 274);

  ctx.fillStyle = "#3a88d8";
  ctx.beginPath(); ctx.arc(548, 210, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#68c882";
  ctx.beginPath(); ctx.arc(540, 200, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#dceefb";
  ctx.fillText("TIERRA (DSN MADRID)", 474, 278);

  // Dashed signal beam with light-speed wave pulses
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 2.6;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.moveTo(182, 210);
  ctx.quadraticCurveTo(342, 134, 496, 210);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#f2ac3e";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("RETARDO UNIDIRECCIONAL: 12 min 24 s", 174, 134);

  // Clean RF spectrum waveform along bottom-left
  ctx.strokeStyle = "#6ce4b8";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const x = 36 + t * 572;
    const spike = Math.exp(-Math.pow((t - 0.50) * 14, 2)) * 86;
    const y = 442 - spike - (Math.sin(t * 48) * 6 + Math.cos(t * 19) * 5);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#88a8c4";
  ctx.font = `600 12px ${FONT_MONO}`;
  ctx.fillText("ESPECTRO RF 32.0 GHz   RELACIÓN SEÑAL/RUIDO +18.4 dB", 36, 474);

  // Right KPI column
  const kpis: [string, string, string][] = [
    ["DISTANCIA MARTE-TIERRA", "223.4 M km", "#86c8ff"],
    ["ANTENA PARABÓLICA EXT.", "AZ 118°  EL 42°", "#6ce4b8"],
    ["TASA DE DATOS", "4.8 Mbps Ka", "#6ce4b8"],
    ["RELÉ ORBITAL SAT-01", "ENLACE NOMINAL", "#56d6ff"],
    ["CONJUNCIÓN SOLAR", "DESPEJADA", "#f2ac3e"],
  ];
  kpis.forEach(([k, v, col], idx) => {
    const y = 104 + idx * 74;
    ctx.fillStyle = "rgba(18, 34, 52, 0.78)";
    ctx.fillRect(654, y - 16, 336, 58);
    ctx.fillStyle = "#88a8c4";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText(k, 670, y + 4);
    ctx.fillStyle = col;
    ctx.font = `800 18px ${FONT_MONO}`;
    ctx.fillText(v, 670, y + 29);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawConsolePanel(
  tracked: Texture[],
  title: string,
  accent: string,
  rows: [string, string][],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 384);
  ctx.fillStyle = "#06101c";
  ctx.fillRect(0, 0, 640, 384);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 616, 360);
  ctx.fillStyle = "#102032";
  ctx.fillRect(14, 14, 612, 42);
  ctx.fillStyle = "#e6f4ff";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText(title, 26, 40);

  rows.forEach(([k, v], i) => {
    const y = 98 + i * 56;
    ctx.fillStyle = "#95b2ca";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(k, 28, y);
    ctx.fillStyle = accent;
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 610, y);
    ctx.textAlign = "left";
    ctx.strokeStyle = "rgba(150, 200, 240, 0.14)";
    ctx.beginPath(); ctx.moveTo(28, y + 16); ctx.lineTo(610, y + 16); ctx.stroke();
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
  ctx.fillStyle = "#1c2836";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(header, 24, 35);

  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#1f5686";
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

export function createCommsRoomScreens(): CommsRoomScreens {
  const tracked: Texture[] = [];
  const dsnWallDisplay = drawDsnWallDisplay(tracked);
  const arcLeftScreen = drawConsolePanel(tracked, "CONTROL ANTENA PARABÓLICA", "#56d6ff", [
    ["AZIMUT OBJETIVO", "118.4 deg"],
    ["ELEVACIÓN", "42.1 deg"],
    ["VELOCIDAD VIENTO", "14 km/h OK"],
    ["BLOQUEO SEGUIMIENTO", "ACTIVO"],
    ["ESTACIÓN DSN", "MADRID 70 m"],
  ]);
  const arcCenterScreen = drawConsolePanel(tracked, "MENSAJERÍA Y RETARDO LUZ", "#f2ac3e", [
    ["IDA A LA TIERRA", "12 min 24 s"],
    ["IDA Y VUELTA", "24 min 48 s"],
    ["PAQUETES EN COLA", "3 LISTOS"],
    ["ESTADO CONJUNCIÓN", "SIN BLOQUEO"],
    ["CANAL VOZ / DATOS", "BANDA Ka OK"],
  ]);
  const arcRightScreen = drawConsolePanel(tracked, "RED LOCAL COLONIA Y POLO", "#6ce4b8", [
    ["CENTRO MANDO NW-12", "0.4 ms FIBRA"],
    ["INVERNADERO NW-02", "TELEMETRÍA OK"],
    ["ESTACIÓN POLAR NW-19", "RELÉ ORBITAL"],
    ["ROVER EXPLORADOR", "UHF 401 MHz"],
    ["SATÉLITE MARTE-SAT 01", "PASO 11 min"],
  ]);
  const commsGuideBoard = drawWhiteboard(tracked, "GUÍA DE COMUNICACIÓN ESPACIO PROFUNDO", [
    ["1. VELOCIDAD DE LA LUZ", "La señal viaja a 300,000 km/s y tarda 4 a 22 min."],
    ["2. BANDA Ka Y BANDA X", "Usar Banda Ka para alta tasa y Banda X en tormenta."],
    ["3. RELÉ ORBITAL", "Si Marte rota fuera de vista, enrutar por Marte-Sat 01."],
    ["4. MENSAJE A FAMILIAS", "Verificar apuntamiento de antena antes de transmitir."],
  ]);
  const missionPlanBoard = drawWhiteboard(tracked, "VENTANAS DE TRANSMISIÓN SOL 048", [
    ["08:00 - 14:30 MTC", "Enlace directo con antena DSN Goldstone / Madrid."],
    ["14:30 - 16:00 MTC", "Descarga científica de muestras desde laboratorio NW-10."],
    ["16:00 - 19:00 MTC", "Ventana de mensajes de tripulación y familias."],
    ["20:00 MTC", "Respaldo nocturno de telemetría hacia estación polar."],
  ]);
  const marsBackdropMat = createMarsSurfaceVistaMat(tracked, "jezero");

  const mats = [
    dsnWallDisplay,
    arcLeftScreen,
    arcCenterScreen,
    arcRightScreen,
    commsGuideBoard,
    missionPlanBoard,
    marsBackdropMat,
  ];

  return {
    dsnWallDisplay,
    arcLeftScreen,
    arcCenterScreen,
    arcRightScreen,
    commsGuideBoard,
    missionPlanBoard,
    marsBackdropMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
