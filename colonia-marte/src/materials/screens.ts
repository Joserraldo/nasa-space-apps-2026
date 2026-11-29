import { CanvasTexture, LinearFilter, SRGBColorSpace, type BufferGeometry } from "three";
import { paletteHex } from "./palette";
import { materials } from "./shared";
import { drawIrisFace, irisExpressions } from "./iris-faces";
import { drawMealHud, mealScreenTypes, type MealScreenType } from "./meal-screens";
import { decalTypes, drawDecalSticker, type DecalType } from "./decal-stickers";
import { drawMarsViewport } from "./mars-viewport";
import { drawMarsPolarViewport, drawMarsSurfaceViewport } from "./mars-surface-viewport";
import { drawWallBoard, wallBoardKeys, type WallBoardKey } from "./wall-boards";
import {
  ART,
  drawAmberBeaconDot,
  drawMonitorBars,
  drawMonitorGlobe,
  drawMonitorGraph,
  drawMonitorRadar,
  drawMonitorShell,
} from "./colony-svg-art";

export { decalTypes, mealScreenTypes, wallBoardKeys, type DecalType, type MealScreenType, type WallBoardKey };

export const screenTypes = [
  "dispenser", "terminal", "colony-map", "energy", "communications", "greenhouse", "solar-alert", "menu",
] as const;
export type ScreenType = typeof screenTypes[number];
export const extraScreenKeys = [
  "polar-zones",
  "lab-analysis",
  "microscope-scan",
  "landing-pad",
  "vitals-monitor",
  "desert-sunset",
  "satellite-telemetry",
  "mars-viewport",
  "mars-surface",
  "mars-polar",
] as const;
export type ExtraScreenKey = typeof extraScreenKeys[number];
export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 192;
export const SCREEN_COLS = 6;
export const SCREEN_ROWS = 10;
const ATLAS_SCALE = 2;
const MEAL_CELL_OFFSET = screenTypes.length + irisExpressions.length;
const DECAL_CELL_OFFSET = MEAL_CELL_OFFSET + mealScreenTypes.length;
const EXTRA_CELL_OFFSET = DECAL_CELL_OFFSET + decalTypes.length;
const BOARD_CELL_OFFSET = EXTRA_CELL_OFFSET + extraScreenKeys.length;
let cached: ReturnType<typeof buildScreens> | undefined;

