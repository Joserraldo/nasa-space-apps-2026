import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface LifeSupportScreens {
  eclssWallBoard: MeshStandardMaterial;
  o2Screen: MeshStandardMaterial;
  waterScreen: MeshStandardMaterial;
  bioWaterGuide: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawEclssWallBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#06111b";
  ctx.fillRect(0, 0, 768, 448);
  ctx.strokeStyle = "rgba(86, 214, 255, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 740, 420);

  ctx.fillStyle = "#0d2436";
  ctx.fillRect(16, 16, 736, 44);
  ctx.fillStyle = "#e4f6ff";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("SOPORTE VITAL ECLSS NW-08   OXÍGENO Y CICLO DE AGUA", 28, 43);

  const cards: [string, string, string][] = [
    ["PRODUCCIÓN O2 (MOXIE+)", "11.8 kg / sol", "#56d6ff"],
    ["RECUPERACIÓN H2O", "98.2% SABATIER", "#6ce4b8"],
    ["RESERVA POTABLE", "14,200 L LLENO", "#56d6ff"],
    ["PUREZA AIRE CABINA", "20.9% O2 / 0.25% CO2", "#6ce4b8"],
    ["PRESIÓN RED HÁBITAT", "101.3 kPa ESTABLE", "#86c8ff"],
    ["FILTROS UV / HEPA", "100% NOMINAL", "#6ce4b8"],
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

function drawStatusScreen(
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

function drawBioWaterGuide(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#183042";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText("CIRCUITO CERRADO DE SOPORTE VITAL   NW-08", 24, 35);

  const items: [string, string][] = [
    ["1. ELECTRÓLISIS H2O -> O2", "Separa agua reciclada en oxígeno respirable e hidrógeno."],
    ["2. REACTOR SABATIER", "Combina CO2 de cabina con H2 para regenerar agua limpia."],
    ["3. TANQUES CENTRALES T1-T3", "Almacenan agua potable presurizada para toda la colonia."],
    ["4. RESPUESTA DE EMERGENCIA", "Conectar reserva del invernadero NW-02 ante picos de uso."],
  ];
  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#1f6896";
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

export function createLifeSupportScreens(): LifeSupportScreens {
  const tracked: Texture[] = [];
  const eclssWallBoard = drawEclssWallBoard(tracked);
  const o2Screen = drawStatusScreen(tracked, "BANCO ELECTROLIZADORES O2", "#56d6ff", [
    ["UNIDAD O2-A", "ACTIVA 100%"],
    ["UNIDAD O2-B", "ACTIVA 98%"],
    ["PRESIÓN O2 LÍNEA", "240 kPa OK"],
    ["CONSUMO ELÉCTRICO", "14.2 kW"],
    ["ESTADO VÁLVULAS", "NOMINAL"],
  ]);
  const waterScreen = drawStatusScreen(tracked, "RECICLADO DE AGUA SABATIER", "#6ce4b8", [
    ["TANQUE CENTRAL 1", "98% LLENO"],
    ["TANQUE CENTRAL 2", "96% LLENO"],
    ["TANQUE RESERVA 3", "84% ACTIVO"],
    ["CONDUCTIVIDAD", "12 uS/cm OK"],
    ["ESTERILIZACIÓN UV", "NOMINAL"],
  ]);
  const bioWaterGuide = drawBioWaterGuide(tracked);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [eclssWallBoard, o2Screen, waterScreen, bioWaterGuide, marsVistaMat];

  return {
    eclssWallBoard,
    o2Screen,
    waterScreen,
    bioWaterGuide,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
