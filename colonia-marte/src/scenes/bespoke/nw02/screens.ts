import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import {
  drawKpiTile,
  drawObsidianFrame,
  drawRadialGauge,
  drawVectorGraph,
  UI_MONO,
} from "../screen-ui-kit";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface GreenhouseScreens {
  greenhouseTelemetryBoard: MeshStandardMaterial;
  botanyLabScreen: MeshStandardMaterial;
  cropGuideBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

function drawGreenhouseTelemetryBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "BIODOMO HIDROPÓNICO EDEN-JEZERO — CICLO H2O Y PAR",
    "NW-02 · BIO",
    "24 / 24 ACTIVAS",
    "#34d399",
    ["CLIMA", "RIEGO H2O", "ESPECTRO LED", "NUTRIENTES", "COSECHA"],
  );

  // Top row: 3 high-contrast radial gauges
  drawRadialGauge(ctx, 230, 260, 108, 0.978, "97.8%", "CERRADO", "RECUPERACIÓN H2O", "#38bdf8");
  drawRadialGauge(ctx, 640, 260, 108, 0.68, "68%", "ÓPTIMA", "HUMEDAD RELATIVA", "#34d399");
  drawRadialGauge(ctx, 1050, 260, 108, 0.86, "+4.6", "kg / sol", "PRODUCCIÓN O2", "#34d399");

  // Bottom left: Horticultural LED PAR spectrum bars (450nm Blue + 660nm Red + 730nm Far-Red)
  ctx.fillStyle = "rgba(10, 20, 32, 0.82)";
  ctx.fillRect(46, 444, 620, 232);
  ctx.strokeStyle = "rgba(116, 182, 232, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 444, 620, 232);
  ctx.fillStyle = "#90b2ce";
  ctx.font = `700 17px ${UI_MONO}`;
  ctx.fillText("ESPECTRO LED PAR ACTIVO   380 umol/m²·s", 66, 476);

  const spectrum: [string, number, string][] = [
    ["450", 0.78, "#38bdf8"],
    ["500", 0.28, "#34d399"],
    ["550", 0.36, "#4ade80"],
    ["600", 0.44, "#fbbf24"],
    ["660", 0.96, "#f43f5e"],
    ["700", 0.62, "#e879f9"],
    ["730", 0.34, "#a855f7"],
  ];
  spectrum.forEach(([nm, hFrac, col], idx) => {
    const bx = 76 + idx * 80;
    const bh = Math.round(hFrac * 138);
    ctx.fillStyle = col;
    ctx.fillRect(bx, 636 - bh, 48, bh);
    ctx.fillStyle = "#8caac6";
    ctx.font = `700 14px ${UI_MONO}`;
    ctx.fillText(nm, bx + 8, 660);
  });

  // Bottom right: Nutrient KPI tiles
  drawKpiTile(ctx, 696, 444, 536, 108, "SOLUCIÓN NUTRITIVA", "pH 6.1  ·  EC 1.8", "#38bdf8", 0.82);
  drawKpiTile(ctx, 696, 568, 536, 108, "CO2 ENRIQUECIDO", "840 ppm  ·  ESTABLE", "#34d399", 0.84);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

function drawBotanyLabScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "ANÁLISIS BOTÁNICO — BIOMASA Y CLOROFILA",
    "NW-02 · LAB",
    "BANDEJA ACTIVA",
    "#34d399",
    ["BIOMASA", "SPAD", "CO2", "MUESTRAS"],
  );

  const samples = Array.from({ length: 48 }, (_, i) => {
    const t = i / 47;
    return 0.12 + Math.pow(t, 1.32) * 0.78;
  });
  drawVectorGraph(
    ctx,
    46,
    108,
    1188,
    368,
    samples,
    "#34d399",
    "rgba(52, 211, 153, 0.14)",
    "CURVA DE CRECIMIENTO BIOMASA FRESCA (SOL 01 -> SOL 48)",
    "44.2 SPAD ÓPTIMO",
  );

  drawKpiTile(ctx, 46, 510, 376, 144, "CLOROFILA SPAD", "44.2", "#34d399", 0.88);
  drawKpiTile(ctx, 452, 510, 376, 144, "CO2 INVERNADERO", "840 ppm", "#38bdf8", 0.84);
  drawKpiTile(ctx, 858, 510, 376, 144, "PRÓXIMA COSECHA", "SOL 054", "#f59e0b", 0.90);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.66);
}

/** Dark-glass 4-Tower Hydroponic Crop Matrix Board (replaces pale gray text whiteboard). */
function drawCropGuideBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "MATRIZ DE CULTIVOS — 4 TORRES EDEN-JEZERO",
    "NW-02 · MAPA",
    "6 ESPECIES",
    "#34d399",
    ["TORRE A", "TORRE B", "TORRE C", "TORRE D", "ISLAS"],
  );

  const towers: Array<[string, string, [string, string][]]> = [
    ["TORRE A · OESTE", "#34d399", [["N3", "TRIGO / PIMIENTO"], ["N2", "TOMATE / ZINNIA"], ["N1", "LECHUGA / ACELGA"]]],
    ["TORRE B · ESTE", "#38bdf8", [["N3", "TOMATE / TRIGO"], ["N2", "PIMIENTO / ZINNIA"], ["N1", "ACELGA / LECHUGA"]]],
    ["TORRE C · SUR-O", "#f59e0b", [["N3", "ZINNIA / TRIGO"], ["N2", "ACELGA / BROTE"], ["N1", "ACELGA / TOMATE"]]],
    ["TORRE D · SUR-E", "#e879f9", [["N3", "ZINNIA / TOMATE"], ["N2", "LECHUGA / BROTE"], ["N1", "PIMIENTO / ACELGA"]]],
  ];

  towers.forEach(([title, col, tiers], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const x = 48 + colIdx * 604;
    const y = 108 + rowIdx * 292;
    ctx.fillStyle = "rgba(14, 26, 40, 0.86)";
    ctx.fillRect(x, y, 578, 266);
    ctx.strokeStyle = "rgba(116, 182, 232, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 578, 266);
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 578, 8);

    ctx.fillStyle = "#eef6ff";
    ctx.font = `800 22px ${UI_MONO}`;
    ctx.fillText(title, x + 22, y + 46);

    tiers.forEach(([lvl, crop], ti) => {
      const ty = y + 72 + ti * 60;
      ctx.fillStyle = "rgba(8, 18, 28, 0.90)";
      ctx.fillRect(x + 20, ty, 538, 48);
      ctx.fillStyle = col;
      ctx.font = `800 19px ${UI_MONO}`;
      ctx.fillText(lvl, x + 36, ty + 31);
      ctx.fillStyle = "#dceefb";
      ctx.font = `700 20px ${UI_MONO}`;
      ctx.fillText(crop, x + 98, ty + 31);
    });
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

export function createGreenhouseScreens(): GreenhouseScreens {
  const tracked: Texture[] = [];
  const greenhouseTelemetryBoard = drawGreenhouseTelemetryBoard(tracked);
  const botanyLabScreen = drawBotanyLabScreen(tracked);
  const cropGuideBoard = drawCropGuideBoard(tracked);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [greenhouseTelemetryBoard, botanyLabScreen, cropGuideBoard, marsVistaMat];

  return {
    greenhouseTelemetryBoard,
    botanyLabScreen,
    cropGuideBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
