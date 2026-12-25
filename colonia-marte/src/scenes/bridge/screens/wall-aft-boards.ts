import type { CanvasTexture } from "three";
import {
  drawInstrumentBackdrop,
  drawSlimGauge,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawAirlockPlacardScreen(
  ctx: CanvasRenderingContext2D,
  tex: CanvasTexture,
  state: BridgeScreenState,
): void {
    const W = 768;
    const H = 448;
    
    drawInstrumentBackdrop(ctx, W, H, "#0d1a28", "#08111b", 32, 0.055);

    // Header
    ctx.fillStyle = "#b8d6ee";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText("ESCLUSA PRESURIZADA AFT-01", 28, 38);

    const statusCol = state.airlockTesting ? "#f0a442" : "#7ce0cc";
    ctx.strokeStyle = statusCol;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W - 180.5, 20.5, 152, 26);
    ctx.fillStyle = statusCol;
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(state.airlockTesting ? "VERIFICANDO" : "SELLADA", W - 104, 38);
    ctx.textAlign = "left";

    ctx.strokeStyle = "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(24, 54.5);
    ctx.lineTo(W - 24, 54.5);
    ctx.stroke();

    // Left half: Technical cross-section CAD schematic of circular pressurized bulkhead & hydraulic bolts
    const cx = 198;
    const cy = 236;

    ctx.strokeStyle = "rgba(196, 228, 252, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(218, 240, 255, 0.85)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.stroke();

    // Inner hatch outline & center handwheel symbol
    ctx.strokeStyle = "rgba(180, 218, 248, 0.60)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - 46, cy - 60, 92, 120);
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Hydraulic locking bolts left & right (retract visually during test!)
    const boltShift = state.airlockTesting ? 14 : 0;
    ctx.fillStyle = statusCol;
    ctx.fillRect(cx - 100 + boltShift, cy - 3, 52, 7);
    ctx.fillRect(cx + 48 - boltShift, cy - 3, 52, 7);

    // 6 perimeter pressure sensor nodes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = statusCol;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("DIAGRAMA DE ANILLO Y PERNOS", cx, 404);
    ctx.textAlign = "left";

    // Vertical divider
    ctx.strokeStyle = "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(384.5, 66);
    ctx.lineTo(384.5, H - 24);
    ctx.stroke();

    // Right half: Dual barometric pressure column comparison (Cabina vs Marte Exterior)
    ctx.fillStyle = "#9ab8d0";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("DIFERENCIAL BAROMÉTRICO", 412, 86);

    const drawColumn = (x: number, label: string, val: string, sub: string, fillPct: number, col: string) => {
      const topY = 104;
      const colH = 176;
      const colW = 128;

      ctx.fillStyle = "rgba(6, 12, 20, 0.56)";
      ctx.fillRect(x, topY, colW, colH);
      ctx.strokeStyle = "rgba(170, 212, 248, 0.24)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 0.5, topY + 0.5, colW - 1, colH - 1);

      const fillH = Math.max(4, Math.round((colH - 12) * fillPct));
      ctx.fillStyle = col;
      ctx.fillRect(x + 8, topY + colH - 6 - fillH, colW - 16, fillH);

      // Scale ticks
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      for (let t = 1; t < 5; t++) {
        const ty = topY + (colH / 5) * t;
        ctx.beginPath();
        ctx.moveTo(x + 1, ty);
        ctx.lineTo(x + 14, ty);
        ctx.stroke();
      }

      ctx.fillStyle = "#8cb0cc";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(label, x, topY + colH + 22);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillText(val, x, topY + colH + 46);
      ctx.fillStyle = "#7c98b2";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(sub, x, topY + colH + 64);
    };

    drawColumn(412, "CABINA", `${state.airlockKpa.toFixed(1)} kPa`, "1.00 ATM", state.airlockTesting ? 0.84 : 0.94, statusCol);
    drawColumn(584, "MARTE EXT.", "0.61 kPa", "0.006 ATM", 0.04, "#d86b42");

    // Bottom clean technical interlock lines
    ctx.strokeStyle = "rgba(170, 212, 248, 0.16)";
    ctx.beginPath();
    ctx.moveTo(412, 364.5);
    ctx.lineTo(W - 28, 364.5);
    ctx.stroke();

    ctx.fillStyle = "#7c98b2";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("SEGURO HIDRÁULICO", 412, 390);
    ctx.fillText("INTERBLOQUEO VACÍO", 412, 414);

    ctx.fillStyle = statusCol;
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(state.airlockTesting ? "PRUEBA ACTIVA" : "BLOQUEADO", W - 28, 390);
    ctx.fillText("ARMADO", W - 28, 414);
    ctx.textAlign = "left";

    tex.needsUpdate = true;
}

