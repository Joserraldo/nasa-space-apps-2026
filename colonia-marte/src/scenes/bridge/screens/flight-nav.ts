import type { CanvasTexture } from "three";
import {
  drawFlightSoftkeys,
  drawInstrumentBackdrop,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawNavScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 1024;
    const H = 512;
    

    ctx.fillStyle = "#04070d";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12.5, 12.5, W - 25, H - 25);

    // Top Flight Mode Annunciator (FMA) strip — 5 authentic aerospace mode cells
    const fma: [string, string][] = [
      ["GNC AUTO", "#6adbb8"],
      ["LVLH HOLD", "#eef6ff"],
      ["INERTIAL", "#76ccff"],
      ["RCS ARMED", "#eef6ff"],
      ["IMU 3/3 OK", "#6adbb8"],
    ];
    const fmaW = (W - 28) / fma.length;
    ctx.fillStyle = "#080f19";
    ctx.fillRect(14, 14, W - 28, 30);
    fma.forEach(([txt, col], i) => {
      const fx = 14 + i * fmaW;
      if (i > 0) {
        ctx.strokeStyle = "rgba(150, 195, 230, 0.18)";
        ctx.beginPath();
        ctx.moveTo(fx + 0.5, 16);
        ctx.lineTo(fx + 0.5, 42);
        ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(txt, fx + fmaW / 2, 33);
    });
    ctx.textAlign = "left";
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.beginPath();
    ctx.moveTo(14, 44.5);
    ctx.lineTo(W - 14, 44.5);
    ctx.stroke();

    // Horizontal Heading Compass Tape (top center)
    const hdgX = 246;
    const hdgW = 404;
    const hdgY = 52;
    ctx.fillStyle = "#09121e";
    ctx.fillRect(hdgX, hdgY, hdgW, 30);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.24)";
    ctx.strokeRect(hdgX + 0.5, hdgY + 0.5, hdgW - 1, 29);

    const hdgMid = hdgX + hdgW / 2;
    const degs = ["330", "340", "350", "000", "010", "020", "030"];
    degs.forEach((d, idx) => {
      const x = hdgMid + (idx - 3) * 56;
      ctx.strokeStyle = "rgba(190, 220, 245, 0.45)";
      ctx.beginPath();
      ctx.moveTo(x, hdgY + 22);
      ctx.lineTo(x, hdgY + 30);
      ctx.stroke();
      ctx.fillStyle = idx === 3 ? "#eef6ff" : "#7c9cb8";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(d, x, hdgY + 17);
    });
    // Active lubber box
    ctx.fillStyle = "#04070d";
    ctx.fillRect(hdgMid - 26, hdgY + 2, 52, 24);
    ctx.strokeStyle = "#76ccff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hdgMid - 26, hdgY + 2, 52, 24);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText("000", hdgMid, hdgY + 19);
    ctx.textAlign = "left";

    // LEFT VERTICAL VELOCITY TAPE (km/s)
    const vtX = 36;
    const vtY = 92;
    const vtW = 122;
    const vtH = 342;
    ctx.fillStyle = "#09121e";
    ctx.fillRect(vtX, vtY, vtW, vtH);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(vtX + 0.5, vtY + 0.5, vtW - 1, vtH - 1);

    ctx.fillStyle = "#7c9cb8";
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText("VEL  KM/S", vtX + 8, vtY - 8);

    const vtMid = vtY + vtH / 2;
    for (let i = -8; i <= 8; i++) {
      const ty = vtMid + i * 20;
      const major = i % 2 === 0;
      ctx.strokeStyle = major ? "rgba(210, 232, 250, 0.55)" : "rgba(150, 195, 230, 0.25)";
      ctx.beginPath();
      ctx.moveTo(vtX + vtW - (major ? 16 : 9), ty);
      ctx.lineTo(vtX + vtW, ty);
      ctx.stroke();
      if (major) {
        const val = (3.42 - i * 0.05).toFixed(2);
        ctx.fillStyle = "#88aec8";
        ctx.font = `600 12px ${FONT_MONO}`;
        ctx.textAlign = "right";
        ctx.fillText(val, vtX + vtW - 22, ty + 4);
      }
    }
    ctx.textAlign = "left";

    // Pointed current velocity readout window
    ctx.fillStyle = "#04070d";
    ctx.strokeStyle = "#76ccff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(vtX + 4, vtMid - 18);
    ctx.lineTo(vtX + vtW - 14, vtMid - 18);
    ctx.lineTo(vtX + vtW - 2, vtMid);
    ctx.lineTo(vtX + vtW - 14, vtMid + 18);
    ctx.lineTo(vtX + 4, vtMid + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillText("3.42", vtX + 14, vtMid + 7);

    ctx.fillStyle = "#76ccff";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("DV 0.00 M/S", vtX + 4, vtY + vtH + 18);

    // CENTER HERO: 3D-SHADED AEROSPACE FDAI / ATTITUDE DIRECTOR BALL
    const bx = 448;
    const by = 266;
    const br = 148;

    // Outer calibrated bank angle arc (-60 to +60 deg)
    ctx.strokeStyle = "rgba(195, 224, 248, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, br + 12, -Math.PI * 0.83, -Math.PI * 0.17);
    ctx.stroke();
    for (const deg of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
      const a = ((-90 + deg) * Math.PI) / 180;
      const len = deg % 30 === 0 ? 11 : 6;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * (br + 12), by + Math.sin(a) * (br + 12));
      ctx.lineTo(bx + Math.cos(a) * (br + 12 + len), by + Math.sin(a) * (br + 12 + len));
      ctx.stroke();
    }
    // Roll pointer triangle at 0 deg
    ctx.fillStyle = "#f0a442";
    ctx.beginPath();
    ctx.moveTo(bx, by - br - 11);
    ctx.lineTo(bx - 6, by - br - 2);
    ctx.lineTo(bx + 6, by - br - 2);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.clip();

    // Attitude sky / nadir hemisphere split
    const skyGrad = ctx.createLinearGradient(bx, by - br, bx, by);
    skyGrad.addColorStop(0, "#0b223d");
    skyGrad.addColorStop(1, "#163b61");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(bx - br, by - br, br * 2, br);

    const gndGrad = ctx.createLinearGradient(bx, by, bx, by + br);
    gndGrad.addColorStop(0, "#241d1c");
    gndGrad.addColorStop(1, "#100d0e");
    ctx.fillStyle = gndGrad;
    ctx.fillRect(bx - br, by, br * 2, br);

    // Subtle spherical meridian arcs
    ctx.strokeStyle = "rgba(200, 228, 250, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(bx, by, 54, br, 0, 0, Math.PI * 2);
    ctx.ellipse(bx, by, 106, br, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Horizon line & calibrated pitch ladder (+30.. -30 deg)
    ctx.strokeStyle = "rgba(235, 246, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - br, by);
    ctx.lineTo(bx + br, by);
    ctx.stroke();

    ctx.strokeStyle = "rgba(220, 238, 255, 0.56)";
    ctx.fillStyle = "rgba(220, 238, 255, 0.78)";
    ctx.lineWidth = 1.4;
    ctx.font = `600 11px ${FONT_MONO}`;
    for (const [dy, lbl] of [[-96, "30"], [-64, "20"], [-32, "10"], [32, "10"], [64, "20"], [96, "30"]] as const) {
      const lw = Math.abs(dy) === 64 ? 42 : Math.abs(dy) === 96 ? 26 : 22;
      ctx.beginPath();
      ctx.moveTo(bx - lw, by + dy);
      ctx.lineTo(bx + lw, by + dy);
      ctx.stroke();
      ctx.fillText(lbl, bx + lw + 6, by + dy + 4);
      ctx.textAlign = "right";
      ctx.fillText(lbl, bx - lw - 6, by + dy + 4);
      ctx.textAlign = "left";
    }

    // Subtle 3D spherical vignette inside ball
    const vig = ctx.createRadialGradient(bx - 26, by - 32, br * 0.2, bx, by, br);
    vig.addColorStop(0, "rgba(255, 255, 255, 0.06)");
    vig.addColorStop(0.75, "rgba(0, 0, 0, 0.04)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0.45)");
    ctx.fillStyle = vig;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
    ctx.restore();

    ctx.strokeStyle = "rgba(180, 218, 248, 0.62)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();

    // Cyan Flight Director steering diamond + golden-amber boresight wings
    ctx.strokeStyle = "#76ccff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, by - 12);
    ctx.lineTo(bx + 12, by);
    ctx.lineTo(bx, by + 12);
    ctx.lineTo(bx - 12, by);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "#f0a442";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx - 42, by);
    ctx.lineTo(bx - 14, by);
    ctx.lineTo(bx - 14, by + 8);
    ctx.moveTo(bx + 42, by);
    ctx.lineTo(bx + 14, by);
    ctx.lineTo(bx + 14, by + 8);
    ctx.stroke();
    ctx.fillStyle = "#f0a442";
    ctx.fillRect(bx - 2.5, by - 2.5, 5, 5);

    // RIGHT VERTICAL ALTITUDE TAPE (km)
    const atX = 690;
    const atY = 92;
    const atW = 126;
    const atH = 342;
    ctx.fillStyle = "#09121e";
    ctx.fillRect(atX, atY, atW, atH);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(atX + 0.5, atY + 0.5, atW - 1, atH - 1);

    ctx.fillStyle = "#7c9cb8";
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText("ALT  KM", atX + 8, atY - 8);

    const atMid = atY + atH / 2;
    for (let i = -8; i <= 8; i++) {
      const ty = atMid + i * 20;
      const major = i % 2 === 0;
      ctx.strokeStyle = major ? "rgba(210, 232, 250, 0.55)" : "rgba(150, 195, 230, 0.25)";
      ctx.beginPath();
      ctx.moveTo(atX, ty);
      ctx.lineTo(atX + (major ? 16 : 9), ty);
      ctx.stroke();
      if (major) {
        const val = (412 - i * 4).toFixed(0);
        ctx.fillStyle = "#88aec8";
        ctx.font = `600 12px ${FONT_MONO}`;
        ctx.fillText(val, atX + 22, ty + 4);
      }
    }

    ctx.fillStyle = "#04070d";
    ctx.strokeStyle = "#76ccff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(atX + 14, atMid - 18);
    ctx.lineTo(atX + atW - 4, atMid - 18);
    ctx.lineTo(atX + atW - 4, atMid + 18);
    ctx.lineTo(atX + 14, atMid + 18);
    ctx.lineTo(atX + 2, atMid);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillText("412.4", atX + 22, atMid + 7);

    ctx.fillStyle = "#76ccff";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("VS +0.0 M/S", atX + 4, atY + atH + 18);

    // FAR-RIGHT COMPACT ATTITUDE RATES + RCS QUADRANT POD (x = 842..998)
    const rx = 842;
    const rw = 156;
    ctx.fillStyle = "#080f19";
    ctx.fillRect(rx, 92, rw, 212);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.strokeRect(rx + 0.5, 92.5, rw - 1, 211);

    ctx.fillStyle = "#88aec8";
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText("RATES  DEG/S", rx + 12, 112);

    const rates: [string, string, number][] = [
      ["ROLL", "+0.00", 0.0],
      ["PITCH", "+0.04", 0.14],
      ["YAW", "-0.02", -0.08],
    ];
    rates.forEach(([nm, val, frac], idx) => {
      const ry = 144 + idx * 54;
      ctx.fillStyle = "#7c9cb8";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(nm, rx + 12, ry);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(val, rx + rw - 12, ry);
      ctx.textAlign = "left";

      // Center-zero rate bar
      const barX = rx + 12;
      const barW = rw - 24;
      ctx.fillStyle = "rgba(155, 198, 232, 0.12)";
      ctx.fillRect(barX, ry + 8, barW, 8);
      ctx.fillStyle = "#76ccff";
      const midX = barX + barW / 2;
      ctx.fillRect(midX - 1, ry + 6, 2, 12);
      const dx = Math.round(frac * (barW / 2));
      ctx.fillStyle = "#6adbb8";
      ctx.fillRect(dx >= 0 ? midX : midX + dx, ry + 8, Math.max(3, Math.abs(dx)), 8);
    });

    // Compact 4-quadrant RCS Thruster Manifold box
    ctx.fillStyle = "#080f19";
    ctx.fillRect(rx, 318, rw, 116);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.strokeRect(rx + 0.5, 318.5, rw - 1, 115);
    ctx.fillStyle = "#88aec8";
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText("RCS THRUSTERS", rx + 12, 338);

    const quads: [string, number, number][] = [
      ["A1 OK", rx + 14, 352],
      ["A2 OK", rx + 82, 352],
      ["B1 OK", rx + 14, 390],
      ["B2 OK", rx + 82, 390],
    ];
    for (const [ql, qx, qy] of quads) {
      ctx.strokeStyle = "#6adbb8";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(qx + 0.5, qy + 0.5, 58, 28);
      ctx.fillStyle = "#dcebf8";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(ql, qx + 29, qy + 18);
    }
    ctx.textAlign = "left";

    drawFlightSoftkeys(ctx, W, H, 0);
    tex.needsUpdate = true;
}
