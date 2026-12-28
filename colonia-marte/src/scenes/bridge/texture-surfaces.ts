import {
  CanvasTexture,
  Color,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export function heightToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
  tracked: Texture[],
): CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  const [outCanvas, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const out = dst.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4]! / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      out[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);

  const tex = new CanvasTexture(outCanvas);
  tex.colorSpace = NoColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tracked.push(tex);
  return tex;
}

export function finalizeTexture(
  canvas: HTMLCanvasElement,
  isSRGB: boolean,
  repeatX: number,
  repeatY: number,
  tracked: Texture[],
): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = isSRGB ? SRGBColorSpace : NoColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tracked.push(tex);
  return tex;
}

/**
 * 1. Ultra-clean architectural pearl-white molded bulkhead panels.
 * Zero gritty mottling or heavy rivets — crisp minimal hairline panel seams let sculpted 3D geometry shine!
 */
export function buildCleanCompositeWall(tracked: Texture[]) {
  const S = 256;
  const [albC, alb] = makeCanvas(S, S);
  const [hgtC, hgt] = makeCanvas(S, S);

  alb.fillStyle = "#d5dce3";
  alb.fillRect(0, 0, S, S);
  hgt.fillStyle = "#d0d0d0";
  hgt.fillRect(0, 0, S, S);

  // Subtle soft vertical luminance gradient across each clean panel band
  const bandGrad = alb.createLinearGradient(0, 0, 0, S);
  bandGrad.addColorStop(0, "rgba(255,255,255,0.06)");
  bandGrad.addColorStop(0.5, "rgba(255,255,255,0.0)");
  bandGrad.addColorStop(1, "rgba(38,52,68,0.05)");
  alb.fillStyle = bandGrad;
  alb.fillRect(0, 0, S, S);

  // Whisper-thin architectural seam groove (Subnautica clean modular panel joints)
  alb.strokeStyle = "#b2bcc6";
  alb.lineWidth = 2;
  alb.strokeRect(1, 1, S - 2, S - 2);
  alb.strokeStyle = "rgba(255,255,255,0.36)";
  alb.lineWidth = 1;
  alb.strokeRect(3, 3, S - 6, S - 6);

  hgt.strokeStyle = "#8a8a8a";
  hgt.lineWidth = 2.5;
  hgt.strokeRect(1.5, 1.5, S - 3, S - 3);

  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 1, 1, tracked),
    normalMap: heightToNormalTexture(hgtC, 0.36, 1, 1, tracked),
    roughness: 0.50,
    metalness: 0.04,
    envMapIntensity: 0.54,
  });
}

/**
 * 2. Clean Subnautica-style dark blue-slate molded hexagonal anti-slip floor traction pads.
 * Crisp geometric hex relief with smooth satin sheen and zero dirty noise.
 */
export function buildHexTreadDeck(tracked: Texture[]) {
  const S = 256;
  const [albC, alb] = makeCanvas(S, S);
  const [hgtC, hgt] = makeCanvas(S, S);

  alb.fillStyle = "#1d2530";
  alb.fillRect(0, 0, S, S);
  hgt.fillStyle = "#565656";
  hgt.fillRect(0, 0, S, S);

  const hexR = 16;
  const dx = hexR * 1.85;
  const dy = hexR * 1.60;

  const drawHex = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  for (let row = -1; row < 12; row++) {
    const cy = row * dy;
    const xOffset = (row & 1) === 0 ? 0 : dx / 2;
    for (let col = -1; col < 12; col++) {
      const cx = col * dx + xOffset;
      drawHex(alb, cx, cy, hexR * 0.80, "#2a3545");
      drawHex(alb, cx, cy, hexR * 0.62, "#242e3d");
      drawHex(hgt, cx, cy, hexR * 0.80, "#dadada");
    }
  }

  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 1, 1, tracked),
    normalMap: heightToNormalTexture(hgtC, 0.55, 1, 1, tracked),
    roughness: 0.44,
    metalness: 0.24,
    envMapIntensity: 0.68,
  });
}

/**
 * 3. Clean pale architectural pearl-gray deck slabs with subtle minimal seam hairlines.
 */
export function buildCleanCompositeDeck(tracked: Texture[]) {
  const S = 256;
  const [albC, alb] = makeCanvas(S, S);
  const [hgtC, hgt] = makeCanvas(S, S);

  alb.fillStyle = "#cfd6de";
  alb.fillRect(0, 0, S, S);
  hgt.fillStyle = "#cccccc";
  hgt.fillRect(0, 0, S, S);

  alb.strokeStyle = "#aeb7c2";
  alb.lineWidth = 2;
  alb.strokeRect(1, 1, S - 2, S - 2);
  alb.strokeStyle = "rgba(255,255,255,0.42)";
  alb.lineWidth = 1;
  alb.strokeRect(3, 3, S - 6, S - 6);

  hgt.strokeStyle = "#888888";
  hgt.lineWidth = 2;
  hgt.strokeRect(1, 1, S - 2, S - 2);

  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 1, 1, tracked),
    normalMap: heightToNormalTexture(hgtC, 0.30, 1, 1, tracked),
    roughness: 0.42,
    metalness: 0.10,
    envMapIntensity: 0.66,
  });
}

