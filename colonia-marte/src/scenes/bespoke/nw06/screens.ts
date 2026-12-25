import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import {
  drawKpiTile,
  drawObsidianFrame,
  drawRadialGauge,
  drawStatusRow,
  drawVectorGraph,
  UI_MONO,
} from "../screen-ui-kit";

export interface EvaRoomScreens {
  suitCheckScreen: MeshStandardMaterial;
  evaPlanBoard: MeshStandardMaterial;
  evaGuideBoard: MeshStandardMaterial;
  dispose: () => void;
}

function drawSuitCheckScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 768);
  drawObsidianFrame(
    ctx,
    1024,
    768,
    "CONTROL DE TRAJES xEMU",
    "NW-06 · EVA",
    "4 / 4 LISTOS",
    "#38bdf8",
    ["TRAJES", "PLSS O2", "CASCOS", "SELLOS"],
  );

  const suits: [string, string, string, string][] = [
    ["S01", "xEMU 01 — Estándar", "O2 100% · 98%", "#34d399"],
    ["S02", "xEMU 02 — Comandante", "O2 100% · 100%", "#34d399"],
    ["S03", "xEMU 03 — Ciencia", "O2 96% · 94%", "#38bdf8"],
    ["S04", "xEMU 04 — Ingeniería", "O2 100% · 97%", "#34d399"],
    ["EVVA", "Cascos y visores", "SELLO 101.3 kPa", "#38bdf8"],
  ];
  suits.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 42, 114 + idx * 112, 940, 94, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.66);
}

/** Crew Dragon style dark-glass xEMU Suit Diagnostic Schematic (replaces pale whiteboard!). */
function drawEvaPlanBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "DIAGNÓSTICO INTEGRAL TRAJE xEMU — PRE-EVA",
    "NW-06 · PLSS",
    "SELLO OK",
    "#38bdf8",
    ["ESQUEMA", "O2 / CO2", "TÉRMICO", "RADIO UHF", "SELLO"],
  );

  // Left: Crisp vector wireframe silhouette of NASA xEMU suit with callout leader lines
  const sx = 250;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3.5;
  // Helmet bubble + machined collar ring
  ctx.beginPath();
  ctx.arc(sx, 198, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(sx, 250, 62, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Rigid HUT torso + chest DCM
  ctx.strokeStyle = "#38bdf8";
  ctx.strokeRect(sx - 82, 266, 164, 152);
  ctx.strokeStyle = "#34d399";
  ctx.strokeRect(sx - 44, 294, 88, 62);
  // Articulated arms & legs
  ctx.strokeStyle = "rgba(128, 204, 248, 0.78)";
  ctx.strokeRect(sx - 134, 282, 46, 178);
  ctx.strokeRect(sx + 88, 282, 46, 178);
  ctx.strokeRect(sx - 72, 426, 60, 210);
  ctx.strokeRect(sx + 12, 426, 60, 210);

  // Callout labels with crisp leader lines
  ctx.font = `700 17px ${UI_MONO}`;
  const callouts: [number, number, number, number, string, string][] = [
    [sx + 56, 192, 430, 176, "VISOR EVVA", "#38bdf8"],
    [sx + 48, 322, 430, 316, "MÓDULO DCM", "#34d399"],
    [sx + 82, 390, 430, 408, "PLSS 8.0 h", "#f59e0b"],
    [sx + 74, 560, 430, 560, "BOTAS 0.38g", "#94b8d6"],
  ];
  for (const [x0, y0, x1, y1, txt, col] of callouts) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - 12, y1);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(txt, x1, y1 + 5);
  }

  // Right: Radial O2/Battery gauges + pre-breathe KPI cards
  drawRadialGauge(ctx, 760, 250, 102, 0.99, "100%", "O2 PRIM.", "RESERVA PLSS", "#34d399");
  drawRadialGauge(ctx, 1060, 250, 102, 0.97, "97%", "CARGA", "BATERÍA Li-Ion", "#38bdf8");
  drawKpiTile(ctx, 636, 426, 594, 112, "PRE-RESPIRACIÓN BAROMÉTRICA", "20 min  ·  29.6 kPa", "#38bdf8", 1.0);
  drawKpiTile(ctx, 636, 556, 594, 112, "PRUEBA DE FUGAS Y ANILLO CUELLO", "0.00 kPa/min  ·  OK", "#34d399", 1.0);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

/** Crew Dragon style dark-glass Airlock Pressure Profile & Equipment Board. */
function drawEvaGuideBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "PROTOCOLO ESCLUSA NW-05 Y CARGA DE CASCOS",
    "NW-06 · AIRLOCK",
    "ENLACE NW-12",
    "#34d399",
    ["PRESIÓN", "CASCOS", "CHECKLIST", "RADIO"],
  );

  // Top: Smooth airlock depressurization curve 101.3 -> 0.6 kPa
  const curve = Array.from({ length: 48 }, (_, i) => {
    const t = i / 47;
    if (t < 0.25) return 0.92;
    if (t < 0.55) return 0.92 - ((t - 0.25) / 0.30) * 0.42;
    if (t < 0.72) return 0.50;
    return Math.max(0.06, 0.50 - ((t - 0.72) / 0.28) * 0.44);
  });
  drawVectorGraph(
    ctx,
    46,
    108,
    1188,
    256,
    curve,
    "#34d399",
    "rgba(52, 211, 153, 0.14)",
    "PERFIL DE DESPRESURIZACIÓN ESCLUSA (101.3 kPa -> 0.6 kPa MARTE)",
    "MESETA PRUEBA SELLO 55 kPa",
  );

  // Bottom: Crisp 3-row operational checklist
  const items: [string, string, string, string][] = [
    ["01", "Estante de cascos — lámparas y radio UHF", "4/4 CARGADOS", "#38bdf8"],
    ["02", "Verificación de guantes Phase VI y cierre visor", "VERIFICADO", "#34d399"],
    ["03", "Salida siempre en pareja con enlace NW-12", "CANAL UHF-2", "#f59e0b"],
  ];
  items.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 46, 390 + idx * 102, 1188, 86, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

export function createEvaRoomScreens(): EvaRoomScreens {
  const tracked: Texture[] = [];
  const suitCheckScreen = drawSuitCheckScreen(tracked);
  const evaPlanBoard = drawEvaPlanBoard(tracked);
  const evaGuideBoard = drawEvaGuideBoard(tracked);
  const mats = [suitCheckScreen, evaPlanBoard, evaGuideBoard];

  return {
    suitCheckScreen,
    evaPlanBoard,
    evaGuideBoard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
