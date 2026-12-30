import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";

export interface HangarScreens {
  landingPadWall: MeshStandardMaterial;
  boothMainScreen: MeshStandardMaterial;
  boothSwitchScreen: MeshStandardMaterial;
  hangarPlanBoard: MeshStandardMaterial;
  hangarGuideBoard: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawLandingPadWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#060e18";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.42)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = "#0e2236";
  ctx.fillRect(16, 16, 992, 54);
  ctx.fillStyle = "#e8f6ff";
  ctx.font = `800 20px ${FONT_MONO}`;
  ctx.fillText("HANGAR DE ATERRIZAJE NW-04   PLATAFORMA Y GRÚA PÓRTICO", 30, 50);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("NAVE MV-12 ASEGURADA", 988, 50);
  ctx.textAlign = "left";

  // Left: Octagonal landing pad alignment radar
  const cx = 248;
  const cy = 286;
  for (const r of [146, 102, 58]) {
    ctx.strokeStyle = r === 146 ? "#56d6ff" : "rgba(86, 214, 255, 0.35)";
    ctx.lineWidth = r === 146 ? 3 : 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = "#6ce4b8";
  ctx.font = `800 32px ${FONT_MONO}`;
  ctx.textAlign = "center";
  ctx.fillText("H-04", cx, cy + 12);
  ctx.textAlign = "left";

  // Right: Telemetry cards
  const rows: [string, string, string][] = [
    ["MÓDULO DE DESCENSO", "MV-12 FAMILIAS   OK", "#6ce4b8"],
    ["BALIZAS DE PISTA NX-02", "4/4 ENCENDIDAS", "#6ce4b8"],
    ["COMBUSTIBLE METANOX", "TANQUE A 92%  B 94%", "#56d6ff"],
    ["GRÚA PÓRTICO 20 t", "ESTACIONADA 4.35 m", "#56d6ff"],
    ["COMPUERTAS NORTE", "LISTAS PARA APERTURA", "#f2ac3e"],
  ];
  rows.forEach(([k, v, col], idx) => {
    const y = 114 + idx * 74;
    ctx.fillStyle = "rgba(18, 36, 54, 0.78)";
    ctx.fillRect(442, y - 16, 540, 56);
    ctx.fillStyle = "#95b2ca";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(k, 460, y + 16);
    ctx.fillStyle = col;
    ctx.font = `800 17px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(v, 966, y + 16);
    ctx.textAlign = "left";
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawBoothScreen(tracked: Texture[], mode: "main" | "switch"): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 384);
  ctx.fillStyle = "#06101c";
  ctx.fillRect(0, 0, 640, 384);
  ctx.strokeStyle = mode === "switch" ? "#38f094" : "#56d6ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 616, 360);

  ctx.fillStyle = mode === "switch" ? "#0d2e24" : "#102438";
  ctx.fillRect(14, 14, 612, 46);
  ctx.fillStyle = "#ecfff6";
  ctx.font = `800 17px ${FONT_MONO}`;
  ctx.fillText(
    mode === "switch" ? "INTERRUPTOR MAESTRO   LUCES DE PISTA" : "CABINA DE CONTROL   TELEMETRÍA HANGAR",
    26,
    44,
  );

  if (mode === "switch") {
    ctx.fillStyle = "#164432";
    ctx.fillRect(68, 92, 504, 128);
    ctx.strokeStyle = "#38f094";
    ctx.lineWidth = 4;
    ctx.strokeRect(68, 92, 504, 128);
    ctx.fillStyle = "#8effbe";
    ctx.font = `800 34px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("BALIZAS ACTIVAS", 320, 152);
    ctx.fillStyle = "#c8f8e2";
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText("CORREDOR DE ATERRIZAJE DESPEJADO", 320, 194);
    ctx.fillStyle = "#56d6ff";
    ctx.fillText("SEÑAL DE GUÍA ENVIADA A ÓRBITA", 320, 294);
    ctx.textAlign = "left";
  } else {
    const rows: [string, string, string][] = [
      ["PRESIÓN HANGAR", "101.3 kPa NOMINAL", "#6ce4b8"],
      ["COMPUERTA NORTE A/B", "SELLADAS Y LISTAS", "#56d6ff"],
      ["CARGA GRÚA PÓRTICO", "0.0 t  GANCHO LIBRE", "#56d6ff"],
      ["ENLACE TORRE JEZERO", "SEÑAL FUERTE", "#6ce4b8"],
    ];
    rows.forEach(([k, v, col], idx) => {
      const y = 104 + idx * 64;
      ctx.fillStyle = "#95b2ca";
      ctx.font = `600 14px ${FONT_MONO}`;
      ctx.fillText(k, 28, y);
      ctx.fillStyle = col;
      ctx.font = `800 17px ${FONT_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(v, 610, y);
      ctx.textAlign = "left";
    });
  }

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.92);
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

export function createHangarScreens(): HangarScreens {
  const tracked: Texture[] = [];
  const landingPadWall = drawLandingPadWall(tracked);
  const boothMainScreen = drawBoothScreen(tracked, "main");
  const boothSwitchScreen = drawBoothScreen(tracked, "switch");
  const hangarPlanBoard = drawWhiteboard(tracked, "OPERACIONES DE HANGAR Y RECEPCIÓN", [
    ["1. VERIFICAR PISTA", "Retirar montacargas y contenedores del octágono central."],
    ["2. ACTIVAR BALIZAS", "Encender interruptor verde desde la cabina elevada este."],
    ["3. REABASTECIMIENTO", "Acoplar líneas criogénicas de metano y oxígeno líquido."],
    ["4. LLEGADA DE FAMILIAS", "Coordinar desembarque seguro hacia esclusas sur."],
  ]);
  const hangarGuideBoard = drawWhiteboard(tracked, "SEGURIDAD EN BAHÍA DE ALTA ALTURA", [
    ["GRÚA PÓRTICO", "No permanecer bajo el puente durante maniobras de izaje."],
    ["COMBUSTIBLE CRIO", "Mantener libre la zona oeste junto a tanques Methalox."],
    ["CABINA DE CONTROL", "Acceso autorizado por escalera metálica con pasamanos."],
    ["PRESURIZACIÓN", "Confirmar cierre de compuertas norte antes de abrir esclusas."],
  ]);
  const mats = [landingPadWall, boothMainScreen, boothSwitchScreen, hangarPlanBoard, hangarGuideBoard];

  return {
    landingPadWall,
    boothMainScreen,
    boothSwitchScreen,
    hangarPlanBoard,
    hangarGuideBoard,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
