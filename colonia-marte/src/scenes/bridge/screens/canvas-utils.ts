import {
  CanvasTexture,
  Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
} from "three";

export type MolaLayerMode = 0 | 1 | 2;
export type EclssMode = 0 | 1 | 2;
export type DsnStationMode = 0 | 1 | 2;

export interface BridgeScreenState {
  eclssMode: EclssMode;
  molaLayer: MolaLayerMode;
  dsnStation: DsnStationMode;
  dsnPingCount: number;
  airlockTesting: boolean;
  airlockKpa: number;
  stormAlert: boolean;
  marsImg: HTMLImageElement | null;
}

export const FONT_SANS = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";
export const FONT_MONO = "'Consolas', 'Courier New', monospace";

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export function makeScreenTex(c: HTMLCanvasElement, tracked: Texture[]): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  tracked.push(t);
  return t;
}

export function makeAntiGlareScreenMat(tex: CanvasTexture, emissiveIntensity = 0.86): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new Color("#ffffff"),
    emissiveIntensity,
    roughness: 0.78,
    metalness: 0.0,
  });
}

export function drawInstrumentBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topHex: string,
  botHex: string,
  gridStep = 32,
  gridAlpha = 0.055,
) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, topHex);
  bg.addColorStop(1, botHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = `rgba(170, 212, 248, ${gridAlpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = gridStep; x < w; x += gridStep) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = gridStep; y < h; y += gridStep) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();

  // Subtle recessed technical border
  ctx.strokeStyle = "rgba(170, 212, 248, 0.20)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12.5, 12.5, w - 25, h - 25);
}

/** Draw slim technical precision bar gauge (zero rounded Canva pills). */
export function drawSlimGauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  fillHex: string,
) {
  ctx.fillStyle = "rgba(165, 205, 240, 0.12)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fillHex;
  ctx.fillRect(x, y, Math.max(2, Math.round(w * Math.max(0, Math.min(1, ratio)))), h);
  // Crisp tick marks at 25 / 50 / 75%
  ctx.fillStyle = "rgba(6, 12, 20, 0.65)";
  for (const frac of [0.25, 0.5, 0.75]) {
    ctx.fillRect(Math.round(x + w * frac), y, 1.5, h);
  }
}

export   function drawFlightSoftkeys(ctx: CanvasRenderingContext2D, W: number, H: number, activeIdx: number) {
    const keys = ["PFD", "ORBIT", "GNC", "PROP", "ECLSS", "COMM"];
    const barY = H - 38;
    ctx.fillStyle = "#080e16";
    ctx.fillRect(14, barY, W - 28, 26);
    ctx.strokeStyle = "rgba(155, 198, 232, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, barY + 0.5);
    ctx.lineTo(W - 14, barY + 0.5);
    ctx.stroke();

    const cellW = (W - 28) / keys.length;
    keys.forEach((lbl, i) => {
      const x = 14 + i * cellW;
      if (i === activeIdx) {
        ctx.fillStyle = "rgba(92, 182, 240, 0.22)";
        ctx.fillRect(x + 1, barY + 1, cellW - 2, 24);
        ctx.fillStyle = "#76ccff";
        ctx.fillRect(x + 1, barY + 1, cellW - 2, 2.5);
      }
      if (i > 0) {
        ctx.strokeStyle = "rgba(155, 198, 232, 0.16)";
        ctx.beginPath();
        ctx.moveTo(x + 0.5, barY + 2);
        ctx.lineTo(x + 0.5, barY + 25);
        ctx.stroke();
      }
      ctx.fillStyle = i === activeIdx ? "#eef6ff" : "#6c869e";
      ctx.font = `700 12px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(lbl, x + cellW / 2, barY + 17);
    });
    ctx.textAlign = "left";
  }

export   function drawValveSymbol(ctx: CanvasRenderingContext2D, cx: number, cy: number, open: boolean, horizontal = true) {
    ctx.fillStyle = "#04070d";
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = open ? "#6adbb8" : "#f0a442";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.beginPath();
    if (horizontal ? open : !open) {
      ctx.moveTo(cx - 7, cy);
      ctx.lineTo(cx + 7, cy);
    } else {
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx, cy + 7);
    }
    ctx.stroke();
  }
