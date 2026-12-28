import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";

export interface GarageScreens {
  chargeMeterWall: MeshStandardMaterial;
  diagScreen: MeshStandardMaterial;
  garagePlanBoard: MeshStandardMaterial;
  garageGuideBoard: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawChargeMeterWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#060f1a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.42)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0e2236";
  ctx.fillRect(16, 16, 992, 54);
  ctx.fillStyle = "#e8f6ff";
  ctx.font = `800 20px ${FONT_MONO}`;
  ctx.fillText("GARAJE DE VEHÍCULOS NW-03   MEDIDOR DE CARGA Y TELEMETRÍA", 30, 50);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("BUS SOLAR 480 V ACTIVO", 988, 50);
  ctx.textAlign = "left";

  const bays: [string, string, number, string, string][] = [
    ["BAHÍA 01   ROVER PESADO MV-01", "94%", 0.94, "#6ce4b8", "LISTO PARA MISIÓN   AUTONOMÍA 84 km"],
    ["BAHÍA 02   BUGGY RECON MV-03", "78%", 0.78, "#56d6ff", "CARGANDO EN ELEVADOR   18.4 kW"],
  ];
  bays.forEach(([title, pctLabel, pct, col, sub], idx) => {
    const x = 34 + idx * 492;
    ctx.fillStyle = "rgba(16, 34, 52, 0.80)";
    ctx.fillRect(x, 96, 464, 372);
    ctx.strokeStyle = "rgba(86, 214, 255, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 96, 464, 372);

    ctx.fillStyle = "#cfe4f5";
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText(title, x + 20, 132);

    // Circular charge gauge
    const cx = x + 232;
    const cy = 266;
    ctx.strokeStyle = "#193048";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * pct));
    ctx.stroke();

    ctx.fillStyle = "#eef8ff";
    ctx.font = `800 44px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(pctLabel, cx, cy + 12);
    ctx.fillStyle = "#88acc6";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText("BATERÍA DE TRACCIÓN", cx, cy + 44);
    ctx.fillStyle = col;
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText(sub, cx, 434);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.92);
}

function drawDiagScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 384);
  ctx.fillStyle = "#06101c";
  ctx.fillRect(0, 0, 640, 384);
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 616, 360);

  ctx.fillStyle = "#102438";
  ctx.fillRect(14, 14, 612, 44);
  ctx.fillStyle = "#e6f6ff";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("DIAGNÓSTICO MECÁNICO Y SUSPENSIÓN", 26, 42);

  const items: [string, string, string][] = [
    ["ELEVADOR HIDRÁULICO", "BLOQUEADO 0.68 m", "#6ce4b8"],
    ["PRESIÓN NEUMÁTICOS MALLA", "NOMINAL 4/4", "#6ce4b8"],
    ["COMPUERTA BAHÍA 01", "SELLADA", "#f2ac3e"],
    ["COMPUERTA BAHÍA 02", "LISTA", "#56d6ff"],
    ["FILTROS DE POLVO MOTOR", "LIMPIOS 92%", "#6ce4b8"],
  ];
  items.forEach(([k, v, col], idx) => {
    const y = 100 + idx * 54;
    ctx.fillStyle = "#94b0c8";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(k, 28, y);
    ctx.fillStyle = col;
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 610, y);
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
  ctx.fillStyle = "#1c2a3a";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(header, 24, 35);

  items.forEach(([h, d], i) => {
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

export function createGarageScreens(): GarageScreens {
  const tracked: Texture[] = [];
  const chargeMeterWall = drawChargeMeterWall(tracked);
  const diagScreen = drawDiagScreen(tracked);
  const garagePlanBoard = drawWhiteboard(tracked, "PLAN DE MANTENIMIENTO DE FLOTA", [
    ["1. ROVER PESADO MV-01", "Revisar suspensión y celdas solares antes de ruta polar."],
    ["2. BUGGY MV-03 EN ELEVADOR", "Completar carga rápida y lubricar ejes de dirección."],
    ["3. LIMPIEZA DE REGOLITO", "Aspirar polvo marciano sobre rejillas de drenaje norte."],
    ["4. COMPUERTAS EXTERIORES", "Despresurizar bahía únicamente con personal en cabina."],
  ]);
  const garageGuideBoard = drawWhiteboard(tracked, "SEGURIDAD EN BAHÍAS DE VEHÍCULOS", [
    ["POSTES DE CARGA 480 V", "Desconectar cable umbilical antes de mover el rover."],
    ["ELEVADOR HIDRÁULICO", "Activar seguros mecánicos antes de trabajar bajo chasis."],
    ["PASILLO CENTRAL", "Mantener libre de herramientas la ruta hacia esclusa este."],
    ["EMERGENCIA", "Botón de corte eléctrico ubicado junto al tablero norte."],
  ]);
  const mats = [chargeMeterWall, diagScreen, garagePlanBoard, garageGuideBoard];

  return {
    chargeMeterWall,
    diagScreen,
    garagePlanBoard,
    garageGuideBoard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
