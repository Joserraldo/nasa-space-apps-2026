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

export interface SatelliteBayScreens {
  orbitConsole: MeshStandardMaterial;
  deployConsole: MeshStandardMaterial;
  telemetryWall: MeshStandardMaterial;
  missionPlanBoard: MeshStandardMaterial;
  dispose: () => void;
}

function drawOrbitConsole(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "ORBITADOR MARTE-SAT 01 — INSERCIÓN POLAR",
    "NW-18 · GNC",
    "TELEMETRÍA OK",
    "#38bdf8",
    ["ÓRBITA", "PROPULSIÓN", "ANTENA Ka", "ENERGÍA", "PAF"],
  );

  // Left: Crew Dragon style wireframe Mars sphere, polar ellipse & targeting crosshairs
  const cx = 365;
  const cy = 394;

  // Crosshair reticle behind planet
  ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 265, cy);
  ctx.lineTo(cx + 265, cy);
  ctx.moveTo(cx, cy - 235);
  ctx.lineTo(cx, cy + 235);
  ctx.stroke();

  // Outer dashed transfer orbit + inner luminous target polar orbit
  ctx.strokeStyle = "rgba(126, 208, 255, 0.45)";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 242, 182, -0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 188, 138, -0.24, 0, Math.PI * 2);
  ctx.stroke();

  // Shaded Mars sphere with subtle latitude/longitude wireframe rings
  const marsGrad = ctx.createRadialGradient(cx - 28, cy - 28, 12, cx, cy, 92);
  marsGrad.addColorStop(0, "#d87448");
  marsGrad.addColorStop(0.65, "#9c4324");
  marsGrad.addColorStop(1, "#441a0d");
  ctx.fillStyle = marsGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 212, 184, 0.36)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  for (const ry of [-44, 0, 44]) {
    const rw = Math.sqrt(Math.max(1, 92 * 92 - ry * ry));
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry, rw, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Spacecraft marker & vector arrow on orbit
  const sx = cx + 156;
  const sy = cy - 82;
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#eef8ff";
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();

  // Right: Bold Crew Dragon hero KPI tiles
  drawKpiTile(ctx, 696, 108, 536, 108, "PERIAPSIS OBJETIVO", "255.0 km", "#34d399", 0.88);
  drawKpiTile(ctx, 696, 232, 536, 108, "APOAPSIS POLAR", "320.4 km", "#38bdf8", 0.92);
  drawKpiTile(ctx, 696, 356, 258, 108, "INCLINACIÓN", "92.6°", "#e8f6ff");
  drawKpiTile(ctx, 974, 356, 258, 108, "ENLACE Ka", "32 GHz", "#38bdf8");
  drawKpiTile(ctx, 696, 480, 536, 114, "BUS ENERGÍA SOLAR (PLEGADO)", "2.14 kW  ·  BAT 98%", "#f59e0b", 0.98);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.66);
}

function drawDeployConsole(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "SECUENCIA DE DESPLIEGUE — BAHÍA VACÍO",
    "NW-18 · PAYLOAD",
    "ARMADO",
    "#f59e0b",
    ["SECUENCIA", "VACÍO", "BRAZOS", "ANILLO PAF", "ABORTAR"],
  );

  // Left radial vacuum & separation gauges
  drawRadialGauge(ctx, 215, 250, 104, 0.04, "0.00", "kPa VACÍO", "PRESIÓN BAHÍA", "#34d399");
  drawRadialGauge(ctx, 215, 526, 104, 0.94, "94%", "LISTO", "SECUENCIA PAF", "#f59e0b");

  // Right crisp sequence checklist rows
  const steps: [string, string, string, string][] = [
    ["01", "Sellado galería de observación", "101.3 kPa OK", "#34d399"],
    ["02", "Despresurización cámara de carga", "0.00 kPa OK", "#34d399"],
    ["03", "Brazos robóticos de sujeción", "ACOPLADOS", "#38bdf8"],
    ["04", "Anillo pirotécnico PAF de separación", "ARMADO", "#f59e0b"],
    ["05", "Apertura compuerta orbital norte", "EN ESPERA", "#94b4d0"],
  ];
  steps.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 412, 114 + idx * 110, 824, 92, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.66);
}

function drawTelemetryWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1536, 896);
  drawObsidianFrame(
    ctx,
    1536,
    896,
    "RED DE RELÉ ORBITAL MARTE — COBERTURA JEZERO",
    "NW-18 · DSN",
    "BANDA Ka ACTIVA",
    "#38bdf8",
    ["COBERTURA", "ESPECTRO", "ÓRBITAS", "RELÉ UHF", "TIERRA"],
  );

  const samples = Array.from({ length: 72 }, (_, i) => {
    const t = i / 71;
    return 0.45 + Math.sin(t * Math.PI * 3.5) * 0.32 + Math.cos(t * Math.PI * 7.5) * 0.11;
  });
  drawVectorGraph(
    ctx,
    46,
    108,
    1444,
    360,
    samples,
    "#38bdf8",
    "rgba(56, 189, 248, 0.14)",
    "GANANCIA DE ENLACE UHF SUPERFICIE + BANDA X TIERRA (dBm)",
    "PICO -84 dBm · JEZERO",
  );

  drawRadialGauge(ctx, 260, 646, 112, 0.88, "14.2", "min / órb", "VENTANA DE PASO", "#34d399");
  drawRadialGauge(ctx, 640, 646, 112, 0.96, "0.30", "m / px", "ÓPTICA HiRISE", "#38bdf8");
  drawRadialGauge(ctx, 1020, 646, 112, 0.72, "12:31", "min:seg", "RETARDO TIERRA", "#f59e0b");
  drawKpiTile(ctx, 1210, 520, 280, 116, "TASA Ka-BAND", "64 Mbps", "#38bdf8", 0.86);
  drawKpiTile(ctx, 1210, 654, 280, 116, "SATÉLITES RELÉ", "3 ACTIVOS", "#34d399", 1.0);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

function drawMissionPlanBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "ESQUEMA ESTRUCTURAL — ORBITADOR CLASE PSYCHE / MRO",
    "NW-18 · ATLO",
    "INSPECCIÓN OK",
    "#38bdf8",
    ["CAD BUS", "MLI TÉRMICO", "TRÍPODE HGA", "MASAS", "PAF"],
  );

  // Left technical wireframe blueprint of spacecraft bus + parabolic tripod dish
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 3;
  // Bus octagon elevation
  ctx.strokeRect(190, 270, 260, 240);
  ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
  ctx.strokeRect(212, 292, 216, 196);
  // Folded solar wing trusses
  ctx.strokeStyle = "#38bdf8";
  ctx.strokeRect(108, 250, 64, 280);
  ctx.strokeRect(468, 250, 64, 280);
  // Angled carbon tripod & parabolic dish
  ctx.beginPath();
  ctx.moveTo(320, 270);
  ctx.lineTo(255, 165);
  ctx.moveTo(320, 270);
  ctx.lineTo(385, 165);
  ctx.arc(320, 195, 112, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Blueprint callouts
  ctx.fillStyle = "#94b8d6";
  ctx.font = `700 18px ${UI_MONO}`;
  ctx.fillText("HGA 2.0 m PARABÓLICA", 435, 148);
  ctx.fillText("BUS CARBONO + MLI KAPTON", 160, 562);

  // Right spec cards
  drawKpiTile(ctx, 648, 116, 584, 118, "MASA SECA / CARGA ÚTIL", "1,480 kg  ·  ÓPTICA + RADAR", "#38bdf8", 0.78);
  drawKpiTile(ctx, 648, 252, 584, 118, "PROTECCIÓN TÉRMICA MLI", "KAPTON + ALUMINIO NOMINAL", "#f59e0b", 0.96);
  drawKpiTile(ctx, 648, 388, 584, 118, "PROPULSIÓN HALL / RCS", "XENÓN 420 kg  ·  4 QUADS", "#34d399", 0.92);
  drawKpiTile(ctx, 648, 524, 584, 118, "INTERFAZ GRÚA Y BRAZOS", "LIBRE DE COLISIÓN  ·  ESD OK", "#34d399", 1.0);

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

export function createSatelliteBayScreens(): SatelliteBayScreens {
  const tracked: Texture[] = [];
  const orbitConsole = drawOrbitConsole(tracked);
  const deployConsole = drawDeployConsole(tracked);
  const telemetryWall = drawTelemetryWall(tracked);
  const missionPlanBoard = drawMissionPlanBoard(tracked);
  const mats = [orbitConsole, deployConsole, telemetryWall, missionPlanBoard];

  return {
    orbitConsole,
    deployConsole,
    telemetryWall,
    missionPlanBoard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
