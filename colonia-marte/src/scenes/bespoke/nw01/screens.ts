import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface ServerRoomScreens {
  computeWallBoard: MeshStandardMaterial;
  holoDataDisc: MeshStandardMaterial;
  sysLeftScreen: MeshStandardMaterial;
  sysRightScreen: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";

function drawComputeWallBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#060e18";
  ctx.fillRect(0, 0, 768, 448);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 740, 420);

  ctx.fillStyle = "#0e2236";
  ctx.fillRect(16, 16, 736, 44);
  ctx.fillStyle = "#e4f6ff";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("NÚCLEO DE CÓMPUTO E IA IRIS NW-01   TELEMETRÍA CLÚSTER", 28, 43);

  const cards: [string, string, string][] = [
    ["NODOS SERVIDORES R1-R5", "40 / 40 EN LÍNEA", "#6ce4b8"],
    ["CARGA CLÚSTER IRIS", "38% ÓPTIMA", "#56d6ff"],
    ["REFRIGERACIÓN LÍQUIDA", "18.4 C ESTABLE", "#56d6ff"],
    ["MEMORIA TELEMETRÍA", "64 TB   71% LIBRE", "#86c8ff"],
    ["RED FIBRA COLONIA", "10 Gbps   0.3 ms", "#6ce4b8"],
    ["RESPALDO RAD-HARD", "SINCRONIZADO", "#f2ac3e"],
  ];
  cards.forEach(([k, v, col], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const x = 32 + colIdx * 358;
    const y = 96 + rowIdx * 108;
    ctx.fillStyle = "rgba(16, 36, 54, 0.74)";
    ctx.fillRect(x, y - 16, 338, 86);
    ctx.fillStyle = "#88aac4";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(k, x + 16, y + 8);
    ctx.fillStyle = col;
    ctx.font = `800 22px ${FONT_MONO}`;
    ctx.fillText(v, x + 16, y + 46);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.88);
}

function drawHoloDataDisc(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#061524";
  ctx.fillRect(0, 0, 512, 512);
  for (const r of [68, 134, 198, 238]) {
    ctx.strokeStyle = "rgba(86, 214, 255, 0.40)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = "#6ce4b8";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = 256 + Math.cos(a) * 150;
    const y = 256 + Math.sin(a) * 150;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = "#56d6ff";
  ctx.beginPath(); ctx.arc(256, 256, 24, 0, Math.PI * 2); ctx.fill();
  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 1.05);
}

function drawTerminalScreen(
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

export function createServerRoomScreens(): ServerRoomScreens {
  const tracked: Texture[] = [];
  const computeWallBoard = drawComputeWallBoard(tracked);
  const holoDataDisc = drawHoloDataDisc(tracked);
  const sysLeftScreen = drawTerminalScreen(tracked, "SUPERVISIÓN CLÚSTER CÓMPUTO", "#56d6ff", [
    ["RACK 01 (SIMULACIÓN)", "44% CPU   18 C"],
    ["RACK 02 (IA IRIS CORE)", "52% CPU   19 C"],
    ["RACK 03 (BIOMETRÍA)", "26% CPU   17 C"],
    ["RACK 04 (MAPA JEZERO)", "31% CPU   18 C"],
    ["RACK 05 (RESPALDO)", "14% CPU   17 C"],
  ]);
  const sysRightScreen = drawTerminalScreen(tracked, "RED TELEMETRÍA Y ENLACE", "#6ce4b8", [
    ["PAQUETES/SEGUNDO", "184,200 p/s"],
    ["INTEGRIDAD ECC", "0 ERRORES"],
    ["REFRIGERANTE FLUJO", "12.4 L/min OK"],
    ["ENERGÍA CONSUMIDA", "9.6 kW"],
    ["SINCRONIZACIÓN DSN", "AL DÍA"],
  ]);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [computeWallBoard, holoDataDisc, sysLeftScreen, sysRightScreen, marsVistaMat];

  return {
    computeWallBoard,
    holoDataDisc,
    sysLeftScreen,
    sysRightScreen,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
