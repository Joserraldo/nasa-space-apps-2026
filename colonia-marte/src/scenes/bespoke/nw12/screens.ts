import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface CommandCenterScreens {
  colonyMapWall: MeshStandardMaterial;
  holoMapDisc: MeshStandardMaterial;
  cmdLeftScreen: MeshStandardMaterial;
  cmdCenterScreen: MeshStandardMaterial;
  cmdRightScreen: MeshStandardMaterial;
  missionPlanBoard: MeshStandardMaterial;
  commsGuideBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

const FONT_MONO = "'Consolas', 'SFMono-Regular', monospace";
const FONT_SANS = "'Segoe UI', system-ui, sans-serif";

function drawColonyMapWall(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#060f1a";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "rgba(104, 198, 246, 0.34)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 996, 484);

  // Header strip
  ctx.fillStyle = "#102134";
  ctx.fillRect(16, 16, 992, 46);
  ctx.fillStyle = "#e2f4ff";
  ctx.font = `800 18px ${FONT_MONO}`;
  ctx.fillText("CENTRO DE MANDO COLONIA JEZERO   RED DE MÓDULOS Y SUPERFICIE", 30, 45);
  ctx.fillStyle = "#6ce4b8";
  ctx.textAlign = "right";
  ctx.fillText("SOL 048   SISTEMAS NOMINALES", 990, 45);
  ctx.textAlign = "left";

  // Stylized Jezero contour lines + interconnected colony sector nodes
  ctx.strokeStyle = "rgba(182, 102, 68, 0.24)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(340, 276, 120 + i * 44, 72 + i * 26, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  const nodes: [number, number, string, string][] = [
    [340, 260, "NW-12 MANDO", "#56d6ff"],
    [200, 196, "NW-02 INVERNADERO", "#6ce4b8"],
    [486, 204, "NW-09 ENERGÍA", "#f2ac3e"],
    [224, 354, "NW-13 COMMS DSN", "#86c8ff"],
    [458, 344, "NW-14 BÚNKER", "#f2ac3e"],
    [340, 146, "NW-08 SOPORTE", "#6ce4b8"],
  ];

  ctx.strokeStyle = "rgba(106, 214, 255, 0.45)";
  ctx.lineWidth = 2.2;
  for (let i = 1; i < nodes.length; i++) {
    ctx.beginPath();
    ctx.moveTo(nodes[0]![0], nodes[0]![1]);
    ctx.lineTo(nodes[i]![0], nodes[i]![1]);
    ctx.stroke();
  }

  for (const [nx, ny, label, col] of nodes) {
    ctx.fillStyle = "#0a1826";
    ctx.beginPath(); ctx.arc(nx, ny, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(nx, ny, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#dceefb";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText(label, nx + 20, ny + 4);
  }

  // Right status KPI panel
  const kpis: [string, string, string][] = [
    ["ENERGÍA SOLAR + BAT.", "184 kW   92%", "#f2ac3e"],
    ["RESERVA AGUA + O2", "98% ESTABLE", "#6ce4b8"],
    ["BIOMASA INVERNADERO", "24 BANDEJAS OK", "#6ce4b8"],
    ["ENLACE TIERRA DSN", "BANDA Ka ACTIVA", "#86c8ff"],
    ["CLIMA CRÁTER JEZERO", "-58 C   DESPEJADO", "#dceefb"],
  ];
  kpis.forEach(([k, v, col], idx) => {
    const y = 104 + idx * 74;
    ctx.fillStyle = "rgba(18, 34, 52, 0.78)";
    ctx.fillRect(654, y - 16, 336, 58);
    ctx.fillStyle = "#88a8c4";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText(k, 670, y + 4);
    ctx.fillStyle = col;
    ctx.font = `800 18px ${FONT_MONO}`;
    ctx.fillText(v, 670, y + 29);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.90);
}

function drawHoloMapDisc(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#071828";
  ctx.fillRect(0, 0, 512, 512);

  // Polar radar rings
  for (const r of [64, 128, 192, 236]) {
    ctx.strokeStyle = "rgba(88, 214, 255, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(88, 214, 255, 0.24)";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    ctx.stroke();
  }

  // Colony hub glow markers
  for (const [hx, hy, hr, col] of [
    [256, 256, 22, "#6ce4ff"],
    [176, 212, 13, "#6ce4b8"],
    [338, 294, 13, "#f2ac3e"],
    [298, 174, 11, "#6ce4b8"],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
  }

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 1.05);
}

function drawConsoleModule(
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

function drawWhiteboard(
  tracked: Texture[],
  header: string,
  items: [string, string][],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(768, 448);
  ctx.fillStyle = "#ebede8";
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#1c2836";
  ctx.fillRect(0, 0, 768, 56);
  ctx.fillStyle = "#f4f7fa";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(header, 24, 35);

  items.forEach(([h, d], i) => {
    const y = 104 + i * 80;
    ctx.fillStyle = "#1f5686";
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

export function createCommandCenterScreens(): CommandCenterScreens {
  const tracked: Texture[] = [];
  const colonyMapWall = drawColonyMapWall(tracked);
  const holoMapDisc = drawHoloMapDisc(tracked);
  const cmdLeftScreen = drawConsoleModule(tracked, "ENERGÍA Y ESCUDO JEZERO", "#f2ac3e", [
    ["CAMPO FOTOVOLTAICO", "142 kW OK"],
    ["REACTOR KILOPOWER", "42 kW NOMINAL"],
    ["BANCO BATERÍAS", "92% CARGA"],
    ["CARGA INVERNADERO", "28.4 kW"],
    ["ESCUDO TORMENTA", "LISTO"],
  ]);
  const cmdCenterScreen = drawConsoleModule(tracked, "COORDINACIÓN CENTRAL COLONIA", "#56d6ff", [
    ["MÓDULOS PRESURIZADOS", "12 / 12 OK"],
    ["PRESIÓN MEDIA", "101.3 kPa"],
    ["TRIPULACIÓN ACTIVA", "6 EN JEZERO"],
    ["ASISTENTE IRIS CH-09", "EN LÍNEA"],
    ["PRÓXIMA VENTANA DSN", "01 h 14 min"],
  ]);
  const cmdRightScreen = drawConsoleModule(tracked, "TELEMETRÍA ROVER Y COMMS", "#6ce4b8", [
    ["ROVER EXPLORADOR", "GARAJE NW-03"],
    ["ANTENA PARABÓLICA", "SEÑAL 98%"],
    ["RELÉ ORBITAL SAT-01", "ENLACE ACTIVO"],
    ["ESTACIÓN POLAR NW-19", "TELEMETRÍA OK"],
    ["RETARDO TIERRA", "12 min 18 s"],
  ]);
  const missionPlanBoard = drawWhiteboard(tracked, "PLAN OPERATIVO COLONIA JEZERO", [
    ["1. EXPANSIÓN BIODOMO NW-02", "Monitorear cosecha hidropónica y reciclaje de agua."],
    ["2. PROTOCOLO TORMENTA", "Verificar presión de esclusa del búnker NW-14."],
    ["3. TELEMETRÍA POLO NORTE", "Sincronizar enlace de reserva de hielo con NW-19."],
    ["4. LLEGADA DE FAMILIAS", "Preparar balizas de pista y soporte vital final."],
  ]);
  const commsGuideBoard = drawWhiteboard(tracked, "PROTOCOLO DE ENLACE Y ROVER", [
    ["CANAL PRIMARIO", "Fibra óptica local entre módulos habitacionales."],
    ["CANAL ORBITAL", "Relé Marte-Sat 01 en Banda Ka sobre Jezero."],
    ["OPERACIÓN EVA", "Confirmar trajes NW-06 y esclusa NW-05 antes de salir."],
    ["CONTACTO TIERRA", "Ventana DSN continua salvo conjunción solar."],
  ]);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");

  const mats = [
    colonyMapWall,
    holoMapDisc,
    cmdLeftScreen,
    cmdCenterScreen,
    cmdRightScreen,
    missionPlanBoard,
    commsGuideBoard,
    marsVistaMat,
  ];

  return {
    colonyMapWall,
    holoMapDisc,
    cmdLeftScreen,
    cmdCenterScreen,
    cmdRightScreen,
    missionPlanBoard,
    commsGuideBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
