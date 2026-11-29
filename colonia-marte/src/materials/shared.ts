import {
  AdditiveBlending, Color, DataTexture, DoubleSide, MeshBasicMaterial, MeshStandardMaterial,
  NearestFilter, RGBAFormat, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, type Material,
} from "three";
import { atlas, paletteUV } from "./atlas";
import { M_hallPlume } from "./hall-discharge";
import { paletteHex } from "./palette";
import { SPACE_SKY_FRAGMENT, spaceSkyUniforms } from "./space-backdrop";
import { TERRAIN_STONE_FRAGMENT_PARS } from "./terrain-stone-glsl";

function atlasTexture(pixels: Uint8Array): DataTexture {
  const texture = new DataTexture(pixels, atlas.width, atlas.height, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  texture.needsUpdate = true;
  return texture;
}

export const paletteMap = atlasTexture(atlas.pixels);
export const emissiveMap = atlasTexture(atlas.emission);
const [solarU, solarV] = paletteUV("blue");
export const paletteUniforms = {
  exteriorDust: { value: 0 },
  dustTint: { value: new Color("#9E4D31") },
  solarUv: { value: new Vector2(solarU, solarV) },
};

const M_palette = new MeshStandardMaterial({
  map: paletteMap, emissiveMap, emissive: "#FFFFFF", emissiveIntensity: 2.5, roughness: 0.42,
  metalness: 0.10, vertexColors: true,
});
M_palette.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, paletteUniforms);
  shader.vertexShader = `varying vec3 vPalWorldPos; varying vec3 vPalWorldNorm;\n${shader.vertexShader}`
    .replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec4 palLocal = vec4(transformed, 1.0);
      vec3 palNorm = objectNormal;
      #ifdef USE_INSTANCING
        palLocal = instanceMatrix * palLocal;
        palNorm = mat3(instanceMatrix) * palNorm;
      #endif
      vPalWorldPos = (modelMatrix * palLocal).xyz;
      vPalWorldNorm = normalize(mat3(modelMatrix) * palNorm);
    `);
  shader.fragmentShader = `
    uniform float exteriorDust;
    uniform vec3 dustTint;
    uniform vec2 solarUv;
    varying vec3 vPalWorldPos;
    varying vec3 vPalWorldNorm;

    float aeroHash3(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    // Sleek large-format aerospace composite panel joints (subtle, architectural, never busy/bricky)
    vec3 evalAeroPlating(vec3 wPos, vec3 wNorm) {
      vec3 nAbs = abs(normalize(wNorm));
      vec3 w = pow(nAbs, vec3(8.0));
      w /= max(w.x + w.y + w.z, 1e-4);

      vec2 uv = wPos.xy * w.z + wPos.zy * w.x + wPos.xz * w.y;
      vec2 scaled = uv * vec2(0.46, 0.54);
      vec2 cell = fract(scaled);
      vec2 distEdge = min(cell, 1.0 - cell);
      vec2 fw = max(fwidth(scaled), vec2(0.0025));
      float fade = 1.0 - smoothstep(0.09, 0.24, max(fw.x, fw.y));

      float gx = 1.0 - smoothstep(0.004, 0.014 + fw.x * 1.1, distEdge.x);
      float gy = 1.0 - smoothstep(0.004, 0.014 + fw.y * 1.1, distEdge.y);
      float groove = max(gx, gy) * fade;

      vec3 plateKey = vec3(floor(scaled), floor(dot(wPos, nAbs) * 0.45));
      float plateRand = (aeroHash3(plateKey) - 0.5) * fade;
      float bumpH = -groove * 0.48 + plateRand * 0.025;
      return vec3(groove, plateRand, bumpH);
    }

    // Fine crystalline silicon wafer grid strictly for paletteUV("blue") solar arrays
    vec2 evalSolarWafer(vec3 wPos, vec3 wNorm) {
      vec3 nAbs = abs(normalize(wNorm));
      vec3 w = pow(nAbs, vec3(6.0));
      w /= max(w.x + w.y + w.z, 1e-4);
      vec2 uv = wPos.xy * w.z + wPos.zy * w.x + wPos.xz * w.y;
      vec2 p = uv * 4.8;
      vec2 fw = max(fwidth(p), vec2(0.005));
      float fade = 1.0 - smoothstep(0.20, 0.48, max(fw.x, fw.y));
      vec2 d = min(fract(p), 1.0 - fract(p));
      float grid = max(1.0 - smoothstep(0.015, 0.045 + fw.x, d.x), 1.0 - smoothstep(0.015, 0.045 + fw.y, d.y)) * fade;
      float bus = (1.0 - smoothstep(0.008, 0.025 + fw.x, min(fract(p.x * 3.0), 1.0 - fract(p.x * 3.0)))) * fade * 0.32;
      return vec2(grid, bus);
    }
    \n${shader.fragmentShader}`
    .replace("#include <color_fragment>", `
      #include <color_fragment>
      float isEmissiveTile = 0.0;
      #ifdef USE_EMISSIVEMAP
        vec3 emSample = texture2D(emissiveMap, vEmissiveMapUv).rgb;
        isEmissiveTile = step(0.12, emSample.r + emSample.g + emSample.b);
      #endif

      vec3 aeroBase = diffuseColor.rgb;
      float aeroLum = dot(aeroBase, vec3(0.2126, 0.7152, 0.0722));
      float isOrganic = step(aeroBase.r * 1.15, aeroBase.g) * step(aeroBase.b * 1.15, aeroBase.g);
      float isRegolith = step(aeroBase.b * 1.65, aeroBase.r) * step(aeroBase.g * 1.25, aeroBase.r) * step(aeroLum, 0.34);
      // Exact atlas UV match: PV wafer lines ONLY on exterior solar panels; indoor "blue" reads as soft matte fabric!
      float isBlueTile = 0.0;
      #ifdef USE_MAP
        isBlueTile = step(distance(vMapUv, solarUv), 0.008) * (1.0 - isEmissiveTile);
      #endif
      float isSolarBlue = isBlueTile * exteriorDust;
      float isInteriorFabric = isBlueTile * (1.0 - exteriorDust);
      float aeroTechMask = (1.0 - isEmissiveTile) * (1.0 - isOrganic) * (1.0 - isRegolith) * (1.0 - isSolarBlue) * (1.0 - isInteriorFabric);

      // Sleek material finish differentiation: satin ceramic, brushed titanium/steel alloy, anodized navy
      float aeroClassWhite = smoothstep(0.45, 0.62, aeroLum) * aeroTechMask;
      float aeroClassAlloy = smoothstep(0.11, 0.18, aeroLum) * (1.0 - smoothstep(0.45, 0.60, aeroLum)) * aeroTechMask;
      float aeroClassNavy = (1.0 - smoothstep(0.11, 0.18, aeroLum)) * aeroTechMask;
      // Horizontal ground slabs (plazas, roads, pad deck) read matte sintered concrete, not shiny alloy
      float isGroundSlab = exteriorDust * smoothstep(0.92, 0.98, vPalWorldNorm.y) * step(vPalWorldPos.y, 0.65) * aeroClassAlloy;
      aeroClassAlloy *= (1.0 - isGroundSlab);

      vec3 plating = evalAeroPlating(vPalWorldPos, vPalWorldNorm);
      // Apply procedural composite panel seams strictly outdoors; interiors rely on real 3D 2m beveled architecture!
      float aeroGroove = plating.x * exteriorDust * (1.0 - isGroundSlab * 0.75);
      float aeroPanelRand = plating.y * exteriorDust * (1.0 - isGroundSlab * 0.6);
      float aeroBumpH = plating.z * exteriorDust * (1.0 - isGroundSlab * 0.75);

      // Subtle architectural seam & per-panel nuance outdoors (zero misaligned phantom grid lines indoors)
      float panelAlbedoMod = 1.0 + aeroPanelRand * 0.032 - aeroGroove * 0.065;
      diffuseColor.rgb *= mix(1.0, panelAlbedoMod, aeroTechMask);

      // Crisp crystalline silicon lines strictly on real PV solar cells
      vec2 solarGrid = evalSolarWafer(vPalWorldPos, vPalWorldNorm);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.68, 0.85), isSolarBlue * (solarGrid.x * 0.30 + solarGrid.y * 0.18));
      aeroBumpH = mix(aeroBumpH, -solarGrid.x * 0.35, isSolarBlue);

      // Soft warm Martian dust patina on exterior ledges/ground slabs
      float windPatch = 0.5 + 0.5 * sin(vPalWorldPos.x * 0.30 + vPalWorldPos.z * 0.24) * cos(vPalWorldPos.z * 0.36 - vPalWorldPos.x * 0.19);
      float aeroDustMask = exteriorDust * (1.0 - isEmissiveTile) * (1.0 - isOrganic) * (1.0 - isSolarBlue)
        * (0.02 + 0.045 * windPatch * (0.35 + 0.65 * max(0.0, vPalWorldNorm.y)));
      diffuseColor.rgb = mix(diffuseColor.rgb, dustTint, clamp(aeroDustMask, 0.0, 0.085));
    `)
    .replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      // Outdoors: satin ceramic, brushed alloy, anodized navy; indoors: calm architectural matte-satin (zero plastic ceiling glare)
      float targetRough = roughnessFactor;
      targetRough = mix(targetRough, mix(0.66, 0.32 + aeroPanelRand * 0.04, exteriorDust), aeroClassWhite);
      targetRough = mix(targetRough, mix(0.56, 0.22 + aeroPanelRand * 0.04, exteriorDust), aeroClassAlloy);
      targetRough = mix(targetRough, mix(0.58, 0.30 + aeroPanelRand * 0.04, exteriorDust), aeroClassNavy);
      targetRough = mix(targetRough, 0.78, isGroundSlab);
      targetRough = mix(targetRough, 0.14, isSolarBlue);
      targetRough = mix(targetRough, 0.86, isInteriorFabric);
      targetRough = mix(targetRough, 0.80, isOrganic);
      targetRough = mix(targetRough, 0.90, isRegolith);
      roughnessFactor = clamp(targetRough + aeroGroove * 0.22 * aeroTechMask + aeroDustMask * 2.2, 0.10, 0.94);
    `)
    .replace("#include <metalnessmap_fragment>", `
      #include <metalnessmap_fragment>
      float targetMetal = 0.0;
      targetMetal += aeroClassWhite * mix(0.02, 0.08, exteriorDust);
      targetMetal += aeroClassAlloy * mix(0.10, 0.56, exteriorDust);
      targetMetal += aeroClassNavy * mix(0.08, 0.36, exteriorDust);
      targetMetal += isGroundSlab * 0.04;
      targetMetal += isSolarBlue * 0.42;
      metalnessFactor = clamp(targetMetal * (1.0 - aeroGroove * 0.5) * (1.0 - aeroDustMask * 3.5), 0.0, 0.75);
    `)
    .replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      float bumpWeight = (aeroTechMask * exteriorDust * 0.45 + isSolarBlue * 0.28);
      if (bumpWeight > 0.01) {
        vec3 surfPos = -vViewPosition;
        vec3 dPosX = dFdx(surfPos);
        vec3 dPosY = dFdy(surfPos);
        vec3 r1 = cross(dPosY, normal);
        vec3 r2 = cross(normal, dPosX);
        float det = dot(dPosX, r1);
        if (abs(det) > 1e-6) {
          vec3 surfGrad = sign(det) * (dFdx(aeroBumpH) * r1 + dFdy(aeroBumpH) * r2);
          normal = normalize(abs(det) * normal - surfGrad * bumpWeight * 0.12);
        }
      }
    `);
};
M_palette.customProgramCacheKey = () => "M_palette_aero_pbr_v4";

const M_glass = new MeshStandardMaterial({
  color: "#5C84B8", transparent: true, opacity: 0.22, roughness: 0.035,
  metalness: 0.18, envMapIntensity: 1.65, depthWrite: false, side: DoubleSide,
});
M_glass.onBeforeCompile = shader => {
  shader.vertexShader = `varying vec3 vGlassViewDir; varying vec3 vGlassViewNorm;\n${shader.vertexShader}`
    .replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec4 gLocal = vec4(transformed, 1.0);
      vec3 gNorm = objectNormal;
      #ifdef USE_INSTANCING
        gLocal = instanceMatrix * gLocal;
        gNorm = mat3(instanceMatrix) * gNorm;
      #endif
      vec4 gMvPos = modelViewMatrix * gLocal;
      vGlassViewDir = -gMvPos.xyz;
      vGlassViewNorm = normalize(normalMatrix * gNorm);
    `);
  shader.fragmentShader = `varying vec3 vGlassViewDir; varying vec3 vGlassViewNorm;\n${shader.fragmentShader}`
    .replace("#include <color_fragment>", `
      #include <color_fragment>
      // Physical Schlick Fresnel paired with PMREM IBL sky reflections
      float ndv = abs(dot(normalize(vGlassViewNorm), normalize(vGlassViewDir)));
      float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.3);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.92, 1.0), fresnel * 0.65);
      diffuseColor.a = clamp(diffuseColor.a + fresnel * 0.54, 0.18, 0.78);
    `);
};
M_glass.customProgramCacheKey = () => "M_glass_fresnel_ibl_v3";
const vertexShader = `
  varying vec2 surfaceUV;
  varying vec3 skyDirection;
  void main() {
    surfaceUV = uv;
    skyDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const M_sky = new ShaderMaterial({
  uniforms: {
    ...spaceSkyUniforms,
    zenith: { value: new Color(paletteHex("skyZenith")) },
    horizon: { value: new Color(paletteHex("skyHorizon")) },
    sunHalo: { value: new Color(paletteHex("sunHalo")) },
    sunPosition: { value: new Vector2(0.25, 0.8) }, stars: { value: 0 },
    sunDirection: { value: new Vector3(-0.4, 0.6, -0.7).normalize() },
    haloSize: { value: 0.08 }, earth: { value: 0 },
    earthColor: { value: new Color(paletteHex("duskHalo")) },
    atmosphereEvent: { value: 0 },
    eventDust: { value: new Color(paletteHex("regolithShade")) },
    eventSolar: { value: new Color(paletteHex("cyan")) },
  },
  vertexShader,
  side: DoubleSide,
  fragmentShader: `
    uniform vec3 zenith;
    uniform vec3 horizon;
    uniform vec3 sunHalo;
    uniform vec2 sunPosition;
    uniform float stars;
    uniform vec3 sunDirection;
    uniform vec3 earthColor;
    uniform float earth;
    uniform float haloSize;
    uniform float atmosphereEvent;
    uniform vec3 eventDust;
    uniform vec3 eventSolar;
    varying vec2 surfaceUV;
    varying vec3 skyDirection;
    ${SPACE_SKY_FRAGMENT}
    vec3 computePresetSky(vec3 direction) {
      vec3 day = mix(horizon, zenith, pow(clamp(direction.y, 0.0, 1.0), 0.65));
      float halo = 1.0 - smoothstep(0.0, haloSize, distance(direction, sunDirection));
      day = mix(day, sunHalo, halo);
      vec2 starUV = vec2(atan(direction.z, direction.x), asin(direction.y)) * vec2(180.0, 180.0);
      vec2 cell = floor(starUV);
      float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
      float disk = 1.0 - smoothstep(0.08, 0.24, length(fract(starUV) - 0.5));
      float point = step(0.985, seed) * disk;
      vec3 color = day + vec3(0.75, 0.85, 1.0) * point * stars * step(0.02, direction.y);
      float earthPoint = 1.0 - smoothstep(0.001, 0.004, distance(direction, normalize(vec3(-0.12, 0.18, -1.0))));
      color += earthColor * earthPoint * earth * 2.0;
      if (atmosphereEvent == 1.0) {
        float azimuth = atan(direction.z, direction.x);
        float arc = 0.042 + 0.014 * sin(azimuth * 3.0);
        float bands = exp(-90.0 * abs(direction.y - arc)) +
          0.45 * exp(-135.0 * abs(direction.y - arc * 0.42));
        color = mix(color, eventDust, 0.33 * bands);
      }
      if (atmosphereEvent == 2.0) {
        float streak = 1.0 - smoothstep(0.06, 0.32, length((fract(starUV) - 0.5) * vec2(0.55, 3.0)));
        color += eventSolar * streak * step(0.996, seed) * smoothstep(0.03, 0.27, direction.y) * 1.2;
      }
      return color;
    }
    void main() {
      vec3 direction = normalize(skyDirection);
      gl_FragColor = vec4(spaceMode > 0.5 ? computeSpaceSky(direction) : computePresetSky(direction), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});
