/**
 * High-resolution per-pixel procedural geological Martian surface panorama generator (`1024x512`).
 * Produces realistic NASA Perseverance / Jezero Crater sedimentary buttes, basalt scree & atmospheric
 * dust scattering (or North Polar Chasma Boreale layered ice-and-rust cliffs) — zero flat cartoon hills.
 */

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

function fbm2(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2(x * freq, y * freq);
    norm += amp;
    freq *= 2.07;
    amp *= 0.50;
  }
  return sum / norm;
}

/** 1D geological ridge profile with flat-topped mesa erosion & craggy escarpment teeth. */
function ridgeProfile(u: number, seed: number, base: number, amp: number, freq: number, mesaCap: number): number {
  const warp = (fbm2(u * freq * 0.8 + seed, seed * 1.7, 3) - 0.5) * 0.28;
  const raw = fbm2((u + warp) * freq + seed * 3.1, seed * 0.9, 5);
  const crag = 1 - Math.abs(fbm2(u * freq * 2.4 - seed, seed * 2.3, 3) * 2 - 1);
  const h = Math.min(mesaCap, raw * 0.78 + crag * 0.30);
  return base - (h - 0.36) * amp;
}

export function paintPhotorealisticMarsVista(
  ctx: CanvasRenderingContext2D,
  biome: "jezero" | "polar" = "jezero",
): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const img = ctx.createImageData(W, H);
  const data = img.data;

  // Precompute 3 layered geological silhouettes (far crater rim, mid stratified mesas, near rocky ridge)
  const rFar = new Float32Array(W);
  const rMid = new Float32Array(W);
  const rNear = new Float32Array(W);
  const rMidSlope = new Float32Array(W);
  const rNearSlope = new Float32Array(W);

  const isPolar = biome === "polar";
  for (let px = 0; px < W; px++) {
    const u = px / W;
    rFar[px] = ridgeProfile(u, isPolar ? 7.3 : 2.1, 0.54, 0.16, 4.4, 0.76);
    rMid[px] = ridgeProfile(u, isPolar ? 14.2 : 8.7, 0.61, 0.21, 5.8, 0.70);
    rNear[px] = ridgeProfile(u, isPolar ? 22.9 : 19.4, 0.70, 0.12, 8.2, 0.78);
  }
  for (let px = 0; px < W; px++) {
    const p0 = Math.max(0, px - 2);
    const p1 = Math.min(W - 1, px + 2);
    rMidSlope[px] = (rMid[p1]! - rMid[p0]!) * 42;
    rNearSlope[px] = (rNear[p1]! - rNear[p0]!) * 48;
  }

  // Sun direction in sky (upper-left for natural sunlit west cliff faces & shadowed east talus)
  const sunU = isPolar ? 0.70 : 0.26;
  const sunV = isPolar ? 0.24 : 0.29;

  for (let py = 0; py < H; py++) {
    const v = py / H;

    for (let px = 0; px < W; px++) {
      const u = px / W;
      let r = 0;
      let g = 0;
      let b = 0;

      // 1. Authentic Martian Rayleigh / suspended-iron-dust atmospheric sky gradient
      const skyT = smoothstep(0.0, 0.62, v);
      const hazeBand = smoothstep(0.32, 0.60, v);
      const cloudTex = fbm2(u * 5.5 + 1.4, v * 14.0 - 0.8, 4);
      const wisp = smoothstep(0.56, 0.80, cloudTex) * smoothstep(0.56, 0.10, v) * (isPolar ? 0.34 : 0.18);

      // Soft Mie forward dust scatter around sun (realistic diffuse haze, NOT a sharp flat sun sticker!)
      const dSun = Math.hypot((u - sunU) * 1.9, (v - sunV) * 1.15);
      const mieWide = Math.exp(-dSun * 2.6) * 0.32;
      const mieCore = Math.exp(-dSun * 11.0) * 0.42;

      if (isPolar) {
        r = mix(34, 152, skyT) + mieWide * 82 + mieCore * 110 + wisp * 58;
        g = mix(56, 178, skyT) + mieWide * 94 + mieCore * 116 + wisp * 64;
        b = mix(84, 202, skyT) + mieWide * 104 + mieCore * 124 + wisp * 72;
      } else {
        // Real NASA Perseverance Jezero sky: muted dusty slate-ochre zenith fading to pale butterscotch horizon
        r = mix(92, 206, skyT) + hazeBand * 16 + mieWide * 54 + mieCore * 76 + wisp * 24;
        g = mix(64, 156, skyT) + hazeBand * 14 + mieWide * 44 + mieCore * 68 + wisp * 20;
        b = mix(54, 126, skyT) + hazeBand * 10 + mieWide * 34 + mieCore * 56 + wisp * 18;
      }

      const farY = rFar[px]!;
      const midY = rMid[px]!;
      const nearY = rNear[px]!;

      if (v >= nearY) {
        // 4. Perspective rocky foreground Martian regolith plain (with wind ripples, cobbles & shadows!)
        const depth = clamp((v - nearY) / Math.max(0.04, 1 - nearY), 0, 1);
        const zPersp = 1.0 / (0.12 + depth * 0.88);
        const worldX = (u - 0.5) * zPersp * 7.5;
        const worldZ = zPersp * 4.2;

        const macroSand = fbm2(worldX * 0.55 + 3.1, worldZ * 0.55 - 1.2, 4);
        const pebbles = fbm2(worldX * 3.8 + 8.4, worldZ * 3.8 + 2.7, 3);
        const ripples = Math.sin(worldZ * 9.5 + macroSand * 4.2) * 0.5 + 0.5;
        const rockPatch = smoothstep(0.60, 0.78, pebbles);
        // Micro-shadow next to rock outcrops along sun angle
        const rockShad = smoothstep(0.58, 0.76, fbm2((worldX - 0.14) * 3.8 + 8.4, worldZ * 3.8 + 2.7, 3));
        const shadowDark = clamp((rockShad - rockPatch) * 1.4, 0, 0.45);
        const slopeShade = clamp(0.86 - rNearSlope[px]! * 0.25, 0.56, 1.14);

        if (isPolar) {
          // Polar frosted regolith: wind-scoured snowdrifts + exposed rust-basalt rock patches
          const frostMask = smoothstep(0.36, 0.68, macroSand * 0.75 + ripples * 0.28 - rockPatch * 0.55);
          const regR = mix(118, 212, frostMask);
          const regG = mix(86, 224, frostMask);
          const regB = mix(76, 236, frostMask);
          const lit = (0.78 + ripples * 0.14 - shadowDark * 0.55) * slopeShade;
          r = mix(158, regR * lit, smoothstep(0.0, 0.28, depth));
          g = mix(178, regG * lit, smoothstep(0.0, 0.28, depth));
          b = mix(198, regB * lit, smoothstep(0.0, 0.28, depth));
        } else {
          // Authentic Perseverance Jezero floor: ochre-terracotta sand + dark grey-brown basalt scree
          const sandR = mix(148, 186, macroSand * 0.7 + ripples * 0.3);
          const sandG = mix(86, 118, macroSand * 0.7 + ripples * 0.3);
          const sandB = mix(58, 82, macroSand * 0.7 + ripples * 0.3);
          const colR = mix(sandR, 76, rockPatch * 0.78);
          const colG = mix(sandG, 52, rockPatch * 0.78);
          const colB = mix(sandB, 44, rockPatch * 0.78);
          const lit = (0.84 + ripples * 0.12 - shadowDark * 0.62) * slopeShade;
          const fog = smoothstep(0.32, 0.0, depth) * 0.44;
          r = mix(colR * lit, 206, fog);
          g = mix(colG * lit, 152, fog);
          b = mix(colB * lit, 118, fog);
        }
      } else if (v >= midY) {
        // 3. Mid-ground stratified sedimentary Martian buttes / Chasma Boreale polar cliffs
        const cliffH = (v - midY) / Math.max(0.02, nearY - midY);
        const strata = Math.sin(v * 185 + fbm2(u * 9.0, v * 12.0, 3) * 5.2) * 0.5 + 0.5;
        const grit = fbm2(u * 26.0 + 4.2, v * 34.0, 4);
        const sunFace = clamp(0.76 - rMidSlope[px]! * 0.55 + (grit - 0.5) * 0.22, 0.40, 1.18);

        if (isPolar) {
          // Layered white water-ice bands alternating with exposed iron-oxide rock strata
          const iceLayer = smoothstep(0.38, 0.66, strata * 0.68 + (1 - cliffH) * 0.35);
          const cr = mix(116, 224, iceLayer) * sunFace;
          const cg = mix(78, 232, iceLayer) * sunFace;
          const cb = mix(70, 242, iceLayer) * sunFace;
          r = mix(cr, 162, 0.26);
          g = mix(cg, 182, 0.26);
          b = mix(cb, 202, 0.26);
        } else {
          // Sedimentary Jezero delta cliff faces with horizontal pale claystone & dark ironstone strata
          const bandR = mix(118, 174, strata * 0.55 + grit * 0.45) * sunFace;
          const bandG = mix(66, 108, strata * 0.55 + grit * 0.45) * sunFace;
          const bandB = mix(46, 76, strata * 0.55 + grit * 0.45) * sunFace;
          const aerial = 0.28 + (1 - cliffH) * 0.14;
          r = mix(bandR, 208, aerial);
          g = mix(bandG, 154, aerial);
          b = mix(bandB, 122, aerial);
        }
      } else if (v >= farY) {
        // 2. Distant Jezero crater rim / polar mountain range softened by authentic aerial perspective
        const grit = fbm2(u * 16.0 - 2.3, v * 22.0, 3);
        const rimFade = 0.56 + smoothstep(farY + 0.08, farY, v) * 0.20;
        if (isPolar) {
          r = mix(124 + grit * 26, 166, rimFade);
          g = mix(142 + grit * 26, 186, rimFade);
          b = mix(164 + grit * 26, 206, rimFade);
        } else {
          r = mix(154 + grit * 24, 212, rimFade);
          g = mix(102 + grit * 18, 158, rimFade);
          b = mix(78 + grit * 14, 126, rimFade);
        }
      }

      // Subtle multi-pane optical viewport corner vignette for physical window recess depth
      const edge = Math.hypot((u - 0.5) * 1.65, (v - 0.5) * 1.65);
      const vig = 1.0 - smoothstep(0.72, 1.32, edge) * 0.24;

      const idx = (py * W + px) * 4;
      data[idx] = clamp(Math.round(r * vig), 0, 255);
      data[idx + 1] = clamp(Math.round(g * vig), 0, 255);
      data[idx + 2] = clamp(Math.round(b * vig), 0, 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
}
