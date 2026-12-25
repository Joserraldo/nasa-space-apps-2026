import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface EnergyRoomScreens {
  energyWallBoard: MeshStandardMaterial;
  gridScreen: MeshStandardMaterial;
  shieldScreen: MeshStandardMaterial;
  powerGuideBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawEnergyWallBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#08101a";
  ctx.fillRect(0, 0, 768, 448);
  ctx.strokeStyle = "rgba(242, 172, 62, 0.36)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 740, 420);

  ctx.fillStyle = "#182230";
  ctx.fillRect(16, 16, 736, 44);
  ctx.fillStyle = "#fff4dc";
  ctx.font = `800 16px ${FONT_MONO}`;
  ctx.fillText("RED ELÉCTRICA Y ESCUDO MAGNÉTICO NW-09   COLONIA JEZERO", 28, 43);

  const cards: [string, string, string][] = [
    ["CAMPO FOTOVOLTAICO", "142 kW ACTIVO", "#f2ac3e"],
    ["REACTOR KILOPOWER", "42 kW CONTINUO", "#56d6ff"],
    ["BANCO BATERÍAS Li-Ion", "94% RESERVA", "#6ce4b8"],
    ["ESCUDO TORMENTA SPE", "ARMADO / LISTO", "#56d6ff"],
    ["DEMANDA HÁBITAT", "118 kW ESTABLE", "#86c8ff"],
    ["RESERVA EMERGENCIA", "48 h AUTONOMÍA", "#6ce4b8"],
  ];
  cards.forEach(([k, v, col], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const x = 32 + colIdx * 358;
    const y = 96 + rowIdx * 108;
    ctx.fillStyle = "rgba(20, 32, 48, 0.76)";
    ctx.fillRect(x, y - 16, 338, 86);
    ctx.fillStyle = "#8aa8c4";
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

function drawPowerGuideBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#262834";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText("PROTOCOLO DE ENERGÍA Y ESCUDO   NW-09", 24, 35);

  const items: [string, string][] = [
    ["1. GENERACIÓN HÍBRIDA", "Paneles solares diurnos + reactor Kilopower continuo."],
    ["2. BANCOS NORTE B1-B4", "Baterías de respaldo para noches marcianas y tormentas."],
    ["3. PALANCA DE ESCUDO", "Activar bobinas magnéticas ante alerta SPE de radiación."],
    ["4. PRIORIDAD DE CARGAS", "Mantener siempre Soporte Vital NW-08 e Invernadero NW-02."],
  ];
  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#c88628";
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

export function createEnergyRoomScreens(): EnergyRoomScreens {
  const tracked: Texture[] = [];
  const energyWallBoard = drawEnergyWallBoard(tracked);
  const gridScreen = drawStatusScreen(tracked, "BALANCE RED MICRO-GRID JEZERO", "#f2ac3e", [
    ["BUS A (HÁBITAT + O2)", "64.2 kW OK"],
    ["BUS B (INVERNADERO)", "28.4 kW OK"],
    ["BUS C (COMMS + LAB)", "25.4 kW OK"],
    ["EFICIENCIA SOLAR", "89% SIN POLVO"],
    ["INVERSORES CC/CA", "NOMINAL"],
  ]);
  const shieldScreen = drawStatusScreen(tracked, "CONDENSADOR ESCUDO RADIACIÓN", "#56d6ff", [
    ["CARGA BOBINAS", "100% LISTO"],
    ["CAMPO MAGNÉTICO", "2.4 TESLA STANDBY"],
    ["TEMPERATURA CRIO", "77 K ESTABLE"],
    ["PALANCA MANUAL", "DESBLOQUEADA"],
    ["TIEMPO RESPUESTA", "1.4 s"],
  ]);
  const powerGuideBoard = drawPowerGuideBoard(tracked);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [energyWallBoard, gridScreen, shieldScreen, powerGuideBoard, marsVistaMat];

  return {
    energyWallBoard,
    gridScreen,
    shieldScreen,
    powerGuideBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
