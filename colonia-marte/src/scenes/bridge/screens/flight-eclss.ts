import type { CanvasTexture } from "three";
import {
  drawFlightSoftkeys,
  drawInstrumentBackdrop,
  drawSlimGauge,
  drawValveSymbol,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawEclssScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 1024;
    const H = 512;
    

    ctx.fillStyle = "#04070d";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12.5, 12.5, W - 25, H - 25);

    // Top Header Bar
    ctx.fillStyle = "#080f19";
    ctx.fillRect(14, 14, W - 28, 36);
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, 50.5);
    ctx.lineTo(W - 14, 50.5);
    ctx.stroke();

    const modeTag = state.eclssMode === 1 ? "CDRA HIGH" : state.eclssMode === 2 ? "OGS BOOST" : "CRUISE AUTO";
    ctx.fillStyle = "#dcebf8";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(`SYSTEMS SYNOPTIC   ECLSS & POWER   ${modeTag}`, 28, 36);

    const warn = state.airlockTesting || state.stormAlert;
    ctx.fillStyle = warn ? "rgba(240, 164, 66, 0.20)" : "rgba(106, 219, 184, 0.14)";
    ctx.fillRect(W - 216, 20, 190, 24);
    ctx.strokeStyle = warn ? "#f0a442" : "#6adbb8";
    ctx.strokeRect(W - 215.5, 20.5, 189, 23);
    ctx.fillStyle = warn ? "#ffd694" : "#98f0d8";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(state.airlockTesting ? "AIRLOCK SEAL TEST" : state.stormAlert ? "SOLAR CAUTION" : "ALL SYSTEMS NOMINAL", W - 121, 36);
    ctx.textAlign = "left";

    // === LEFT 58% (x = 24..598): REAL ECLSS CLOSED-LOOP P&ID SCHEMATIC ===
    ctx.fillStyle = "#7c9cb8";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("ECLSS ATMOSPHERE & WATER LOOP", 28, 72);

    // Pipe conduits (clean orthogonal P&ID lines)
    ctx.strokeStyle = "#5ba8d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    // O2 Tanks -> Valve -> Mixer -> Cabin
    ctx.moveTo(126, 114);
    ctx.lineTo(206, 114);
    ctx.moveTo(126, 162);
    ctx.lineTo(166, 162);
    ctx.lineTo(166, 114);
    ctx.moveTo(286, 134);
    ctx.lineTo(356, 134);
    // Cabin -> Fan -> CDRA -> HX -> Cabin return
    ctx.moveTo(468, 224);
    ctx.lineTo(468, 286);
    ctx.lineTo(356, 286);
    ctx.moveTo(212, 286);
    ctx.lineTo(118, 286);
    ctx.lineTo(118, 226);
    ctx.lineTo(356, 226);
    ctx.stroke();

    // Closed water recovery loop (WPA -> OGS -> Mixer)
    ctx.strokeStyle = "#6adbb8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(420, 224);
    ctx.lineTo(420, 392);
    ctx.lineTo(340, 392);
    ctx.moveTo(192, 392);
    ctx.lineTo(74, 392);
    ctx.lineTo(74, 344);
    ctx.moveTo(246, 362);
    ctx.lineTo(246, 168);
    ctx.stroke();

    // Tank capsules (O2 TK-1, O2 TK-2)
    for (const [ty, lbl, psi] of [[92, "O2 TK-1", "21.4 MPa"], [140, "O2 TK-2", "21.2 MPa"]] as const) {
      ctx.fillStyle = "#0a1724";
      ctx.fillRect(32, ty, 94, 38);
      ctx.strokeStyle = "#76ccff";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(32.5, ty + 0.5, 93, 37);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(lbl, 42, ty + 16);
      ctx.fillStyle = "#76ccff";
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(psi, 42, ty + 31);
    }

    // Motorized Valve V1 & V2
    drawValveSymbol(ctx, 186, 114, true, true);
    drawValveSymbol(ctx, 322, 134, !state.airlockTesting, true);
    drawValveSymbol(ctx, 246, 232, state.eclssMode === 2 || true, false);

    // Mixer / Regulator box
    ctx.fillStyle = "#0a1724";
    ctx.fillRect(206, 98, 80, 70);
    ctx.strokeStyle = "#88c6f2";
    ctx.strokeRect(206.5, 98.5, 79, 69);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("MIXER", 246, 128);
    ctx.fillStyle = "#6adbb8";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("N2 / O2", 246, 148);
    ctx.textAlign = "left";

    // Central CABIN ATMOSPHERE volume schematic block
    ctx.fillStyle = "#0c1c2e";
    ctx.fillRect(356, 92, 224, 134);
    ctx.strokeStyle = state.airlockTesting ? "#f0a442" : "#6adbb8";
    ctx.lineWidth = 2;
    ctx.strokeRect(356.5, 92.5, 223, 133);

    ctx.fillStyle = "#88aec8";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("CABIN VOLUME", 370, 114);
    ctx.fillStyle = state.airlockTesting ? "#f0a442" : "#eef6ff";
    ctx.font = `700 26px ${FONT_MONO}`;
    ctx.fillText(`${state.airlockKpa.toFixed(1)} kPa`, 370, 148);

    ctx.fillStyle = "#6adbb8";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(`O2 ${state.eclssMode === 2 ? "21.4%" : "20.9%"}`, 370, 178);
    ctx.fillStyle = "#76ccff";
    ctx.fillText(`CO2 ${state.eclssMode === 1 ? "0.03%" : "0.04%"}`, 472, 178);
    ctx.fillStyle = "#b8d6ee";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.fillText("TEMP 21.4 C    RH 44%", 370, 206);

    // CDRA CO2 Scrubber & Heat Exchanger boxes
    ctx.fillStyle = "#0a1724";
    ctx.fillRect(212, 256, 144, 60);
    ctx.strokeStyle = state.eclssMode === 1 ? "#6adbb8" : "#76ccff";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(212.5, 256.5, 143, 59);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("CDRA CO2 SCRUB", 224, 280);
    ctx.fillStyle = "#6adbb8";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("BED A ACTIVE", 224, 300);

    // WPA Water Recovery & OGS Electrolysis boxes
    ctx.fillStyle = "#0a1724";
    ctx.fillRect(192, 362, 148, 60);
    ctx.strokeStyle = "#6adbb8";
    ctx.strokeRect(192.5, 362.5, 147, 59);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("WPA H2O LOOP", 204, 386);
    ctx.fillStyle = "#6adbb8";
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText("98.1% REC", 204, 408);

    ctx.fillStyle = "#0a1724";
    ctx.fillRect(32, 290, 122, 54);
    ctx.strokeStyle = "#6adbb8";
    ctx.strokeRect(32.5, 290.5, 121, 53);
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("OGS H2O-O2", 44, 312);
    ctx.fillStyle = "#76ccff";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("ELECTROLYSIS", 44, 330);

    // Vertical structural separator between ECLSS & EPS
    ctx.strokeStyle = "rgba(150, 195, 230, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(604.5, 58);
    ctx.lineTo(604.5, 466);
    ctx.stroke();

    // === RIGHT 42% (x = 620..998): REAL DUAL-BUS ELECTRICAL POWER SYNOPTIC (EPS) ===
    ctx.fillStyle = "#7c9cb8";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("EPS DUAL-BUS POWER SCHEMATIC", 624, 72);

    // Twin Solar Array Wing schematic blocks
    for (const [ax, lbl, kw] of [[634, "SOLAR PORT", "2.42 kW"], [822, "SOLAR STBD", "2.42 kW"]] as const) {
      ctx.fillStyle = "rgba(98, 191, 255, 0.10)";
      ctx.fillRect(ax, 92, 162, 54);
      ctx.strokeStyle = "#76ccff";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(ax + 0.5, 92.5, 161, 53);
      for (let c = 1; c < 4; c++) {
        ctx.strokeStyle = "rgba(118, 204, 255, 0.24)";
        ctx.beginPath();
        ctx.moveTo(ax + c * 40.5, 93);
        ctx.lineTo(ax + c * 40.5, 145);
        ctx.stroke();
      }
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(lbl, ax + 10, 114);
      ctx.fillStyle = "#6adbb8";
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.fillText(kw, ax + 10, 136);
    }

    // Power feeder lines -> circuit breakers -> Main Bus A & Bus B
    ctx.strokeStyle = "#6adbb8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(715, 146);
    ctx.lineTo(715, 224);
    ctx.moveTo(903, 146);
    ctx.lineTo(903, 224);
    ctx.stroke();

    drawValveSymbol(ctx, 715, 184, true, false);
    drawValveSymbol(ctx, 903, 184, true, false);

    // Main Bus A & Main Bus B bars
    for (const [bx, lbl, volts] of [[634, "MAIN BUS A", "120.4 V"], [822, "MAIN BUS B", "120.2 V"]] as const) {
      ctx.fillStyle = "#0e2234";
      ctx.fillRect(bx, 224, 162, 34);
      ctx.strokeStyle = "#6adbb8";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 0.5, 224.5, 161, 33);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(lbl, bx + 10, 245);
      ctx.fillStyle = "#6adbb8";
      ctx.textAlign = "right";
      ctx.fillText(volts, bx + 152, 245);
      ctx.textAlign = "left";
    }
    // Cross-tie switch between Bus A & B
    ctx.strokeStyle = "rgba(155, 198, 232, 0.42)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(796, 241);
    ctx.lineTo(822, 241);
    ctx.stroke();

    // Battery Packs 1 & 2
    ctx.strokeStyle = "#76ccff";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(715, 258);
    ctx.lineTo(715, 294);
    ctx.moveTo(903, 258);
    ctx.lineTo(903, 294);
    ctx.stroke();

    for (const [bx, lbl, pct] of [[634, "BAT PACK 1", "94%  22 C"], [822, "BAT PACK 2", "95%  21 C"]] as const) {
      ctx.fillStyle = "#0a1724";
      ctx.fillRect(bx, 294, 162, 48);
      ctx.strokeStyle = "#76ccff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, 294.5, 161, 47);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(lbl, bx + 12, 314);
      ctx.fillStyle = "#6adbb8";
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillText(pct, bx + 12, 334);
    }

    // 4 compact active load breakers at bottom right
    const loads: [string, string][] = [
      ["AVIONICS", "1.12 kW"],
      ["ECLSS", "1.48 kW"],
      ["COMM", "0.62 kW"],
      ["THERM", "0.84 kW"],
    ];
    loads.forEach(([ln, lw], idx) => {
      const lx = 634 + (idx % 2) * 188;
      const ly = 362 + Math.floor(idx / 2) * 46;
      ctx.fillStyle = "#080f19";
      ctx.fillRect(lx, ly, 162, 36);
      ctx.strokeStyle = "rgba(150, 195, 230, 0.24)";
      ctx.strokeRect(lx + 0.5, ly + 0.5, 161, 35);
      ctx.fillStyle = "#88aec8";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillText(ln, lx + 10, ly + 22);
      ctx.fillStyle = "#eef6ff";
      ctx.textAlign = "right";
      ctx.fillText(lw, lx + 152, ly + 22);
      ctx.textAlign = "left";
    });

    drawFlightSoftkeys(ctx, W, H, 4);
    tex.needsUpdate = true;
}
