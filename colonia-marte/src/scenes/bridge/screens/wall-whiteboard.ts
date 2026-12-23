import type { CanvasTexture } from "three";
import { FONT_MONO, FONT_SANS, type BridgeScreenState } from "./canvas-utils";

export function drawFactsWhiteboardScreen(
  ctx: CanvasRenderingContext2D,
  tex: CanvasTexture,
  state: BridgeScreenState,
): void {
    const W = 1024;
    const H = 640;
    

    // Warm matte enamel dry-erase board surface (Ref 6 authentic feel!)
    ctx.fillStyle = "#eeefe8";
    ctx.fillRect(0, 0, W, H);

    // Subtle faint dry-erase grid ticks
    ctx.strokeStyle = "rgba(40, 52, 64, 0.045)";
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }

    // Header row: Clean Chapter 1 title left + iconic Ref 6 boxed stamp right
    ctx.fillStyle = "#1b2634";
    ctx.font = `800 28px ${FONT_SANS}`;
    ctx.fillText("PLAN DE VIAJE ARES-IV", 36, 56);

    ctx.fillStyle = "#526274";
    ctx.font = `600 13px ${FONT_MONO}`;
    ctx.fillText("MISIÓN 1  TRÁNSITO TIERRA A MARTE", 36, 80);

    // Ref 6 boxed red-ink countdown frame on top right
    ctx.strokeStyle = "#b83b28";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(720, 24, 266, 62);
    ctx.fillStyle = "#526274";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText("PROTOCOLO SOLAR", 736, 46);
    ctx.fillStyle = "#b83b28";
    ctx.font = `800 22px ${FONT_MONO}`;
    ctx.fillText("FASE 01", 736, 76);

    ctx.fillStyle = "#b83b28";
    ctx.fillRect(884, 34, 86, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 18px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.fillText("EN RUTA", 927, 61);
    ctx.textAlign = "left";

    // Crisp horizontal header underline
    ctx.strokeStyle = "#263445";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(36, 98);
    ctx.lineTo(W - 36, 98);
    ctx.stroke();

    // --- UPPER-LEFT ZONE (x: 36..604, y: 112..362): CLEAN EARTH -> MARS HOHMANN TRANSIT ARC ---
    ctx.save();
    ctx.beginPath();
    ctx.rect(36, 112, 568, 250);
    ctx.clip();

    // Earth & Mars endpoint circles cleanly bounded
    ctx.fillStyle = "rgba(44, 116, 188, 0.16)";
    ctx.beginPath();
    ctx.arc(82, 316, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2c74bc";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "rgba(184, 78, 44, 0.16)";
    ctx.beginPath();
    ctx.arc(544, 294, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b84e2c";
    ctx.stroke();

    // Clean Hohmann transfer curve (ZERO overlaps!)
    ctx.strokeStyle = "#223244";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(82, 316);
    ctx.quadraticCurveTo(300, 128, 544, 294);
    ctx.stroke();

    // 4 clean numbered Chapter 1 mission milestones
    const stops: [number, number, string, string, number, number][] = [
      [82, 316, "1. SALIDA TIERRA", "Rumbo Hohmann", -32, -52],
      [226, 224, "2. CRUCERO 225 M km", "Radio 4 a 20 min", -42, -32],
      [388, 212, "3. ALERTA SOLAR", "Tormenta mayo 2024", -26, -32],
      [544, 294, "4. ÓRBITA MARTE", "Preparar llegada", -92, -48],
    ];
    for (const [sx, sy, t1, t2, ox, oy] of stops) {
      ctx.fillStyle = "#c43828";
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#1b2634";
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillText(t1, sx + ox, sy + oy);
      ctx.fillStyle = "#526274";
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.fillText(t2, sx + ox, sy + oy + 15);
    }
    ctx.restore();

    // Thin divider beneath trajectory zone
    ctx.strokeStyle = "rgba(38, 52, 69, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(36, 376);
    ctx.lineTo(604, 376);
    ctx.stroke();

    // --- LOWER-LEFT (x: 36..316, y: 396..602): TAPED NASA TRANSIT FIELD NOTES SHEET (Ref 2!) ---
    ctx.fillStyle = "#faf9f2";
    ctx.fillRect(36, 396, 282, 206);
    ctx.strokeStyle = "#c8c6ba";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36.5, 396.5, 281, 205);

    ctx.fillStyle = "rgba(222, 206, 166, 0.78)";
    ctx.fillRect(142, 386, 70, 20);

    ctx.fillStyle = "#1b2634";
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText("DATOS REALES DE VIAJE", 52, 424);
    ctx.strokeStyle = "#d4d2c6";
    ctx.beginPath();
    ctx.moveTo(52, 434.5);
    ctx.lineTo(302, 434.5);
    ctx.stroke();

    const facts: [string, string][] = [
      ["Radio Tierra", "4 a 20 minutos"],
      ["Radiación viaje", "1.84 mSv/d"],
      ["Tormenta G5", "10 mayo 2024"],
      ["Presión cabina", "101.3 kPa"],
      ["Agua ISS", "98% reciclada"],
      ["Gravedad Marte", "3.72 m/s2 (38%)"],
    ];
    facts.forEach(([k, v], i) => {
      const y = 458 + i * 24;
      ctx.fillStyle = "#566678";
      ctx.font = `600 12px ${FONT_MONO}`;
      ctx.fillText(k, 52, y);
      ctx.fillStyle = "#1b2634";
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(v, 302, y);
      ctx.textAlign = "left";
    });

    // --- LOWER-MIDDLE (x: 336..604, y: 396..602): GRAPH-PAPER RADIATION SHIELDING CHART (Ref 2!) ---
    ctx.fillStyle = "#f7f8f4";
    ctx.fillRect(336, 396, 268, 206);
    ctx.strokeStyle = "#c8c6ba";
    ctx.strokeRect(336.5, 396.5, 267, 205);

    ctx.strokeStyle = "rgba(70, 118, 158, 0.14)";
    ctx.lineWidth = 1;
    for (let gx = 356; gx < 604; gx += 20) {
      ctx.beginPath();
      ctx.moveTo(gx + 0.5, 397);
      ctx.lineTo(gx + 0.5, 601);
      ctx.stroke();
    }
    for (let gy = 416; gy < 602; gy += 20) {
      ctx.beginPath();
      ctx.moveTo(337, gy + 0.5);
      ctx.lineTo(603, gy + 0.5);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(222, 206, 166, 0.78)";
    ctx.fillRect(435, 386, 70, 20);

    ctx.fillStyle = "#1b2634";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText("DOSIS EN TORMENTA SOLAR", 350, 422);

    const zeroY = 562;
    ctx.strokeStyle = "#34465a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(350, zeroY);
    ctx.lineTo(590, zeroY);
    ctx.stroke();

    // Direct visual clue for C1's Refugio H2O vs Escudo decision!
    const bars: [number, number, string, string, string][] = [
      [368, 108, "100%", "Exterior", "#b8442a"],
      [448, 66, "62%", "Casco", "#c48428"],
      [528, 26, "24%", "Refugio H2O", "#1f6e54"],
    ];
    for (const [bx, bh, num, lbl, col] of bars) {
      ctx.fillStyle = col;
      ctx.fillRect(bx, zeroY - bh, 46, bh);
      ctx.fillStyle = "#1b2634";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(num, bx + 23, zeroY - bh - 6);
      ctx.fillStyle = "#48586a";
      ctx.font = `600 10px ${FONT_SANS}`;
      ctx.fillText(lbl, bx + 23, zeroY + 18);
    }
    ctx.textAlign = "left";

    // --- RIGHT COLUMN (x: 634..986): PINNED REAL NASA MARS PHOTO + ARES-IV DECK CUTAWAY CARD ---
    // Upper pinned photo: real NASA Viking Mars photograph
    ctx.save();
    ctx.translate(810, 238);
    ctx.rotate(-0.022);
    const pw = 332;
    const ph = 224;
    ctx.fillStyle = "rgba(18, 26, 36, 0.16)";
    ctx.fillRect(-pw / 2 + 5, -ph / 2 + 6, pw, ph);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.strokeStyle = "#cfd2cc";
    ctx.strokeRect(-pw / 2 + 0.5, -ph / 2 + 0.5, pw - 1, ph - 1);

    const ix = -pw / 2 + 10;
    const iy = -ph / 2 + 10;
    const iw = pw - 20;
    const ih = ph - 44;
    ctx.fillStyle = "#0b1118";
    ctx.fillRect(ix, iy, iw, ih);
    if (state.marsImg && state.marsImg.complete && state.marsImg.naturalWidth > 0) {
      const sc = Math.max(iw / state.marsImg.naturalWidth, ih / state.marsImg.naturalHeight);
      const dw = state.marsImg.naturalWidth * sc;
      const dh = state.marsImg.naturalHeight * sc;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, iw, ih);
      ctx.clip();
      ctx.drawImage(state.marsImg, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      ctx.restore();
    }
    ctx.fillStyle = "#263445";
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText("DESTINO MARTE   NASA VIKING", ix + 2, ph / 2 - 12);
    ctx.fillStyle = "rgba(222, 206, 166, 0.80)";
    ctx.fillRect(-pw / 2 + 24, -ph / 2 - 9, 54, 18);
    ctx.fillRect(pw / 2 - 78, -ph / 2 - 9, 54, 18);
    ctx.restore();

    // Lower pinned card: Ares-IV Ship 3-Deck Architecture Blueprint (matches C1 rooms nw-15 / nw-16 / nw-17!)
    ctx.save();
    ctx.translate(810, 488);
    ctx.rotate(0.016);
    const cw = 332;
    const ch = 214;
    ctx.fillStyle = "rgba(18, 26, 36, 0.16)";
    ctx.fillRect(-cw / 2 + 5, -ch / 2 + 6, cw, ch);
    ctx.fillStyle = "#16283c";
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.strokeStyle = "#76a8cc";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-cw / 2 + 8, -ch / 2 + 8, cw - 16, ch - 16);

    ctx.fillStyle = "#d8eeff";
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillText("SECCIONES DE NAVE ARES-IV", -cw / 2 + 20, -ch / 2 + 34);

    const sec: [string, string, string][] = [
      ["CABINA", "NW-15", "#76ccff"],
      ["CENTRO", "NW-16", "#a8d2f2"],
      ["FONDO H2O", "NW-17", "#7ce0cc"],
    ];
    sec.forEach(([nm, cd, col], idx) => {
      const sx = -cw / 2 + 20 + idx * 98;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sx, -ch / 2 + 64, 88, 76);
      ctx.fillStyle = "#eef6ff";
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(nm, sx + 44, -ch / 2 + 98);
      ctx.fillStyle = col;
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText(cd, sx + 44, -ch / 2 + 120);
    });
    ctx.textAlign = "left";
    ctx.fillStyle = "#a8d2f2";
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillText("REFUGIO EN FONDO CON PARED H2O", -cw / 2 + 20, ch / 2 - 26);

    ctx.fillStyle = "rgba(222, 206, 166, 0.80)";
    ctx.fillRect(-cw / 2 + 24, -ch / 2 - 9, 54, 18);
    ctx.fillRect(cw / 2 - 78, -ch / 2 - 9, 54, 18);
    ctx.restore();

    // Subtle aluminum whiteboard marker tray at bottom edge
    ctx.fillStyle = "#cfd4d8";
    ctx.fillRect(0, H - 14, W, 14);
    ctx.fillStyle = "#222a34";
    ctx.fillRect(72, H - 11, 74, 7);
    ctx.fillStyle = "#b83b28";
    ctx.fillRect(162, H - 11, 74, 7);
    ctx.fillStyle = "#265c8c";
    ctx.fillRect(252, H - 11, 74, 7);

    tex.needsUpdate = true;
}
