import { CanvasTexture, LinearFilter, SRGBColorSpace, type BufferGeometry } from "three";
import { paletteHex } from "./palette";
import { materials } from "./shared";
import { drawIrisFace, irisExpressions } from "./iris-faces";
import { drawMealHud, mealScreenTypes, type MealScreenType } from "./meal-screens";
import { decalTypes, drawDecalSticker, type DecalType } from "./decal-stickers";
import { drawMarsViewport } from "./mars-viewport";
import { drawMarsPolarViewport, drawMarsSurfaceViewport } from "./mars-surface-viewport";

export { decalTypes, mealScreenTypes, type DecalType, type MealScreenType };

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
export const SCREEN_ROWS = 10;
const ATLAS_SCALE = 2;
const MEAL_CELL_OFFSET = screenTypes.length + irisExpressions.length;
const DECAL_CELL_OFFSET = MEAL_CELL_OFFSET + mealScreenTypes.length;
const EXTRA_CELL_OFFSET = DECAL_CELL_OFFSET + decalTypes.length;
let cached: ReturnType<typeof buildScreens> | undefined;

function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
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
    for (let index = 0; index < 8; index++) {
      context.fillStyle = index < 6 ? cyan : "#284856";
      context.fillRect(32 + index * 33, 124 - index * 9, 23, 20 + index * 9);
    }
    context.fillStyle = cyan;
    context.fillText("STORAGE  78% / 42 kW", 32, 64);
  } else if (type === "communications") {
    // High-tech NASA Deep Space Network (DSN) Earth-Mars optical/RF link telemetry HUD matching colony-map fidelity.
    const softCyan = "rgba(63, 216, 255, 0.22)";
    const midCyan = "rgba(63, 216, 255, 0.56)";
    const ice = "#DDF7FF";

    context.fillStyle = "#061622";
    context.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    const panelBg = context.createLinearGradient(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    panelBg.addColorStop(0, "#091F30");
    panelBg.addColorStop(0.5, "#0D2E45");
    panelBg.addColorStop(1, "#071A28");
    context.fillStyle = panelBg;
    context.fillRect(6, 6, SCREEN_WIDTH - 12, SCREEN_HEIGHT - 12);

    // Fine telemetry coordinate grid
    context.strokeStyle = "rgba(63, 216, 255, 0.09)";
    context.lineWidth = 0.75;
    for (let gx = 16; gx < SCREEN_WIDTH - 10; gx += 16) {
      context.beginPath(); context.moveTo(gx, 10); context.lineTo(gx, SCREEN_HEIGHT - 10); context.stroke();
    }
    for (let gy = 16; gy < SCREEN_HEIGHT - 10; gy += 16) {
      context.beginPath(); context.moveTo(10, gy); context.lineTo(SCREEN_WIDTH - 10, gy); context.stroke();
    }

    // Outer frame & top NASA DSN header strip
    context.strokeStyle = midCyan;
    context.lineWidth = 1.25;
    context.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);
    context.fillStyle = "rgba(14, 52, 78, 0.85)";
    context.fillRect(10, 10, SCREEN_WIDTH - 20, 16);
    context.fillStyle = ice;
    context.font = "bold 9px monospace";
    context.fillText("DSN LINK // X-BAND 8.4 GHz", 16, 21);
    context.fillStyle = cyan;
    context.fillRect(228, 15, 32, 5);
    context.fillStyle = green;
    context.fillRect(265, 15, 22, 5);
    context.fillStyle = amber;
    context.fillRect(292, 15, 14, 5);

    // 1. Left telemetry column: HGA dish azimuth/elevation tracking reticle + RF spectrum histogram
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(12, 30, 68, 66);
    const rx = 46, ry = 63;
    context.fillStyle = softCyan;
    context.beginPath();
    context.moveTo(rx, ry);
    context.arc(rx, ry, 23, -1.35, -0.35);
    context.closePath();
    context.fill();
    for (const r of [9, 17, 24]) {
      context.strokeStyle = r === 24 ? cyan : midCyan;
      context.beginPath(); context.arc(rx, ry, r, 0, Math.PI * 2); context.stroke();
    }
    context.beginPath();
    context.moveTo(rx - 26, ry); context.lineTo(rx + 26, ry);
    context.moveTo(rx, ry - 26); context.lineTo(rx, ry + 26);
    context.stroke();
    circle(context, rx + 11, ry - 12, 2.8, amber);
    circle(context, rx, ry, 2.2, ice);

    // RF carrier spectrum analyzer bars
    context.strokeStyle = midCyan;
    context.strokeRect(12, 101, 68, 44);
    const spec = [10, 16, 24, 34, 28, 19, 12];
    spec.forEach((h, i) => {
      context.fillStyle = i === 3 ? ice : i === 2 || i === 4 ? cyan : "rgba(63, 216, 255, 0.55)";
      context.fillRect(18 + i * 8, 140 - h, 5, h);
    });
    context.fillStyle = amber;
    context.fillRect(41, 104, 7, 3);

    // TX / RX lock status cells
    context.strokeRect(12, 150, 68, 28);
    for (let s = 0; s < 4; s++) {
      context.fillStyle = s < 3 ? cyan : green;
      context.fillRect(18 + s * 14, 156, 10, 6);
      context.fillStyle = "rgba(63, 216, 255, 0.30)";
      context.fillRect(18 + s * 14, 166, 10, 5);
    }

    // 2. Center Hero: Earth-Mars Orbital Deep-Space Telemetry Arc + Live Light-Time Delay Counter
    context.strokeStyle = midCyan;
    context.fillStyle = "rgba(8, 28, 44, 0.65)";
    context.fillRect(84, 30, 152, 88);
    context.strokeRect(84, 30, 152, 88);

    // Subtle concentric heliocentric orbital tracks
    context.save();
    context.beginPath(); context.rect(85, 31, 150, 86); context.clip();
    context.strokeStyle = "rgba(63, 216, 255, 0.16)";
    context.lineWidth = 1;
    for (const or of [54, 82, 110]) {
      context.beginPath(); context.arc(160, 142, or, Math.PI, Math.PI * 2); context.stroke();
    }

    // Translucent cyan RF signal cone & modulated dashed carrier arc (Earth -> Mars)
    const ex = 108, ey = 76;
    const mx = 212, my = 76;
    context.strokeStyle = "rgba(63, 216, 255, 0.24)";
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(ex + 15, ey - 4);
    context.quadraticCurveTo(160, 36, mx - 14, my - 4);
    context.stroke();

    context.strokeStyle = cyan;
    context.lineWidth = 2;
    context.setLineDash([5, 3]);
    context.beginPath();
    context.moveTo(ex + 15, ey - 4);
    context.quadraticCurveTo(160, 36, mx - 14, my - 4);
    context.stroke();
    context.setLineDash([]);

    // Active signal packet diamond node + concentric propagation pulse rings in transit
    const px = 166, py = 56;
    for (const pr of [13, 8]) {
      context.strokeStyle = pr === 13 ? "rgba(255, 176, 32, 0.40)" : "rgba(255, 176, 32, 0.78)";
      context.lineWidth = 1.2;
      context.beginPath(); context.arc(px, py, pr, 0, Math.PI * 2); context.stroke();
    }
    context.fillStyle = amber;
    context.beginPath();
    context.moveTo(px, py - 5);
    context.lineTo(px + 6, py);
    context.lineTo(px, py + 5);
    context.lineTo(px - 6, py);
    context.closePath();
    context.fill();
    circle(context, px, py, 2, "#FFF7DF");

    // Holographic Earth (left) with atmospheric rim & stylized continents
    const earthGrad = context.createRadialGradient(ex - 4, ey - 5, 2, ex, ey, 15);
    earthGrad.addColorStop(0, "#4CB8FF");
    earthGrad.addColorStop(0.65, "#1B69A8");
    earthGrad.addColorStop(1, "#0B3258");
    context.fillStyle = earthGrad;
    context.beginPath(); context.arc(ex, ey, 14, 0, Math.PI * 2); context.fill();
    context.fillStyle = "rgba(105, 224, 154, 0.72)";
    context.beginPath(); context.ellipse(ex - 4, ey - 3, 5, 3.2, -0.3, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(ex + 4, ey + 4, 4, 2.5, 0.4, 0, Math.PI * 2); context.fill();
    context.strokeStyle = cyan; context.lineWidth = 1.4;
    context.beginPath(); context.arc(ex, ey, 16.5, 0, Math.PI * 2); context.stroke();

    // Holographic Mars (right) with terracotta shading, polar frost cap & reticle ring
    const marsGrad = context.createRadialGradient(mx - 4, my - 4, 2, mx, my, 13);
    marsGrad.addColorStop(0, "#EE8A56");
    marsGrad.addColorStop(0.6, "#B94E32");
    marsGrad.addColorStop(1, "#5E231B");
    context.fillStyle = marsGrad;
    context.beginPath(); context.arc(mx, my, 12, 0, Math.PI * 2); context.fill();
    circle(context, mx, my - 9, 3.2, "#E4F2FF");
    context.strokeStyle = amber; context.lineWidth = 1.4;
    context.beginPath(); context.arc(mx, my, 14.5, 0, Math.PI * 2); context.stroke();

    context.fillStyle = ice;
    context.font = "bold 8px monospace";
    context.fillText("EARTH", ex - 13, 108);
    context.fillStyle = amber;
    context.fillText("MARS", mx - 11, 108);
    context.fillStyle = cyan;
    context.fillText("228M KM", 142, 108);
    context.restore();

    // Sleek illuminated light-time delay readout & signal transit progress bar (`y = 123..178`)
    context.fillStyle = "rgba(12, 34, 52, 0.92)";
    context.fillRect(84, 123, 152, 55);
    context.strokeStyle = amber;
    context.lineWidth = 1.6;
    context.strokeRect(84, 123, 152, 55);
    context.fillStyle = cyan;
    context.font = "bold 8px monospace";
    context.fillText("LIGHT-TIME DELAY // TX ACTIVE", 92, 135);
    context.fillStyle = amber;
    context.font = "bold 17px monospace";
    context.fillText("WAIT 12:40", 110, 156);
    // Segmented progress bar showing signal transit across space
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(92, 163, 136, 9);
    for (let b = 0; b < 11; b++) {
      context.fillStyle = b < 7 ? cyan : b === 7 ? amber : "rgba(63, 216, 255, 0.16)";
      context.fillRect(95 + b * 12, 165, 9, 5);
    }

    // 3. Right telemetry column: SNR donut gauge + modulated carrier waveform + bitrate bars
    context.strokeStyle = midCyan;
    context.lineWidth = 1;
    context.strokeRect(240, 30, 68, 44);
    context.strokeStyle = "rgba(63, 216, 255, 0.24)";
    context.lineWidth = 4.5;
    context.beginPath(); context.arc(260, 52, 12, 0, Math.PI * 2); context.stroke();
    context.strokeStyle = cyan;
    context.beginPath(); context.arc(260, 52, 12, -Math.PI / 2, Math.PI * 1.15); context.stroke();
    context.fillStyle = ice; context.font = "bold 8px monospace";
    context.fillText("SNR", 279, 46);
    context.fillStyle = green;
    context.fillText("94%", 279, 59);

    // Live RF waveform oscilloscope panel
    context.lineWidth = 1;
    context.strokeStyle = midCyan;
    context.strokeRect(240, 79, 68, 48);
    context.fillStyle = "rgba(63, 216, 255, 0.16)";
    context.beginPath();
    context.moveTo(244, 103);
    for (let wx = 0; wx <= 60; wx += 4) {
      const env = Math.sin((wx / 60) * Math.PI);
      const wy = 103 - Math.sin(wx * 0.42) * 14 * (0.45 + 0.55 * env);
      context.lineTo(244 + wx, wy);
    }
    context.lineTo(304, 103);
    context.closePath();
    context.fill();
    context.strokeStyle = ice;
    context.lineWidth = 1.4;
    context.beginPath();
    for (let wx = 0; wx <= 60; wx += 4) {
      const env = Math.sin((wx / 60) * Math.PI);
      const wy = 103 - Math.sin(wx * 0.42) * 14 * (0.45 + 0.55 * env);
      if (wx === 0) context.moveTo(244 + wx, wy); else context.lineTo(244 + wx, wy);
    }
    context.stroke();

    // Uplink / downlink signal bars
    context.lineWidth = 1;
    context.strokeStyle = midCyan;
    context.strokeRect(240, 132, 68, 46);
    [48, 56, 40, 52].forEach((w, i) => {
      context.fillStyle = "rgba(63, 216, 255, 0.18)";
      context.fillRect(246, 139 + i * 9, 56, 5);
      context.fillStyle = i === 1 ? amber : i === 3 ? green : cyan;
      context.fillRect(246, 139 + i * 9, w, 5);
    });
  } else if (type === "greenhouse") {
    for (const x of [65, 155, 245]) {
      context.fillStyle = green;
      context.fillRect(x - 3, 85, 6, 46);
      context.beginPath();
      context.ellipse(x - 13, 88, 18, 8, 0.5, 0, Math.PI * 2);
      context.ellipse(x + 12, 103, 18, 8, -0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeRect(x - 29, 132, 58, 9);
    }
    context.fillStyle = cyan;
    context.fillText("WATER OK / CYCLE 04", 44, 162);
  } else if (type === "solar-alert") {
    context.strokeStyle = amber;
    context.beginPath();
    context.moveTo(67, 62); context.lineTo(27, 137); context.lineTo(107, 137); context.closePath();
    context.stroke();
    context.fillStyle = amber;
    context.font = "bold 42px monospace";
    context.fillText("!", 54, 126);
    context.font = "14px monospace";
    context.fillText("SOLAR STORM", 137, 84);
    context.fillText("ENTER SHELTER", 137, 111);
    context.fillText("AIRLOCK SEALED", 137, 138);
  } else {
    const rows = type === "terminal"
      ? ["> SYSTEM CHECK", "> OXYGEN: NOMINAL", "> PRESSURE: 101 kPa", "> ALL SYSTEMS READY"]
      : ["01  COLONY STATUS", "02  CREW DIRECTORY", "03  SUPPLY LOG", "04  SETTINGS"];
    rows.forEach((text, index) => {
      context.fillStyle = index === 0 ? amber : cyan;
      context.fillText(text, 30, 69 + index * 25);
    });
  }
}

function buildScreens() {
  const cellW = SCREEN_WIDTH * ATLAS_SCALE;
  const cellH = SCREEN_HEIGHT * ATLAS_SCALE;
  const canvases = new Map<ScreenType, HTMLCanvasElement>();
  const sheet = document.createElement("canvas");
  sheet.width = cellW * 4;
  sheet.height = cellH * SCREEN_ROWS;
  const sheetContext = sheet.getContext("2d")!;
  screenTypes.forEach((type, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = cellW;
    canvas.height = cellH;
    const context = canvas.getContext("2d")!;
    context.save();
    context.scale(ATLAS_SCALE, ATLAS_SCALE);
    const bg = context.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
    bg.addColorStop(0, "#153D56");
    bg.addColorStop(0.55, "#113247");
    bg.addColorStop(1, "#0E283A");
    context.fillStyle = bg;
    context.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    if (type !== "colony-map" && type !== "communications") {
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
    sheetContext.drawImage(canvas, index % 4 * cellW, Math.floor(index / 4) * cellH);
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
    const cell = screenTypes.length + index;
    sheetContext.drawImage(canvas, cell % 4 * cellW, Math.floor(cell / 4) * cellH);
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
    const cell = MEAL_CELL_OFFSET + index;
    sheetContext.drawImage(canvas, cell % 4 * cellW, Math.floor(cell / 4) * cellH);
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
    const cell = DECAL_CELL_OFFSET + index;
    sheetContext.drawImage(canvas, cell % 4 * cellW, Math.floor(cell / 4) * cellH);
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
    const cell = EXTRA_CELL_OFFSET + index;
    sheetContext.drawImage(canvas, cell % 4 * cellW, Math.floor(cell / 4) * cellH);
  });
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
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
    // High-contrast, child-readable C5 two-zone polar map: big NEAR (cyan) vs FAR (amber) zones & bold cards
    ctx.fillStyle = "#061522";
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, SCREEN_WIDTH - 12, SCREEN_HEIGHT - 12);

    // Bold top header bar
    ctx.fillStyle = "rgba(18, 60, 88, 0.85)";
    ctx.fillRect(10, 10, SCREEN_WIDTH - 20, 22);
    ctx.fillStyle = "#E8FAFF";
    ctx.font = "bold 12px monospace";
    ctx.fillText("POLAR ICE ZONES // CHOOSE TARGET", 16, 25);

    // Left/center tactical polar ice-sheet map (`x=12..206, y=36..182`)
    ctx.fillStyle = "#092133";
    ctx.fillRect(12, 36, 194, 146);
    ctx.strokeStyle = "rgba(63, 216, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 36, 194, 146);

    // Pale arctic ice sheet topography contours
    ctx.fillStyle = "rgba(196, 236, 255, 0.16)";
    ctx.beginPath(); ctx.ellipse(94, 118, 72, 46, -0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(158, 76, 44, 34, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(63, 216, 255, 0.24)";
    ctx.lineWidth = 1;
    for (const r of [42, 86, 134]) {
      ctx.beginPath(); ctx.arc(38, 160, r, -Math.PI * 0.5, 0.08); ctx.stroke();
    }

    // Station NW-19 home base marker (bottom-left)
    circle(ctx, 36, 160, 6, "#FFFFFF");
    ctx.strokeStyle = cyan; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(36, 160, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#E8FAFF"; ctx.font = "bold 10px monospace";
    ctx.fillText("BASE", 18, 178);

    // Route & BIG CYAN ZONE 1: NEAR
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = cyan; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(44, 152); ctx.lineTo(84, 120); ctx.stroke();
    ctx.restore();
    circle(ctx, 94, 114, 27, "rgba(63, 216, 255, 0.26)");
    ctx.strokeStyle = cyan; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(94, 114, 27, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 94, 114, 7, cyan);
    // Bold high-contrast NEAR label pill directly over Zone 1
    ctx.fillStyle = "#042336";
    ctx.fillRect(58, 76, 72, 22);
    ctx.strokeStyle = cyan; ctx.lineWidth = 2;
    ctx.strokeRect(58, 76, 72, 22);
    ctx.fillStyle = cyan; ctx.font = "bold 16px monospace";
    ctx.fillText("NEAR", 74, 93);

    // Route & BIG AMBER ZONE 2: FAR
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = amber; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(46, 156); ctx.lineTo(126, 128); ctx.lineTo(162, 86); ctx.stroke();
    ctx.restore();
    circle(ctx, 164, 78, 30, "rgba(255, 178, 56, 0.28)");
    ctx.strokeStyle = amber; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(164, 78, 30, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 164, 78, 7, amber);
    // Bold high-contrast FAR label pill directly over Zone 2
    ctx.fillStyle = "#2E1C05";
    ctx.fillRect(132, 39, 64, 22);
    ctx.strokeStyle = amber; ctx.lineWidth = 2;
    ctx.strokeRect(132, 39, 64, 22);
    ctx.fillStyle = amber; ctx.font = "bold 16px monospace";
    ctx.fillText("FAR", 149, 56);

    // Right giant choice cards: CYAN NEAR vs AMBER FAR
    ctx.fillStyle = "rgba(12, 62, 92, 0.88)";
    ctx.fillRect(212, 36, 96, 68);
    ctx.strokeStyle = cyan; ctx.lineWidth = 2.2;
    ctx.strokeRect(212, 36, 96, 68);
    ctx.fillStyle = cyan; ctx.font = "bold 17px monospace";
    ctx.fillText("NEAR", 220, 56);
    ctx.fillStyle = "#E4FAFF"; ctx.font = "bold 11px monospace";
    ctx.fillText("0.4 KM", 220, 74);
    ctx.fillStyle = green; ctx.font = "bold 10px monospace";
    ctx.fillText("LOW ENERGY", 220, 90);
    ctx.fillStyle = cyan;
    ctx.fillRect(220, 95, 42, 5);

    ctx.fillStyle = "rgba(58, 38, 10, 0.88)";
    ctx.fillRect(212, 112, 96, 70);
    ctx.strokeStyle = amber; ctx.lineWidth = 2.2;
    ctx.strokeRect(212, 112, 96, 70);
    ctx.fillStyle = amber; ctx.font = "bold 17px monospace";
    ctx.fillText("FAR", 220, 132);
    ctx.fillStyle = "#FFF0D4"; ctx.font = "bold 11px monospace";
    ctx.fillText("2.8 KM", 220, 150);
    ctx.fillStyle = amber; ctx.font = "bold 10px monospace";
    ctx.fillText("HIGH ICE++", 220, 166);
    ctx.fillStyle = amber;
    ctx.fillRect(220, 171, 78, 5);
    return;
  }

  // "lab-analysis" — Science Lab Spectroscopy & Rock/Ice Sample Matrix
  ctx.fillStyle = cyan;
  ctx.font = "bold 11px monospace";
  ctx.fillText("GEO-CRYO LAB // SAMPLE ANALYSIS", 14, 23);
  ctx.fillStyle = green;
  ctx.fillRect(256, 15, 48, 8);

  // Top-left spectroscopy graph
  ctx.strokeStyle = "rgba(63, 216, 255, 0.48)";
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 30, 146, 76);
  ctx.fillStyle = "#CFEFFF";
  ctx.font = "8px monospace";
  ctx.fillText("SPECTROSCOPY  H2O / Fe2O3", 20, 42);
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  [
    [22, 96], [38, 86], [54, 92], [70, 54], [86, 88], [104, 62], [122, 91], [150, 84],
  ].forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  ctx.strokeStyle = oxide;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  [
    [22, 92], [44, 68], [64, 94], [88, 72], [110, 95], [134, 58], [150, 90],
  ].forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  // Bottom-left bar assays
  ctx.strokeStyle = "rgba(63, 216, 255, 0.45)";
  ctx.strokeRect(14, 112, 146, 66);
  ctx.fillStyle = cyan;
  ctx.font = "9px monospace";
  ctx.fillText("H2O  94%", 20, 128);
  ctx.fillRect(74, 121, 78, 8);
  ctx.fillStyle = oxide;
  ctx.fillText("FeO  62%", 20, 146);
  ctx.fillRect(74, 139, 52, 8);
  ctx.fillStyle = green;
  ctx.fillText("OPT  400X", 20, 164);
  ctx.fillRect(74, 157, 66, 8);

  // Right dual sample chamber cards
  ctx.strokeStyle = cyan;
  ctx.fillStyle = "rgba(16, 56, 80, 0.55)";
  ctx.fillRect(166, 30, 140, 148);
  ctx.strokeRect(166, 30, 140, 148);

  // Polar ice crystal reticle (left half of right panel)
  ctx.fillStyle = cyan;
  ctx.font = "bold 9px monospace";
  ctx.fillText("ICE-01", 178, 46);
  ctx.fillText("ROCK-02", 248, 46);
  ctx.strokeStyle = "#B9F1FF";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = 198 + Math.cos(a) * 20;
    const y = 84 + Math.sin(a) * 20;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  circle(ctx, 198, 84, 5, cyan);

  // Rock mineral sample reticle (right half of right panel)
  ctx.strokeStyle = amber;
  ctx.beginPath();
  [
    [254, 70], [274, 65], [288, 82], [278, 102], [256, 98], [248, 82],
  ].forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.stroke();
  circle(ctx, 268, 84, 5, oxide);

  // Cryo & stability waveform footer
  ctx.fillStyle = "#D8F6FF";
  ctx.font = "8px monospace";
  ctx.fillText("CRYO -68C   GLOVEBOX SEALED", 174, 126);
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 174; x <= 296; x += 6) {
    const y = 152 + Math.sin((x - 174) * 0.22) * 10;
    if (x === 174) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (key === "lab-analysis") return;

  // Overwrite canvas cleanly for each additional dedicated room HUD panel.
  ctx.fillStyle = "#071824";
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  ctx.fillStyle = bg;
  ctx.fillRect(6, 6, SCREEN_WIDTH - 12, SCREEN_HEIGHT - 12);
  ctx.strokeStyle = "rgba(63, 216, 255, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(8, 8, SCREEN_WIDTH - 16, SCREEN_HEIGHT - 16);

  if (key === "microscope-scan") {
    ctx.fillStyle = cyan;
    ctx.font = "bold 11px monospace";
    ctx.fillText("OPTICAL MICROSCOPE // 400X LIVE SCAN", 14, 23);
    // Circular microscope ocular field on left
    const cx = 92, cy = 104;
    ctx.fillStyle = "#0A2B3D";
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = cyan; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(63, 216, 255, 0.35)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy); ctx.lineTo(cx + 56, cy);
    ctx.moveTo(cx, cy - 56); ctx.lineTo(cx, cy + 56);
    ctx.stroke();
    // Magnified polar ice hexagonal crystals + Martian hematite grains
    for (const [hx, hy, hr] of [[cx - 18, cy - 12, 18], [cx + 20, cy + 10, 15], [cx - 4, cy + 22, 12]] as const) {
      ctx.strokeStyle = "#C6F5FF"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = hx + Math.cos(a) * hr, py = hy + Math.sin(a) * hr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
    }
    circle(ctx, cx + 12, cy - 20, 7, oxide);
    circle(ctx, cx - 22, cy + 16, 5, amber);
    // Right diagnostics panel
    ctx.strokeStyle = "rgba(63, 216, 255, 0.45)";
    ctx.strokeRect(168, 34, 136, 140);
    ctx.fillStyle = "#D8F6FF"; ctx.font = "bold 9px monospace";
    ctx.fillText("LATTICE: HEX-Ih ICE", 176, 52);
    ctx.fillStyle = cyan; ctx.font = "9px monospace";
    ctx.fillText("PURITY     94.2 %", 176, 72);
    ctx.fillText("GRAIN      12.4 um", 176, 88);
    ctx.fillStyle = oxide;
    ctx.fillText("OXIDE      Fe2O3", 176, 108);
    ctx.fillStyle = green;
    ctx.fillText("BIO-SAFE   CLEAN", 176, 126);
    ctx.fillStyle = cyan;
    for (let i = 0; i < 7; i++) {
      const bh = 12 + ((i * 19) % 24);
      ctx.fillRect(178 + i * 17, 166 - bh, 11, bh);
    }
    return;
  }

  if (key === "landing-pad") {
    ctx.fillStyle = cyan;
    ctx.font = "bold 11px monospace";
    ctx.fillText("HANGAR NW-04 // PAD MI-07 CONTROL", 14, 23);
    // Octagonal MI-07 pad schematic on left
    const cx = 92, cy = 104;
    ctx.strokeStyle = cyan; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = cx + Math.cos(a) * 56, py = cy + Math.sin(a) * 56;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "rgba(63, 216, 255, 0.16)"; ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      circle(ctx, cx + Math.cos(a) * 48, cy + Math.sin(a) * 48, 3.5, green);
    }
    ctx.fillStyle = "#E6FAFF"; ctx.font = "bold 20px monospace";
    ctx.fillText("H", cx - 6, cy + 7);
    // Right landing lights switch readout
    ctx.fillStyle = "rgba(24, 96, 62, 0.45)";
    ctx.fillRect(166, 36, 138, 48);
    ctx.strokeStyle = green; ctx.strokeRect(166, 36, 138, 48);
    ctx.fillStyle = green; ctx.font = "bold 10px monospace";
    ctx.fillText("LANDING LIGHTS", 176, 54);
    ctx.fillText("STATUS: ARMED ON", 176, 72);
    ctx.fillStyle = "#D8F6FF"; ctx.font = "9px monospace";
    ctx.fillText("FUEL LINES   OK", 170, 108);
    ctx.fillText("CRANE BAY    CLEAR", 170, 126);
    ctx.fillText("PAD GATE     READY", 170, 144);
    ctx.fillStyle = amber;
    ctx.fillText("APPROACH: MV-10", 170, 166);
    return;
  }

  if (key === "vitals-monitor") {
    ctx.fillStyle = cyan;
    ctx.font = "bold 11px monospace";
    ctx.fillText("MEDBAY NW-07 // CREW VITAL SIGNS", 14, 23);
    // ECG trace
    ctx.strokeStyle = green; ctx.lineWidth = 2;
    ctx.beginPath();
    [
      [18, 76], [56, 76], [68, 76], [76, 46], [84, 94], [92, 68], [104, 76],
      [148, 76], [156, 46], [164, 94], [172, 68], [186, 76], [214, 76],
    ].forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    // Pleth / respiration cyan wave
    ctx.strokeStyle = cyan; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 18; x <= 214; x += 6) {
      const y = 136 + Math.sin(x * 0.14) * 14;
      if (x === 18) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Right numeric vital readouts
    ctx.strokeStyle = "rgba(63, 216, 255, 0.45)";
    ctx.strokeRect(224, 34, 82, 142);
    ctx.fillStyle = green; ctx.font = "bold 18px monospace";
    ctx.fillText("72", 236, 62);
    ctx.font = "8px monospace"; ctx.fillText("BPM", 272, 62);
    ctx.fillStyle = cyan; ctx.font = "bold 16px monospace";
    ctx.fillText("99%", 236, 102);
    ctx.font = "8px monospace"; ctx.fillText("SpO2", 274, 102);
    ctx.fillStyle = "#E6FAFF"; ctx.font = "bold 13px monospace";
    ctx.fillText("36.8C", 236, 138);
    ctx.fillStyle = green; ctx.font = "8px monospace";
    ctx.fillText("RAD: SAFE", 236, 162);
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

  // "satellite-telemetry" — NW-18 MV-09 Orbital Deployment Bay telemetry & vacuum bay interlocks HUD
  ctx.fillStyle = cyan;
  ctx.font = "bold 11px monospace";
  ctx.fillText("MV-09 ORBITAL BAY // MARS DEPLOY", 14, 23);
  ctx.strokeStyle = cyan; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(98, 108, 68, 34, -0.22, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, 98, 108, 22, oxide);
  circle(ctx, 152, 86, 6, cyan);
  ctx.fillStyle = "#D8F6FF"; ctx.font = "8px monospace";
  ctx.fillText("MARS 400 KM", 66, 156);
  ctx.strokeStyle = amber; ctx.lineWidth = 1.4;
  ctx.strokeRect(184, 36, 122, 140);
  ctx.fillStyle = amber; ctx.font = "bold 9px monospace";
  ctx.fillText("BAY: VACUUM 0 kPa", 192, 56);
  ctx.fillStyle = "#D8F6FF"; ctx.font = "9px monospace";
  ctx.fillText("SAT-01  STOWED", 192, 78);
  ctx.fillStyle = cyan;
  ctx.fillText("ARRAYS  FOLDED", 192, 98);
  ctx.fillText("ARM     GRAPPLED", 192, 118);
  ctx.fillStyle = green;
  ctx.fillText("GLASS   SEALED", 192, 138);
  ctx.fillStyle = amber;
  ctx.fillText("HATCH   ARMED", 192, 160);
}

export function screenCellGeometry(source: BufferGeometry, index: number): BufferGeometry {
  if (!Number.isInteger(index) || index < 0 || index >= 4 * SCREEN_ROWS) {
    throw new Error("Invalid screen atlas cell");
  }
  const geometry = source.clone();
  const uv = geometry.getAttribute("uv");
  if (!uv) throw new Error("Screen geometry requires UV coordinates");
  const insetU = 0.5 / (SCREEN_WIDTH * ATLAS_SCALE * 4);
  const insetV = 0.5 / (SCREEN_HEIGHT * ATLAS_SCALE * SCREEN_ROWS);
  for (let vertex = 0; vertex < uv.count; vertex++) {
    uv.setXY(vertex,
      index % 4 / 4 + insetU + uv.getX(vertex) * (0.25 - 2 * insetU),
      1 - (Math.floor(index / 4) + 1) / SCREEN_ROWS + insetV +
        uv.getY(vertex) * (1 / SCREEN_ROWS - 2 * insetV),
    );
  }
  return geometry;
}