/**
 * 4. Clean Subnautica-style silver perforated aluminum floor grating strips.
 */
export function buildPerforatedGratingMetal(tracked: Texture[]) {
  const S = 128;
  const [albC, alb] = makeCanvas(S, S);
  const [hgtC, hgt] = makeCanvas(S, S);

  alb.fillStyle = "#b8c2cc";
  alb.fillRect(0, 0, S, S);
  hgt.fillStyle = "#dcdcdc";
  hgt.fillRect(0, 0, S, S);

  const step = 16;
  for (let row = 0; row < S / step; row++) {
    const cy = row * step + step / 2;
    const shift = (row % 2) * (step / 2);
    for (let col = 0; col <= S / step; col++) {
      const cx = (col * step + shift) % S;
      alb.fillStyle = "#2b3440";
      alb.beginPath();
      alb.arc(cx, cy, 4.0, 0, Math.PI * 2);
      alb.fill();

      hgt.fillStyle = "#3a3a3a";
      hgt.beginPath();
      hgt.arc(cx, cy, 4.2, 0, Math.PI * 2);
      hgt.fill();
    }
  }

  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 1, 1, tracked),
    normalMap: heightToNormalTexture(hgtC, 0.58, 1, 1, tracked),
    roughness: 0.34,
    metalness: 0.58,
    envMapIntensity: 0.78,
  });
}


export function buildCleanAvionicsBackwall(tracked: Texture[]) {
  const S = 512;
  const [albC, alb] = makeCanvas(S, S);
  const [hgtC, hgt] = makeCanvas(S, S);
  const [emC, em] = makeCanvas(S, S);

  alb.fillStyle = "#19202a";
  alb.fillRect(0, 0, S, S);
  hgt.fillStyle = "#505050";
  hgt.fillRect(0, 0, S, S);
  em.fillStyle = "#000000";
  em.fillRect(0, 0, S, S);

  for (const colX of [18, 266]) {
    const colW = 228;
    alb.fillStyle = "#3c4654";
    alb.fillRect(colX, 10, 8, S - 20);
    alb.fillRect(colX + colW - 8, 10, 8, S - 20);
    hgt.fillStyle = "#c0c0c0";
    hgt.fillRect(colX, 10, 8, S - 20);
    hgt.fillRect(colX + colW - 8, 10, 8, S - 20);

    for (let u = 0; u < 8; u++) {
      const uy = 18 + u * 60;
      const uh = 48;
      alb.fillStyle = u % 2 === 0 ? "#242d39" : "#1f2732";
      alb.fillRect(colX + 12, uy, colW - 24, uh);
      hgt.fillStyle = "#a8a8a8";
      hgt.fillRect(colX + 12, uy, colW - 24, uh);

      // Clean horizontal intake louver slits
      for (let ly = uy + 12; ly < uy + uh - 10; ly += 10) {
        alb.fillStyle = "#11161d";
        alb.fillRect(colX + 24, ly, colW - 86, 4);
        hgt.fillStyle = "#282828";
        hgt.fillRect(colX + 24, ly, colW - 86, 4);
      }

      // Calm crisp status micro-bar (ice-cyan or emerald)
      const col = u === 2 || u === 6 ? "#56d4ff" : "#3ce096";
      alb.fillStyle = col;
      alb.fillRect(colX + colW - 44, uy + 20, 18, 5);
      em.fillStyle = col;
      em.fillRect(colX + colW - 44, uy + 20, 18, 5);
    }
  }

  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 1, 1, tracked),
    normalMap: heightToNormalTexture(hgtC, 0.62, 1, 1, tracked),
    emissiveMap: finalizeTexture(emC, true, 1, 1, tracked),
    emissive: new Color("#ffffff"),
    emissiveIntensity: 1.25,
    roughness: 0.46,
    metalness: 0.34,
    envMapIntensity: 0.62,
  });
}

export function buildHazardChevronPBR(tracked: Texture[]) {
  const S = 256;
  const [albC, alb] = makeCanvas(S, S);
  alb.fillStyle = "#e0b034";
  alb.fillRect(0, 0, S, S);
  alb.fillStyle = "#1d232b";
  for (let i = -S; i < S * 2; i += 48) {
    alb.beginPath();
    alb.moveTo(i, 0);
    alb.lineTo(i + 24, 0);
    alb.lineTo(i + 24 - S, S);
    alb.lineTo(i - S, S);
    alb.closePath();
    alb.fill();
  }
  return new MeshStandardMaterial({
    map: finalizeTexture(albC, true, 3, 1, tracked),
    roughness: 0.48,
    metalness: 0.08,
  });
}
