import { MeshStandardMaterial, type Texture } from "three";
import { makeAntiGlareScreenMat, makeCanvas, makeScreenTex } from "../materials";
import { paintPhotorealisticMarsVista } from "../mars-vista-canvas";
import {
  drawKpiTile,
  drawObsidianFrame,
  drawRadialGauge,
  drawStatusRow,
  UI_MONO,
  UI_SANS,
} from "../screen-ui-kit";
import { createMarsSurfaceVistaMat } from "../vista-kit";

export interface CabinScreens {
  cabinStudyScreen: MeshStandardMaterial;
  berthMiniScreen: MeshStandardMaterial;
  marsSunsetArt: MeshStandardMaterial;
  cabinPlanBoard: MeshStandardMaterial;
  marsVistaMat: MeshStandardMaterial;
  dispose: () => void;
}

function drawBerthMiniScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(640, 384);
  drawObsidianFrame(
    ctx,
    640,
    384,
    "LITERA AP-01 · CONTROL AMBIENTAL",
    "MTC 22:14",
    "MODO DESCANSO",
    "#f59e0b",
    ["LUZ", "O2", "ALARMA"],
  );
  drawRadialGauge(ctx, 146, 212, 74, 0.82, "20.9%", "O2", "PRESIÓN 101 kPa", "#34d399");
  drawKpiTile(ctx, 266, 118, 336, 98, "ALARMA PRÓXIMO TURNO", "06:30 MTC", "#f59e0b", 0.65);
  drawKpiTile(ctx, 266, 234, 336, 98, "ILUMINACIÓN NICHO", "ÁMBAR 28%", "#38bdf8", 0.28);
  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.72);
}

function drawCabinStudyScreen(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "TERMINAL PERSONAL DE TRIPULACIÓN — CABINA AP-01",
    "SOL 048 · MTC 14:22",
    "1 MENSAJE DSN",
    "#38bdf8",
    ["DIARIO", "MENSAJES", "CLIMA", "TURNO", "CABINA"],
  );

  drawRadialGauge(ctx, 224, 270, 106, 0.76, "21.8°", "CELSIUS", "CLIMA CABINA", "#34d399");
  drawKpiTile(ctx, 56, 444, 336, 114, "JEZERO EXTERIOR", "-56 °C", "#f59e0b", 0.34);
  drawKpiTile(ctx, 56, 574, 336, 114, "HUMEDAD CABINA", "46% RH", "#38bdf8", 0.46);

  const entries: [string, string, string, string][] = [
    ["DSN", "Mensaje familiar grabado (Tierra)", "NUEVO", "#34d399"],
    ["BIO", "Próxima guardia — Invernadero NW-02", "16:00 MTC", "#38bdf8"],
    ["GEO", "Notas explorador — Arcillas Delta", "GUARDADO", "#e8f6ff"],
    ["FIT", "Rutina resistencia 0.38g completada", "60 MIN OK", "#34d399"],
  ];
  entries.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 434, 116 + idx * 138, 796, 114, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.64);
}

/**
 * High-craft framed gallery triptych (Subnautica BZ / NASA museum style, replacing geometric pinboard):
 * 1) Photographic Martian Dusk over Jezero, 2) Detailed Earthrise from Deep Space, 3) Jezero Habitat Blueprint.
 */
