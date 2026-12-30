import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface ScienceLabScreens {
  microscopeWall: MeshStandardMaterial;
  labAnalysisWall: MeshStandardMaterial;
  benchScreen: MeshStandardMaterial;
  labPlanBoard: MeshStandardMaterial;
  labGuideBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawMicroscopeWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#060f1a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0e2236";
  ctx.fillRect(16, 16, 992, 48);
  ctx.fillStyle = "#e6f6ff";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("LABORATORIO CIENTÍFICO NW-10   ESPECTROMETRÍA Y MICROSCOPÍA", 30, 46);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("MUESTRA JEZERO DELTA-04", 990, 46);
  ctx.textAlign = "left";

  // Left circular optical microscope reticule view of mineral grain
  const cx = 250;
  const cy = 280;
  ctx.fillStyle = "#162430";
  ctx.beginPath(); ctx.arc(cx, cy, 154, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Stylized crystalline mineral bands inside reticle
  for (const [ox, oy, rx, ry, col] of [
    [-32, -22, 62, 34, "rgba(216, 118, 76, 0.72)"],
    [42, 24, 54, 42, "rgba(108, 210, 248, 0.62)"],
    [-12, 44, 46, 24, "rgba(116, 224, 168, 0.56)"],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, rx, ry, 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(220, 244, 255, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx - 140, cy); ctx.lineTo(cx + 140, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - 140); ctx.lineTo(cx, cy + 140); ctx.stroke();

  // Right: Raman spectroscopy peaks + composition KPIs
  ctx.fillStyle = "#88aac4";
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.fillText("ESPECTRO RAMAN   CARBONATOS Y FILOSILICATOS HIDRATADOS", 454, 108);
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const t = i / 72;
    const x = 454 + t * 528;
    const p1 = Math.exp(-Math.pow((t - 0.24) * 16, 2)) * 98;
    const p2 = Math.exp(-Math.pow((t - 0.55) * 18, 2)) * 124;
    const p3 = Math.exp(-Math.pow((t - 0.80) * 14, 2)) * 74;
    const y = 262 - p1 - p2 - p3;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const kpis: [string, string, string][] = [
    ["CÁMARA 01 (ROCA)", "BASALTO + ARCILLA H2O", "#f2ac3e"],
    ["CÁMARA 02 (HIELO)", "99.1% H2O POLAR", "#56d6ff"],
    ["BIOFIRMA ORGÁNICA", "ANÁLISIS EN CURSO", "#6ce4b8"],
  ];
  kpis.forEach(([k, v, col], idx) => {
    const y = 304 + idx * 62;
    ctx.fillStyle = "rgba(18, 36, 54, 0.74)";
    ctx.fillRect(454, y - 14, 528, 48);
    ctx.fillStyle = "#88aac4";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText(k, 470, y + 8);
    ctx.fillStyle = col;
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 968, y + 16);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawAnalysisScreen(tracked: Texture[], title: string): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 384);
  ctx.fillStyle = "#06101c";
  ctx.fillRect(0, 0, 640, 384);
  ctx.strokeStyle = "#56d6ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 616, 360);
  ctx.fillStyle = "#102032";
  ctx.fillRect(14, 14, 612, 42);
  ctx.fillStyle = "#e6f4ff";
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText(title, 26, 40);

  const rows: [string, string, string][] = [
    ["CONTENCIÓN GUANTES", "PRESIÓN NEGATIVA OK", "#6ce4b8"],
    ["ESPECTRÓMETRO LÁSER", "532 nm CALIBRADO", "#56d6ff"],
    ["TEMPERATURA CRIO-02", "-42 C ESTABLE", "#56d6ff"],
    ["REGISTRO PERSEVERANCE", "DELTA JEZERO", "#f2ac3e"],
    ["ENVÍO DATOS TIERRA", "LISTO EN COLA", "#6ce4b8"],
  ];
  rows.forEach(([k, v, col], i) => {
    const y = 98 + i * 56;
    ctx.fillStyle = "#95b2ca";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(k, 28, y);
    ctx.fillStyle = col;
    ctx.font = `700 17px ${FONT_MONO}`;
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

export function createScienceLabScreens(): ScienceLabScreens {
  const tracked: Texture[] = [];
  const microscopeWall = drawMicroscopeWall(tracked);
  const labAnalysisWall = drawAnalysisScreen(tracked, "ANÁLISIS QUÍMICO Y GEOLÓGICO NW-10");
  const benchScreen = drawAnalysisScreen(tracked, "ESTACIÓN MICROSCOPÍA ÓPTICA");
  const labPlanBoard = drawWhiteboard(tracked, "OBJETIVOS CIENTÍFICOS CRÁTER JEZERO", [
    ["1. MUESTRA DE ARCILLA", "Buscar minerales formados en el antiguo lago de Jezero."],
    ["2. NÚCLEO DE HIELO POLAR", "Medir pureza para extracción de agua y combustible."],
    ["3. PRUEBA DE PERCLORATOS", "Validar lavado de regolito para uso en invernadero."],
    ["4. REPORTE CIENTÍFICO", "Transmitir espectros Raman a la Tierra por NW-13."],
  ]);
  const labGuideBoard = drawWhiteboard(tracked, "SEGURIDAD EN CÁMARAS DE CONTENCIÓN", [
    ["CÁMARA DE ROCA (IZQ.)", "Usar puertos sellados para evitar polvo marciano libre."],
    ["CÁMARA CRIOGÉNICA (DER.)", "Mantener sellado térmico a -42 C para núcleos de hielo."],
    ["MESA DE MICROSCOPÍA", "Calibrar lente óptica antes de iniciar escaneo láser."],
    ["REGISTRO DE MUESTRAS", "Etiquetar cada cápsula con coordenadas del rover."],
  ]);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [microscopeWall, labAnalysisWall, benchScreen, labPlanBoard, labGuideBoard, marsVistaMat];

  return {
    microscopeWall,
    labAnalysisWall,
    benchScreen,
    labPlanBoard,
    labGuideBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
