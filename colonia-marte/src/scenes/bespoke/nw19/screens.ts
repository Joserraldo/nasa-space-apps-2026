import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface PolarStationScreens {
  polarZonesWall: MeshStandardMaterial;
  drillControlScreen: MeshStandardMaterial;
  polarGuideBoard: MeshStandardMaterial;
  polarPlanBoard: MeshStandardMaterial;
  polarVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawPolarZonesWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#06111e";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(116, 218, 255, 0.44)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0d253d";
  ctx.fillRect(16, 16, 992, 54);
  ctx.fillStyle = "#eef9ff";
  ctx.font = `800 20px ${FONT_MONO}`;
  ctx.fillText("ESTACIÓN POLAR DE HIELO NW-19   ZONAS CERCA / LEJOS", 30, 50);
  ctx.fillStyle = "#76e0ff";
  ctx.textAlign = "right";
  ctx.fillText("CASQUETE POLAR NORTE   -52 C", 988, 50);
  ctx.textAlign = "left";

  // Left: Polar ice-cap elevation contour map with NEAR (CERCA) & FAR (LEJOS) zones
  const cx = 258;
  const cy = 286;
  ctx.fillStyle = "#0b1e32";
  ctx.beginPath();
  ctx.arc(cx, cy, 166, 0, Math.PI * 2);
  ctx.fill();

  for (const [r, stroke] of [
    [154, "rgba(120, 216, 255, 0.48)"],
    [110, "rgba(120, 216, 255, 0.34)"],
    [66, "rgba(108, 228, 184, 0.56)"],
  ] as const) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // NEAR zone marker (green) & FAR escarpment zone marker (amber)
  ctx.fillStyle = "#6ce4b8";
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `800 14px ${FONT_MONO}`;
  ctx.fillText("ZONA CERCA (SEGURA)", cx - 12, cy + 20);

  ctx.fillStyle = "#f2ac3e";
  ctx.beginPath();
  ctx.arc(cx + 76, cy - 82, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText("ZONA LEJOS", cx + 22, cy - 100);

  // Right: Ice-core drill & meltwater filtration telemetry
  const rows: [string, string, string, number][] = [
    ["PROFUNDIDAD TALADRO", "-48.2 m   HIELO PURO", "#76e0ff", 0.82],
    ["PUREZA NÚCLEO H2O", "99.4% CRISTALINO", "#6ce4b8", 0.99],
    ["FUNDIDOR TÉRMICO", "+18 C   420 L/h", "#f2ac3e", 0.74],
    ["RESERVA TANQUES CRIO", "2,840 L ALMACENADOS", "#76e0ff", 0.88],
  ];
  rows.forEach(([label, val, col, pct], i) => {
    const y = 112 + i * 94;
    ctx.fillStyle = "rgba(16, 38, 58, 0.82)";
    ctx.fillRect(456, y - 16, 526, 72);
    ctx.fillStyle = "#96bad4";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(label, 474, y + 8);
    ctx.fillStyle = col;
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(val, 966, y + 8);
    ctx.textAlign = "left";

    ctx.fillStyle = "#142c44";
    ctx.fillRect(474, y + 26, 492, 12);
    ctx.fillStyle = col;
    ctx.fillRect(474, y + 26, 492 * pct, 12);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.92);
}

function drawDrillControlScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = "#06111e";
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = "#76e0ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 360);

  ctx.fillStyle = "#0f2840";
  ctx.fillRect(14, 14, 484, 48);
  ctx.fillStyle = "#eef9ff";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("CÁMARA DE PERFORACIÓN CRIOGÉNICA", 26, 44);

  const items: [string, string, string][] = [
    ["SELLO PRESURIZADO", "101.3 kPa HERMÉTICO", "#6ce4b8"],
    ["BROCA HELICOIDAL", "42 RPM   TORQUE OK", "#76e0ff"],
    ["TEMP. NÚCLEO HIELO", "-52.4 C ESTABLE", "#76e0ff"],
    ["BOMBA DE DESHIELO", "FLUJO CONTINUO", "#6ce4b8"],
  ];
  items.forEach(([k, v, col], idx) => {
    const y = 104 + idx * 62;
    ctx.fillStyle = "#96bad4";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText(k, 26, y);
    ctx.fillStyle = col;
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 484, y);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawWhiteboard(
  tracked: Texture[],
  header: string,
  items: [string, string][],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#edf2f6";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#172d44";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f9fc";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(header, 24, 35);

  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#2274a5";
    ctx.fillRect(24, y - 16, 8, 50);
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(h, 44, y + 4);
    ctx.fillStyle = "#2b3946";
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

export function createPolarStationScreens(): PolarStationScreens {
  const tracked: Texture[] = [];
  const polarZonesWall = drawPolarZonesWall(tracked);
  const drillControlScreen = drawDrillControlScreen(tracked);
  const polarGuideBoard = drawWhiteboard(tracked, "EXTRACCIÓN DE HIELO POLAR   NW-19", [
    ["1. PERFORACIÓN SELLADA", "Extraer cilindros de hielo dentro de la cámara presurizada."],
    ["2. ALMACENAMIENTO CRIO", "Mantener bloques en tanques de vidrio térmico bajo cero."],
    ["3. FUNDIDOR Y FILTRADO", "Derretir y eliminar sales antes de enviar agua a la colonia."],
    ["4. RUTAS CERCA / LEJOS", "Priorizar zona cercana durante tormentas polares."],
  ]);
  const polarPlanBoard = drawWhiteboard(tracked, "PLAN DE RESERVA HÍDRICA DEL POLO", [
    ["META DIARIA H2O", "Proveer 1,200 L/sol para consumo e invernadero NW-02."],
    ["COMBUSTIBLE SABATIER", "Suministrar agua destilada a planta de metano líquido."],
    ["MONITOREO GLACIAL", "Observar escarpe polar norte por ventana este."],
    ["COMUNICACIÓN BASE", "Reportar nivel de tanques cada 6 horas a Jezero."],
  ]);
  const polarVistaMat = createMarsSurfaceVistaMat(tracked, "polar");
  const mats = [polarZonesWall, drillControlScreen, polarGuideBoard, polarPlanBoard, polarVistaMat];

  return {
    polarZonesWall,
    drillControlScreen,
    polarGuideBoard,
    polarPlanBoard,
    polarVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