function drawMarsSunsetArt(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1536, 896);
  // Deep architectural slate backing with crisp framed gallery matting
  ctx.fillStyle = "#161d26";
  ctx.fillRect(0, 0, 1536, 896);

  const panels: Array<[number, number, number, number, string]> = [
    [42, 54, 466, 788, "JEZERO CRATER · ATARDECER SOL 012"],
    [535, 54, 466, 788, "TIERRA — 225 MILLONES DE KM"],
    [1028, 54, 466, 788, "PLANO BASE ARES-IV · SECTOR 02"],
  ];

  // Prepare photographic Mars dusk sub-canvas via geological procedural painter
  const [marsCanvas, marsCtx] = makeCanvas(512, 512);
  paintPhotorealisticMarsVista(marsCtx, "jezero");

  panels.forEach(([px, py, pw, ph, caption], idx) => {
    // Museum white mat board
    ctx.fillStyle = "#ebe9e4";
    ctx.fillRect(px, py, pw, ph);
    const ix = px + 26;
    const iy = py + 26;
    const iw = pw - 52;
    const ih = ph - 118;

    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();

    if (idx === 0) {
      // 1. Photographic Jezero Mars panorama cropped vertically with Martian blue twilight tint
      ctx.drawImage(marsCanvas, 60, 0, 392, 512, ix, iy, iw, ih);
      const dusk = ctx.createLinearGradient(0, iy, 0, iy + ih);
      dusk.addColorStop(0, "rgba(28, 44, 72, 0.36)");
      dusk.addColorStop(0.46, "rgba(180, 128, 102, 0.10)");
      dusk.addColorStop(1, "rgba(22, 12, 10, 0.25)");
      ctx.fillStyle = dusk;
      ctx.fillRect(ix, iy, iw, ih);
    } else if (idx === 1) {
      // 2. Deep-space starfield + detailed illuminated crescent Earth ("Earthrise")
      const space = ctx.createLinearGradient(0, iy, 0, iy + ih);
      space.addColorStop(0, "#030710");
      space.addColorStop(1, "#0a1526");
      ctx.fillStyle = space;
      ctx.fillRect(ix, iy, iw, ih);

      // Subtle starfield
      for (let s = 0; s < 140; s++) {
        const sx = ix + ((s * 97 + 31) % iw);
        const sy = iy + ((s * 173 + 53) % ih);
        const sr = (s % 5 === 0) ? 1.8 : 1.0;
        ctx.fillStyle = `rgba(226, 240, 255, ${0.30 + (s % 7) * 0.10})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Earth atmospheric halo + bright sunlit oceans + realistic continents/clouds + gentle limb shadow
      const ex = ix + iw * 0.50;
      const ey = iy + ih * 0.46;
      const er = 148;
      const halo = ctx.createRadialGradient(ex - 16, ey - 16, er * 0.88, ex, ey, er * 1.28);
      halo.addColorStop(0, "rgba(116, 206, 255, 0.78)");
      halo.addColorStop(1, "rgba(12, 34, 68, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ex, ey, er * 1.28, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.clip();
      const ocean = ctx.createRadialGradient(ex - 52, ey - 48, 20, ex, ey, er * 1.18);
      ocean.addColorStop(0, "#74d0ff");
      ocean.addColorStop(0.50, "#2476c8");
      ocean.addColorStop(1, "#0b2c5c");
      ctx.fillStyle = ocean;
      ctx.fillRect(ex - er, ey - er, er * 2, er * 2);

      // Sunlit green/ochre continents
      ctx.fillStyle = "rgba(104, 178, 118, 0.72)";
      ctx.beginPath();
      ctx.ellipse(ex - 42, ey - 28, 58, 36, -0.35, 0, Math.PI * 2);
      ctx.ellipse(ex + 18, ey + 34, 44, 62, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(198, 178, 134, 0.45)";
      ctx.beginPath();
      ctx.ellipse(ex - 26, ey - 18, 28, 16, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Bright swirling white atmospheric cloud bands
      ctx.strokeStyle = "rgba(248, 252, 255, 0.72)";
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      for (const [cyOff, amp] of [[-62, 20], [-14, -18], [34, 22], [78, -14]] as const) {
        ctx.beginPath();
        ctx.moveTo(ex - 128, ey + cyOff);
        ctx.bezierCurveTo(ex - 42, ey + cyOff + amp, ex + 42, ey + cyOff - amp, ex + 128, ey + cyOff);
        ctx.stroke();
      }
      // Subtle terminator crescent along lower-right edge only (keeps 75% bright & vivid!)
      const term = ctx.createRadialGradient(ex - 72, ey - 58, er * 0.78, ex + 40, ey + 36, er * 1.32);
      term.addColorStop(0, "rgba(0, 0, 0, 0)");
      term.addColorStop(0.76, "rgba(6, 16, 34, 0.34)");
      term.addColorStop(1, "rgba(3, 8, 18, 0.86)");
      ctx.fillStyle = term;
      ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
      ctx.restore();
    } else {
      // 3. Architectural Jezero Colony Blueprint Poster (fine cyan CAD linework on deep indigo)
      ctx.fillStyle = "#0b1a2e";
      ctx.fillRect(ix, iy, iw, ih);
      ctx.strokeStyle = "rgba(116, 198, 248, 0.16)";
      ctx.lineWidth = 1;
      for (let gx = ix + 24; gx < ix + iw; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, iy); ctx.lineTo(gx, iy + ih); ctx.stroke();
      }
      for (let gy = iy + 24; gy < iy + ih; gy += 28) {
        ctx.beginPath(); ctx.moveTo(ix, gy); ctx.lineTo(ix + iw, gy); ctx.stroke();
      }

      const bx = ix + iw * 0.5;
      const by = iy + ih * 0.46;
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.4;
      for (const r of [64, 118, 168]) {
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Connecting pressurized tunnels & modules
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 3;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(ang) * 64, by + Math.sin(ang) * 64);
        ctx.lineTo(bx + Math.cos(ang) * 144, by + Math.sin(ang) * 144);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx + Math.cos(ang) * 144, by + Math.sin(ang) * 144, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#bae6fd";
      ctx.font = `700 18px ${UI_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("HABITAT MODULAR · 18.4°N 77.5°E", bx, iy + ih - 36);
      ctx.textAlign = "left";
    }
    ctx.restore();

    // Subtle dark hairline around artwork opening & crisp gallery typography
    ctx.strokeStyle = "rgba(30, 40, 52, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(ix, iy, iw, ih);

    ctx.fillStyle = "#263240";
    ctx.font = `700 17px ${UI_SANS}`;
    ctx.textAlign = "center";
    ctx.fillText(caption, px + pw / 2, py + ph - 38);
    ctx.textAlign = "left";
  });

  return new MeshStandardMaterial({
    map: makeScreenTex(c, tracked),
    roughness: 0.42,
    metalness: 0.04,
    envMapIntensity: 0.34,
  });
}

function drawCabinPlanBoard(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1280, 768);
  drawObsidianFrame(
    ctx,
    1280,
    768,
    "RUTINA CIRCADIANA DE TRIPULACIÓN — SOL 048",
    "AP · HORARIO",
    "MTC 24:39",
    "#f59e0b",
    ["SOL 048", "LUZ", "EJERCICIO", "ENLACE DSN"],
  );

  drawRadialGauge(ctx, 224, 386, 134, 0.62, "14:22", "MTC", "CICLO SOLAR MARTE", "#f59e0b");

  const items: [string, string, string, string][] = [
    ["07:00", "Desayuno y parte solar en Comedor", "COMPLETADO", "#34d399"],
    ["09:00", "Turno botánica — Invernadero NW-02", "COMPLETADO", "#34d399"],
    ["14:00", "Entrenamiento resistencia 0.38g", "EN CURSO", "#f59e0b"],
    ["19:30", "Llamada grabada Tierra vía DSN", "PENDIENTE", "#38bdf8"],
  ];
  items.forEach(([code, label, status, col], idx) => {
    drawStatusRow(ctx, 434, 116 + idx * 138, 796, 114, code, label, status, col);
  });

  return makeAntiGlareScreenMat(makeScreenTex(c, tracked), 0.62);
}

export function createCabinScreens(): CabinScreens {
  const tracked: Texture[] = [];
  const cabinStudyScreen = drawCabinStudyScreen(tracked);
  const berthMiniScreen = drawBerthMiniScreen(tracked);
  const marsSunsetArt = drawMarsSunsetArt(tracked);
  const cabinPlanBoard = drawCabinPlanBoard(tracked);
  const marsVistaMat = createMarsSurfaceVistaMat(tracked, "jezero");
  const mats = [cabinStudyScreen, berthMiniScreen, marsSunsetArt, cabinPlanBoard, marsVistaMat];

  return {
    cabinStudyScreen,
    berthMiniScreen,
    marsSunsetArt,
    cabinPlanBoard,
    marsVistaMat,
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