export function drawTransitOpsScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 768;
    const H = 448;
    
    drawInstrumentBackdrop(ctx, W, H, state.stormAlert ? "#221216" : "#0d1a28", "#08111b", 32, 0.055);

    ctx.fillStyle = state.stormAlert ? "#ffb8a2" : "#b8d6ee";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText("ESTADO DE CUBIERTA ARES-IV", 28, 38);
    ctx.fillStyle = state.stormAlert ? "#ff6842" : "#76ccff";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(state.stormAlert ? "TORMENTA SOLAR G5" : "FASE 01   EN RUTA", W - 28, 38);
    ctx.textAlign = "left";

    ctx.strokeStyle = state.stormAlert ? "rgba(255, 112, 72, 0.35)" : "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(24, 54.5);
    ctx.lineTo(W - 24, 54.5);
    ctx.stroke();

    // Left upper: NASA DONKI solar proton flux sparkline graph (spikes crimson during c1-aviso!)
    const gx = 28;
    const gy = 92;
    const gw = 336;
    const gh = 114;

    ctx.fillStyle = state.stormAlert ? "#ff9878" : "#8cb0cc";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText(state.stormAlert ? "ALERTA NASA DONKI (10 MAY 2024)" : "MONITOR SOLAR NASA DONKI", gx, 80);
    ctx.fillStyle = state.stormAlert ? "#ff5a36" : "#f0a442";
    ctx.textAlign = "right";
    ctx.fillText(state.stormAlert ? "G5 EXTREMA" : "1.84 mSv/d", gx + gw, 80);
    ctx.textAlign = "left";

    ctx.fillStyle = "rgba(6, 12, 20, 0.58)";
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = state.stormAlert ? "rgba(255, 104, 66, 0.45)" : "rgba(170, 212, 248, 0.22)";
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

    ctx.strokeStyle = "rgba(170, 212, 248, 0.08)";
    for (let k = 1; k < 4; k++) {
      const ly = gy + (gh / 4) * k;
      ctx.beginPath();
      ctx.moveTo(gx, ly);
      ctx.lineTo(gx + gw, ly);
      ctx.stroke();
    }

    const pts = state.stormAlert
      ? [0.24, 0.28, 0.34, 0.52, 0.88, 0.96, 0.84, 0.92, 0.98, 0.90, 0.86, 0.94, 0.88, 0.82, 0.90]
      : [0.28, 0.31, 0.29, 0.36, 0.44, 0.38, 0.34, 0.48, 0.62, 0.54, 0.42, 0.46, 0.52, 0.40, 0.37];
    ctx.strokeStyle = state.stormAlert ? "#ff6842" : "#76ccff";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = gx + 10 + (idx / (pts.length - 1)) * (gw - 20);
      const py = gy + gh - 12 - p * (gh - 26);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Left lower: 4 slim precision subsystem telemetry bars
    const sys: [string, string, number, string][] = [
      ["ENERGÍA SOLAR", "94%", 0.94, "#7ce0cc"],
      ["AIRE CABINA", "98%", 0.98, "#7ce0cc"],
      ["ESCUDO H2O", state.stormAlert ? "ACTIVO" : "100%", 1.0, state.stormAlert ? "#f0a442" : "#76ccff"],
      ["ENLACE DSN", state.stormAlert ? "RUIDO" : "86%", state.stormAlert ? 0.52 : 0.86, state.stormAlert ? "#ff7048" : "#76ccff"],
    ];
    sys.forEach(([k, v, pct, col], i) => {
      const y = 246 + i * 44;
      ctx.fillStyle = "#8cb0cc";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(k, gx, y);
      ctx.fillStyle = "#eef6ff";
      ctx.textAlign = "right";
      ctx.fillText(v, gx + gw, y);
      ctx.textAlign = "left";
      drawSlimGauge(ctx, gx, y + 10, gw, 7, pct, col);
    });

    // Vertical structural divider
    ctx.strokeStyle = "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(392.5, 66);
    ctx.lineTo(392.5, H - 24);
    ctx.stroke();

    // Right upper: Clean architectural 3-module spacecraft deck schematic
    const rx = 418;
    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("SECCIÓN DE CUBIERTAS", rx, 80);

    const decks: [string, string, boolean][] = [
      ["PUENTE", "NW-15", !state.stormAlert],
      ["SALA COMÚN", "NW-16", false],
      ["REFUGIO", "NW-17", state.stormAlert],
    ];
    decks.forEach(([name, code, current], idx) => {
      const bx = rx + idx * 112;
      const bw = 96;
      const bh = 66;
      const by = 98;
      ctx.fillStyle = current ? (state.stormAlert ? "rgba(255, 112, 72, 0.22)" : "rgba(118, 204, 255, 0.18)") : "rgba(165, 205, 240, 0.05)";
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = current ? (state.stormAlert ? "#ff7048" : "#76ccff") : "rgba(170, 212, 248, 0.28)";
      ctx.lineWidth = current ? 1.8 : 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

      if (idx < 2) {
        ctx.strokeStyle = "rgba(170, 212, 248, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + bw, by + bh / 2);
        ctx.lineTo(bx + bw + 16, by + bh / 2);
        ctx.stroke();
      }

      ctx.fillStyle = current ? "#eef6ff" : "#8cb0cc";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(name, bx + bw / 2, by + 30);
      ctx.fillStyle = current ? (state.stormAlert ? "#ff9878" : "#76ccff") : "#6a869e";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(code, bx + bw / 2, by + 48);
    });
    ctx.textAlign = "left";

    // Right lower: Clean crew manifest table
    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("TRIPULACIÓN EN SERVICIO", rx, 204);

    const crew: [string, string, string][] = [
      ["IRIS", "SISTEMA IA", state.stormAlert ? "AVERÍA" : "EN LÍNEA"],
      ["TESS", "INGENIERÍA", "PUENTE"],
      ["NIA", "BIOLOGÍA", "REFUGIO"],
      ["VERA", "HELIOLOGÍA", state.stormAlert ? "ALERTA" : "PUENTE"],
    ];
    crew.forEach(([name, role, loc], idx) => {
      const y = 240 + idx * 46;
      ctx.strokeStyle = "rgba(170, 212, 248, 0.12)";
      ctx.beginPath();
      ctx.moveTo(rx, y - 20.5);
      ctx.lineTo(W - 28, y - 20.5);
      ctx.stroke();

      ctx.fillStyle = state.stormAlert && (idx === 0 || idx === 3) ? "#ff7048" : "#7ce0cc";
      ctx.beginPath();
      ctx.arc(rx + 6, y - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.fillText(name, rx + 20, y);

      ctx.fillStyle = "#8cb0cc";
      ctx.font = `600 12px ${FONT_MONO}`;
      ctx.fillText(role, rx + 104, y);

      ctx.fillStyle = state.stormAlert && (idx === 0 || idx === 3) ? "#ff9878" : "#76ccff";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(loc, W - 28, y);
      ctx.textAlign = "left";
    });

    tex.needsUpdate = true;
}
