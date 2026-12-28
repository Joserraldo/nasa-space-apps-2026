import type { CanvasTexture } from "three";
import {
  drawInstrumentBackdrop,
  drawSlimGauge,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawPowerScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 768;
    const H = 384;

    // Authentic Ref 4 luminous translucent icy-blue frosted CAD glass gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#152b44");
    bg.addColorStop(0.55, "#1f4266");
    bg.addColorStop(1, "#132840");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle CAD millimeter grid
    ctx.strokeStyle = "rgba(182, 222, 255, 0.085)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 24; x < W; x += 24) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = 24; y < H; y += 24) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();

    // Inner blueprint border
    ctx.strokeStyle = "rgba(202, 232, 255, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14.5, 14.5, W - 29, H - 29);

    // Top-left engineering specification header (ZERO slashes, ZERO middle-dots!)
    ctx.fillStyle = "#e8f4ff";
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.fillText("ARES-IV   ESQUEMA DE CASCO Y ENERGÍA", 32, 46);
    ctx.strokeStyle = "rgba(210, 236, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(32, 56.5);
    ctx.lineTo(340, 56.5);
    ctx.stroke();

    const specLines: [string, string][] = [
      ["BUS PRINCIPAL", "120.4 V DC"],
      ["PANELES SOLARES", "4.84 kW"],
      ["CICLO ECLSS", state.eclssMode === 0 ? "NOMINAL" : state.eclssMode === 1 ? "FILTRO CO2" : "ELECTRÓLISIS"],
      ["PRESIÓN CASCO", `${state.airlockKpa.toFixed(1)} kPa`],
      ["BLINDAJE H2O", "22 g/cm2"],
    ];
    specLines.forEach(([k, v], i) => {
      const y = 84 + i * 24;
      ctx.fillStyle = "rgba(196, 226, 252, 0.72)";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(k, 32, y);
      ctx.fillStyle = "#f2f8ff";
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.fillText(v, 162, y);
    });

    // Center-right: Iconic Ref 4 concentric spacecraft hull cross-section + twin solar-wing CAD trusses
    const cx = 492;
    const cy = 204;

    // Outer dashed fairing envelope
    ctx.strokeStyle = "rgba(210, 236, 255, 0.44)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, 136, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Concentric pressurized titanium bulkhead rings
    ctx.strokeStyle = "rgba(226, 244, 255, 0.86)";
    ctx.lineWidth = 2.0;
    for (const r of [120, 94, 46]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 12 radial structural ribs between core hub & outer hull ring
    ctx.strokeStyle = "rgba(210, 236, 255, 0.56)";
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46);
      ctx.lineTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
      ctx.stroke();
    }

    // Twin articulated photovoltaic solar array wings (port & starboard)
    ctx.strokeStyle = "rgba(226, 244, 255, 0.84)";
    ctx.lineWidth = 1.8;
    for (const wx of [cx - 216, cx + 132]) {
      ctx.strokeRect(wx, cy - 26, 84, 52);
      ctx.fillStyle = "rgba(165, 220, 255, 0.08)";
      ctx.fillRect(wx, cy - 26, 84, 52);
      for (let col = 1; col < 4; col++) {
        ctx.beginPath();
        ctx.moveTo(wx + col * 21, cy - 26);
        ctx.lineTo(wx + col * 21, cy + 26);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(wx, cy);
      ctx.lineTo(wx + 84, cy);
      ctx.stroke();
    }

    // Dimension witness crosshair ticks
    ctx.strokeStyle = "rgba(190, 224, 250, 0.42)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 150);
    ctx.lineTo(cx, cy - 138);
    ctx.moveTo(cx, cy + 138);
    ctx.lineTo(cx, cy + 150);
    ctx.stroke();

    // Bottom-left architectural CAD title block (NO middle dots!)
    ctx.strokeStyle = "rgba(210, 236, 255, 0.48)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(32.5, 304.5, 212, 48);
    ctx.fillStyle = "#e8f4ff";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("NASA-STD-3001 REV C", 44, 324);
    ctx.fillStyle = "rgba(196, 226, 252, 0.78)";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("CUBIERTA 01   ESCALA 1:40", 44, 342);

    tex.needsUpdate = true;
}

export function drawThermalScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 512;
    const H = 256;

    // Ref 2 signature calm muted slate-blue scientific backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#152536");
    bg.addColorStop(1, "#101d2b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(182, 216, 244, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14.5, 14.5, W - 29, H - 29);

    // Left: Crisp minimalist chemical header like Ref 2 ("pH" -> "O2")
    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("ESPECTRÓMETRO", 30, 44);

    ctx.fillStyle = "#eef6ff";
    ctx.font = `300 54px ${FONT_SANS}`;
    ctx.fillText("O", 28, 114);
    ctx.font = `500 26px ${FONT_SANS}`;
    ctx.fillText("2", 69, 122);

    ctx.fillStyle = "#8fd4f2";
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(state.eclssMode === 2 ? "21.4%" : "20.9%", 30, 166);

    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText(state.eclssMode === 1 ? "CO2 0.03%" : "CO2 0.04%", 30, 196);

    // Right: Crisp rhythmic vertical spectral lines resting on clean baseline (Ref 2 DNA!)
    const bx = 148;
    const baseY = 200;
    const heights = [
      0.56, 0.34, 0.72, 0.22, 0.48, 0.88, 0.42, 0.64,
      0.28, 0.52, 0.94, 0.74, 0.38, 0.24, 0.62, 0.46,
      0.80, 0.58, 0.30, 0.68, 0.42, 0.84, 0.36, 0.26,
      0.54, 0.70, 0.32, 0.48,
    ];
    const barW = 7;
    const gap = 5;

    // Subtle horizontal reference lines
    ctx.strokeStyle = "rgba(175, 212, 240, 0.12)";
    ctx.lineWidth = 1;
    for (const ry of [76, 118, 160]) {
      ctx.beginPath();
      ctx.moveTo(bx, ry + 0.5);
      ctx.lineTo(W - 30, ry + 0.5);
      ctx.stroke();
    }

    heights.forEach((hFrac, i) => {
      const boost = state.eclssMode === 2 && i >= 9 && i <= 12 ? 0.06 : 0;
      const bh = Math.round(Math.min(1, hFrac + boost) * 144);
      const x = bx + i * (barW + gap);
      ctx.fillStyle = i === 10 || i === 11 ? "#c6eaff" : i % 3 === 0 ? "#84c2e6" : "#5a8eb3";
      ctx.fillRect(x, baseY - bh, barW, bh);
    });

    // Baseline & tiny gas ticks
    ctx.strokeStyle = "rgba(195, 224, 248, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - 4, baseY + 1.5);
    ctx.lineTo(W - 28, baseY + 1.5);
    ctx.stroke();

    ctx.fillStyle = "#8cb0cc";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("N2 78%", bx + 8, 222);
    ctx.fillText("O2 21%", bx + 114, 222);
    ctx.fillText("Ar 0.9%", bx + 204, 222);
    ctx.fillText("CO2", bx + 286, 222);

    tex.needsUpdate = true;
}
