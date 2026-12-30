import type { CanvasTexture } from "three";
import {
  drawInstrumentBackdrop,
  drawSlimGauge,
  FONT_MONO,
  FONT_SANS,
  type BridgeScreenState,
} from "./canvas-utils";

export function drawDsnScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 768;
    const H = 384;
    drawInstrumentBackdrop(ctx, W, H, "#0a1420", "#070e17", 32, 0.05);

    const dishes = ["ANTENA MADRID 70 m", "ANTENA GOLDSTONE 70 m", "ANTENA CANBERRA 70 m"];
    ctx.fillStyle = "#b8d6ee";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText("RED DEL ESPACIO PROFUNDO NASA DSN", 28, 36);
    ctx.fillStyle = "#76e0c2";
    ctx.font = `600 12px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(dishes[state.dsnStation]!, W - 28, 36);
    ctx.textAlign = "left";

    ctx.strokeStyle = "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(24, 48.5);
    ctx.lineTo(W - 24, 48.5);
    ctx.stroke();

    // Radio link trajectory & expanding carrier wave arcs
    const ex = 114;
    const mx = 654;
    const ly = 136;

    // Subtle concentric wave fronts leaving Earth
    ctx.strokeStyle = "rgba(118, 204, 255, 0.24)";
    ctx.lineWidth = 1.4;
    for (const r of [42, 62, 82]) {
      ctx.beginPath();
      ctx.arc(ex, ly, r, -0.42, 0.42);
      ctx.stroke();
    }

    // Carrier beam line
    ctx.strokeStyle = "rgba(170, 212, 248, 0.30)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ex + 34, ly);
    ctx.lineTo(mx - 32, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active packet pulse marker
    const px = state.dsnPingCount > 0 ? mx - 110 - (state.dsnPingCount % 3) * 145 : (ex + mx) / 2;
    ctx.fillStyle = state.dsnPingCount > 0 ? "#f0a442" : "#76ccff";
    ctx.beginPath();
    ctx.arc(px, ly, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(118, 204, 255, 0.50)";
    ctx.beginPath();
    ctx.arc(px, ly, 13, 0, Math.PI * 2);
    ctx.stroke();

    // Earth & Mars technical circles
    ctx.fillStyle = "#347ec8";
    ctx.beginPath();
    ctx.arc(ex, ly, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(180, 224, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#c95f36";
    ctx.beginPath();
    ctx.arc(mx, ly, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 206, 178, 0.55)";
    ctx.stroke();

    ctx.fillStyle = "#dcebf8";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("TIERRA", ex, ly + 44);
    ctx.fillText("MARTE", mx, ly + 44);
    ctx.textAlign = "left";

    // Subtle carrier frequency waveform band
    ctx.strokeStyle = "rgba(118, 204, 255, 0.50)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const wx = 32 + t * (W - 64);
      const env = Math.sin(t * Math.PI);
      const wy = 224 + Math.sin(t * Math.PI * 24 + state.dsnStation * 2) * 12 * env;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    ctx.fillStyle = "#7c98b2";
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.fillText("PORTADORA BANDA X   8.4 GHz", 32, 206);

    // Lower 3-column instrument readout strip separated by crisp hairline rules
    ctx.strokeStyle = "rgba(170, 212, 248, 0.18)";
    ctx.beginPath();
    ctx.moveTo(24, 260.5);
    ctx.lineTo(W - 24, 260.5);
    ctx.stroke();

    const cols: [string, string, string][] = [
      ["TIEMPO DE LUZ", "12 min 31 s", "#eef6ff"],
      ["DISTANCIA ACTUAL", "225 M km", "#76ccff"],
      ["TASA DE ENLACE", "2.4 Mbps", "#76e0c2"],
    ];
    cols.forEach(([k, v, col], idx) => {
      const x = 36 + idx * 244;
      if (idx > 0) {
        ctx.strokeStyle = "rgba(170, 212, 248, 0.14)";
        ctx.beginPath();
        ctx.moveTo(x - 16.5, 272);
        ctx.lineTo(x - 16.5, H - 26);
        ctx.stroke();
      }
      ctx.fillStyle = "#7c98b2";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(k, x, 294);
      ctx.fillStyle = col;
      ctx.font = `700 28px ${FONT_MONO}`;
      ctx.fillText(v, x, 336);
    });

    tex.needsUpdate = true;
}

export function drawMolaTableScreen(ctx: CanvasRenderingContext2D, tex: CanvasTexture, state: BridgeScreenState): void {
    const W = 1024;
    const H = 640;
    drawInstrumentBackdrop(ctx, W, H, "#0c1b2c", "#07111c", 40, 0.06);

    // Top & bottom translucent obsidian bars
    ctx.fillStyle = "rgba(6, 12, 20, 0.82)";
    ctx.fillRect(0, 0, W, 56);
    ctx.fillRect(0, H - 54, W, 54);

    const subtitles = [
      "RUTA DE TRÁNSITO TIERRA A MARTE (HOHMANN)",
      "CUBIERTAS ARES-IV: CABINA, CENTRO Y FONDO",
      "MAPA DE PROTECCIÓN CONTRA TORMENTA SOLAR",
    ];
    ctx.fillStyle = "#eef6ff";
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(subtitles[state.molaLayer]!, 28, 34);
    ctx.fillStyle = state.stormAlert ? "#ff8855" : "#88c6f2";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(state.stormAlert ? "ALERTA NASA DONKI ACTIVA" : "MISIÓN 1  VIAJE A MARTE", W - 28, 34);
    ctx.textAlign = "left";

    if (state.molaLayer === 0) {
      // Layer 0: Earth -> Hohmann Transfer Arc -> Real NASA Mars approach view
      const sx = 148;
      const sy = 445;
      const mx = 800;
      const my = 215;

      // Concentric heliocentric orbital arcs
      ctx.strokeStyle = "rgba(150, 205, 245, 0.14)";
      ctx.lineWidth = 1.5;
      for (const r of [240, 390, 540]) {
        ctx.beginPath();
        ctx.arc(460, 620, r, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }

      // Active Hohmann transfer trajectory
      ctx.strokeStyle = "#76ccff";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(380, 160, mx, my);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spacecraft current waypoint along transit arc
      const shipX = 560;
      const shipY = 236;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(shipX, shipY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = state.stormAlert ? "#ff7048" : "#7ce0cc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(shipX, shipY, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillText("ARES-IV (AQUÍ)", shipX - 54, shipY - 28);

      // Earth origin disc
      ctx.fillStyle = "#2d78c8";
      ctx.beginPath();
      ctx.arc(sx, sy, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9ad2ff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 14px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("TIERRA", sx, sy + 54);

      // Real NASA Viking Mars destination thumbnail clipped cleanly inside circular reticle
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, 82, 0, Math.PI * 2);
      ctx.clip();
      if (state.marsImg && state.marsImg.complete && state.marsImg.naturalWidth > 0) {
        ctx.drawImage(state.marsImg, mx - 90, my - 90, 180, 180);
      } else {
        ctx.fillStyle = "#b85430";
        ctx.fillRect(mx - 84, my - 84, 168, 168);
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255, 204, 170, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#eef6ff";
      ctx.fillText("MARTE (DESTINO)", mx, my + 106);
      ctx.textAlign = "left";
    } else {
      // Layer 1 & 2: Exact 3-section Ares-IV Ship Blueprint (CABINA / CENTRO / FONDO — mirrors c1-zona & c1-plan!)
      const zones: [string, string, string, string, boolean][] = [
        ["CABINA (NW-15)", "PUENTE DE MANDO", "Mandos y enlace DSN", "Blindaje estándar", state.molaLayer === 1],
        ["CENTRO (NW-16)", "SALA COMÚN", "Plan y módulos C1", "Zona de tripulación", false],
        ["FONDO (NW-17)", "REFUGIO SOLAR", "Paredes de agua H2O", "Máxima protección", state.molaLayer === 2],
      ];
      zones.forEach(([zTitle, zRoom, zDesc, zShield, hi], idx) => {
        const bx = 56 + idx * 316;
        const by = 148;
        const bw = 280;
        const bh = 310;
        ctx.fillStyle = hi ? "rgba(118, 204, 255, 0.16)" : "rgba(160, 205, 240, 0.06)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = hi ? "#7ce0cc" : "rgba(170, 212, 248, 0.34)";
        ctx.lineWidth = hi ? 2.5 : 1.5;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

        if (idx < 2) {
          ctx.strokeStyle = "rgba(180, 220, 250, 0.55)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx + bw, by + bh / 2);
          ctx.lineTo(bx + bw + 36, by + bh / 2);
          ctx.stroke();
        }

        ctx.fillStyle = hi ? "#7ce0cc" : "#88c6f2";
        ctx.font = `700 15px ${FONT_MONO}`;
        ctx.fillText(zTitle, bx + 20, by + 44);
        ctx.fillStyle = "#eef6ff";
        ctx.font = `700 22px ${FONT_SANS}`;
        ctx.fillText(zRoom, bx + 20, by + 92);
        ctx.fillStyle = "#b8d6ee";
        ctx.font = `600 15px ${FONT_SANS}`;
        ctx.fillText(zDesc, bx + 20, by + 148);
        ctx.fillStyle = idx === 2 ? "#7ce0cc" : "#8cb0cc";
        ctx.font = `600 14px ${FONT_MONO}`;
        ctx.fillText(zShield, bx + 20, by + 266);
      });
    }

    ctx.fillStyle = "#a8d2f2";
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText("DISTANCIA 225 M km", 28, H - 20);
    ctx.textAlign = "center";
    ctx.fillText("RETRASO RADIO 4 A 20 MIN", W / 2, H - 20);
    ctx.textAlign = "right";
    ctx.fillText("RADIACIÓN TRÁNSITO 1.84 mSv/d", W - 28, H - 20);
    ctx.textAlign = "left";

    tex.needsUpdate = true;
}
