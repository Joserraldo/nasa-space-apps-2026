/**
 * Stylized Martian stone strata & wind-swept regolith shader for M_terrain (Jezero biome, DV-07).
 *
 * Matches the painterly low-poly ground of `v3-t079.90.jpg` and `v3-t054.60.jpg`:
 * - Sweeping, anisotropic domain-warped stone outcrops & wind-carved strata bands with crisp
 *   stylized contour edges (NEVER Voronoi/cobblestone tile grids, NEVER `fwidth` screen-derivative
 *   triangle seams).
 * - Analytical world-space directional bevels along `sunDirection.xz` give rock ledges a subtle
 *   sunlit rim and step shadow with C-continuous transitions across every mesh triangle.
 */
export const TERRAIN_STONE_FRAGMENT_PARS = /* glsl */ `
  uniform vec3 oxide;
  uniform vec3 shade;
  uniform vec3 ice;
  uniform vec3 sunDirection;
  uniform float biome;
  uniform float useMask;
  varying float terrainIce;
  varying float terrainSun;
  varying vec3 vTerrainWorld;
  varying float vTerrainCamDist;

  // Sinless hash with prime offset so origin and world axes never mirror or collapse.
  float tHash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx + vec2(47.31, 91.17).xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float tVNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = tHash21(i);
    float b = tHash21(i + vec2(1.0, 0.0));
    float c = tHash21(i + vec2(0.0, 1.0));
    float d = tHash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float tFbm3(vec2 p) {
    mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
    float v = 0.56 * tVNoise(p);
    p = m * p * 2.03 + vec2(11.3, 7.9);
    v += 0.30 * tVNoise(p);
    p = m * p * 2.07 + vec2(5.1, 19.4);
    v += 0.14 * tVNoise(p);
    return v;
  }

  // Sweeping anisotropic stone-strata field matching the elongated dark outcrops in v3-t079.90.jpg.
  // edgeSoft widens smoothly with radial camDist (zero fwidth!) so foreground ledges stay crisp
  // while grazing mid-to-far plains never stipple near the horizon.
  float tSweptStrata(vec2 wp, float detailWeight, float medWeight, float edgeSoft) {
    mat2 windRot = mat2(0.91, -0.41, 0.41, 0.91);
    vec2 sp = windRot * wp;
    float broad = tFbm3(sp * vec2(0.082, 0.265) + vec2(4.9, 11.6));
    float medium = mix(0.5, tFbm3(sp * vec2(0.175, 0.46) + vec2(18.7, 6.3)), medWeight);
    float fine = (tVNoise(sp * vec2(0.36, 0.88) + vec2(13.1, 29.4)) - 0.5) * 0.11 * detailWeight;
    float f = broad * 0.68 + medium * 0.32 + fine;

    float shelfLow = smoothstep(0.472 - edgeSoft * 0.5, 0.472 + edgeSoft * 0.5, f);
    float shelfHigh = smoothstep(0.565 - edgeSoft * 0.5, 0.565 + edgeSoft * 0.5, f);
    return shelfLow * 0.64 + shelfHigh * 0.36;
  }

  vec3 computeJezeroStone(vec2 worldXZ, float camDist, float sunTerm) {
    mat2 rotA = mat2(0.85, -0.53, 0.53, 0.85);
    mat2 rotB = mat2(0.58, 0.81, -0.81, 0.58);

    // Organic multi-scale domain warp
    vec2 macroWarp = vec2(
      tFbm3(rotA * worldXZ * 0.034 + vec2(14.2, 6.8)),
      tFbm3(rotB * worldXZ * 0.034 + vec2(31.2, 19.6))
    ) - 0.5;
    vec2 midWarp = vec2(
      tVNoise(rotA * worldXZ * 0.13 + vec2(5.4, 17.1)),
      tVNoise(rotB * worldXZ * 0.13 + vec2(23.8, 9.3))
    ) - 0.5;
    vec2 wp = worldXZ + macroWarp * 9.5 + midWarp * 2.1;

    // Continuous radial camera-distance fades (zero fwidth! Silky horizon + crisp foreground & 3/4 zone views)
    float midVis   = 1.0 - smoothstep(80.0, 220.0, camDist);
    float medVis   = 1.0 - smoothstep(46.0, 140.0, camDist);
    float nearVis  = 1.0 - smoothstep(26.0, 82.0, camDist);
    float edgeSoft = 0.042 + smoothstep(28.0, 130.0, camDist) * 0.16;

    // DV-07 S4 muted plum-garnet palette (R > B >= G, smooth cohesive V3 stone contours without dark brown puddles!)
    vec3 sandLight    = oxide * vec3(1.10, 1.13, 1.22);
    vec3 sandMid      = mix(shade, oxide, 0.92) * vec3(0.98, 1.04, 1.14);
    vec3 sandSwale    = mix(shade, oxide, 0.80) * vec3(0.96, 1.03, 1.15);
    vec3 stoneShelf   = mix(shade, oxide, 0.66) * vec3(0.95, 1.02, 1.18);
    vec3 stoneDeep    = mix(shade, oxide, 0.54) * vec3(0.93, 1.00, 1.18);
    vec3 stoneRimGlow = oxide * vec3(1.16, 1.18, 1.26);

    float slopeLight = smoothstep(0.16, 0.74, sunTerm);

    // 1. Broad wind-swept regolith mantle & gentle sand ribbons (carries cleanly out to far DEM)
    float macroVis = 1.0 - smoothstep(180.0, 620.0, camDist);
    float macroSand = tFbm3(rotA * wp * 0.024 + vec2(3.7, 8.2));
    float sandRibbon = mix(0.5, tFbm3((rotB * worldXZ + macroWarp * 3.6) * vec2(0.055, 0.18)), midVis);
    float sandMix = clamp(macroSand * 0.68 + sandRibbon * 0.32, 0.0, 1.0);
    vec3 farCol = mix(sandMid, sandLight, 0.42);
    vec3 groundCol = mix(sandSwale, sandMid, smoothstep(0.22, 0.54, sandMix));
    groundCol = mix(groundCol, sandLight, smoothstep(0.55, 0.84, sandMix));
    groundCol = mix(farCol, groundCol, macroVis);

    // 2. Smooth painterly stratified stone contours & sunlit rims (matching v3-t079.90 without dark mud blotches)
    if (midVis > 0.001) {
      float strata = tSweptStrata(wp, nearVis, medVis, edgeSoft);
      float sandCover = smoothstep(0.60, 0.84, macroSand);
      float stoneMask = strata * (1.0 - sandCover * 0.68) * midVis;

      // Analytical sun-facing bevel along contour edges (zero fwidth!)
      vec2 sunXZ = normalize(sunDirection.xz + vec2(0.0001, 0.0001));
      float dStrata = (
        tSweptStrata(wp + sunXZ * 0.22, nearVis, medVis, edgeSoft) -
        tSweptStrata(wp - sunXZ * 0.22, nearVis, medVis, edgeSoft)
      ) * (1.0 - sandCover * 0.68) * medVis;

      vec3 rockBandCol = mix(stoneShelf, stoneDeep, smoothstep(0.58, 0.94, strata));
      groundCol = mix(groundCol, rockBandCol, clamp(stoneMask * 0.82, 0.0, 0.68));
      groundCol = mix(groundCol, stoneRimGlow, clamp(-dStrata * 0.72, 0.0, 0.34));
      groundCol *= 1.0 - clamp(dStrata * 0.48, 0.0, 0.14);

      // 3. Subtle near-field wind-scoured micro-streaks in loose sand
      if (nearVis > 0.001) {
        float grain = (tVNoise((rotA * worldXZ + midWarp * 0.9) * vec2(0.35, 1.25)) - 0.5) * 0.045;
        groundCol *= 1.0 + grain * (1.0 - stoneMask * 0.5) * nearVis;
      }
    }

    groundCol *= mix(0.90, 1.04, slopeLight);
    // Warm iron-rich dust and cool shaded ledges, preserving the elevation data.
    return groundCol * vec3(1.30, 0.91, 0.62);
  }
`;
