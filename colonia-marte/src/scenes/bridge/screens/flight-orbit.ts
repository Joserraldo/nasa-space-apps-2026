import type { CanvasTexture } from "three";
import {
  drawFlightSoftkeys,
  drawInstrumentBackdrop,
  drawSlimGauge,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawOrbitScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 1024;
    const H = 512;
    

    // Deep OLED aerospace glass obsidian
    ctx.fillStyle = "#04070d";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12.5, 12.5, W - 25, H - 25);

    // Top Crew Dragon Mission Phase Timeline Ribbon
    ctx.fillStyle = "#080f19";
    ctx.fillRect(14, 14, W - 28, 42);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, 56.5);
    ctx.lineTo(W - 14, 56.5);
    ctx.stroke();

    const phases = ["LAUNCH", "TRANSIT", "APPROACH", "CAPTURE", "ENTRY"];
    const startX = 48;
    const endX = 630;
    ctx.strokeStyle = "rgba(150, 195, 230, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, 34);
    ctx.lineTo(endX, 34);
    ctx.stroke();

    // Active progress track up to APPROACH (idx 2)
    const activePhase = 2;
    const activeX = startX + ((endX - startX) * activePhase) / (phases.length - 1);
    ctx.strokeStyle = "#62bfff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(startX, 34);
    ctx.lineTo(activeX, 34);
    ctx.stroke();

    phases.forEach((p, i) => {
      const px = startX + ((endX - startX) * i) / (phases.length - 1);
      const isCur = i === activePhase;
      const isPast = i < activePhase;
      ctx.save();
      ctx.translate(px, 34);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = isCur ? "#76ccff" : isPast ? "#4e8cb8" : "#0b1420";
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeStyle = isCur ? "#ffffff" : "#6c8ca8";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();

      ctx.fillStyle = isCur ? "#eef6ff" : isPast ? "#88aec8" : "#5a7288";
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(p, px, 50);
    });
    ctx.textAlign = "left";

    // Mission Elapsed Time + Caution status pill on top right
    ctx.fillStyle = "#88aec8";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("MET", 674, 39);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText("214d 06:42:18", 704, 39);

    ctx.fillStyle = state.stormAlert ? "rgba(235, 76, 44, 0.25)" : "rgba(92, 212, 180, 0.16)";
    ctx.fillRect(850, 22, 146, 26);
    ctx.strokeStyle = state.stormAlert ? "#ff6842" : "#6adbb8";
    ctx.strokeRect(850.5, 22.5, 145, 25);
    ctx.fillStyle = state.stormAlert ? "#ffb8a2" : "#98f0d8";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(state.stormAlert ? "SOLAR ALERT G5" : "GNC AUTO NOM", 923, 39);
    ctx.textAlign = "left";

    // --- MAIN STAGE (y = 58..396): CURVED PLANETARY HORIZON & 3D ARES-IV VECTOR TRAJECTORY ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(14, 57, W - 28, 340);
    ctx.clip();

    // Subtle precision coordinate grid
    ctx.strokeStyle = "rgba(140, 185, 224, 0.055)";
    ctx.lineWidth = 1;
    for (let x = 64; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 57);
      ctx.lineTo(x + 0.5, 397);
      ctx.stroke();
    }
    for (let y = 100; y < 397; y += 56) {
      ctx.beginPath();
      ctx.moveTo(14, y + 0.5);
      ctx.lineTo(W - 14, y + 0.5);
      ctx.stroke();
    }

    // Sweeping SpaceX-style curved Martian planetary limb horizon at bottom of stage!
    const hCx = 512;
    const hCy = 1090;
    const hR = 768;

    const rimGrad = ctx.createRadialGradient(hCx, hCy, hR - 8, hCx, hCy, hR + 48);
    rimGrad.addColorStop(0.0, "rgba(168, 72, 36, 0.42)");
    rimGrad.addColorStop(0.24, "rgba(214, 118, 66, 0.28)");
    rimGrad.addColorStop(0.55, "rgba(116, 62, 42, 0.08)");
    rimGrad.addColorStop(1.0, "rgba(4, 7, 13, 0.0)");
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(hCx, hCy, hR + 48, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fill();

    // Solid dark planet body beneath horizon
    ctx.fillStyle = "#0e090a";
    ctx.beginPath();
    ctx.arc(hCx, hCy, hR, Math.PI * 1.12, Math.PI * 1.88);
    ctx.fill();

    // Crisp atmospheric limb line
    ctx.strokeStyle = "rgba(235, 146, 94, 0.72)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(hCx, hCy, hR, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Curved dashed orbital altitude bands (200 km, 400 km)
    ctx.strokeStyle = "rgba(155, 198, 232, 0.16)";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    for (const [dr, lbl] of [[62, "200 KM"], [132, "400 KM"]] as const) {
      ctx.beginPath();
      ctx.arc(hCx, hCy, hR + dr, Math.PI * 1.24, Math.PI * 1.76);
      ctx.stroke();
      ctx.fillStyle = "rgba(155, 198, 232, 0.45)";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(lbl, 916, hCy - Math.sqrt((hR + dr) ** 2 - (916 - hCx) ** 2) - 4);
    }
    ctx.setLineDash([]);

    // Active orbital trajectory vector curve arching gracefully above Mars limb
    ctx.strokeStyle = "#62bfff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(148, 256);
    ctx.quadraticCurveTo(512, 132, 876, 268);
    ctx.stroke();

    // Apoapsis / Periapsis precision ticks along trajectory
    const callouts: [number, number, string, string][] = [
      [272, 206, "APO 428 KM", "T-00:44:12"],
      [756, 212, "PER 396 KM", "T+01:18:30"],
    ];
    for (const [cx, cy, t1, t2] of callouts) {
      ctx.fillStyle = "#04070d";
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#76ccff";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = "rgba(118, 204, 255, 0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx, cy - 26);
      ctx.stroke();
      ctx.fillStyle = "#dcebf8";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(t1, cx, cy - 42);
      ctx.fillStyle = "#7c9cb8";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(t2, cx, cy - 29);
    }
    ctx.textAlign = "left";

    // Crisp technical CAD isometric wireframe silhouette of ARES-IV on trajectory apex!
    const scX = 512;
    const scY = 194;
    ctx.save();
    ctx.translate(scX, scY);
    ctx.rotate(-0.08);

    // Subtle targeting reticle halo
    ctx.strokeStyle = "rgba(118, 204, 255, 0.30)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();

    // Prograde velocity vector arrow (+V)
    ctx.strokeStyle = "#76e0c2";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(36, 0);
    ctx.lineTo(94, 0);
    ctx.lineTo(86, -5);
    ctx.moveTo(94, 0);
    ctx.lineTo(86, 5);
    ctx.stroke();
    ctx.fillStyle = "#76e0c2";
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText("+V PROGRADE", 42, -10);

    // Solar wings (port & starboard CAD truss panels)
    ctx.strokeStyle = "#98ccf2";
    ctx.fillStyle = "rgba(98, 191, 255, 0.14)";
    ctx.lineWidth = 1.4;
    for (const wy of [-58, 18]) {
      ctx.fillRect(-16, wy, 32, 40);
      ctx.strokeRect(-16, wy, 32, 40);
      ctx.beginPath();
      ctx.moveTo(0, wy);
      ctx.lineTo(0, wy + 40);
      ctx.moveTo(-16, wy + 20);
      ctx.lineTo(16, wy + 20);
      ctx.stroke();
    }

    // Spacecraft pressure hull + conical command nose
    ctx.fillStyle = "#162638";
    ctx.strokeStyle = "#eef6ff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-34, -14);
    ctx.lineTo(12, -14);
    ctx.lineTo(32, -6);
    ctx.lineTo(32, 6);
    ctx.lineTo(12, 14);
    ctx.lineTo(-34, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(-12, 14);
    ctx.moveTo(12, -14);
    ctx.lineTo(12, 14);
    ctx.stroke();
    ctx.restore();

    // Upper-left floating Crew Dragon precision telemetry block (clean hairline dividers, zero chunky boxes)
    const tele: [string, string, string][] = [
      ["VELOCITY", "3.421", "km/s"],
      ["ALTITUDE", "412.4", "km"],
      ["INCLINATION", "24.82", "deg"],
      ["MARS RANGE", "1,840", "km"],
    ];
    tele.forEach(([k, v, u], i) => {
      const y = 84 + i * 44;
      ctx.fillStyle = "#6e8ca6";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(k, 32, y);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 21px ${FONT_MONO}`;
      ctx.fillText(v, 32, y + 22);
      const vw = ctx.measureText(v).width;
      ctx.fillStyle = "#7c9cb8";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(u, 38 + vw, y + 21);
    });

    // Upper-right compact Ground-Track Orbital Inset
    const gx = 782;
    const gy = 74;
    const gw = 214;
    const gh = 104;
    ctx.fillStyle = "rgba(8, 16, 26, 0.84)";
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

    ctx.strokeStyle = "rgba(150, 195, 230, 0.12)";
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh / 2);
    ctx.lineTo(gx + gw, gy + gh / 2);
    ctx.moveTo(gx + gw / 2, gy);
    ctx.lineTo(gx + gw / 2, gy + gh);
    ctx.stroke();

    // Sinusoidal orbital ground track
    ctx.strokeStyle = "#62bfff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const x = gx + 6 + t * (gw - 12);
      const y = gy + gh / 2 - Math.sin(t * Math.PI * 2 + 0.6) * 32;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(gx + gw * 0.58, gy + gh / 2 - Math.sin(0.58 * Math.PI * 2 + 0.6) * 32, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#88aec8";
    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.fillText("GROUND TRACK  MARS", gx + 8, gy + 14);

    ctx.restore();

    // --- BOTTOM CREW DRAGON 6-SUBSYSTEM STATUS DOCK (y = 398..468) ---
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.beginPath();
    ctx.moveTo(14, 398.5);
    ctx.lineTo(W - 14, 398.5);
    ctx.stroke();

    const dock: [string, string, string, string][] = [
      ["POWER", "120.4 V", "4.84 kW", "#6adbb8"],
      ["CABIN", `${state.airlockKpa.toFixed(1)} kPa`, "21.4 C", state.airlockTesting ? "#f0a442" : "#6adbb8"],
      ["ATMOS", state.eclssMode === 2 ? "21.4% O2" : "20.9% O2", "0.4 mmHg CO2", "#6adbb8"],
      ["PROP", "88% NTO", "RCS READY", "#76ccff"],
      ["THERM", "LOOP A 18C", "LOOP B 19C", "#76ccff"],
      ["DSN", state.stormAlert ? "DONKI G5" : "12m 31s", state.stormAlert ? "STORM ACT" : "X-BAND LOCK", state.stormAlert ? "#ff6842" : "#6adbb8"],
    ];
    const dW = (W - 28) / dock.length;
    dock.forEach(([title, l1, l2, col], i) => {
      const dx = 14 + i * dW;
      if (i > 0) {
        ctx.strokeStyle = "rgba(150, 195, 230, 0.14)";
        ctx.beginPath();
        ctx.moveTo(dx + 0.5, 404);
        ctx.lineTo(dx + 0.5, 468);
        ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.fillRect(dx + 12, 411, 5, 10);
      ctx.fillStyle = "#88aec8";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(title, dx + 24, 420);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.fillText(l1, dx + 12, 442);
      ctx.fillStyle = "#7c9cb8";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(l2, dx + 12, 460);
    });

    drawFlightSoftkeys(ctx, W, H, 1);
    tex.needsUpdate = true;
}