function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawContents(context: CanvasRenderingContext2D, type: ScreenType) {
  if (type === "dispenser") {
    const cyan = paletteHex("cyan");
    const amber = paletteHex("warning");
    const green = paletteHex("leaf");
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "GALLEY // DISPENSER");
    context.lineWidth = 3;
    context.strokeStyle = ART.iceLine;
    context.fillStyle = ART.iceLine;
    context.font = "bold 12px monospace";
    circle(context, 72, 92, 24, amber);
    context.fillStyle = green;
    context.fillRect(46, 91, 52, 7);
    context.fillStyle = paletteHex("oxide");
    context.fillRect(48, 100, 48, 7);
    circle(context, 164, 95, 25, cyan);
    circle(context, 164, 87, 22, amber);
    context.fillStyle = ART.iceLine;
    context.fillRect(237, 78, 30, 38);
    context.strokeRect(267, 82, 13, 20);
    context.fillText("MEAL 01   SOUP   DRINK", 44, 152);
    return;
  }

  // Pattern 3 (colony-monitor-screens.png bottom-left): 3D Wireframe Mars Globe + Jezero Beacon
  if (type === "colony-map") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "JEZERO // ARES-IV");
    drawMonitorGlobe(context, 160, 98, 75, [0.46, -0.18]);
    return;
  }

  // Pattern 1 (colony-monitor-screens.png top-left): Telemetry Power Graph + Amber Peak Dot
  if (type === "energy") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "SOLAR // 42 kW");
    drawMonitorGraph(
      context,
      18,
      28,
      284,
      144,
      [
        0.18, 0.28, 0.34, 0.29, 0.39, 0.48, 0.44, 0.56, 0.50, 0.68,
        0.58, 0.50, 0.38, 0.31, 0.42, 0.36, 0.46, 0.50, 0.45, 0.54,
        0.41, 0.50, 0.61, 0.56, 0.74, 0.78, 0.72, 0.75, 0.87,
      ],
      10,
      5,
    );
    return;
  }

  // Pattern 2 (colony-monitor-screens.png top-right): Concentric Dotted Radar Sweep + Amber Contact
  if (type === "communications") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "DSN // X-BAND");
    drawMonitorRadar(context, 160, 98, 76, -0.78, [[0.24, -0.34]]);
    return;
  }

  // Hydroponic Bio-Dome Telemetry: Clean Growth Graph + 3 Segmented Status Bars
  if (type === "greenhouse") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "BIO-DOME // HYDRO");
    drawMonitorGraph(
      context,
      18,
      30,
      160,
      140,
      [0.24, 0.30, 0.38, 0.42, 0.52, 0.56, 0.64, 0.61, 0.72, 0.76, 0.82, 0.86],
      6,
      4,
    );
    drawMonitorBars(
      context,
      192,
      34,
      112,
      134,
      [0.92, 0.75, 0.64],
      7,
      ["H2O LOOP", "PAR LED", "O2 YIELD"],
    );
    return;
  }

  // Solar Particle Event Monitor: Dotted Flux Radar + Surge Curve + Shield Bar
  if (type === "solar-alert") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "SPE // SOLAR FLUX");
    drawMonitorRadar(context, 94, 102, 65, -0.52, [[0.32, -0.22], [-0.46, 0.28], [0.18, 0.42]]);
    drawMonitorGraph(
      context,
      174,
      32,
      128,
      86,
      [0.16, 0.22, 0.20, 0.30, 0.42, 0.58, 0.74, 0.88, 0.92],
      5,
      3,
    );
    drawMonitorBars(context, 174, 128, 128, 42, [0.88], 7, ["SHIELD BUS"]);
    return;
  }

  // Pattern 4 (colony-monitor-screens.png bottom-right): 3 Segmented Ice-Blue Bars + Amber Dots
  if (type === "terminal") {
    drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT);
    drawMonitorBars(context, 22, 26, 276, 140, [0.73, 0.36, 0.91], 11);
    return;
  }

  // "menu": Clean Galley Ration Allocation Bars
  drawMonitorShell(context, SCREEN_WIDTH, SCREEN_HEIGHT, "GALLEY // RATIONS");
  drawMonitorBars(
    context,
    22,
    30,
    276,
    142,
    [0.82, 0.64, 0.91],
    11,
    ["01 HYDRO SOUP", "02 PROTEIN BOWL", "03 ELECTROLYTE"],
  );
}

