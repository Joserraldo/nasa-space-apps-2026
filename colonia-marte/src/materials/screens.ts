import { CanvasTexture, LinearFilter, SRGBColorSpace, type BufferGeometry } from "three";
import { paletteHex } from "./palette";
import { materials } from "./shared";
import { drawIrisFace, irisExpressions } from "./iris-faces";
import { drawMealHud, mealScreenTypes, type MealScreenType } from "./meal-screens";
import { decalTypes, drawDecalSticker, type DecalType } from "./decal-stickers";
import { drawMarsViewport } from "./mars-viewport";
import { drawMarsPolarViewport, drawMarsSurfaceViewport } from "./mars-surface-viewport";
import { bridgeScreenTypes, drawBridgeScreen, type BridgeScreenState, type BridgeScreenType } from "./nw15-screens";
import { drawWallBoard, wallBoardKeys, type WallBoardKey } from "./wall-boards";

export { decalTypes, mealScreenTypes, wallBoardKeys, type DecalType, type MealScreenType, type WallBoardKey };

export const screenTypes = [
  "dispenser", "terminal", "colony-map", "energy", "communications", "greenhouse", "solar-alert", "menu",
  ...bridgeScreenTypes,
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
let bridgeState: BridgeScreenState = {};
let bridgeKey = "";
const isBridge = (type: ScreenType): type is BridgeScreenType => (bridgeScreenTypes as readonly string[]).includes(type);

function paintBridge(canvas: HTMLCanvasElement, type: BridgeScreenType) {
  const ctx = canvas.getContext("2d")!;
  ctx.save(); ctx.scale(ATLAS_SCALE, ATLAS_SCALE);
  drawBridgeScreen(ctx, type, bridgeState);
  ctx.restore();
}

/** Repaint only the four cockpit cells when their actual game state changes. */
export function updateBridgeScreens(state: BridgeScreenState): void {
  const { language, showValues, alert, vitals } = state;
  const key = JSON.stringify([language, showValues, alert, vitals?.energia, vitals?.aire, vitals?.escudo]);
  if (bridgeKey === key) return;
  bridgeKey = key;
  bridgeState = { language, showValues, alert, vitals: vitals && { ...vitals } };
  cached?.repaintBridge();
}

function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawAeroShell(
  ctx: CanvasRenderingContext2D,
  title: string,
  dotColor = "#3FD8FF",
  glowX = 116,
  glowY = 84,
): void {
  const ice = "#E4FAFF";
  const cyan = paletteHex("cyan");
  ctx.fillStyle = "#030B14";
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  const bgGrad = ctx.createRadialGradient(glowX, glowY, 12, 140, 96, 210);
  bgGrad.addColorStop(0, "#0C2B42");
  bgGrad.addColorStop(0.55, "#061726");
  bgGrad.addColorStop(1, "#030A12");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(5, 5, SCREEN_WIDTH - 10, SCREEN_HEIGHT - 10);

  ctx.strokeStyle = "rgba(63, 216, 255, 0.065)";
  ctx.lineWidth = 0.6;
  for (let gx = 16; gx < SCREEN_WIDTH - 8; gx += 14) {
    ctx.beginPath(); ctx.moveTo(gx, 10); ctx.lineTo(gx, SCREEN_HEIGHT - 10); ctx.stroke();
  }
  for (let gy = 16; gy < SCREEN_HEIGHT - 8; gy += 14) {
    ctx.beginPath(); ctx.moveTo(10, gy); ctx.lineTo(SCREEN_WIDTH - 10, gy); ctx.stroke();
  }

  ctx.strokeStyle = "rgba(63, 216, 255, 0.50)";
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);
  ctx.strokeStyle = ice;
  ctx.lineWidth = 1.6;
  for (const [cx, cy, dx, dy] of [
    [8, 8, 12, 12], [SCREEN_WIDTH - 8, 8, -12, 12],
    [8, SCREEN_HEIGHT - 8, 12, -12], [SCREEN_WIDTH - 8, SCREEN_HEIGHT - 8, -12, -12],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(10, 38, 58, 0.78)";
  ctx.fillRect(10, 10, SCREEN_WIDTH - 20, 13);
  circle(ctx, 16, 16.5, 2.3, dotColor);
  ctx.fillStyle = ice;
  ctx.font = "bold 8.5px monospace";
  ctx.fillText(title, 23, 19.5);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < 5 ? (i === 4 ? ice : dotColor) : "rgba(63, 216, 255, 0.25)";
    ctx.fillRect(256 + i * 8, 14.5, 5, 4);
  }
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 1;
}

function drawContents(context: CanvasRenderingContext2D, type: ScreenType) {
  const cyan = paletteHex("cyan");
  const amber = paletteHex("warning");
  const green = paletteHex("leaf");
  context.lineWidth = 3;
  context.strokeStyle = cyan;
  context.fillStyle = cyan;
  context.font = "13px monospace";
  if (type === "dispenser") {
    circle(context, 72, 92, 25, amber);
    context.fillStyle = green;
    context.fillRect(44, 91, 56, 7);
    context.fillStyle = paletteHex("oxide");
    context.fillRect(46, 100, 52, 8);
    circle(context, 164, 95, 26, cyan);
    circle(context, 164, 87, 23, amber);
    context.fillStyle = cyan;
    context.fillRect(237, 78, 32, 39);
    context.strokeRect(268, 82, 14, 21);
    context.fillText("MEAL 01   SOUP   DRINK", 39, 145);
  } else if (type === "colony-map") {
    // Detailed widescreen holographic tactical display inspired by v2-t042.60 (radar, holo-terrain map & telemetry).
    const softCyan = "rgba(63, 216, 255, 0.24)";
    const midCyan = "rgba(63, 216, 255, 0.58)";
    const ice = "#DDF7FF";

    // Subtle dark outer monitor frame + segmented corner brackets + clean top status strip
    context.fillStyle = "#071824";
    context.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const panelBg = context.createLinearGradient(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    panelBg.addColorStop(0, "#0A2233");
    panelBg.addColorStop(0.5, "#0E3148");
    panelBg.addColorStop(1, "#081C2B");
    context.fillStyle = panelBg;
    context.fillRect(6, 6, SCREEN_WIDTH - 12, SCREEN_HEIGHT - 12);

    context.strokeStyle = "rgba(63, 216, 255, 0.10)";
    context.lineWidth = 0.75;
    for (let gx = 16; gx < SCREEN_WIDTH - 10; gx += 16) {
      context.beginPath(); context.moveTo(gx, 10); context.lineTo(gx, SCREEN_HEIGHT - 10); context.stroke();
    }
    for (let gy = 16; gy < SCREEN_HEIGHT - 10; gy += 16) {
      context.beginPath(); context.moveTo(10, gy); context.lineTo(SCREEN_WIDTH - 10, gy); context.stroke();
    }

    // Precision outer hairline & corner ticks
    context.strokeStyle = midCyan;
    context.lineWidth = 1.25;
    context.strokeRect(9, 9, SCREEN_WIDTH - 18, SCREEN_HEIGHT - 18);
    context.fillStyle = cyan;
    context.fillRect(14, 14, 52, 5);
    context.fillRect(72, 14, 18, 5);
    context.fillRect(SCREEN_WIDTH - 78, 14, 42, 5);
    context.fillStyle = amber;
    context.fillRect(SCREEN_WIDTH - 30, 14, 14, 5);

    // 1. Left telemetry column: orbital radar scanner + vertical bar spectrum + system pills
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(14, 24, 72, 68);
    context.fillStyle = softCyan;
    context.beginPath();
    context.moveTo(50, 58);
    context.arc(50, 58, 24, -1.1, 0.35);
    context.closePath();
    context.fill();
    for (const r of [10, 18, 25]) {
      context.strokeStyle = r === 25 ? cyan : midCyan;
      context.beginPath(); context.arc(50, 58, r, 0, Math.PI * 2); context.stroke();
    }
    context.beginPath();
    context.moveTo(22, 58); context.lineTo(78, 58);
    context.moveTo(50, 30); context.lineTo(50, 86);
    context.stroke();
    circle(context, 62, 47, 2.6, ice);
    circle(context, 41, 67, 2.2, amber);

    // Left lower bar-chart card
    context.strokeStyle = midCyan;
    context.strokeRect(14, 98, 72, 46);
    const leftBars = [18, 28, 22, 34, 26, 31, 16];
    leftBars.forEach((h, i) => {
      context.fillStyle = i === 3 ? ice : cyan;
      context.fillRect(20 + i * 9, 138 - h, 6, h);
    });

    // Left bottom segmented status strips
    context.strokeRect(14, 150, 72, 26);
    for (let s = 0; s < 5; s++) {
      context.fillStyle = s < 4 ? cyan : amber;
      context.fillRect(20 + s * 12, 157, 9, 5);
      context.fillStyle = "rgba(63, 216, 255, 0.35)";
      context.fillRect(20 + s * 12, 166, 9, 4);
    }

    // 2. Central large glowing holographic colony topography & orbital reticle
    const cx = 160;
    const cy = 98;
    context.strokeStyle = "rgba(63, 216, 255, 0.35)";
    context.lineWidth = 1;
    context.setLineDash([4, 3]);
    context.beginPath(); context.arc(cx, cy, 62, 0, Math.PI * 2); context.stroke();
    context.setLineDash([]);

    // Tilted orbital trajectory rings around colony globe
    for (const rot of [-0.42, 0.36]) {
      context.strokeStyle = "rgba(127, 232, 255, 0.48)";
      context.beginPath();
      context.ellipse(cx, cy, 66, 20, rot, 0, Math.PI * 2);
      context.stroke();
    }

    // Translucent topographic sphere body + sculpted terrain shapes inside
    const mapGrad = context.createRadialGradient(cx - 10, cy - 12, 6, cx, cy, 48);
    mapGrad.addColorStop(0, "rgba(127, 232, 255, 0.42)");
    mapGrad.addColorStop(0.6, "rgba(31, 146, 184, 0.34)");
    mapGrad.addColorStop(1, "rgba(10, 44, 66, 0.72)");
    context.fillStyle = mapGrad;
    context.beginPath(); context.arc(cx, cy, 48, 0, Math.PI * 2); context.fill();

    // Stylized Jezero basin & ridge contours inside the holographic sphere
    context.save();
    context.beginPath(); context.arc(cx, cy, 47, 0, Math.PI * 2); context.clip();
    context.fillStyle = "rgba(95, 228, 255, 0.38)";
    context.beginPath();
    context.moveTo(cx - 42, cy - 8);
    context.lineTo(cx - 18, cy - 28);
    context.lineTo(cx + 8, cy - 22);
    context.lineTo(cx + 26, cy - 32);
    context.lineTo(cx + 42, cy - 4);
    context.lineTo(cx + 18, cy + 12);
    context.lineTo(cx - 14, cy + 6);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(cx - 30, cy + 16);
    context.lineTo(cx - 4, cy + 10);
    context.lineTo(cx + 22, cy + 20);
    context.lineTo(cx + 34, cy + 36);
    context.lineTo(cx - 16, cy + 40);
    context.closePath();
    context.fill();

    context.strokeStyle = ice;
    context.lineWidth = 1.1;
    context.stroke();
    context.strokeStyle = "rgba(63, 216, 255, 0.25)";
    for (let r = 18; r <= 36; r += 18) {
      context.beginPath(); context.arc(cx, cy, r, 0, Math.PI * 2); context.stroke();
    }
    context.restore();

    context.strokeStyle = cyan;
    context.lineWidth = 2;
    context.beginPath(); context.arc(cx, cy, 48, 0, Math.PI * 2); context.stroke();

    // Glowing habitat links & beacon waypoints overlaid on central hologram
    const sites: [number, number, string][] = [
      [cx - 22, cy - 12, ice],
      [cx + 18, cy - 16, cyan],
      [cx + 24, cy + 14, cyan],
      [cx - 12, cy + 22, amber],
    ];
    context.strokeStyle = "rgba(221, 247, 255, 0.72)";
    context.lineWidth = 1.1;
    context.beginPath();
    for (const [sx, sy] of sites) { context.moveTo(cx, cy); context.lineTo(sx, sy); }
    context.stroke();
    circle(context, cx, cy, 4.2, ice);
    for (const [sx, sy, col] of sites) {
      circle(context, sx, sy, 3.2, col);
      context.strokeStyle = cyan;
      context.beginPath(); context.arc(sx, sy, 6, 0, Math.PI * 2); context.stroke();
    }

    // Bottom horizontal mission timeline bar
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(98, 166, 124, 10);
    context.fillStyle = cyan;
    context.fillRect(101, 168, 86, 6);
    context.fillStyle = ice;
    context.fillRect(187, 168, 12, 6);

    // 3. Right telemetry column: donut gauge + horizontal power bars + continuous waveform plot
    context.strokeStyle = midCyan;
    context.strokeRect(234, 24, 72, 46);
    context.strokeStyle = "rgba(63, 216, 255, 0.28)";
    context.lineWidth = 5;
    context.beginPath(); context.arc(256, 47, 13, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = cyan;
    context.beginPath(); context.arc(256, 47, 13, -Math.PI / 2, Math.PI * 0.95); context.stroke();
    context.fillStyle = ice;
    context.fillRect(277, 36, 22, 4);
    context.fillStyle = cyan;
    context.fillRect(277, 45, 16, 4);
    context.fillRect(277, 54, 20, 4);

    context.lineWidth = 1;
    context.strokeStyle = midCyan;
    context.strokeRect(234, 76, 72, 46);
    [54, 42, 60, 34].forEach((w, i) => {
      context.fillStyle = "rgba(63, 216, 255, 0.20)";
      context.fillRect(240, 84 + i * 9, 60, 5);
      context.fillStyle = i === 2 ? ice : cyan;
      context.fillRect(240, 84 + i * 9, w, 5);
    });

    context.strokeStyle = midCyan;
    context.strokeRect(234, 128, 72, 48);
    const wave: [number, number][] = [
      [240, 166], [250, 152], [260, 158], [270, 141], [280, 147], [290, 136], [300, 144],
    ];
    context.fillStyle = "rgba(63, 216, 255, 0.22)";
    context.beginPath();
    context.moveTo(240, 172);
    for (const [wx, wy] of wave) context.lineTo(wx, wy);
    context.lineTo(300, 172);
    context.closePath();
    context.fill();
    context.strokeStyle = ice;
    context.lineWidth = 1.5;
    context.beginPath();
    wave.forEach(([wx, wy], i) => (i ? context.lineTo(wx, wy) : context.moveTo(wx, wy)));
    context.stroke();
    for (const [wx, wy] of wave) circle(context, wx, wy, 2, cyan);
  } else if (type === "energy") {
    // Sleek holographic Mars Colony Microgrid & Solar Storage Telemetry HUD
    const ice = "#E4FAFF";
    const coral = "#FF7E5F";
    drawAeroShell(context, "POWER GRID // 42 kW SOLAR BUS", cyan);
    // Left: 32-column harmonic load spectrum + smooth power output curve
    context.strokeStyle = "rgba(63, 216, 255, 0.36)";
    context.strokeRect(12, 26, 192, 152);
    for (let i = 0; i < 32; i++) {
      const u = i / 31;
      const h = 16 + Math.sin(u * Math.PI) * 56 + ((i * 13) % 11);
      const colG = context.createLinearGradient(0, 170 - h, 0, 170);
      colG.addColorStop(0, h > 64 ? ice : cyan);
      colG.addColorStop(1, "rgba(14, 72, 104, 0.28)");
      context.fillStyle = colG;
      context.fillRect(18 + i * 5.7, 170 - h, 3.6, h);
    }
    context.strokeStyle = ice; context.lineWidth = 1.3;
    context.beginPath();
    for (let s = 0; s <= 180; s += 3) {
      const u = s / 180;
      const y = 84 - Math.sin(u * Math.PI * 1.4) * 28 - Math.sin(u * Math.PI * 5) * 6;
      if (s === 0) context.moveTo(18 + s, y); else context.lineTo(18 + s, y);
    }
    context.stroke();
    context.fillStyle = "rgba(180, 236, 255, 0.78)"; context.font = "bold 7.5px monospace";
    context.fillText("SOLAR ARRAY + Li-S STORAGE", 18, 39);
    // Right: Storage ring gauge + bus load cards
    context.fillStyle = "rgba(6, 24, 38, 0.72)";
    context.fillRect(210, 26, 98, 86);
    context.strokeStyle = "rgba(63, 216, 255, 0.40)";
    context.strokeRect(210, 26, 98, 86);
    context.strokeStyle = "rgba(63, 216, 255, 0.18)"; context.lineWidth = 5;
    context.beginPath(); context.arc(259, 68, 24, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = cyan;
    context.beginPath(); context.arc(259, 68, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.56); context.stroke();
    context.fillStyle = ice; context.font = "bold 12px monospace";
    context.fillText("78%", 247, 72);
    context.fillStyle = "rgba(180, 236, 255, 0.75)"; context.font = "bold 7px monospace";
    context.fillText("CHARGE", 245, 105);

    context.fillStyle = "rgba(8, 30, 46, 0.85)";
    context.fillRect(210, 118, 98, 60);
    context.strokeStyle = "rgba(63, 216, 255, 0.40)"; context.lineWidth = 0.9;
    context.strokeRect(210, 118, 98, 60);
    [["GEN", "42 kW", 76, ice], ["HAB", "18 kW", 44, cyan], ["EVA", "09 kW", 24, coral]].forEach(([lbl, val, wBar, col], idx) => {
      const y = 131 + idx * 17;
      context.fillStyle = ice; context.font = "bold 7.2px monospace";
      context.fillText(String(lbl), 216, y);
      context.fillStyle = String(col); context.fillText(String(val), 270, y);
      context.fillStyle = "rgba(63, 216, 255, 0.16)"; context.fillRect(216, y + 3, 84, 3);
      context.fillStyle = String(col); context.fillRect(216, y + 3, Number(wBar), 3);
    });
  } else if (type === "communications") {
    // Sleek holographic deep-space interferometry & parabolic dish telemetry HUD (asymmetric 2-zone aerospace UI).
    const ice = "#E4FAFF";
    const midCyan = "rgba(63, 216, 255, 0.52)";
    const dimCyan = "rgba(63, 216, 255, 0.16)";
    const coral = "#FF7E5F";

    // Deep obsidian aerospace glass backdrop + subtle radial center glow
    context.fillStyle = "#030B14";
    context.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const bgGrad = context.createRadialGradient(112, 82, 12, 140, 96, 210);
    bgGrad.addColorStop(0, "#0C2B42");
    bgGrad.addColorStop(0.55, "#061726");
    bgGrad.addColorStop(1, "#030A12");
    context.fillStyle = bgGrad;
    context.fillRect(5, 5, SCREEN_WIDTH - 10, SCREEN_HEIGHT - 10);

    // Ultra-fine coordinate micro-grid
    context.strokeStyle = "rgba(63, 216, 255, 0.065)";
    context.lineWidth = 0.6;
    for (let gx = 16; gx < SCREEN_WIDTH - 8; gx += 14) {
      context.beginPath(); context.moveTo(gx, 10); context.lineTo(gx, SCREEN_HEIGHT - 10); context.stroke();
    }
    for (let gy = 16; gy < SCREEN_HEIGHT - 8; gy += 14) {
      context.beginPath(); context.moveTo(10, gy); context.lineTo(SCREEN_WIDTH - 10, gy); context.stroke();
    }

    // Minimalist L-corner framing brackets & sleek top telemetry hairline
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);
    context.strokeStyle = ice;
    context.lineWidth = 1.6;
    for (const [cx, cy, dx, dy] of [
      [8, 8, 12, 12], [SCREEN_WIDTH - 8, 8, -12, 12],
      [8, SCREEN_HEIGHT - 8, 12, -12], [SCREEN_WIDTH - 8, SCREEN_HEIGHT - 8, -12, -12],
    ]) {
      context.beginPath();
      context.moveTo(cx + dx, cy); context.lineTo(cx, cy); context.lineTo(cx, cy + dy);
      context.stroke();
    }

    // Thin top strip with micro-bars (clean, zero visual clutter)
    context.fillStyle = "rgba(10, 38, 58, 0.78)";
    context.fillRect(10, 10, SCREEN_WIDTH - 20, 13);
    circle(context, 16, 16.5, 2.3, cyan);
    context.fillStyle = ice;
    context.font = "bold 8.5px monospace";
    context.fillText("DSN // X-BAND 8.4 GHz", 23, 19.5);
    for (let i = 0; i < 6; i++) {
      context.fillStyle = i < 5 ? (i === 4 ? ice : cyan) : "rgba(63, 216, 255, 0.25)";
      context.fillRect(256 + i * 8, 14.5, 5, 4);
    }

    // === ZONE 1 (LEFT 62%): 3D Perspective Holographic Orbital Relay + High-Density SDR Waterfall ===
    context.strokeStyle = "rgba(63, 216, 255, 0.34)";
    context.lineWidth = 0.9;
    context.strokeRect(12, 26, 194, 152);

    // Upper orbital projection clipped cleanly inside x:13..205, y:27..128
    context.save();
    context.beginPath(); context.rect(13, 27, 192, 101); context.clip();

    // Tilted 3D heliocentric orbital ellipses + faint radial azimuth spokes
    const sunX = 110, sunY = 104;
    const sunGlow = context.createRadialGradient(sunX, sunY, 1, sunX, sunY, 26);
    sunGlow.addColorStop(0, "rgba(228, 250, 255, 0.70)");
    sunGlow.addColorStop(0.35, "rgba(63, 216, 255, 0.24)");
    sunGlow.addColorStop(1, "rgba(63, 216, 255, 0)");
    context.fillStyle = sunGlow;
    context.fillRect(sunX - 28, sunY - 28, 56, 56);
    circle(context, sunX, sunY, 3, ice);

    context.strokeStyle = "rgba(63, 216, 255, 0.14)";
    context.lineWidth = 0.7;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(sunX, sunY);
      context.lineTo(sunX + Math.cos(ang) * 110, sunY + Math.sin(ang) * 44);
      context.stroke();
    }
    for (const [rx, ry, alpha] of [[38, 15, 0.22], [68, 26, 0.36], [96, 36, 0.44]] as const) {
      context.strokeStyle = `rgba(63, 216, 255, ${alpha})`;
      context.lineWidth = rx === 96 ? 1.1 : 0.8;
      context.beginPath();
      context.ellipse(sunX, sunY, rx, ry, -0.10, 0, Math.PI * 2);
      context.stroke();
    }

    // Wireframe holographic orbital nodes (Earth rear-left on r=68, Mars front-right on r=96)
    const drawHoloNode = (nx: number, ny: number, r: number, accentCol: string) => {
      const halo = context.createRadialGradient(nx, ny, 1, nx, ny, r * 2.1);
      halo.addColorStop(0, "rgba(63, 216, 255, 0.32)");
      halo.addColorStop(1, "rgba(63, 216, 255, 0)");
      context.fillStyle = halo;
      context.beginPath(); context.arc(nx, ny, r * 2.1, 0, Math.PI * 2); context.fill();

      context.strokeStyle = accentCol;
      context.lineWidth = 1.1;
      context.beginPath(); context.arc(nx, ny, r, 0, Math.PI * 2); context.stroke();
      context.strokeStyle = "rgba(228, 250, 255, 0.45)";
      context.lineWidth = 0.7;
      context.beginPath(); context.ellipse(nx, ny, r, r * 0.38, -0.25, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.ellipse(nx, ny, r * 0.42, r, -0.25, 0, Math.PI * 2); context.stroke();
      // Precision targeting crosshair ticks
      context.strokeStyle = accentCol;
      context.lineWidth = 0.9;
      for (const [tx, ty] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        context.beginPath();
        context.moveTo(nx + tx * (r + 2), ny + ty * (r + 2));
        context.lineTo(nx + tx * (r + 6), ny + ty * (r + 6));
        context.stroke();
      }
      circle(context, nx, ny, 2.2, ice);
    };

    const ex = 50, ey = 80;
    const mx = 176, my = 66;

    // Collimated optical/RF carrier beam cone + geodesic spline + propagating wavefront crescents
    context.fillStyle = "rgba(63, 216, 255, 0.11)";
    context.beginPath();
    context.moveTo(ex, ey);
    context.quadraticCurveTo(114, 34, mx, my - 9);
    context.lineTo(mx, my + 9);
    context.quadraticCurveTo(114, 52, ex, ey);
    context.closePath();
    context.fill();

    // Twin hairline Fresnel phase envelopes
    context.strokeStyle = "rgba(63, 216, 255, 0.30)";
    context.lineWidth = 0.75;
    context.setLineDash([3, 3]);
    context.beginPath(); context.moveTo(ex + 6, ey - 3); context.quadraticCurveTo(114, 36, mx - 8, my - 6); context.stroke();
    context.beginPath(); context.moveTo(ex + 6, ey + 3); context.quadraticCurveTo(114, 50, mx - 8, my + 6); context.stroke();
    context.setLineDash([]);

    // Core luminous carrier beam
    const beamGrad = context.createLinearGradient(ex, ey, mx, my);
    beamGrad.addColorStop(0, cyan);
    beamGrad.addColorStop(0.55, ice);
    beamGrad.addColorStop(1, coral);
    context.strokeStyle = beamGrad;
    context.lineWidth = 1.6;
    context.beginPath(); context.moveTo(ex, ey); context.quadraticCurveTo(114, 43, mx, my); context.stroke();

    // Propagating wavefront crescent arcs along the signal beam
    for (let k = 0; k < 5; k++) {
      const t = 0.20 + k * 0.16;
      const omt = 1 - t;
      const wx = omt * omt * ex + 2 * omt * t * 114 + t * t * mx;
      const wy = omt * omt * ey + 2 * omt * t * 43 + t * t * my;
      const rad = 5 + k * 1.4;
      context.strokeStyle = k === 3 ? ice : `rgba(63, 216, 255, ${0.35 + k * 0.11})`;
      context.lineWidth = k === 3 ? 1.5 : 1;
      context.beginPath();
      context.arc(wx, wy, rad, -0.75, 0.75);
      context.stroke();
    }

    drawHoloNode(ex, ey, 9.5, cyan);
    drawHoloNode(mx, my, 11, coral);

    // Subtle fine micro-callout coordinates (hairline leader ticks, no chunky blocks)
    context.strokeStyle = "rgba(228, 250, 255, 0.55)";
    context.lineWidth = 0.8;
    context.beginPath(); context.moveTo(ex, ey - 16); context.lineTo(ex + 8, 40); context.lineTo(ex + 38, 40); context.stroke();
    context.beginPath(); context.moveTo(mx, my - 17); context.lineTo(mx - 8, 40); context.lineTo(mx - 36, 40); context.stroke();
    context.fillStyle = ice;
    context.font = "bold 8.5px monospace";
    context.fillText("EARTH", ex + 10, 37);
    context.fillStyle = coral;
    context.fillText("MARS", mx - 33, 37);
    context.restore();

    // Divider hairline + High-Density SDR Spectral Waterfall (46 fine frequency columns)
    context.strokeStyle = "rgba(63, 216, 255, 0.35)";
    context.lineWidth = 0.8;
    context.beginPath(); context.moveTo(12, 129); context.lineTo(206, 129); context.stroke();
    context.fillStyle = "rgba(4, 18, 30, 0.82)";
    context.fillRect(13, 130, 192, 47);

    // Horizontal threshold hairline
    context.strokeStyle = "rgba(63, 216, 255, 0.18)";
    context.setLineDash([2, 3]);
    context.beginPath(); context.moveTo(16, 146); context.lineTo(202, 146); context.stroke();
    context.setLineDash([]);

    for (let i = 0; i < 46; i++) {
      const u = i / 45;
      const peakMain = Math.exp(-Math.pow((u - 0.52) / 0.085, 2)) * 34;
      const sideLobeL = Math.exp(-Math.pow((u - 0.30) / 0.06, 2)) * 15;
      const sideLobeR = Math.exp(-Math.pow((u - 0.74) / 0.07, 2)) * 18;
      const floorNoise = 3 + ((i * 19 + 7) % 6) * 0.9;
      const h = Math.min(40, peakMain + sideLobeL + sideLobeR + floorNoise);
      const bx = 16 + i * 4;
      const colGrad = context.createLinearGradient(0, 174 - h, 0, 174);
      colGrad.addColorStop(0, h > 28 ? ice : cyan);
      colGrad.addColorStop(0.55, "rgba(63, 216, 255, 0.58)");
      colGrad.addColorStop(1, "rgba(14, 72, 104, 0.30)");
      context.fillStyle = colGrad;
      context.fillRect(bx, 174 - h, 2.6, h);
    }
    // Crisp lock cursor over carrier peak
    const peakX = 16 + 23 * 4 + 1.3;
    context.strokeStyle = coral;
    context.lineWidth = 0.8;
    context.beginPath(); context.moveTo(peakX, 132); context.lineTo(peakX, 174); context.stroke();
    circle(context, peakX, 136, 2, coral);

    // === ZONE 2 (RIGHT 32%): Stacked Sleek Aerospace Instrument Cards ===
    // Card 1: 3D Wireframe Parabolic High-Gain Dish Vector Hologram (`y: 26..92`)
    context.fillStyle = "rgba(6, 24, 38, 0.65)";
    context.fillRect(212, 26, 96, 66);
    context.strokeStyle = "rgba(63, 216, 255, 0.38)";
    context.lineWidth = 0.9;
    context.strokeRect(212, 26, 96, 66);

    const dx = 252, dy = 64;
    // Fine azimuth degree arc behind dish
    context.strokeStyle = dimCyan;
    context.lineWidth = 0.8;
    context.beginPath(); context.arc(dx + 6, dy - 4, 27, -2.5, 0.45); context.stroke();
    for (let t = 0; t < 7; t++) {
      const ta = -2.35 + t * 0.44;
      context.beginPath();
      context.moveTo(dx + 6 + Math.cos(ta) * 25, dy - 4 + Math.sin(ta) * 25);
      context.lineTo(dx + 6 + Math.cos(ta) * 29, dy - 4 + Math.sin(ta) * 29);
      context.stroke();
    }

    // Pedestal base & tilted wireframe parabolic reflector dish
    context.strokeStyle = midCyan;
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(dx - 12, 86); context.lineTo(dx + 10, 86);
    context.moveTo(dx - 5, 86); context.lineTo(dx - 1, 72);
    context.moveTo(dx + 4, 86); context.lineTo(dx + 1, 72);
    context.stroke();

    // Parabolic dish back bowl + wireframe ribs + glowing rim ellipse
    context.save();
    context.translate(dx, dy);
    context.rotate(-0.62);
    context.fillStyle = "rgba(63, 216, 255, 0.12)";
    context.beginPath();
    context.moveTo(-20, 0);
    context.quadraticCurveTo(0, 15, 20, 0);
    context.ellipse(0, 0, 20, 7, 0, 0, Math.PI, true);
    context.fill();

    context.strokeStyle = cyan;
    context.lineWidth = 1.2;
    context.beginPath(); context.ellipse(0, 0, 20, 6.8, 0, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = "rgba(63, 216, 255, 0.45)";
    context.lineWidth = 0.75;
    for (const rib of [-12, -5, 5, 12]) {
      context.beginPath();
      context.moveTo(rib, 0);
      context.quadraticCurveTo(rib * 0.4, 9, 0, 11);
      context.stroke();
    }
    // Feedhorn tripod & glowing focal transmitter point
    context.strokeStyle = ice;
    context.lineWidth = 0.85;
    for (const fx of [-14, 0, 14]) {
      context.beginPath(); context.moveTo(fx, 0); context.lineTo(0, -14); context.stroke();
    }
    circle(context, 0, -14, 2.2, ice);
    // Collimated RF emission wavefront arcs shooting from focal feedhorn
    for (const wr of [8, 14, 20]) {
      context.strokeStyle = wr === 8 ? ice : "rgba(63, 216, 255, 0.48)";
      context.lineWidth = 0.9;
      context.beginPath();
      context.arc(0, -14, wr, -Math.PI * 0.72, -Math.PI * 0.28);
      context.stroke();
    }
    context.restore();

    // Card 2: Smooth 80-Sample Dual-Channel Modulated Carrier Oscilloscope (`y: 97..142`)
    context.fillStyle = "rgba(6, 24, 38, 0.65)";
    context.fillRect(212, 97, 96, 45);
    context.strokeStyle = "rgba(63, 216, 255, 0.38)";
    context.lineWidth = 0.9;
    context.strokeRect(212, 97, 96, 45);

    // Oscilloscope center reticle
    context.strokeStyle = "rgba(63, 216, 255, 0.14)";
    context.lineWidth = 0.6;
    context.beginPath();
    context.moveTo(215, 119.5); context.lineTo(305, 119.5);
    context.moveTo(260, 100); context.lineTo(260, 139);
    context.stroke();

    // Secondary soft quadrature wave (filled)
    context.fillStyle = "rgba(63, 216, 255, 0.14)";
    context.beginPath();
    context.moveTo(216, 119.5);
    for (let s = 0; s <= 88; s += 1.5) {
      const u = s / 88;
      const env = Math.sin(u * Math.PI);
      const y = 119.5 - Math.cos(u * Math.PI * 6.5) * 14.5 * env * env;
      context.lineTo(216 + s, y);
    }
    context.lineTo(304, 119.5);
    context.closePath();
    context.fill();

    // Primary razor-sharp smooth RF carrier waveform
    context.strokeStyle = ice;
    context.lineWidth = 1.25;
    context.beginPath();
    for (let s = 0; s <= 88; s += 1.2) {
      const u = s / 88;
      const env = Math.sin(u * Math.PI);
      const y = 119.5 - Math.sin(u * Math.PI * 9.0) * 15.5 * (0.25 + 0.75 * env * env);
      if (s === 0) context.moveTo(216 + s, y); else context.lineTo(216 + s, y);
    }
    context.stroke();

    // Card 3: Minimalist Frosted-Glass Delay Telemetry Strip (`y: 147..178`)
    context.fillStyle = "rgba(8, 30, 46, 0.85)";
    context.fillRect(212, 147, 96, 31);
    context.strokeStyle = midCyan;
    context.lineWidth = 0.9;
    context.strokeRect(212, 147, 96, 31);

    circle(context, 220, 158, 2.2, coral);
    context.fillStyle = "rgba(180, 236, 255, 0.75)";
    context.font = "bold 7px monospace";
    context.fillText("DELAY", 226, 160.5);
    context.fillStyle = ice;
    context.font = "bold 13px monospace";
    context.fillText("12:40", 260, 162);

    // Thin precision progress filament (no clunky yellow box)
    context.fillStyle = "rgba(63, 216, 255, 0.16)";
    context.fillRect(218, 169, 84, 3.5);
    const progGrad = context.createLinearGradient(218, 0, 278, 0);
    progGrad.addColorStop(0, "rgba(63, 216, 255, 0.45)");
    progGrad.addColorStop(0.82, cyan);
    progGrad.addColorStop(1, ice);
    context.fillStyle = progGrad;
    context.fillRect(218, 169, 60, 3.5);
    context.fillStyle = coral;
    context.fillRect(277, 168.5, 4, 4.5);
  } else if (type === "greenhouse") {
    // Sleek holographic Bio-Hydroponics & PAR Growth Telemetry HUD
    const ice = "#E4FAFF";
    const mint = "#58E8A4";
    drawAeroShell(context, "BIO-DOME // HYDROPONIC TELEMETRY", mint);
    context.strokeStyle = "rgba(88, 232, 164, 0.36)";
    context.strokeRect(12, 26, 192, 152);
    // 3 wireframe hydroponic bay pods with glowing leaf silhouettes
    for (let b = 0; b < 3; b++) {
      const bx = 46 + b * 62;
      context.strokeStyle = "rgba(88, 232, 164, 0.55)"; context.lineWidth = 1;
      context.strokeRect(bx - 24, 38, 48, 80);
      context.fillStyle = "rgba(88, 232, 164, 0.14)";
      context.fillRect(bx - 23, 39, 46, 78);
      // Stylized botanical wireframe stem & paired leaves
      context.strokeStyle = mint; context.lineWidth = 1.3;
      context.beginPath(); context.moveTo(bx, 110); context.lineTo(bx, 60); context.stroke();
      for (const [dy, side] of [[72, -1], [86, 1], [98, -1]] as const) {
        context.fillStyle = "rgba(88, 232, 164, 0.42)";
        context.beginPath();
        context.ellipse(bx + side * 11, dy, 10, 4.5, side * -0.45, 0, Math.PI * 2);
        context.fill(); context.stroke();
      }
      context.fillStyle = ice; context.font = "bold 7.2px monospace";
      context.fillText(`BAY 0${b + 1}`, bx - 14, 114);
    }
    // Smooth PAR light & O2 generation curve along bottom of left panel
    context.strokeStyle = cyan; context.lineWidth = 1.2;
    context.beginPath();
    for (let s = 0; s <= 176; s += 2) {
      const u = s / 176;
      const y = 152 - Math.sin(u * Math.PI * 3.2) * 14 * Math.sin(u * Math.PI);
      if (s === 0) context.moveTo(20 + s, y); else context.lineTo(20 + s, y);
    }
    context.stroke();
    // Right telemetry cards
    [["H2O LOOP", "98%", 78, cyan], ["PAR LED", "420 uM", 64, mint], ["CO2 MIX", "0.12%", 52, ice], ["CYCLE", "SOL 04", 70, mint]].forEach(([lbl, val, wBar, col], i) => {
      const y = 26 + i * 39;
      context.fillStyle = "rgba(6, 26, 36, 0.78)"; context.fillRect(210, y, 98, 34);
      context.strokeStyle = "rgba(88, 232, 164, 0.36)"; context.strokeRect(210, y, 98, 34);
      context.fillStyle = String(col); context.fillRect(210, y, 3, 34);
      context.fillStyle = ice; context.font = "bold 7.5px monospace";
      context.fillText(String(lbl), 218, y + 13);
      context.fillStyle = String(col); context.fillText(String(val), 266, y + 13);
      context.fillStyle = "rgba(63, 216, 255, 0.16)"; context.fillRect(218, y + 21, 82, 4);
      context.fillStyle = String(col); context.fillRect(218, y + 21, Number(wBar), 4);
    });
  } else if (type === "solar-alert") {
    // Sleek aerospace Solar Particle Event (SPE) Radiation Alert HUD
    const ice = "#E4FAFF";
    const coral = "#FF6B4A";
    drawAeroShell(context, "RAD-WARN // SOLAR PARTICLE EVENT", coral);
    context.strokeStyle = "rgba(255, 107, 74, 0.48)";
    context.strokeRect(12, 26, 192, 152);
    // Wireframe solar flare limb + coronal shock wavefront arcs
    const sx = 46, sy = 102;
    const flareGlow = context.createRadialGradient(sx, sy, 6, sx, sy, 54);
    flareGlow.addColorStop(0, "rgba(255, 166, 70, 0.65)");
    flareGlow.addColorStop(0.45, "rgba(255, 107, 74, 0.22)");
    flareGlow.addColorStop(1, "rgba(255, 107, 74, 0)");
    context.fillStyle = flareGlow;
    context.fillRect(13, 27, 180, 150);
    context.strokeStyle = coral; context.lineWidth = 1.4;
    context.beginPath(); context.arc(sx, sy, 22, -Math.PI * 0.6, Math.PI * 0.6); context.stroke();
    for (const r of [42, 68, 98, 128]) {
      context.strokeStyle = r === 98 ? ice : "rgba(255, 107, 74, 0.50)";
      context.lineWidth = r === 98 ? 1.5 : 1;
      context.setLineDash(r === 68 ? [4, 3] : []);
      context.beginPath(); context.arc(sx, sy, r, -0.58, 0.58); context.stroke();
    }
    context.setLineDash([]);
    // Mars colony shield arc & target dot on right
    context.strokeStyle = cyan; context.lineWidth = 1.4;
    context.beginPath(); context.arc(178, sy, 18, Math.PI * 0.68, Math.PI * 1.32); context.stroke();
    circle(context, 178, sy, 4, ice);
    context.fillStyle = coral; context.font = "bold 8px monospace";
    context.fillText("CME FLUX  X4.2", 22, 42);
    // Right shelter & airlock interlocks
    [["STATUS", "STORM ACTIVE", coral], ["ACTION", "ENTER SHELTER", amber], ["AIRLOCK", "SEALED 101kPa", cyan], ["SHIELD", "REGOLITH OK", "#58E8A4"]].forEach(([lbl, val, col], i) => {
      const y = 26 + i * 39;
      context.fillStyle = "rgba(26, 16, 22, 0.82)"; context.fillRect(210, y, 98, 34);
      context.strokeStyle = String(col); context.lineWidth = 0.9; context.strokeRect(210, y, 98, 34);
      context.fillStyle = String(col); context.fillRect(210, y, 3, 34);
      context.fillStyle = "rgba(228, 250, 255, 0.72)"; context.font = "bold 7px monospace";
      context.fillText(String(lbl), 218, y + 12);
      context.fillStyle = String(col); context.font = "bold 8.2px monospace";
      context.fillText(String(val), 218, y + 26);
    });
  } else {
    // Sleek holographic aerospace diagnostics terminal or canteen nutrition display
    const ice = "#E4FAFF";
    const isTerminal = type === "terminal";
    drawAeroShell(context, isTerminal ? "SYS-DIAG // LIFE SUPPORT BUS" : "GALLEY // DAILY RATION MATRIX", cyan);
    const rows: [string, string, number, string][] = isTerminal
      ? [
        ["O2 PARTIAL", "21.2 %", 86, cyan],
        ["CABIN PRESS", "101.3 kPa", 94, ice],
        ["CO2 SCRUB", "0.04 %", 78, "#58E8A4"],
        ["THERMAL BUS", "21.4 °C", 82, cyan],
      ]
      : [
        ["01 HYDROPONIC SOUP", "340 kcal", 74, "#58E8A4"],
        ["02 PROTEIN BOWL", "520 kcal", 88, cyan],
        ["03 VITAMIN SHAKE", "210 kcal", 62, ice],
        ["04 HYDRATION MIX", "0.5 L", 92, cyan],
      ];
    rows.forEach(([label, val, pct, col], i) => {
      const y = 30 + i * 36;
      context.fillStyle = "rgba(6, 24, 38, 0.76)";
      context.fillRect(14, y, 292, 30);
      context.strokeStyle = "rgba(63, 216, 255, 0.34)";
      context.strokeRect(14, y, 292, 30);
      context.fillStyle = col; context.fillRect(14, y, 3, 30);
      context.fillStyle = ice; context.font = "bold 8.5px monospace";
      context.fillText(label, 24, y + 13);
      context.fillStyle = col; context.fillText(val, 232, y + 13);
      context.fillStyle = "rgba(63, 216, 255, 0.16)"; context.fillRect(24, y + 20, 270, 3.5);
      context.fillStyle = col; context.fillRect(24, y + 20, (270 * pct) / 100, 3.5);
    });
  }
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
    if (isBridge(type)) {
      paintBridge(canvas, type);
      canvases.set(type, canvas);
      drawCell(canvas, index);
      return;
    }
    const context = canvas.getContext("2d")!;
    context.save();
    context.scale(ATLAS_SCALE, ATLAS_SCALE);
    const bg = context.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
    bg.addColorStop(0, "#153D56");
    bg.addColorStop(0.55, "#113247");
    bg.addColorStop(1, "#0E283A");
    context.fillStyle = bg;
    context.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    if (type === "dispenser") {
      context.strokeStyle = "rgba(63, 216, 255, 0.16)";
      context.lineWidth = 1;
      for (let gx = 40; gx < SCREEN_WIDTH; gx += 40) {
        context.beginPath(); context.moveTo(gx, 8); context.lineTo(gx, SCREEN_HEIGHT - 8); context.stroke();
      }
      for (let gy = 42; gy < SCREEN_HEIGHT; gy += 36) {
        context.beginPath(); context.moveTo(8, gy); context.lineTo(SCREEN_WIDTH - 8, gy); context.stroke();
      }
      context.strokeStyle = paletteHex("cyan");
      context.lineWidth = 2;
      context.strokeRect(7, 7, 306, 178);
      context.fillStyle = paletteHex("cyan");
      context.font = "bold 15px monospace";
      context.fillText(type.replaceAll("-", " ").toUpperCase(), 20, 32);
    }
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
  materials.M_screen.map = texture;
  materials.M_screen.needsUpdate = true;
  return {
    canvases, sheet, texture,
    repaintBridge() {
      for (const type of bridgeScreenTypes) {
        const canvas = canvases.get(type)!;
        paintBridge(canvas, type);
        drawCell(canvas, screenTypes.indexOf(type));
      }
      texture.needsUpdate = true;
    },
  };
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

  const cyan = paletteHex("cyan");
  const amber = paletteHex("warning");
  const green = paletteHex("leaf");
  const oxide = paletteHex("oxide");

  ctx.fillStyle = "#071824";
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  const bg = ctx.createLinearGradient(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  bg.addColorStop(0, "#0A2334");
  bg.addColorStop(0.55, "#0F3147");
  bg.addColorStop(1, "#081C2B");
  ctx.fillStyle = bg;
  ctx.fillRect(6, 6, SCREEN_WIDTH - 12, SCREEN_HEIGHT - 12);

  ctx.strokeStyle = "rgba(63, 216, 255, 0.12)";
  ctx.lineWidth = 0.75;
  for (let gx = 16; gx < SCREEN_WIDTH - 10; gx += 16) {
    ctx.beginPath(); ctx.moveTo(gx, 10); ctx.lineTo(gx, SCREEN_HEIGHT - 10); ctx.stroke();
  }
  for (let gy = 16; gy < SCREEN_HEIGHT - 10; gy += 16) {
    ctx.beginPath(); ctx.moveTo(10, gy); ctx.lineTo(SCREEN_WIDTH - 10, gy); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(63, 216, 255, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);

  if (key === "polar-zones") {
    // Sleek holographic SHARAD polar ice-cap radar & subsurface core stratigraphy HUD matching NW-13 aerospace UI.
    const ice = "#E4FAFF";
    const midCyan = "rgba(63, 216, 255, 0.50)";
    const coral = "#FF7E5F";

    // Deep obsidian aerospace glass backdrop + subtle polar glow
    ctx.fillStyle = "#030B14";
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const bgGrad = ctx.createRadialGradient(116, 84, 14, 140, 96, 210);
    bgGrad.addColorStop(0, "#0C2C44");
    bgGrad.addColorStop(0.55, "#061726");
    bgGrad.addColorStop(1, "#030A12");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(5, 5, SCREEN_WIDTH - 10, SCREEN_HEIGHT - 10);

    // Ultra-fine coordinate micro-grid
    ctx.strokeStyle = "rgba(63, 216, 255, 0.065)";
    ctx.lineWidth = 0.6;
    for (let gx = 16; gx < SCREEN_WIDTH - 8; gx += 14) {
      ctx.beginPath(); ctx.moveTo(gx, 10); ctx.lineTo(gx, SCREEN_HEIGHT - 10); ctx.stroke();
    }
    for (let gy = 16; gy < SCREEN_HEIGHT - 8; gy += 14) {
      ctx.beginPath(); ctx.moveTo(10, gy); ctx.lineTo(SCREEN_WIDTH - 10, gy); ctx.stroke();
    }

    // Minimalist frame + L-corner targeting brackets
    ctx.strokeStyle = midCyan;
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);
    ctx.strokeStyle = ice;
    ctx.lineWidth = 1.6;
    for (const [cx, cy, dx, dy] of [
      [8, 8, 12, 12], [SCREEN_WIDTH - 8, 8, -12, 12],
      [8, SCREEN_HEIGHT - 8, 12, -12], [SCREEN_WIDTH - 8, SCREEN_HEIGHT - 8, -12, -12],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
      ctx.stroke();
    }

    // Thin top telemetry header bar
    ctx.fillStyle = "rgba(10, 38, 58, 0.78)";
    ctx.fillRect(10, 10, SCREEN_WIDTH - 20, 13);
    circle(ctx, 16, 16.5, 2.3, cyan);
    ctx.fillStyle = ice;
    ctx.font = "bold 8.5px monospace";
    ctx.fillText("CRYO-SAR // NORTH POLAR BASIN", 23, 19.5);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i < 5 ? (i === 4 ? ice : cyan) : "rgba(63, 216, 255, 0.25)";
      ctx.fillRect(256 + i * 8, 14.5, 5, 4);
    }

    // === ZONE 1 (LEFT 62%): Holographic Polar Basin Radar + SHARAD Subsurface Ice Stratigraphy ===
    ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
    ctx.lineWidth = 0.9;
    ctx.strokeRect(12, 26, 194, 152);

    ctx.save();
    ctx.beginPath(); ctx.rect(13, 27, 192, 101); ctx.clip();

    // Layered holographic North Polar Ice Cap topographic contours
    for (const [cx, cy, rx, ry, rot, a] of [
      [118, 92, 86, 46, -0.18, 0.08],
      [126, 86, 62, 34, -0.16, 0.12],
      [146, 74, 42, 24, -0.12, 0.16],
      [160, 68, 22, 13, -0.10, 0.20],
    ] as const) {
      ctx.fillStyle = `rgba(110, 225, 255, ${a * 0.55})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(63, 216, 255, ${a * 1.9})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Concentric radar range arcs from Station NW-19 BASE (bottom-left)
    const bx = 34, by = 114;
    ctx.strokeStyle = "rgba(63, 216, 255, 0.20)";
    ctx.lineWidth = 0.75;
    for (const r of [38, 76, 114, 152]) {
      ctx.beginPath(); ctx.arc(bx, by, r, -Math.PI * 0.55, 0.12); ctx.stroke();
    }
    // Subtle translucent radar sweep wedge
    ctx.fillStyle = "rgba(63, 216, 255, 0.08)";
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, 148, -0.62, -0.22); ctx.closePath(); ctx.fill();

    // Geodesic dashed rover routes: BASE -> Z-01 (near) & BASE -> Z-02 (far)
    const z1x = 96, z1y = 86;
    const z2x = 166, z2y = 66;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = cyan;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(64, 96, z1x, z1y); ctx.stroke();
    ctx.strokeStyle = coral;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(116, 108, z2x, z2y); ctx.stroke();
    ctx.setLineDash([]);

    // Holographic wireframe reticle drawer (matches NW-13 aerospace style)
    const drawTarget = (tx: number, ty: number, r: number, col: string) => {
      const glow = ctx.createRadialGradient(tx, ty, 1, tx, ty, r * 2);
      glow.addColorStop(0, col === coral ? "rgba(255, 126, 95, 0.28)" : "rgba(63, 216, 255, 0.28)");
      glow.addColorStop(1, "rgba(63, 216, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(tx, ty, r * 2, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(228, 250, 255, 0.45)";
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(tx, ty, r * 0.56, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.9;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        ctx.beginPath();
        ctx.moveTo(tx + dx * (r + 2), ty + dy * (r + 2));
        ctx.lineTo(tx + dx * (r + 6), ty + dy * (r + 6));
        ctx.stroke();
      }
      circle(ctx, tx, ty, 2.3, ice);
    };

    // Base hexagon marker
    ctx.strokeStyle = ice; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = bx + Math.cos(a) * 6.5, py = by + Math.sin(a) * 6.5;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    circle(ctx, bx, by, 2, cyan);
    ctx.fillStyle = ice; ctx.font = "bold 7.2px monospace";
    ctx.fillText("BASE", bx - 10, by + 13);

    drawTarget(z1x, z1y, 11, cyan);
    drawTarget(z2x, z2y, 13, coral);

    // Crisp hairline leader callouts (zero clunky pill boxes)
    ctx.strokeStyle = "rgba(228, 250, 255, 0.55)"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(z1x, z1y - 16); ctx.lineTo(z1x - 10, 40); ctx.lineTo(z1x - 54, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(z2x, z2y - 18); ctx.lineTo(z2x - 8, 38); ctx.lineTo(z2x - 54, 38); ctx.stroke();
    ctx.fillStyle = ice; ctx.font = "bold 8px monospace";
    ctx.fillText("Z-01 NEAR", z1x - 53, 37);
    ctx.fillStyle = coral;
    ctx.fillText("Z-02 FAR", z2x - 53, 35.5);
    ctx.restore();

    // Lower SHARAD Subsurface Ground-Penetrating Radar Ice-Depth Profile (`y: 129..177`)
    ctx.strokeStyle = "rgba(63, 216, 255, 0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(12, 129); ctx.lineTo(206, 129); ctx.stroke();
    ctx.fillStyle = "rgba(4, 18, 30, 0.86)";
    ctx.fillRect(13, 130, 192, 47);

    // 46 fine SHARAD subsurface echo columns showing thick deep ice vein under Z-02
    for (let i = 0; i < 46; i++) {
      const u = i / 45;
      const shallowPocket = Math.exp(-Math.pow((u - 0.36) / 0.11, 2)) * 16;
      const deepGlacier = Math.exp(-Math.pow((u - 0.74) / 0.14, 2)) * 34;
      const frost = 5 + Math.sin(u * Math.PI * 5) * 2;
      const depth = Math.min(39, shallowPocket + deepGlacier + frost);
      const colX = 16 + i * 4;
      const g = ctx.createLinearGradient(0, 134, 0, 134 + depth);
      g.addColorStop(0, "rgba(180, 110, 82, 0.45)");
      g.addColorStop(0.25, "rgba(63, 216, 255, 0.42)");
      g.addColorStop(0.85, depth > 26 ? ice : cyan);
      g.addColorStop(1, "rgba(63, 216, 255, 0.12)");
      ctx.fillStyle = g;
      ctx.fillRect(colX, 134, 2.6, depth);
    }
    // Smooth ice-table contour curve & Z-02 lock cursor
    ctx.strokeStyle = ice; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= 45; i++) {
      const u = i / 45;
      const y = 139 + Math.exp(-Math.pow((u - 0.36) / 0.11, 2)) * 16 + Math.exp(-Math.pow((u - 0.74) / 0.14, 2)) * 32;
      if (i === 0) ctx.moveTo(16 + i * 4, Math.min(173, y)); else ctx.lineTo(16 + i * 4, Math.min(173, y));
    }
    ctx.stroke();
    const lockX = 16 + 33 * 4 + 1.3;
    ctx.strokeStyle = coral; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.moveTo(lockX, 131); ctx.lineTo(lockX, 175); ctx.stroke();
    circle(ctx, lockX, 168, 2.2, coral);

    // === ZONE 2 (RIGHT 32%): 3 Sleek Minimalist Polar Telemetry Cards ===
    // Card 1: Sector Z-01 Near (`y: 26..76`)
    ctx.fillStyle = "rgba(6, 24, 38, 0.72)";
    ctx.fillRect(212, 26, 96, 50);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.40)";
    ctx.lineWidth = 0.9;
    ctx.strokeRect(212, 26, 96, 50);
    ctx.fillStyle = cyan;
    ctx.fillRect(212, 26, 3, 50);
    ctx.fillStyle = ice; ctx.font = "bold 9px monospace";
    ctx.fillText("Z-01 NEAR", 220, 38);
    ctx.fillStyle = cyan; ctx.font = "bold 8px monospace";
    ctx.fillText("0.4 KM", 272, 38);
    // Micro telemetry filaments (PWR & ICE)
    ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "7px monospace";
    ctx.fillText("PWR", 220, 53); ctx.fillText("ICE", 220, 66);
    ctx.fillStyle = "rgba(63, 216, 255, 0.16)";
    ctx.fillRect(240, 48, 62, 4); ctx.fillRect(240, 61, 62, 4);
    ctx.fillStyle = cyan;
    ctx.fillRect(240, 48, 18, 4); ctx.fillRect(240, 61, 34, 4);

    // Card 2: Sector Z-02 Far (`y: 81..131`)
    ctx.fillStyle = "rgba(14, 24, 36, 0.78)";
    ctx.fillRect(212, 81, 96, 50);
    ctx.strokeStyle = "rgba(255, 126, 95, 0.48)";
    ctx.lineWidth = 0.9;
    ctx.strokeRect(212, 81, 96, 50);
    ctx.fillStyle = coral;
    ctx.fillRect(212, 81, 3, 50);
    ctx.fillStyle = ice; ctx.font = "bold 9px monospace";
    ctx.fillText("Z-02 FAR", 220, 93);
    ctx.fillStyle = coral; ctx.font = "bold 8px monospace";
    ctx.fillText("2.8 KM", 272, 93);
    ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "7px monospace";
    ctx.fillText("PWR", 220, 108); ctx.fillText("ICE", 220, 121);
    ctx.fillStyle = "rgba(63, 216, 255, 0.16)";
    ctx.fillRect(240, 103, 62, 4); ctx.fillRect(240, 116, 62, 4);
    ctx.fillStyle = coral;
    ctx.fillRect(240, 103, 50, 4);
    ctx.fillStyle = ice;
    ctx.fillRect(240, 116, 58, 4);

    // Card 3: Cryo-Core Thermal & Purity Strip (`y: 136..178`)
    ctx.fillStyle = "rgba(8, 30, 46, 0.85)";
    ctx.fillRect(212, 136, 96, 42);
    ctx.strokeStyle = midCyan;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(212, 136, 96, 42);
    // Mini wireframe ice-core cylinder icon
    ctx.strokeStyle = cyan; ctx.lineWidth = 1;
    ctx.strokeRect(219, 144, 10, 24);
    ctx.beginPath(); ctx.ellipse(224, 144, 5, 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(63, 216, 255, 0.35)";
    ctx.fillRect(220, 152, 8, 15);
    // Crisp numeric readouts
    ctx.fillStyle = ice; ctx.font = "bold 11px monospace";
    ctx.fillText("-68°C", 236, 153);
    ctx.fillStyle = cyan; ctx.font = "bold 8.5px monospace";
    ctx.fillText("H2O  94%", 236, 165);
    ctx.fillStyle = "rgba(63, 216, 255, 0.16)";
    ctx.fillRect(236, 170, 66, 3.5);
    ctx.fillStyle = ice;
    ctx.fillRect(236, 170, 56, 3.5);
    return;
  }

  if (key === "lab-analysis") {
    // Sleek holographic Raman & XRF Spectroscopy Console for NW-10 Science Lab
    const ice = "#E4FAFF";
    const coral = "#FF7E5F";
    drawAeroShell(ctx, "RAMAN-XRF // GEO-CRYO ASSAY", cyan);
    // Left 62%: 46-column high-density Raman spectral waterfall + smooth continuous curve + dual wireframe scan nodes
    ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
    ctx.strokeRect(12, 26, 194, 152);
    // Upper high-res Raman spectroscopy plot (`y: 28..112`)
    for (let i = 0; i < 46; i++) {
      const u = i / 45;
      const pH2O = Math.exp(-Math.pow((u - 0.32) / 0.065, 2)) * 52;
      const pFe = Math.exp(-Math.pow((u - 0.62) / 0.055, 2)) * 38;
      const pSi = Math.exp(-Math.pow((u - 0.80) / 0.075, 2)) * 24;
      const h = Math.min(64, pH2O + pFe + pSi + 4 + ((i * 11) % 5));
      const bx = 16 + i * 4;
      const colG = ctx.createLinearGradient(0, 108 - h, 0, 108);
      colG.addColorStop(0, u > 0.54 && u < 0.70 ? coral : h > 40 ? ice : cyan);
      colG.addColorStop(1, "rgba(14, 72, 104, 0.22)");
      ctx.fillStyle = colG;
      ctx.fillRect(bx, 108 - h, 2.5, h);
    }
    ctx.strokeStyle = ice; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= 45; i++) {
      const u = i / 45;
      const y = 104 - Math.exp(-Math.pow((u - 0.32) / 0.065, 2)) * 52 - Math.exp(-Math.pow((u - 0.62) / 0.055, 2)) * 38 - Math.exp(-Math.pow((u - 0.80) / 0.075, 2)) * 24;
      if (i === 0) ctx.moveTo(16 + i * 4, y); else ctx.lineTo(16 + i * 4, y);
    }
    ctx.stroke();
    ctx.fillStyle = ice; ctx.font = "bold 7.2px monospace";
    ctx.fillText("H2O 3400cm-1", 46, 39);
    ctx.fillStyle = coral;
    ctx.fillText("Fe2O3", 122, 52);

    // Lower dual wireframe sample molecular reticles (`y: 114..176`)
    ctx.strokeStyle = "rgba(63, 216, 255, 0.30)";
    ctx.beginPath(); ctx.moveTo(12, 113); ctx.lineTo(206, 113); ctx.stroke();
    // Ice hexagonal crystal wireframe (left)
    const ix = 62, iy = 146;
    ctx.strokeStyle = cyan; ctx.lineWidth = 1.1;
    for (const r of [18, 10]) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
        const px = ix + Math.cos(a) * r, py = iy + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
    }
    circle(ctx, ix, iy, 2.5, ice);
    ctx.fillStyle = ice; ctx.font = "bold 7.2px monospace";
    ctx.fillText("ICE-01", 20, 127);

    // Hematite/basalt wireframe polygon (right)
    const rx = 152, ry = 146;
    ctx.strokeStyle = coral; ctx.lineWidth = 1.1;
    ctx.beginPath();
    [[0, -18], [16, -8], [13, 14], [-6, 18], [-17, 4], [-11, -14]].forEach(([dx, dy], i) =>
      (i === 0 ? ctx.moveTo(rx + dx, ry + dy) : ctx.lineTo(rx + dx, ry + dy)),
    );
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 126, 95, 0.45)";
    ctx.beginPath(); ctx.moveTo(rx, ry - 18); ctx.lineTo(rx - 6, ry + 18); ctx.moveTo(rx - 17, ry + 4); ctx.lineTo(rx + 16, ry - 8); ctx.stroke();
    circle(ctx, rx, ry, 2.5, coral);
    ctx.fillStyle = coral; ctx.fillText("ROCK-02", 112, 127);

    // Right 32%: Elemental composition cards + Cryo chamber footer
    [["H2O ICE", "94.2%", 76, ice], ["Fe2O3", "61.8%", 50, coral], ["SiO2", "41.0%", 34, cyan]].forEach(([lbl, val, bw, col], idx) => {
      const y = 26 + idx * 38;
      ctx.fillStyle = "rgba(6, 24, 38, 0.76)"; ctx.fillRect(212, y, 96, 33);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.36)"; ctx.strokeRect(212, y, 96, 33);
      ctx.fillStyle = String(col); ctx.fillRect(212, y, 3, 33);
      ctx.fillStyle = ice; ctx.font = "bold 8px monospace"; ctx.fillText(String(lbl), 220, y + 13);
      ctx.fillStyle = String(col); ctx.fillText(String(val), 268, y + 13);
      ctx.fillStyle = "rgba(63, 216, 255, 0.16)"; ctx.fillRect(220, y + 21, 80, 3.5);
      ctx.fillStyle = String(col); ctx.fillRect(220, y + 21, Number(bw), 3.5);
    });
    ctx.fillStyle = "rgba(8, 30, 46, 0.88)"; ctx.fillRect(212, 140, 96, 38);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.45)"; ctx.strokeRect(212, 140, 96, 38);
    ctx.fillStyle = cyan; ctx.font = "bold 7.2px monospace"; ctx.fillText("GLOVEBOX SEALED", 218, 153);
    ctx.fillStyle = ice; ctx.font = "bold 11px monospace"; ctx.fillText("-68°C  OK", 218, 169);
    return;
  }

  if (key === "microscope-scan") {
    // Sleek holographic Optical/Electron Microscopy 400X HUD for NW-10 North Wall
    const ice = "#E4FAFF";
    const coral = "#FF7E5F";
    const mint = "#58E8A4";
    drawAeroShell(ctx, "OPT-SEM // 400X LATTICE SCAN", cyan);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
    ctx.strokeRect(12, 26, 194, 152);
    // Calibrated optical ocular field (`cx=108, cy=102, r=64`)
    const cx = 108, cy = 102;
    const lensGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 66);
    lensGlow.addColorStop(0, "rgba(18, 72, 102, 0.55)");
    lensGlow.addColorStop(0.7, "rgba(8, 34, 52, 0.42)");
    lensGlow.addColorStop(1, "rgba(4, 16, 26, 0.90)");
    ctx.fillStyle = lensGlow;
    ctx.beginPath(); ctx.arc(cx, cy, 64, 0, Math.PI * 2); ctx.fill();
    for (const r of [24, 44, 64]) {
      ctx.strokeStyle = r === 64 ? cyan : "rgba(63, 216, 255, 0.25)";
      ctx.lineWidth = r === 64 ? 1.3 : 0.75;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(63, 216, 255, 0.22)"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(cx - 64, cy); ctx.lineTo(cx + 64, cy); ctx.moveTo(cx, cy - 64); ctx.lineTo(cx, cy + 64); ctx.stroke();
    // Faceted translucent hexagonal ice crystals (HEX-Ih) + glowing internal facets + hematite grains
    for (const [hx, hy, hr] of [[cx - 18, cy - 10, 20], [cx + 22, cy + 12, 17], [cx - 2, cy + 24, 13]] as const) {
      ctx.fillStyle = "rgba(130, 232, 255, 0.16)";
      ctx.strokeStyle = ice; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = hx + Math.cos(a) * hr, py = hy + Math.sin(a) * hr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(63, 216, 255, 0.45)"; ctx.lineWidth = 0.7;
      for (let i = 0; i < 3; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr);
        ctx.lineTo(hx - Math.cos(a) * hr, hy - Math.sin(a) * hr);
        ctx.stroke();
      }
    }
    // Hematite mineral target reticles (wireframe, not flat blobs)
    for (const [gx, gy, gr] of [[cx + 16, cy - 22, 7], [cx - 24, cy + 18, 5]] as const) {
      ctx.strokeStyle = coral; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.stroke();
      circle(ctx, gx, gy, 2.2, coral);
    }
    // Horizontal laser scanline across ocular
    ctx.strokeStyle = "rgba(228, 250, 255, 0.55)"; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(cx - 58, cy - 14); ctx.lineTo(cx + 58, cy - 14); ctx.stroke();
    ctx.fillStyle = cyan; ctx.font = "bold 7.2px monospace"; ctx.fillText("SCALE 10 um", 18, 172);

    // Right 32%: Crystallography telemetry cards + grain size spectrum
    [["LATTICE", "HEX-Ih", ice], ["PURITY", "94.2 %", cyan], ["OXIDE", "Fe2O3", coral], ["BIO-SAFE", "CLEAN", mint]].forEach(([lbl, val, col], i) => {
      const y = 26 + i * 28;
      ctx.fillStyle = "rgba(6, 24, 38, 0.76)"; ctx.fillRect(212, y, 96, 24);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.34)"; ctx.strokeRect(212, y, 96, 24);
      ctx.fillStyle = String(col); ctx.fillRect(212, y, 3, 24);
      ctx.fillStyle = "rgba(180, 236, 255, 0.75)"; ctx.font = "bold 7px monospace"; ctx.fillText(String(lbl), 219, y + 15);
      ctx.fillStyle = String(col); ctx.font = "bold 8.5px monospace"; ctx.fillText(String(val), 266, y + 15);
    });
    // Fine grain-distribution spectrum card at bottom right
    ctx.fillStyle = "rgba(4, 18, 30, 0.85)"; ctx.fillRect(212, 140, 96, 38);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.38)"; ctx.strokeRect(212, 140, 96, 38);
    for (let i = 0; i < 20; i++) {
      const u = i / 19;
      const h = 6 + Math.exp(-Math.pow((u - 0.45) / 0.22, 2)) * 24 + ((i * 7) % 4);
      ctx.fillStyle = h > 24 ? ice : cyan;
      ctx.fillRect(217 + i * 4.4, 174 - h, 2.8, h);
    }
    return;
  }

  if (key === "landing-pad") {
    // Sleek holographic Orbital Descent & Pad MI-07 Touchdown Control HUD for NW-04 Hangar
    const ice = "#E4FAFF";
    const coral = "#FF7E5F";
    const mint = "#58E8A4";
    drawAeroShell(ctx, "PAD MI-07 // APPROACH RADAR", mint);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
    ctx.strokeRect(12, 26, 194, 152);
    // Upper 3D tilted wireframe octagonal landing pad + approach glide-slope corridor (`y: 28..126`)
    const px = 109, py = 86;
    for (const [rx, ry, col] of [[68, 28, "rgba(63, 216, 255, 0.25)"], [52, 21, cyan], [30, 12, ice]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = rx === 52 ? 1.3 : 0.8;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = px + Math.cos(a) * rx, y = py + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
    // 8 perimeter emerald approach beacon lights
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      circle(ctx, px + Math.cos(a) * 52, py + Math.sin(a) * 21, 2.2, mint);
    }
    // Approach corridor glide-slope cone descending from upper-left to pad center
    ctx.fillStyle = "rgba(88, 232, 164, 0.12)";
    ctx.beginPath(); ctx.moveTo(28, 34); ctx.lineTo(66, 30); ctx.lineTo(px + 8, py); ctx.lineTo(px - 8, py); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ice; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(46, 32); ctx.quadraticCurveTo(84, 52, px, py); ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, px, py, 3, mint);
    ctx.fillStyle = ice; ctx.font = "bold 7.5px monospace"; ctx.fillText("GLIDE 14°", 18, 42);
    ctx.fillStyle = mint; ctx.fillText("MV-12 LOCK", 142, 42);

    // Lower altitude vs velocity descent profile (`y: 128..177`)
    ctx.strokeStyle = "rgba(63, 216, 255, 0.30)";
    ctx.beginPath(); ctx.moveTo(12, 128); ctx.lineTo(206, 128); ctx.stroke();
    ctx.fillStyle = "rgba(4, 18, 30, 0.85)"; ctx.fillRect(13, 129, 192, 48);
    ctx.strokeStyle = mint; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let s = 0; s <= 176; s += 2) {
      const u = s / 176;
      const y = 136 + Math.pow(u, 0.65) * 35;
      if (s === 0) ctx.moveTo(20 + s, y); else ctx.lineTo(20 + s, y);
    }
    ctx.stroke();
    ctx.strokeStyle = coral; ctx.lineWidth = 0.9; ctx.setLineDash([2, 2]);
    ctx.beginPath(); ctx.moveTo(20, 171); ctx.lineTo(196, 171); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "7px monospace";
    ctx.fillText("ALT 120m -> 0m // Vz -1.4 m/s", 62, 141);

    // Right 32%: Pad interlock & approach status cards
    [["BEACONS", "ARMED ON", mint], ["FUEL BUS", "LOX/CH4 OK", cyan], ["GANTRY", "BAY CLEAR", ice], ["APPROACH", "MV-12 READY", coral]].forEach(([lbl, val, col], i) => {
      const y = 26 + i * 39;
      ctx.fillStyle = "rgba(6, 24, 38, 0.78)"; ctx.fillRect(212, y, 96, 34);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.36)"; ctx.strokeRect(212, y, 96, 34);
      ctx.fillStyle = String(col); ctx.fillRect(212, y, 3, 34);
      ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "bold 7px monospace"; ctx.fillText(String(lbl), 219, y + 12);
      ctx.fillStyle = String(col); ctx.font = "bold 8.2px monospace"; ctx.fillText(String(val), 219, y + 26);
    });
    return;
  }

  if (key === "vitals-monitor") {
    // Sleek holographic Aerospace Biotelemetry Suite for NW-07 Infirmary
    const ice = "#E4FAFF";
    const mint = "#58E8A4";
    const coral = "#FF7E5F";
    drawAeroShell(ctx, "MED-BIO // CREW TELEMETRY", mint);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
    ctx.strokeRect(12, 26, 194, 152);
    // Fine medical waveform graticule (`y: 26..178`)
    ctx.strokeStyle = "rgba(88, 232, 164, 0.11)"; ctx.lineWidth = 0.6;
    for (let gy = 40; gy < 176; gy += 16) {
      ctx.beginPath(); ctx.moveTo(14, gy); ctx.lineTo(204, gy); ctx.stroke();
    }
    // Realistic smooth 120-sample P-QRS-T Lead-II ECG trace (`y ~ 68`)
    const ecgSample = (phase: number) => {
      const p = Math.exp(-Math.pow((phase - 0.18) / 0.045, 2)) * 5;
      const q = -Math.exp(-Math.pow((phase - 0.31) / 0.018, 2)) * 6;
      const r = Math.exp(-Math.pow((phase - 0.35) / 0.016, 2)) * 28;
      const s = -Math.exp(-Math.pow((phase - 0.39) / 0.018, 2)) * 10;
      const t = Math.exp(-Math.pow((phase - 0.56) / 0.065, 2)) * 8;
      return p + q + r + s + t;
    };
    ctx.strokeStyle = "rgba(88, 232, 164, 0.25)"; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 184; x += 1.5) {
      const y = 74 - ecgSample(((x / 184) * 2.4) % 1);
      if (x === 0) ctx.moveTo(17 + x, y); else ctx.lineTo(17 + x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = mint; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = mint; ctx.font = "bold 7.2px monospace"; ctx.fillText("ECG LEAD-II", 18, 38);

    // Smooth 100-sample SpO2 Plethysmograph wave with dicrotic notch (`y ~ 118`)
    ctx.fillStyle = "rgba(63, 216, 255, 0.12)";
    ctx.beginPath(); ctx.moveTo(17, 134);
    for (let x = 0; x <= 184; x += 1.8) {
      const ph = ((x / 184) * 3.1) % 1;
      const pulse = Math.exp(-Math.pow((ph - 0.22) / 0.11, 2)) * 17 + Math.exp(-Math.pow((ph - 0.48) / 0.14, 2)) * 8;
      ctx.lineTo(17 + x, 130 - pulse);
    }
    ctx.lineTo(201, 134); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cyan; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = 0; x <= 184; x += 1.8) {
      const ph = ((x / 184) * 3.1) % 1;
      const pulse = Math.exp(-Math.pow((ph - 0.22) / 0.11, 2)) * 17 + Math.exp(-Math.pow((ph - 0.48) / 0.14, 2)) * 8;
      if (x === 0) ctx.moveTo(17 + x, 130 - pulse); else ctx.lineTo(17 + x, 130 - pulse);
    }
    ctx.stroke();
    ctx.fillStyle = cyan; ctx.fillText("PLETH SpO2", 18, 103);

    // Smooth respiration / capnography curve (`y ~ 158`)
    ctx.strokeStyle = ice; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let x = 0; x <= 184; x += 2) {
      const y = 160 - Math.sin((x / 184) * Math.PI * 5) * 9;
      if (x === 0) ctx.moveTo(17 + x, y); else ctx.lineTo(17 + x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(228, 250, 255, 0.72)"; ctx.fillText("RESP 14/MIN // 0.38G ADAPT", 18, 147);

    // Right 32%: 3 crisp biometric telemetry cards
    const cards: [string, string, string, string, number][] = [
      ["HEART RATE", "72", "BPM", mint, 72],
      ["OXYGEN SAT", "99%", "SpO2", cyan, 94],
      ["CORE TEMP", "36.8°C", "RAD OK", ice, 82],
    ];
    cards.forEach(([lbl, big, unit, col, pct], i) => {
      const y = 26 + i * 52;
      ctx.fillStyle = "rgba(6, 24, 38, 0.78)"; ctx.fillRect(212, y, 96, 47);
      ctx.strokeStyle = "rgba(63, 216, 255, 0.36)"; ctx.strokeRect(212, y, 96, 47);
      ctx.fillStyle = col; ctx.fillRect(212, y, 3, 47);
      ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "bold 7px monospace"; ctx.fillText(lbl, 219, y + 11);
      ctx.fillStyle = col; ctx.font = "bold 14px monospace"; ctx.fillText(big, 219, y + 30);
      ctx.fillStyle = "rgba(228, 250, 255, 0.72)"; ctx.font = "bold 7px monospace"; ctx.fillText(unit, 272, y + 30);
      ctx.fillStyle = "rgba(63, 216, 255, 0.16)"; ctx.fillRect(219, y + 38, 82, 3.5);
      ctx.fillStyle = i === 2 ? coral : col; ctx.fillRect(219, y + 38, (82 * pct) / 100, 3.5);
    });
    return;
  }

  if (key === "desert-sunset") {
    // Rich geometric Martian canyon sunset gallery painting inspired by v2-t048.10 (warm focal art in AP)
    const sky = ctx.createLinearGradient(0, 8, 0, 128);
    sky.addColorStop(0, "#E07B4B");
    sky.addColorStop(0.32, "#F2A865");
    sky.addColorStop(0.68, "#F8D59C");
    sky.addColorStop(1, "#F4E5C8");
    ctx.fillStyle = sky;
    ctx.fillRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);

    // Subtle geometric sky bands & soft glowing sunset disc
    const halo = ctx.createRadialGradient(168, 72, 10, 168, 72, 74);
    halo.addColorStop(0, "#FFFDF2");
    halo.addColorStop(0.38, "rgba(255, 236, 186, 0.85)");
    halo.addColorStop(0.72, "rgba(246, 182, 118, 0.32)");
    halo.addColorStop(1, "rgba(224, 123, 75, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(70, 8, 196, 146);
    circle(ctx, 168, 72, 26, "#FFF8E4");

    // Distant hazy lavender-ochre crater rim ridges
    ctx.fillStyle = "#D48866";
    ctx.beginPath();
    ctx.moveTo(8, 118); ctx.lineTo(52, 92); ctx.lineTo(106, 108); ctx.lineTo(164, 98);
    ctx.lineTo(228, 88); ctx.lineTo(278, 104); ctx.lineTo(312, 94); ctx.lineTo(312, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();

    // Stylized geometric Mars canyon towers & mesas (left amber-rust, right warm teal-shadowed mesa)
    ctx.fillStyle = "#B85437";
    ctx.beginPath();
    ctx.moveTo(8, 134); ctx.lineTo(44, 78); ctx.lineTo(74, 86); ctx.lineTo(96, 126);
    ctx.lineTo(150, 118); ctx.lineTo(212, 104); ctx.lineTo(256, 74); ctx.lineTo(294, 82);
    ctx.lineTo(312, 128); ctx.lineTo(312, 184); ctx.lineTo(8, 184);
    ctx.closePath(); ctx.fill();

    // Faceted shadowed canyon faces & sunlit river-bed ribbon leading to horizon
    ctx.fillStyle = "#7D3228";
    ctx.beginPath();
    ctx.moveTo(44, 78); ctx.lineTo(74, 86); ctx.lineTo(82, 142); ctx.lineTo(34, 148);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(256, 74); ctx.lineTo(294, 82); ctx.lineTo(312, 148); ctx.lineTo(234, 140);
    ctx.closePath(); ctx.fill();

    // Cool twilight slate-blue canyon floor valley + winding glowing ochre trail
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

  // "satellite-telemetry" — Sleek holographic MV-09 Orbital Deployment Bay & Vacuum Interlocks HUD
  const ice = "#E4FAFF";
  const coral = "#FF7E5F";
  const mint = "#58E8A4";
  drawAeroShell(ctx, "MV-09 BAY // ORBITAL DEPLOY", cyan);
  ctx.strokeStyle = "rgba(63, 216, 255, 0.34)";
  ctx.strokeRect(12, 26, 194, 152);

  // Upper 3D wireframe Mars globe + inclined polar orbital track + orbiter glyph (`y: 28..134`)
  const mx = 108, my = 84;
  const marsHalo = ctx.createRadialGradient(mx, my, 8, mx, my, 42);
  marsHalo.addColorStop(0, "rgba(255, 126, 95, 0.30)");
  marsHalo.addColorStop(1, "rgba(255, 126, 95, 0)");
  ctx.fillStyle = marsHalo;
  ctx.beginPath(); ctx.arc(mx, my, 42, 0, Math.PI * 2); ctx.fill();

  // Orbital trajectory ellipses (inclined 400 km polar insertion)
  ctx.strokeStyle = "rgba(63, 216, 255, 0.25)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(mx, my, 78, 30, -0.24, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = cyan; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.ellipse(mx, my, 62, 24, -0.24, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // Holographic wireframe Mars sphere (meridians + latitude lines, zero flat brown blob)
  ctx.strokeStyle = coral; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255, 154, 124, 0.45)"; ctx.lineWidth = 0.75;
  for (const ry of [8, 17]) {
    ctx.beginPath(); ctx.ellipse(mx, my, 24, ry, -0.18, 0, Math.PI * 2); ctx.stroke();
  }
  for (const rx of [9, 18]) {
    ctx.beginPath(); ctx.ellipse(mx, my, rx, 24, -0.18, 0, Math.PI * 2); ctx.stroke();
  }
  // Wireframe orbiter glyph locked on apoapsis node
  const ox = 160, oy = 68;
  ctx.strokeStyle = ice; ctx.lineWidth = 1.1;
  ctx.strokeRect(ox - 4, oy - 3, 8, 6);
  ctx.strokeStyle = cyan;
  ctx.strokeRect(ox - 13, oy - 2, 7, 4);
  ctx.strokeRect(ox + 6, oy - 2, 7, 4);
  circle(ctx, ox, oy, 2, ice);

  ctx.fillStyle = ice; ctx.font = "bold 7.5px monospace";
  ctx.fillText("ALT 400 KM // INC 92.6°", 20, 130);
  // Velocity / delta-V telemetry strip at bottom of left panel
  ctx.strokeStyle = "rgba(63, 216, 255, 0.30)";
  ctx.beginPath(); ctx.moveTo(12, 138); ctx.lineTo(206, 138); ctx.stroke();
  ctx.fillStyle = "rgba(4, 18, 30, 0.85)"; ctx.fillRect(13, 139, 192, 38);
  ctx.fillStyle = cyan; ctx.font = "bold 8px monospace";
  ctx.fillText("V-ORB 3.36 KM/S", 20, 154);
  ctx.fillStyle = coral; ctx.fillText("BAY 0.00 kPa", 128, 154);
  ctx.fillStyle = "rgba(63, 216, 255, 0.16)"; ctx.fillRect(20, 162, 178, 4.5);
  ctx.fillStyle = cyan; ctx.fillRect(20, 162, 138, 4.5);
  ctx.fillStyle = coral; ctx.fillRect(158, 161.5, 5, 5.5);

  // Right 32%: Bay interlock cards
  [["SAT-01", "STOWED", ice], ["ARRAYS", "FOLDED", cyan], ["GRAPPLE", "LOCKED", mint], ["HATCH", "ARMED", coral]].forEach(([lbl, val, col], i) => {
    const y = 26 + i * 39;
    ctx.fillStyle = "rgba(6, 24, 38, 0.78)"; ctx.fillRect(212, y, 96, 34);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.36)"; ctx.strokeRect(212, y, 96, 34);
    ctx.fillStyle = String(col); ctx.fillRect(212, y, 3, 34);
    ctx.fillStyle = "rgba(180, 236, 255, 0.72)"; ctx.font = "bold 7px monospace"; ctx.fillText(String(lbl), 219, y + 12);
    ctx.fillStyle = String(col); ctx.font = "bold 8.5px monospace"; ctx.fillText(String(val), 219, y + 26);
  });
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
