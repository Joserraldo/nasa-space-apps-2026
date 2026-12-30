import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import {
  drawKpiTile,
  drawObsidianFrame,
  drawRadialGauge,
  drawStatusRow,
  drawVectorGraph,
} from "../screen-ui-kit";

export interface ColonyShelterScreens {
  solarAlertBoard: MeshStandardMaterial;
  shelterCommsScreen: MeshStandardMaterial;
  dosimeterWallBoard: MeshStandardMaterial;
  waterShieldPlacard: MeshStandardMaterial;
  dispose: () => void;
}

function drawSolarAlertBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1536, 896);
  drawObsidianFrame(
    ctx,
    1536,
    896,
    "ALERTA TORMENTA SOLAR SPE — BÚNKER COLONIA JEZERO",
    "NW-14 · NOAA S3",
    "REFUGIO SELLADO",
    "#f59e0b",
    ["FLUJO SPE", "BLINDAJE H2O", "DOSIMETRÍA", "RESERVAS", "ESCLUSA"],
  );

  // Left: High-contrast solar proton flux vector curve
  const samples = Array.from({ length: 68 }, (_, i) => {
    const t = i / 67;
    return Math.min(0.96, 0.08 + Math.exp(-Math.pow((t - 0.56) * 4.0, 2)) * 0.78 + Math.sin(t * 18) * 0.025);
  });
  drawVectorGraph(
    ctx,
    46,
    108,
    900,
    420,
    samples,
    "#f59e0b",
    "rgba(245, 158, 11, 0.16)",
    "FLUJO DE PROTONES >10 MeV (PARTÍCULAS / cm²·s·sr)",
    "PICO 38.4 mSv/h EXT",
  );

  // Right: Shielding attenuation radial gauge + hero dose KPIs
  drawRadialGauge(ctx, 1228, 246, 114, 0.994, "99.4%", "ATENUACIÓN", "MURO H2O + REGOLITO", "#34d399");
  drawKpiTile(ctx, 982, 412, 506, 116, "DOSIS INTERIOR SEGURA", "0.24 mSv/h", "#34d399", 0.08);

  // Bottom reserve gauges & tiles
  drawKpiTile(ctx, 46, 558, 464, 124, "OXÍGENO DE RESERVA", "72 h  ·  94%", "#34d399", 0.94);
  drawKpiTile(ctx, 536, 558, 464, 124, "BLINDAJE H2O ACTIVO", "4,800 L  ·  98%", "#38bdf8", 0.98);
  drawKpiTile(ctx, 1026, 558, 462, 124, "BATERÍA BÚNKER", "96%  ·  101.3 kPa", "#f59e0b", 0.96);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

function drawShelterCommsScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "RED DE COMUNICACIÓN INTERNA — BÚNKER JEZERO",
    "NW-14 · COMMS",
    "FIBRA ÓPTICA OK",
    "#38bdf8",
    ["NODOS", "ENLACE DSN", "ENERGÍA", "ALERTA", "BITÁCORA"],
  );

  drawRadialGauge(ctx, 210, 260, 104, 0.96, "96%", "ENLACE", "RED LOCAL COLONIA", "#34d399");
  drawRadialGauge(ctx, 210, 526, 104, 0.36, "04:18", "h:min", "FIN TORMENTA EST.", "#f59e0b");

  const rows: [string, string, string, string][] = [
    ["N12", "Centro de Mando NW-12", "FIBRA OK", "#34d399"],
    ["N02", "Invernadero Hidropónico NW-02", "AUTÓNOMO", "#34d399"],
    ["N09", "Red de Energía y Escudos NW-09", "RESERVA 94%", "#38bdf8"],
    ["DSN", "Enlace Tierra Deep Space Net", "RUIDO SOLAR", "#f59e0b"],
    ["EVA", "Esclusas exteriores colonia", "SELLADAS", "#34d399"],
  ];
  rows.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 412, 114 + idx * 110, 824, 92, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.66);
}

function drawDosimeterWallBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "MONITOR AMBIENTAL Y DOSIMETRÍA — HERA COLONIA",
    "NW-14 · ECLSS",
    "NOMINAL",
    "#34d399",
    ["ATMOSFERA", "DOSIS", "AGUA WRS", "CO2 CDRA", "TRIPULACIÓN"],
  );

  drawRadialGauge(ctx, 240, 275, 110, 0.94, "20.9%", "O2 PARCIAL", "OXÍGENO CABINA", "#34d399");
  drawRadialGauge(ctx, 640, 275, 110, 0.98, "101.3", "kPa", "PRESIÓN SELLADA", "#38bdf8");
  drawRadialGauge(ctx, 1040, 275, 110, 0.12, "0.24", "mSv/h", "DOSIS INTERIOR", "#34d399");

  drawKpiTile(ctx, 56, 480, 368, 132, "NIVEL CO2 CDRA", "0.28%", "#34d399", 0.28);
  drawKpiTile(ctx, 456, 480, 368, 132, "TEMPERATURA", "21.2 °C", "#38bdf8", 0.68);
  drawKpiTile(ctx, 856, 480, 368, 132, "TRIPULACIÓN SEGURA", "6 / 6 OK", "#f59e0b", 1.0);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

function drawWaterShieldPlacard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 160);
  ctx.fillStyle = "#101822";
  ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 632, 152);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(16, 22, 12, 116);
  ctx.fillStyle = "#f0f7ff";
  ctx.font = "800 32px 'Consolas', monospace";
  ctx.fillText("MURO H2O BLINDAJE", 44, 68);
  ctx.fillStyle = "#8cb4d0";
  ctx.font = "700 20px 'Consolas', monospace";
  ctx.fillText("CELDAS HDPE  ·  2,400 L  ·  LLENO", 44, 116);
  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.56);
}

export function createColonyShelterScreens(): ColonyShelterScreens {
  const tracked: Texture[] = [];
  const solarAlertBoard = drawSolarAlertBoard(tracked);
  const shelterCommsScreen = drawShelterCommsScreen(tracked);
  const dosimeterWallBoard = drawDosimeterWallBoard(tracked);
  const waterShieldPlacard = drawWaterShieldPlacard(tracked);
  const mats = [solarAlertBoard, shelterCommsScreen, dosimeterWallBoard, waterShieldPlacard];

  return {
    solarAlertBoard,
    shelterCommsScreen,
    dosimeterWallBoard,
    waterShieldPlacard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