function buildScreens() {
  const cellW = SCREEN_WIDTH * ATLAS_SCALE;
  const cellH = SCREEN_HEIGHT * ATLAS_SCALE;
  const canvases = new Map<ScreenType, HTMLCanvasElement>();
  const sheet = document.createElement("canvas");
  sheet.width = cellW * SCREEN_COLS;
  sheet.height = cellH * SCREEN_ROWS;
  const sheetContext = sheet.getContext("2d")!;
  const drawCell = (canvas: HTMLCanvasElement, cell: number) => {
    sheetContext.drawImage(canvas, (cell % SCREEN_COLS) * cellW, Math.floor(cell / SCREEN_COLS) * cellH);
  };
  screenTypes.forEach((type, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const context = canvas.getContext("2d")!;
    context.save();
    context.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawContents(context, type);
    context.restore();
    canvases.set(type, canvas);
    drawCell(canvas, index);
  });
  irisExpressions.forEach((expression, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawIrisFace(ctx, expression);
    ctx.restore();
    drawCell(canvas, screenTypes.length + index);
  });
  mealScreenTypes.forEach((meal, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawMealHud(ctx, meal, SCREEN_WIDTH, SCREEN_HEIGHT);
    ctx.restore();
    drawCell(canvas, MEAL_CELL_OFFSET + index);
  });
  decalTypes.forEach((decal, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawDecalSticker(ctx, decal, SCREEN_WIDTH, SCREEN_HEIGHT);
    ctx.restore();
    drawCell(canvas, DECAL_CELL_OFFSET + index);
  });
  extraScreenKeys.forEach((key, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawExtraHud(ctx, key);
    ctx.restore();
    drawCell(canvas, EXTRA_CELL_OFFSET + index);
  });
  wallBoardKeys.forEach((key, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
    drawWallBoard(ctx, key, SCREEN_WIDTH, SCREEN_HEIGHT);
    ctx.restore();
    drawCell(canvas, BOARD_CELL_OFFSET + index);
  });
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 8;
  materials.M_screen.map = texture;
  materials.M_screen.needsUpdate = true;
  return { canvases, sheet, texture };
}

/** Shared packed canvas texture for all station UI, Iris expressions, and food dispenser screens. */
export function getScreens() {
  return cached ??= buildScreens();
}

export function screenGeometry(source: BufferGeometry, type: ScreenType): BufferGeometry {
  const index = screenTypes.indexOf(type);
  if (index < 0) throw new Error(`Unknown screen type: ${type}`);
  return screenCellGeometry(source, index);
}

export function mealScreenGeometry(source: BufferGeometry, meal: MealScreenType): BufferGeometry {
  const index = mealScreenTypes.indexOf(meal);
  if (index < 0) throw new Error(`Unknown meal screen: ${meal}`);
  return screenCellGeometry(source, MEAL_CELL_OFFSET + index);
}

export function decalScreenGeometry(source: BufferGeometry, decal: DecalType): BufferGeometry {
  const index = decalTypes.indexOf(decal);
  if (index < 0) throw new Error(`Unknown decal sticker: ${decal}`);
  return screenCellGeometry(source, DECAL_CELL_OFFSET + index);
}

export function extraScreenGeometry(source: BufferGeometry, key: ExtraScreenKey): BufferGeometry {
  const index = extraScreenKeys.indexOf(key);
  if (index < 0) throw new Error(`Unknown extra HUD screen: ${key}`);
  return screenCellGeometry(source, EXTRA_CELL_OFFSET + index);
}

export function wallBoardGeometry(source: BufferGeometry, key: WallBoardKey): BufferGeometry {
  const index = wallBoardKeys.indexOf(key);
  if (index < 0) throw new Error(`Unknown wall board key: ${key}`);
  return screenCellGeometry(source, BOARD_CELL_OFFSET + index);
}

