function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CraterSpec {
  x: number;
  y: number;
  z: number;
  radius: number;
  depth: number;
  brightRim: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash3(ix: number, iy: number, iz: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;
  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

function fbm3(x: number, y: number, z: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise3(x * freq, y * freq, z * freq);
    norm += amp;
    freq *= 2.08;
    amp *= 0.52;
  }
  return sum / norm;
}

function sphericalDir(lon: number, lat: number): [number, number, number] {
  const cl = Math.cos(lat);
  return [Math.sin(lon) * cl, Math.sin(lat), Math.cos(lon) * cl];
}

function buildCraters(): CraterSpec[] {
  const rng = createSeededRng(4071);
  const specs: CraterSpec[] = [
    // Prominent recognizable basins & caldera domes on the visible Martian hemisphere
    { ...asVec(-0.56, 0.24), radius: 0.088, depth: -0.35, brightRim: 0.45 }, // Olympus Mons shield
    { ...asVec(-0.34, -0.02), radius: 0.062, depth: 0.85, brightRim: 0.65 },
    { ...asVec(0.24, 0.34), radius: 0.072, depth: 0.90, brightRim: 0.55 },
    { ...asVec(0.08, -0.44), radius: 0.082, depth: 0.95, brightRim: 0.50 },
    { ...asVec(-0.18, 0.16), radius: 0.048, depth: 0.80, brightRim: 0.60 },
    { ...asVec(0.46, -0.10), radius: 0.056, depth: 0.85, brightRim: 0.50 },
    { ...asVec(-0.52, -0.36), radius: 0.068, depth: 0.90, brightRim: 0.55 },
    { ...asVec(0.14, 0.04), radius: 0.042, depth: 0.78, brightRim: 0.62 },
  ];
  for (let i = 0; i < 18; i++) {
    const lon = (rng() - 0.5) * 2.2;
    const lat = (rng() - 0.5) * 1.45;
    if (lat > 0.66) continue;
    const radius = 0.024 + rng() * 0.046;
    specs.push({ ...asVec(lon, lat), radius, depth: 0.55 + rng() * 0.45, brightRim: 0.35 + rng() * 0.35 });
  }
  return specs;
}

function asVec(lon: number, lat: number): { x: number; y: number; z: number } {
  const [x, y, z] = sphericalDir(lon, lat);
  return { x, y, z };
}

const CRATERS = buildCraters();

function sampleMarsGeology(rx: number, ry: number, rz: number): {
  height: number;
  basalt: number;
  dust: number;
  canyon: number;
  polarIce: number;
  cloud: number;
  rimHighlight: number;
} {
  const lon = Math.atan2(rx, rz);
  const lat = Math.asin(clamp(ry, -1, 1));

  // Domain-warped 3D planetary coordinates (seamless across poles & meridian)
  const w1 = fbm3(rx * 2.6 + 3.1, ry * 2.6 - 1.7, rz * 2.6 + 5.3, 4) - 0.5;
  const w2 = fbm3(rx * 2.6 - 4.2, ry * 2.6 + 6.4, rz * 2.6 - 2.9, 4) - 0.5;
  const w3 = fbm3(rx * 2.6 + 8.3, ry * 2.6 + 2.1, rz * 2.6 - 6.7, 3) - 0.5;
  const wx = rx + w1 * 0.24;
  const wy = ry + w2 * 0.24;
  const wz = rz + w3 * 0.24;

  const macro = fbm3(wx * 3.1, wy * 3.1, wz * 3.1, 5);
  const detail = fbm3(rx * 11.5 + 1.4, ry * 11.5 - 2.3, rz * 11.5 + 4.1, 4);
  const ridge = 1 - Math.abs(fbm3(wx * 6.4 - 2.1, wy * 6.4 + 3.7, wz * 6.4 + 0.9, 3) * 2 - 1);

  // Authentic named Martian albedo regions
  // 1. Syrtis Major dark triangular basaltic plateau (east-equatorial)
  const syrtisDist = Math.hypot((lon - 0.48) * 1.15, (lat - 0.08) * 1.35 + (lon - 0.48) * 0.35);
  const syrtis = smoothstep(0.46, 0.14, syrtisDist + (macro - 0.5) * 0.34);

  // 2. Acidalia Planitia sweeping dark northern basin
  const acidaliaDist = Math.hypot((lon + 0.28) * 0.95, (lat - 0.44) * 1.45);
  const acidalia = smoothstep(0.52, 0.16, acidaliaDist + (macro - 0.5) * 0.38);

  // 3. Aurorae Sinus / Mare Erythraeum dark southern-equatorial belt
  const beltLat = -0.26 + 0.10 * Math.sin(lon * 2.4 + 0.5) + (macro - 0.5) * 0.24;
  const belt = smoothstep(0.24, 0.04, Math.abs(lat - beltLat)) * smoothstep(0.95, 0.25, Math.abs(lon + 0.06));

  // 4. Utopia / eastern dark lowlands
  const basalt = clamp(
    syrtis * 0.95 + acidalia * 0.78 + belt * 0.74 + smoothstep(0.62, 0.34, macro) * 0.32,
    0,
    1,
  );

  // Bright dusty plateaus: Tharsis (west), Arabia Terra (north-east), Hellas basin (south-east)
  const tharsis = smoothstep(0.56, 0.12, Math.hypot((lon + 0.56) * 1.05, (lat - 0.06) * 1.15) + (macro - 0.5) * 0.25);
  const arabia = smoothstep(0.50, 0.12, Math.hypot((lon - 0.06) * 1.05, (lat - 0.28) * 1.25) + (macro - 0.5) * 0.28);
  const hellas = smoothstep(0.36, 0.10, Math.hypot((lon - 0.44) * 1.25, (lat + 0.48) * 1.35) + (detail - 0.5) * 0.14);
  const dust = clamp(tharsis * 0.80 + arabia * 0.65 + hellas * 0.85 + smoothstep(0.45, 0.78, macro) * 0.38, 0, 1);

  // Valles Marineris equatorial rift canyon system (sharp multi-branch tectonic chasm)
  const vmSpan = smoothstep(-0.58, -0.38, lon) * smoothstep(0.44, 0.22, lon);
  const vmCenter = -0.14 - 0.08 * lon + 0.028 * Math.sin(lon * 8.0 + 0.4) + (w1 - 0.02) * 0.11;
  const vmWidth = 0.024 + 0.016 * Math.exp(-Math.pow((lon + 0.10) / 0.22, 2));
  const vmDist = Math.abs(lat - vmCenter);
  const canyonMain = vmSpan * smoothstep(vmWidth * 1.45, vmWidth * 0.18, vmDist);
  // Secondary parallel chasma branch (Candor / Ophir Chasma)
  const branchSpan = smoothstep(-0.34, -0.22, lon) * smoothstep(0.14, 0.02, lon);
  const canyonBranch = branchSpan * smoothstep(0.030, 0.006, Math.abs(lat - (vmCenter + 0.042)));
  const canyon = clamp(canyonMain + canyonBranch * 0.72, 0, 1);

  // Impact craters & Olympus Mons caldera relief
  let craterHeight = 0;
  let rimHighlight = 0;
  for (let i = 0; i < CRATERS.length; i++) {
    const c = CRATERS[i];
    const dot = rx * c.x + ry * c.y + rz * c.z;
    if (dot < 0.94) continue;
    const angDist = Math.sqrt(Math.max(0, 2 - 2 * dot));
    const u = angDist / c.radius;
    if (u >= 1.45) continue;
    if (u < 0.76) {
      const bowl = 1 - (u / 0.76) * (u / 0.76);
      craterHeight -= c.depth * 0.52 * bowl;
    } else {
      const rim = Math.exp(-Math.pow((u - 0.92) / 0.20, 2));
      craterHeight += Math.abs(c.depth) * 0.32 * rim;
      rimHighlight += c.brightRim * rim;
    }
  }

  // North Polar Ice Cap (~62 deg N = 1.08 rad) with spiral Chasma Boreale frost troughs + southern frost rim
  const spiral = Math.sin(lon * 3.0 + (lat - 1.06) * 22.0 + (detail - 0.5) * 3.6);
  const polarMargin = 1.08 + (macro - 0.5) * 0.13 + (detail - 0.5) * 0.06;
  const northCapBase = smoothstep(polarMargin - 0.065, polarMargin + 0.055, lat);
  const troughCut = smoothstep(1.10, 1.32, lat) * smoothstep(0.45, 0.92, spiral) * 0.56;
  const southFrost = smoothstep(-1.24, -1.40, lat + (macro - 0.5) * 0.07) * 0.72;
  const polarIce = clamp(northCapBase * (1 - troughCut) + southFrost, 0, 1);

  // Subtle wispy high-altitude water-ice clouds over Tharsis & limb
  const cloudNoise = fbm3(wx * 5.2 + 12.1, wy * 9.5 - 3.4, wz * 5.2 + 7.8, 4);
  const cloud = clamp(smoothstep(0.57, 0.78, cloudNoise) * (0.28 + tharsis * 0.35), 0, 0.42);

  const height =
    macro * 0.42 +
    detail * 0.28 +
    ridge * 0.20 -
    canyon * 0.54 +
    craterHeight * 0.58 -
    basalt * 0.14;

  return { height, basalt, dust, canyon, polarIce, cloud, rimHighlight: clamp(rimHighlight, 0, 1) };
}

/**
 * Paint a high-detail 3D spherical Mars orbital viewport directly at full physical resolution
 * (`ctx.canvas.width x ctx.canvas.height`, i.e. 640x384 on the shared M_screen atlas).
 * Aspect-corrected for the 3.20m x 1.64m ST-W04 viewport quad so Mars is a true geometric sphere.
 */
export function drawMarsViewport(ctx: CanvasRenderingContext2D): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const img = ctx.createImageData(W, H);
  const data = img.data;

  // World-space viewport dimensions (3.20m x 1.64m) to preserve an exact circular Mars disk
  const viewW = 3.2;
  const viewH = 1.64;
  // Center Mars cleanly in the right pane (left pane x=0..1.52, mullion x=1.52..1.68, right pane x=1.68..3.20)
  const marsCxM = 2.43; // world x=2.83 relative to viewport left edge x=0.40
  const marsCyM = 0.83; // slightly above vertical center (0.82)
  const marsRM = 0.575; // 1.15m apparent diameter inside 1.52m right pane

  // Sun illumination vector (upper-left 3/4 gibbous phase for dramatic crater/canyon relief + terminator)
  const lx = -0.56;
  const ly = 0.37;
  const lz = 0.741;

  // Axial tilt (~16 deg roll, +22 deg pitch toward viewer so the ~62 deg N Polar Cap stays cleanly visible)
  const roll = 0.28;
  const pitch = -0.38;
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const rotateMars = (nx: number, ny: number, nz: number): [number, number, number] => {
    const x1 = nx * cosR - ny * sinR;
    const y1 = nx * sinR + ny * cosR;
    const y2 = y1 * cosP - nz * sinP;
    const z2 = y1 * sinP + nz * cosP;
    return [x1, y2, z2];
  };

  for (let py = 0; py < H; py++) {
    const vNorm = py / H;
    const yM = (1 - vNorm) * viewH; // bottom=0, top=1.64

    // Rich deep-space gradient tuned to blend seamlessly with AMB-02 M_sky (#1a1f52 -> #272f6b)
    const skyGrad = smoothstep(0.0, 1.0, vNorm);
    const bgBaseR = mix(13, 28, skyGrad);
    const bgBaseG = mix(19, 36, skyGrad);
    const bgBaseB = mix(54, 86, skyGrad);

    for (let px = 0; px < W; px++) {
      const uNorm = px / W;
      const xM = uNorm * viewW;

      // Subtle diagonal cosmic dust nebula band across the space viewport
      const bandCoord = (uNorm * 0.72 + vNorm * 0.68 - 0.66) * 4.4;
      const band = Math.exp(-bandCoord * bandCoord * 1.9);
      const nebNoise = valueNoise3(uNorm * 9.5 + 1.2, vNorm * 6.0 - 0.7, 2.3);
      const neb = band * (0.45 + 0.55 * nebNoise);

      let outR = bgBaseR + neb * 24;
      let outG = bgBaseG + neb * 19;
      let outB = bgBaseB + neb * 42;

      // Distance from Mars center in true world meters
      const du = (xM - marsCxM) / marsRM;
      const dv = (yM - marsCyM) / marsRM;
      const d2 = du * du + dv * dv;

      if (d2 < 1.38 * 1.38) {
        const d = Math.sqrt(d2);

        // Outer thin Martian atmospheric glow halo (strongest along sunlit upper-left arc)
        const sunArc = clamp((du * lx + dv * ly) * 0.85 + 0.45, 0.08, 1);
        if (d > 0.96) {
          const haloDist = Math.max(0, d - 1.0);
          const innerRim = Math.exp(-haloDist * 26.0) * 0.72;
          const outerHaze = Math.exp(-haloDist * 8.5) * 0.34;
          outR += (innerRim * 238 + outerHaze * 118) * sunArc;
          outG += (innerRim * 158 + outerHaze * 138) * sunArc;
          outB += (innerRim * 124 + outerHaze * 212) * sunArc;
        }

        if (d < 1.012) {
          const edgeAlpha = 1 - smoothstep(0.992, 1.010, d);
          const clampedD2 = Math.min(d2, 0.9994);
          const nz = Math.sqrt(1 - clampedD2);
          const nx = du;
          const ny = dv;

          const [rx, ry, rz] = rotateMars(nx, ny, nz);
          const geo = sampleMarsGeology(rx, ry, rz);

          // Analytical surface normal perturbation from nearby terrain samples (crisp craters & Valles Marineris!)
          const eps = 0.011;
          const [rxX, ryX, rzX] = rotateMars(
            clamp(nx + eps, -0.999, 0.999),
            ny,
            Math.sqrt(Math.max(0.0004, 1 - Math.min(0.999, (nx + eps) * (nx + eps) + ny * ny))),
          );
          const [rxY, ryY, rzY] = rotateMars(
            nx,
            clamp(ny + eps, -0.999, 0.999),
            Math.sqrt(Math.max(0.0004, 1 - Math.min(0.999, nx * nx + (ny + eps) * (ny + eps)))),
          );
          const hX = sampleMarsGeology(rxX, ryX, rzX).height;
          const hY = sampleMarsGeology(rxY, ryY, rzY).height;
          const gradX = (hX - geo.height) / eps;
          const gradY = (hY - geo.height) / eps;

          // Tangent-space normal bump scaled softly toward limb so silhouette stays clean
          const bumpStrength = 0.145 * smoothstep(0.05, 0.45, nz);
          let bnx = nx - gradX * bumpStrength;
          let bny = ny - gradY * bumpStrength;
          let bnz = nz;
          const bLen = Math.hypot(bnx, bny, bnz) || 1;
          bnx /= bLen;
          bny /= bLen;
          bnz /= bLen;

          // Layered Martian mineral albedo (ochre highlands -> terracotta -> dark Syrtis basalt -> canyon rust)
          let albR = mix(194, 232, geo.dust);
          let albG = mix(96, 146, geo.dust);
          let albB = mix(56, 88, geo.dust);

          // Dark basaltic shields & plains (Syrtis Major, Acidalia, Erythraeum)
          albR = mix(albR, 94, geo.basalt * 0.84);
          albG = mix(albG, 44, geo.basalt * 0.84);
          albB = mix(albB, 34, geo.basalt * 0.84);

          // Deep Valles Marineris iron-oxide trench darkening
          albR = mix(albR, 68, geo.canyon * 0.72);
          albG = mix(albG, 26, geo.canyon * 0.72);
          albB = mix(albB, 22, geo.canyon * 0.72);

          // Subtle pale crater rim ejecta dust
          albR = mix(albR, 238, geo.rimHighlight * 0.24);
          albG = mix(albG, 168, geo.rimHighlight * 0.24);
          albB = mix(albB, 118, geo.rimHighlight * 0.24);

          // Polar ice cap (crisp white-ice layered frost)
          albR = mix(albR, 240, geo.polarIce);
          albG = mix(albG, 244, geo.polarIce);
          albB = mix(albB, 250, geo.polarIce);

          // Wispy translucent Martian clouds
          albR = mix(albR, 238, geo.cloud * 0.42);
          albG = mix(albG, 212, geo.cloud * 0.42);
          albB = mix(albB, 198, geo.cloud * 0.42);

          // Physical 3D diffuse shading: macro sphere + micro bumped relief
          const macroNdotL = nx * lx + ny * ly + nz * lz;
          const microNdotL = bnx * lx + bny * ly + bnz * lz;
          const sunMask = smoothstep(-0.14, 0.16, macroNdotL);
          const lit = clamp(mix(macroNdotL, microNdotL, 0.68 * sunMask), 0, 1);

          // Rough planetary Minnaert/regolith lighting curve (keeps Mars rich & sculptural, never plastic)
          const diffuse = Math.pow(lit, 0.82) * Math.pow(Math.max(0.08, nz), 0.14) * 1.12;
          // Warm atmospheric twilight wrap along the day/night terminator
          const twilight = Math.exp(-Math.pow((macroNdotL + 0.04) / 0.16, 2)) * 0.14;
          const ambient = 0.045;

          let pr = albR * (ambient + diffuse) + twilight * 175;
          let pg = albG * (ambient + diffuse) + twilight * 64;
          let pb = albB * (ambient + diffuse) + twilight * 42 + (1 - sunMask) * 14;

          // Thin dusty Martian atmospheric limb scatter (warm peach inner + cool pale-blue outer rim)
          const limb = Math.pow(1 - nz, 2.7);
          const limbSun = smoothstep(-0.18, 0.55, macroNdotL);
          pr = mix(pr, 232, limb * limbSun * 0.48);
          pg = mix(pg, 166, limb * limbSun * 0.46);
          pb = mix(pb, 152, limb * limbSun * 0.52);

          // Subtle grazing blue Rayleigh edge on the very outermost 4% of sunlit disk
          const rayleigh = Math.pow(1 - nz, 5.2) * limbSun;
          pr += rayleigh * 32;
          pg += rayleigh * 66;
          pb += rayleigh * 124;

          outR = mix(outR, pr, edgeAlpha);
          outG = mix(outG, pg, edgeAlpha);
          outB = mix(outB, pb, edgeAlpha);
        }
      }

      const idx = (py * W + px) * 4;
      data[idx] = clamp(Math.round(outR), 0, 255);
      data[idx + 1] = clamp(Math.round(outG), 0, 255);
      data[idx + 2] = clamp(Math.round(outB), 0, 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Crisp multi-magnitude starfield across space (skipping planet disk occlusion)
  const rng = createSeededRng(9047);
  for (let i = 0; i < 240; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    const xM = (sx / W) * viewW;
    const yM = (1 - sy / H) * viewH;
    const dMars = Math.hypot((xM - marsCxM) / marsRM, (yM - marsCyM) / marsRM);
    if (dMars < 1.04) continue;

    const mag = rng();
    const radius = mag > 0.94 ? 1.85 : mag > 0.72 ? 1.15 : 0.72;
    const alpha = mag > 0.94 ? 0.95 : 0.35 + rng() * 0.55;
    const tint = i % 5;
    const color =
      tint === 0
        ? `rgba(175, 224, 255, ${alpha})`
        : tint === 1
          ? `rgba(255, 232, 205, ${alpha})`
          : `rgba(226, 238, 255, ${alpha})`;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp 4-point diffraction glint on the few brightest stars
    if (mag > 0.96) {
      ctx.strokeStyle = `rgba(195, 232, 255, ${alpha * 0.45})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - 4.5, sy);
      ctx.lineTo(sx + 4.5, sy);
      ctx.moveTo(sx, sy - 4.5);
      ctx.lineTo(sx, sy + 4.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Rich deep-space orbital view with diagonal Milky Way cosmic nebula, subtle sunlit Mars limb haze & optical glass vignette. */
export function drawSpaceViewport(ctx: CanvasRenderingContext2D): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Rich orbital deep-space gradient with subtle cosmic nebula band & warm horizon scatter
  const img = ctx.createImageData(W, H);
  const data = img.data;
  for (let py = 0; py < H; py++) {
    const vNorm = py / H;
    const skyGrad = smoothstep(0.0, 1.0, vNorm);
    const baseR = mix(9, 20, skyGrad);
    const baseG = mix(14, 28, skyGrad);
    const baseB = mix(34, 58, skyGrad);
    for (let px = 0; px < W; px++) {
      const uNorm = px / W;
      // Diagonal Milky Way dust cloud band
      const bandCoord = (uNorm * 0.74 + vNorm * 0.66 - 0.68) * 4.2;
      const band = Math.exp(-bandCoord * bandCoord * 1.8);
      const neb = band * (0.42 + 0.58 * valueNoise3(uNorm * 8.5 + 1.4, vNorm * 6.5 - 0.9, 2.7));
      // Very subtle distant orbital solar/Martian atmospheric scatter along bottom-right edge
      const limbGlow = Math.exp(-Math.hypot((uNorm - 0.92) * 1.5, (vNorm - 0.96) * 2.1) * 3.4) * 0.42;
      // Subtle optical multi-pane viewport inner vignette for depth
      const edge = Math.hypot((uNorm - 0.5) * 1.75, (vNorm - 0.5) * 1.75);
      const vig = 1.0 - smoothstep(0.75, 1.32, edge) * 0.42;

      const r = (baseR + neb * 22 + limbGlow * 135) * vig;
      const g = (baseG + neb * 24 + limbGlow * 86) * vig;
      const b = (baseB + neb * 46 + limbGlow * 64) * vig;
      const idx = (py * W + px) * 4;
      data[idx] = clamp(Math.round(r), 0, 255);
      data[idx + 1] = clamp(Math.round(g), 0, 255);
      data[idx + 2] = clamp(Math.round(b), 0, 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle distant spacecraft structural truss/solar-array silhouette along very low corner (adds scale & window depth!)
  ctx.fillStyle = "rgba(18, 26, 40, 0.72)";
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(W * 0.24, H * 0.86);
  ctx.lineTo(W * 0.28, H * 0.89);
  ctx.lineTo(W * 0.08, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 146, 186, 0.22)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp multi-magnitude starfield with subtle color temperature & 4-point optical diffraction glints
  const rng = createSeededRng(9047);
  for (let i = 0; i < 290; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    const mag = rng();
    const radius = mag > 0.95 ? 1.75 : mag > 0.74 ? 1.1 : 0.65;
    const alpha = mag > 0.95 ? 0.95 : 0.28 + rng() * 0.55;
    const tint = i % 5;
    ctx.fillStyle =
      tint === 0
        ? `rgba(175, 224, 255, ${alpha})`
        : tint === 1
          ? `rgba(255, 232, 200, ${alpha})`
          : `rgba(226, 238, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
    if (mag > 0.965) {
      ctx.strokeStyle = `rgba(195, 232, 255, ${alpha * 0.42})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - 4.5, sy);
      ctx.lineTo(sx + 4.5, sy);
      ctx.moveTo(sx, sy - 4.5);
      ctx.lineTo(sx, sy + 4.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}