// Biome shading uses the standard lighting pipeline. WS2 owns geometry, masks and environments.
export const terrainUniforms = {
  oxide: { value: new Color(paletteHex("oxide")) }, ice: { value: new Color(paletteHex("ice")) },
  shade: { value: new Color(paletteHex("regolithShade")) },
  sunDirection: { value: new Vector3(-0.4, 0.6, -0.7).normalize() },
  biome: { value: 0 }, // 0: Jezero oxide; 1: polar ice. Never use polar ice in Jezero.
  useMask: { value: 0 },
};
// Ground terrain opts out of PMREM IBL so Jezero stone shading stays 100% untouched.
const M_terrain = new MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0 });
M_terrain.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, terrainUniforms);
  shader.vertexShader = `attribute float iceBias; attribute int iceSeed;
    varying vec2 terrainXZ; varying float terrainIceBias; flat varying int terrainIceSeed; varying float terrainSun;
    varying vec3 vTerrainWorld; varying float vTerrainCamDist; varying float terrainIce;
    uniform vec3 sunDirection;\n${shader.vertexShader}`;
  shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `
    #include <begin_vertex>
    terrainXZ = position.xz;
    vec4 terrainWorldPos = modelMatrix * vec4(transformed, 1.0);
    vTerrainWorld = terrainWorldPos.xyz;
    vTerrainCamDist = distance(terrainWorldPos.xyz, cameraPosition);
    terrainIce = 0.0; // declared by the stone fragment chunk; the ice edge is computed per fragment
    terrainIceBias = iceBias;
    terrainIceSeed = iceSeed;
    terrainSun = dot(normalize(mat3(modelMatrix) * normal), sunDirection);
  `);
  // TERRAIN_STONE_FRAGMENT_PARS declares the terrain uniforms, terrainSun and the world-position varyings.
  shader.fragmentShader = `${TERRAIN_STONE_FRAGMENT_PARS}
    varying vec2 terrainXZ; varying float terrainIceBias; flat varying int terrainIceSeed;

    // Same 32-bit hash and smooth lattice interpolation as environment/noise.ts.
    float terrainIceHash(ivec2 cell, uint seed) {
      uint value = uint(cell.x) * 374761393u ^ uint(cell.y) * 668265263u ^ seed * 1442695041u;
      value = (value ^ (value >> 13u)) * 1274126177u;
      return float(value ^ (value >> 16u)) / 4294967295.0;
    }

    float terrainIceNoise(vec2 point, uint seed) {
      ivec2 cell = ivec2(floor(point));
      vec2 blend = smoothstep(vec2(0.0), vec2(1.0), fract(point));
      float a = mix(terrainIceHash(cell, seed), terrainIceHash(cell + ivec2(1, 0), seed), blend.x);
      float b = mix(terrainIceHash(cell + ivec2(0, 1), seed), terrainIceHash(cell + ivec2(1, 1), seed), blend.x);
      return mix(a, b, blend.y);
    }
    \n${shader.fragmentShader}`;
  shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `
    #include <color_fragment>
    float mask = 0.0;
    if (biome > 0.0) {
      // Only the terrain bias is interpolated; the patch boundary is classified per fragment.
      float field = terrainIceNoise(terrainXZ / 32.0, uint(terrainIceSeed)) + terrainIceBias;
      mask = mix(1.0, field > 0.29 ? 1.0 : 0.0, useMask) * clamp(biome, 0.0, 1.0);
    }
    // Polar keeps the C3 per-fragment ice edge; Jezero uses the stylized stone (DV-07).
    vec3 polarRegolith = mix(shade, oxide, smoothstep(0.35, 0.68, terrainSun));
    vec3 regolith = biome < 0.5 ? computeJezeroStone(vTerrainWorld.xz, vTerrainCamDist, terrainSun) : polarRegolith;
    diffuseColor.rgb *= mix(regolith, ice, mask);
  `);
};
M_terrain.customProgramCacheKey = () => "WS2_terrain_biome_v15";
const M_hologram = new MeshBasicMaterial({
  color: paletteHex("cyan"), transparent: true, opacity: 0.5, blending: AdditiveBlending,
  depthWrite: false, side: DoubleSide,
});
const M_screen = new MeshBasicMaterial({ color: "#FFFFFF" });
const M_roverTracks = new MeshBasicMaterial({
  color: paletteHex("black"),
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
});
M_roverTracks.onBeforeCompile = shader => {
  shader.vertexShader = `attribute float treadCoverage;\nvarying float vTreadCoverage;\n${shader.vertexShader}`
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTreadCoverage = treadCoverage;");
  shader.fragmentShader = `varying float vTreadCoverage;\n${shader.fragmentShader}`
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vTreadCoverage;");
};

export const materials = { M_palette, M_glass, M_sky, M_terrain, M_hologram, M_screen, M_hallPlume, M_roverTracks };
Object.entries(materials).forEach(([name, material]) => { material.name = name; });
export const sharedMaterials = new Set<Material>(Object.values(materials));