function drawExtraHud(ctx: CanvasRenderingContext2D, key: ExtraScreenKey): void {
  if (key === "mars-viewport") {
    drawMarsViewport(ctx);
    return;
  }
  if (key === "mars-surface") {
    drawMarsSurfaceViewport(ctx);
    return;
  }
  if (key === "mars-polar") {
    drawMarsPolarViewport(ctx);
    return;
  }

  if (key === "desert-sunset") {
    // Rich geometric Martian canyon sunset gallery painting (warm focal art in AP)
    const sky = ctx.createLinearGradient(0, 8, 0, 128);
    sky.addColorStop(0, "#E07B4B");
    sky.addColorStop(0.32, "#F2A865");
    sky.addColorStop(0.68, "#F8D59C");
    sky.addColorStop(1, "#F4E5C8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    const halo = ctx.createRadialGradient(168, 72, 10, 168, 72, 74);
    halo.addColorStop(0, "#FFFDF2");
    halo.addColorStop(0.38, "rgba(255, 236, 186, 0.85)");
    halo.addColorStop(0.72, "rgba(246, 182, 118, 0.32)");
    halo.addColorStop(1, "rgba(224, 123, 75, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(70, 8, 196, 146);
    circle(ctx, 168, 72, 26, "#FFF8E4");

    ctx.fillStyle = "#D48866";
    ctx.beginPath();
    ctx.moveTo(8, 118); ctx.lineTo(52, 92); ctx.lineTo(106, 108); ctx.lineTo(164, 98);
    ctx.lineTo(228, 88); ctx.lineTo(278, 104); ctx.lineTo(312, 94); ctx.lineTo(312, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#B85437";
    ctx.beginPath();
    ctx.moveTo(8, 134); ctx.lineTo(44, 78); ctx.lineTo(74, 86); ctx.lineTo(96, 126);
    ctx.lineTo(150, 118); ctx.lineTo(212, 104); ctx.lineTo(256, 74); ctx.lineTo(294, 82);
    ctx.lineTo(312, 128); ctx.lineTo(312, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#7D3228";
    ctx.beginPath();
    ctx.moveTo(44, 78); ctx.lineTo(74, 86); ctx.lineTo(82, 142); ctx.lineTo(34, 148);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(256, 74); ctx.lineTo(294, 82); ctx.lineTo(312, 148); ctx.lineTo(234, 140);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#485266";
    ctx.beginPath();
    ctx.moveTo(8, 150); ctx.lineTo(98, 132); ctx.lineTo(166, 142); ctx.lineTo(242, 128);
    ctx.lineTo(312, 146); ctx.lineTo(312, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#E89B5E";
    ctx.beginPath();
    ctx.moveTo(156, 132); ctx.lineTo(174, 132); ctx.lineTo(222, 184); ctx.lineTo(116, 184);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#323A4C";
    ctx.beginPath();
    ctx.moveTo(8, 162); ctx.lineTo(86, 152); ctx.lineTo(132, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(312, 160); ctx.lineTo(232, 152); ctx.lineTo(198, 184); ctx.lineTo(312, 184);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "#E2EBF2"; ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);
    return;
  }

  // NW-19 Polar Research Wall HUD: Wireframe Mars Polar Cap + SHARAD Return + Core Bars
  if (key === "polar-zones") {
    drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "SHARAD // POLAR ICE");
    drawMonitorGlobe(ctx, 94, 102, 66, [0.06, -0.72]);
    // Polar ice cap highlight ring at north pole
    ctx.strokeStyle = "rgba(203, 235, 255, 0.85)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(94, 52, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawMonitorGraph(
      ctx,
      174,
      30,
      128,
      74,
      [0.24, 0.34, 0.62, 0.44, 0.78, 0.64, 0.52, 0.84, 0.70, 0.88],
      5,
      3,
    );
    drawMonitorBars(ctx, 174, 114, 128, 58, [0.91, 0.72], 7, ["ICE CORE", "THERMAL"]);
    return;
  }

  // NW-10 Science Lab Spectrometer: Raman Spectral Peaks + Elemental Composition Bars
  if (key === "lab-analysis") {
    drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "RAMAN // GEO-ASSAY");
    drawMonitorGraph(
      ctx,
      18,
      30,
      174,
      140,
      [
        0.14, 0.16, 0.20, 0.34, 0.76, 0.88, 0.48, 0.22, 0.18, 0.26,
        0.58, 0.74, 0.40, 0.20, 0.30, 0.54, 0.36, 0.22, 0.28,
      ],
      8,
      5,
      5,
    );
    drawMonitorBars(ctx, 202, 34, 100, 136, [0.92, 0.62, 0.44], 7, ["H2O", "Fe2O3", "SiO2"]);
    return;
  }

  // NW-10 Optical Microscopy Wall HUD: Dotted Optical Reticle + Hexagonal Lattice + Purity Bars
  if (key === "microscope-scan") {
    drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "OPT-SEM // 400X");
    drawMonitorRadar(ctx, 100, 102, 66, -0.95, [[-0.26, -0.20], [0.32, 0.16]]);
    // Delicate hexagonal ice-crystal lattice wireframe centered in ocular
    ctx.save();
    ctx.strokeStyle = ART.iceLine;
    ctx.lineWidth = 1.25;
    for (const r of [24, 13]) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = 100 + Math.cos(a) * r;
        const py = 102 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
    drawMonitorBars(ctx, 182, 34, 120, 136, [0.94, 0.78, 0.54], 7, ["HEX-Ih", "PURITY", "OXIDE"]);
    return;
  }

  // NW-04 Hangar Pad MI-07 Approach Radar: Concentric Dotted Radar + Pad Interlock Bars
  if (key === "landing-pad") {
    drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "PAD MI-07 // APPROACH");
    drawMonitorRadar(ctx, 100, 102, 66, -0.68, [[0.30, -0.34], [0.0, 0.0]]);
    drawMonitorBars(ctx, 182, 34, 120, 136, [1.0, 0.86, 0.72], 7, ["BEACONS", "LOX/CH4", "GLIDE"]);
    return;
  }

  // NW-07 Infirmary Biotelemetry: Crisp Lead-II ECG Curve + Vital Status Bars
  if (key === "vitals-monitor") {
    drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "MED-BIO // VITALS");
    drawMonitorGraph(
      ctx,
      18,
      30,
      174,
      140,
      [
        0.38, 0.39, 0.45, 0.38, 0.31, 0.86, 0.24, 0.38, 0.48, 0.40,
        0.38, 0.39, 0.45, 0.38, 0.31, 0.88, 0.24, 0.38, 0.48, 0.40,
        0.38, 0.44, 0.38, 0.84,
      ],
      8,
      5,
      15,
    );
    drawMonitorBars(ctx, 202, 34, 100, 136, [0.74, 0.96, 0.84], 7, ["72 BPM", "99% SpO2", "36.8 C"]);
    return;
  }

  // NW-18 Orbital Deployment Bay: Wireframe Mars Globe + Polar Orbit Ring + Bay Status Bars
  drawMonitorShell(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, "MV-09 // ORBIT DEPLOY");
  drawMonitorGlobe(ctx, 96, 102, 58, [0.42, -0.22]);
  ctx.save();
  ctx.strokeStyle = ART.iceLine;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.ellipse(96, 102, 74, 24, -0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  drawAmberBeaconDot(ctx, 96 + 64, 102 - 26, 3.6);
  ctx.restore();
  drawMonitorBars(ctx, 182, 34, 120, 136, [0.92, 0.78, 0.58], 7, ["ORBIT 400", "BUS PWR", "HATCH"]);
}

export function screenCellGeometry(source: BufferGeometry, index: number): BufferGeometry {
  if (!Number.isInteger(index) || index < 0 || index >= SCREEN_COLS * SCREEN_ROWS) {
    throw new Error("Invalid screen atlas cell");
  }
  const geometry = source.clone();
  const uv = geometry.getAttribute("uv");
  if (!uv) throw new Error("Screen geometry requires UV coordinates");
  const insetU = 0.5 / (SCREEN_WIDTH * ATLAS_SCALE * SCREEN_COLS);
  const insetV = 0.5 / (SCREEN_HEIGHT * ATLAS_SCALE * SCREEN_ROWS);
  const colSpan = 1 / SCREEN_COLS;
  const rowSpan = 1 / SCREEN_ROWS;
  for (let vertex = 0; vertex < uv.count; vertex++) {
    uv.setXY(vertex,
      (index % SCREEN_COLS) * colSpan + insetU + uv.getX(vertex) * (colSpan - 2 * insetU),
      1 - (Math.floor(index / SCREEN_COLS) + 1) * rowSpan + insetV +
        uv.getY(vertex) * (rowSpan - 2 * insetV),
    );
  }
  return geometry;
}
