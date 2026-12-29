import {
  AdditiveBlending, BufferGeometry, Color, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Group, InstancedMesh, MathUtils, Mesh, Object3D,
  PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3,
} from "three";
import type { DEM } from "../environment/dem";
import { terrainHeight, type Biome } from "../environment/terrain";
import type { PieceRegistry } from "../kit/registry";
import { GRAVEDAD } from "../game/fisica-marte";
import { materials } from "../materials/shared";
import { coloredGeometry } from "../materials/uv";
import { LANDING_PAD_DECK_HEIGHT } from "../kit/pieces/mars/landing-pad";
import type { ColonyLayout } from "./colony-layout";

/** Mars surface gravity (m/s^2) governing ballistic saltation hop cadence and cryo vapor shear. */
export const MARS_GRAVITY = GRAVEDAD;

/** Prevailing Jezero Crater WNW -> ESE katabatic wind vector (XZ unit vector). */
const WIND_DIR = new Vector2(-0.86, 0.51).normalize();

export interface WeatherPhysicsProfile {
  baseWind: number;
  gustAmp: number;
  saltationOpacity: number;
  ribbonOpacity: number;
  dustDevilStrength: number;
  dustColor: string;
}

const WEATHER_PROFILES: Record<string, WeatherPhysicsProfile> = {
  "AMB-04": {
    baseWind: 7.8,
    gustAmp: 4.4,
    saltationOpacity: 0.48,
    ribbonOpacity: 0.11,
    dustDevilStrength: 0.85,
    dustColor: "#C2876B",
  },
  "AMB-05": {
    baseWind: 5.2,
    gustAmp: 2.8,
    saltationOpacity: 0.36,
    ribbonOpacity: 0.08,
    dustDevilStrength: 0.0,
    dustColor: "#B0755D",
  },
  "AMB-06": {
    baseWind: 22.0,
    gustAmp: 10.5,
    saltationOpacity: 0.86,
    ribbonOpacity: 0.20,
    dustDevilStrength: 0.0,
    dustColor: "#A66D57",
  },
  "AMB-07": {
    baseWind: 9.2,
    gustAmp: 4.5,
    saltationOpacity: 0.44,
    ribbonOpacity: 0.11,
    dustDevilStrength: 0.0,
    dustColor: "#D6E4F2",
  },
  "AMB-08": {
    baseWind: 3.4,
    gustAmp: 1.6,
    saltationOpacity: 0.20,
    ribbonOpacity: 0.05,
    dustDevilStrength: 0.0,
    dustColor: "#6B5763",
  },
  "solar-alert": {
    baseWind: 11.4,
    gustAmp: 5.8,
    saltationOpacity: 0.54,
    ribbonOpacity: 0.14,
    dustDevilStrength: 0.35,
    dustColor: "#C48C6B",
  },
};

export function weatherProfileFor(presetId: string, biome: Biome = "jezero"): WeatherPhysicsProfile {
  if (biome === "polar") return WEATHER_PROFILES["AMB-07"];
  return WEATHER_PROFILES[presetId] ?? WEATHER_PROFILES["AMB-04"];
}

function seededRandom(seed: number): () => number {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sample live gusty Jezero wind speed (m/s) from smooth multi-harmonic Perseverance-style gust cycles. */
export function sampleWindSpeed(time: number, profile: WeatherPhysicsProfile): number {
  const waveA = Math.sin(time * 0.41) * 0.55 + Math.sin(time * 0.93 + 1.3) * 0.30 + Math.sin(time * 1.67 + 2.7) * 0.15;
  const gust = Math.max(0, waveA * 0.5 + 0.5);
  return profile.baseWind + profile.gustAmp * gust * gust;
}

function extractAnchorMap(registry: PieceRegistry, id: string, params: Record<string, unknown> = {}): Map<string, Vector3> {
  const anchors = new Map<string, Vector3>();
  const built = registry.build(id, params);
  built.updateMatrixWorld(true);
  built.traverse(node => {
    if (node.name.startsWith("anchor:")) {
      const world = new Vector3();
      node.getWorldPosition(world);
      anchors.set(node.name, world);
    }
  });
  return anchors;
}

function buildAnemometerRotor(): Group {
  const rotor = new Group();
  rotor.name = "mars-anemometer-rotor";
  const hubGeo = coloredGeometry(new CylinderGeometry(0.032, 0.036, 0.10, 8), "darkGray", { weld: true });
  const hub = new Mesh(hubGeo, materials.M_palette);
  hub.position.y = 0.05;
  rotor.add(hub);

  const armGeo = coloredGeometry(new CylinderGeometry(0.008, 0.008, 0.24, 5), "white", { weld: true });
  armGeo.rotateZ(Math.PI / 2);
  const cupGeo = coloredGeometry(new CylinderGeometry(0.042, 0.024, 0.055, 8), "warning", { weld: true });
  cupGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const spoke = new Group();
    spoke.rotation.y = a;
    const arm = new Mesh(armGeo, materials.M_palette);
    arm.position.set(0.12, 0.075, 0);
    const cup = new Mesh(cupGeo, materials.M_palette);
    cup.position.set(0.24, 0.075, 0);
    spoke.add(arm, cup);
    rotor.add(spoke);
  }
  rotor.traverse(node => {
    node.castShadow = false;
    node.receiveShadow = false;
  });
  return rotor;
}

export interface MarsExteriorDynamics {
  readonly group: Group;
  readonly state: {
    time: number;
    windSpeed: number;
    anemometerOmega: number;
    presetId: string;
    beaconCount: number;
    rotorCount: number;
    cryoVentCount: number;
  };
  setWeather(presetId: string): void;
  update(dt: number, reducedMotion?: boolean): void;
  dispose(): void;
}

export function createMarsExteriorDynamics(
  layout: ColonyLayout,
  registry: PieceRegistry,
  terrainOpts: { biome: Biome; seed: number; dem?: DEM },
  initialPresetId: string,
): MarsExteriorDynamics {
  const group = new Group();
  group.name = "mars-exterior-dynamics";

  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  let profile = weatherProfileFor(initialPresetId, layout.biome);
  const rng = seededRandom(layout.terrainSeed * 131 + 17);

  // Center atmospheric field on the main colony core
  const centerX = layout.id === "c2-inicio" ? 8 : 4;
  const centerZ = layout.id === "c2-inicio" ? 1 : 4;
  const fieldHalf = 36;
  const fieldSpan = fieldHalf * 2;

  // 1. GPU-driven ballistic Martian saltation & suspended dust motes (1 draw call)
  const grainCount = 460;
  const grainPos = new Float32Array(grainCount * 3);
  const grainMeta = new Float32Array(grainCount * 4); // seed, hopHeight, size, layer
  for (let i = 0; i < grainCount; i++) {
    const gx = centerX + (rng() * 2 - 1) * fieldHalf;
    const gz = centerZ + (rng() * 2 - 1) * fieldHalf;
    const gy = terrainHeight(gx, gz, terrainOpts);
    const layer = i < grainCount * 0.65 ? 0 : 1; // 65% low ballistic saltation, 35% suspended fine haze
    grainPos[i * 3] = gx;
    grainPos[i * 3 + 1] = gy + (layer === 0 ? 0.14 + rng() * 0.9 : 1.4 + rng() * 7.5);
    grainPos[i * 3 + 2] = gz;
    grainMeta[i * 4] = rng() * 6.28318;
    grainMeta[i * 4 + 1] = layer === 0 ? 0.25 + rng() * 0.55 : 0.4 + rng() * 1.1;
    grainMeta[i * 4 + 2] = layer === 0 ? 18 + rng() * 16 : 34 + rng() * 28;
    grainMeta[i * 4 + 3] = layer;
  }
  const grainGeo = track(new BufferGeometry());
  grainGeo.setAttribute("position", new Float32BufferAttribute(grainPos, 3));
  grainGeo.setAttribute("aMeta", new Float32BufferAttribute(grainMeta, 4));
  const grainMat = track(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTravel: { value: 0 },
      uWindDir: { value: WIND_DIR.clone() },
      uCenter: { value: new Vector2(centerX, centerZ) },
      uSpan: { value: fieldSpan },
      uGravity: { value: MARS_GRAVITY },
      uColor: { value: new Color(profile.dustColor) },
      uOpacity: { value: profile.saltationOpacity },
    },
    vertexShader: `
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uTravel;
      uniform vec2 uWindDir;
      uniform vec2 uCenter;
      uniform float uSpan;
      uniform float uGravity;
      varying float vAlpha;
      void main() {
        float seed = aMeta.x;
        float hop = aMeta.y;
        float size = aMeta.z;
        float layer = aMeta.w;
        // Wrap particle continuously along Jezero katabatic wind vector
        vec2 rel = position.xz - uCenter;
        float speedScale = mix(0.85, 1.35, layer) * (0.75 + 0.45 * fract(seed * 3.17));
        vec2 drifted = rel + uWindDir * (uTravel * speedScale);
        drifted = mod(drifted + uSpan * 0.5, uSpan) - uSpan * 0.5;
        vec2 crossDir = vec2(-uWindDir.y, uWindDir.x);
        drifted += crossDir * sin(uTime * 0.8 + seed * 4.0) * mix(0.35, 1.4, layer);

        // Low-gravity (3.71 m/s^2) ballistic saltation arcs on ground layer; smooth thermal lift on upper haze
        float bounceFreq = sqrt(uGravity / max(hop, 0.15)) * 0.42;
        float lift = layer < 0.5
          ? abs(sin(uTime * bounceFreq + seed * 5.0)) * hop
          : sin(uTime * 0.55 + seed * 3.0) * hop * 0.5;

        vec3 worldPos = vec3(uCenter.x + drifted.x, position.y + lift, uCenter.y + drifted.y);
        float edgeDist = max(abs(drifted.x), abs(drifted.y)) / (uSpan * 0.5);
        vAlpha = (1.0 - smoothstep(0.75, 1.0, edgeDist)) * mix(0.85, 0.48, layer);

        vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(size / max(-mvPos.z, 2.0), 1.5, 14.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float soft = pow(1.0 - r2, 1.8);
        gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const dustGrains = new Points(grainGeo, grainMat);
  dustGrains.name = "mars-saltation-grains";
  dustGrains.frustumCulled = false;
  group.add(dustGrains);

  // 2. Soft atmospheric Martian dust wisps with Fresnel edge-on attenuation (1 instanced draw call)
  const ribbonCount = 22;
  const ribbonGeo = track(new PlaneGeometry(1, 1));
  const ribbonMat = track(new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new Color(profile.dustColor) },
      uOpacity: { value: profile.ribbonOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNorm;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vViewNorm = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vViewDir = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vViewNorm;
      varying vec3 vViewDir;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        // Soft radial-elliptical Gaussian wisp + Fresnel view-angle fade so grazing planes never turn into sharp streaks
        float viewFade = pow(abs(dot(normalize(vViewNorm), normalize(vViewDir))), 1.55);
        float maskX = pow(1.0 - smoothstep(0.0, 1.0, abs(p.x)), 2.2);
        float maskY = pow(1.0 - smoothstep(0.0, 1.0, abs(p.y)), 2.4);
        float streak = 0.65 + 0.35 * sin(vUv.x * 9.0 - uTime * 2.1 + vUv.y * 4.0) * cos(vUv.y * 6.0 + uTime * 0.8);
        float a = maskX * maskY * viewFade * streak * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const ribbons = new InstancedMesh(ribbonGeo, ribbonMat, ribbonCount);
  ribbons.name = "mars-wind-ribbons";
  ribbons.frustumCulled = false;
  const ribbonData = Array.from({ length: ribbonCount }, () => ({
    x: centerX + (rng() * 2 - 1) * fieldHalf,
    z: centerZ + (rng() * 2 - 1) * fieldHalf,
    len: 6.5 + rng() * 5.0,
    height: 1.5 + rng() * 1.1,
    lift: 1.45 + rng() * 2.1,
    speedMul: 0.65 + rng() * 0.65,
    tilt: (rng() - 0.5) * 0.22,
  }));
  const windYaw = Math.atan2(WIND_DIR.x, WIND_DIR.y);
  const dummy = new Object3D();
  group.add(ribbons);

  // 3. Distant Jezero convective dust devil vortex (real Mars midday phenomenon, volumetric Fresnel-feathered)
  const devilGeo = track(new CylinderGeometry(2.85, 0.52, 13.5, 22, 10, true));
  devilGeo.translate(0, 6.75, 0);
  const devilMat = track(new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new Color(profile.dustColor) },
      uStrength: { value: profile.dustDevilStrength },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vViewNorm;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        float sway = h * h;
        p.x += sin(uTime * 1.4 + h * 5.2) * 0.65 * sway;
        p.z += cos(uTime * 1.1 + h * 4.7) * 0.65 * sway;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vViewNorm = normalize(normalMatrix * normal);
        vViewDir = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec2 vUv;
      varying vec3 vViewNorm;
      varying vec3 vViewDir;
      void main() {
        // Volumetric Fresnel edge-softening eliminates any geometric cone silhouette
        float edgeSoft = pow(abs(dot(normalize(vViewNorm), normalize(vViewDir))), 1.75);
        float spiral = 0.45 + 0.55 * sin(vUv.x * 18.85 - vUv.y * 14.0 - uTime * 5.8);
        float wisp = 0.50 + 0.50 * sin(vUv.x * 31.4 + vUv.y * 9.0 - uTime * 8.4);
        float verticalFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float alpha = verticalFade * edgeSoft * spiral * wisp * 0.28 * uStrength;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const dustDevil = new Mesh(devilGeo, devilMat);
  dustDevil.name = "mars-dust-devil";
  dustDevil.frustumCulled = false;
  group.add(dustDevil);

  // 4. Mechanical & telemetry dynamics anchored to actual MI-05, MI-07, and MI-10 placements
  const rotors: Group[] = [];
  const strobePositions: number[] = [];
  const strobeColors: number[] = [];
  const strobeMeta: number[] = []; // phase, size
  const cryoVents: Vector3[] = [];

  const anchorCache = new Map<string, Map<string, Vector3>>();
  const getAnchors = (id: string, params?: Record<string, unknown>) => {
    const key = `${id}:${JSON.stringify(params ?? {})}`;
    let found = anchorCache.get(key);
    if (!found) {
      found = extractAnchorMap(registry, id, params);
      anchorCache.set(key, found);
    }
    return found;
  };

  const toWorld = (local: Vector3, at: [number, number], yOffset: number, rotDeg: number): Vector3 => {
    const groundY = terrainHeight(at[0], at[1], terrainOpts) + yOffset;
    const rad = MathUtils.degToRad(rotDeg);
    const c = Math.cos(rad), s = Math.sin(rad);
    return new Vector3(
      at[0] + local.x * c + local.z * s,
      groundY + local.y,
      at[1] - local.x * s + local.z * c,
    );
  };

  const amberStrobe = new Color("#FFAA3B");
  const cyanStrobe = new Color("#64D8FF");

  for (const item of layout.placements) {
    const yOff = item.yOffset ?? 0;
    const rot = item.rot ?? 0;
    if (item.id === "MI-05") {
      const anchors = getAnchors("MI-05", item.params);
      const anemLocal = anchors.get("anchor:anemometer");
      if (anemLocal) {
        const rotor = buildAnemometerRotor();
        rotor.position.copy(toWorld(anemLocal, item.at, yOff, rot));
        group.add(rotor);
        rotors.push(rotor);
      }
      const beaconLocal = anchors.get("anchor:beacon");
      if (beaconLocal) {
        const w = toWorld(beaconLocal, item.at, yOff, rot);
        strobePositions.push(w.x, w.y, w.z);
        strobeColors.push(amberStrobe.r, amberStrobe.g, amberStrobe.b);
        strobeMeta.push(0.0, 44.0);
      }
    } else if (item.id === "MI-07") {
      // 4 cardinal perimeter aviation approach strobes synced on landing pad lip
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        const local = new Vector3(Math.cos(a) * 5.28, LANDING_PAD_DECK_HEIGHT + 0.14, Math.sin(a) * 5.28);
        const w = toWorld(local, item.at, yOff, rot);
        strobePositions.push(w.x, w.y, w.z);
        const c = k % 2 === 0 ? amberStrobe : cyanStrobe;
        strobeColors.push(c.r, c.g, c.b);
        strobeMeta.push(k * 0.22, 26.0);
      }
    } else if (item.id === "MI-10") {
      const anchors = getAnchors("MI-10", item.params);
      const ventLocal = anchors.get("anchor:cryo-vent");
      if (ventLocal) {
        cryoVents.push(toWorld(ventLocal, item.at, yOff, rot));
      }
    }
  }

  let strobeMat: ShaderMaterial | null = null;
  if (strobePositions.length > 0) {
    const strobeGeo = track(new BufferGeometry());
    strobeGeo.setAttribute("position", new Float32BufferAttribute(strobePositions, 3));
    strobeGeo.setAttribute("color", new Float32BufferAttribute(strobeColors, 3));
    strobeGeo.setAttribute("aStrobe", new Float32BufferAttribute(strobeMeta, 2));
    strobeMat = track(new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexColors: true,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute vec2 aStrobe;
        uniform float uTime;
        varying vec3 vCol;
        varying float vPulse;
        void main() {
          vCol = color;
          // Authentic aerospace double-flash strobe cycle (1.9s period)
          float cyc = fract((uTime + aStrobe.x) / 1.9);
          float p1 = exp(-120.0 * pow(cyc - 0.08, 2.0));
          float p2 = exp(-120.0 * pow(cyc - 0.20, 2.0)) * 0.85;
          vPulse = 0.22 + max(p1, p2) * 1.15;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = clamp((aStrobe.y * (0.75 + 0.55 * vPulse)) / max(-mvPos.z, 2.5), 4.0, 38.0);
        }
      `,
      fragmentShader: `
        varying vec3 vCol;
        varying float vPulse;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float core = exp(-r * r * 7.5);
          float halo = pow(1.0 - r, 2.4) * 0.55;
          gl_FragColor = vec4(vCol * (1.2 + core * 0.9), (core + halo) * vPulse);
        }
      `,
    }));
    const strobes = new Points(strobeGeo, strobeMat);
    strobes.name = "mars-aviation-strobes";
    strobes.frustumCulled = false;
    group.add(strobes);
  }

  // 5. Wind-sheared cryogenic CO2/CH4 relief vapor plume on MI-10 tanks (1 draw call when present)
  let cryoMat: ShaderMaterial | null = null;
  if (cryoVents.length > 0) {
    const puffsPerVent = 18;
    const totalPuffs = cryoVents.length * puffsPerVent;
    const cPos = new Float32Array(totalPuffs * 3);
    const cPhase = new Float32Array(totalPuffs * 2);
    let ptr = 0;
    for (const origin of cryoVents) {
      for (let j = 0; j < puffsPerVent; j++) {
        cPos[ptr * 3] = origin.x;
        cPos[ptr * 3 + 1] = origin.y;
        cPos[ptr * 3 + 2] = origin.z;
        cPhase[ptr * 2] = j / puffsPerVent;
        cPhase[ptr * 2 + 1] = rng() * 6.28;
        ptr++;
      }
    }
    const cryoGeo = track(new BufferGeometry());
    cryoGeo.setAttribute("position", new Float32BufferAttribute(cPos, 3));
    cryoGeo.setAttribute("aCryo", new Float32BufferAttribute(cPhase, 2));
    cryoMat = track(new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uWindDir: { value: WIND_DIR.clone() },
        uWindSpeed: { value: profile.baseWind },
      },
      vertexShader: `
        attribute vec2 aCryo;
        uniform float uTime;
        uniform vec2 uWindDir;
        uniform float uWindSpeed;
        varying float vAlpha;
        void main() {
          float age = fract(uTime * 0.55 + aCryo.x);
          float rise = pow(age, 0.72) * 1.15;
          // Thin 6 mbar atmosphere: cryogenic boil-off vapor shears rapidly downwind
          float shear = pow(age, 1.35) * uWindSpeed * 0.24;
          vec2 crossDir = vec2(-uWindDir.y, uWindDir.x);
          float flutter = sin(age * 9.0 + aCryo.y) * 0.14 * age;
          vec3 p = position + vec3(uWindDir.x * shear + crossDir.x * flutter, rise, uWindDir.y * shear + crossDir.y * flutter);
          vAlpha = smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.32, 1.0, age)) * 0.64;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = clamp((18.0 + age * 52.0) / max(-mvPos.z, 1.6), 4.0, 42.0);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float soft = pow(1.0 - r2, 1.8);
          gl_FragColor = vec4(0.86, 0.92, 0.98, soft * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }));
    const cryoPlume = new Points(cryoGeo, cryoMat);
    cryoPlume.name = "mars-cryo-vent-plume";
    cryoPlume.frustumCulled = false;
    group.add(cryoPlume);
  }

  let simTime = 0;
  let windTravel = 0;
  let anemometerOmega = profile.baseWind * 0.65;
  let activePreset = initialPresetId;

  const state = {
    get time() { return simTime; },
    get windSpeed() { return sampleWindSpeed(simTime, profile); },
    get anemometerOmega() { return anemometerOmega; },
    get presetId() { return activePreset; },
    beaconCount: strobePositions.length / 3,
    rotorCount: rotors.length,
    cryoVentCount: cryoVents.length,
  };

  function updateInstances(dt: number, windSpeed: number): void {
    // Update ground-skimming ribbons following real Jezero terrain height
    for (let i = 0; i < ribbonCount; i++) {
      const r = ribbonData[i];
      r.x += WIND_DIR.x * windSpeed * r.speedMul * 0.42 * dt;
      r.z += WIND_DIR.y * windSpeed * r.speedMul * 0.42 * dt;
      if (r.x < centerX - fieldHalf) r.x += fieldSpan;
      else if (r.x > centerX + fieldHalf) r.x -= fieldSpan;
      if (r.z < centerZ - fieldHalf) r.z += fieldSpan;
      else if (r.z > centerZ + fieldHalf) r.z -= fieldSpan;
      const gy = terrainHeight(r.x, r.z, terrainOpts);
      dummy.position.set(r.x, gy + r.lift, r.z);
      dummy.rotation.set(r.tilt, windYaw + Math.PI / 2, 0);
      dummy.scale.set(r.len, r.height, 1);
      dummy.updateMatrix();
      ribbons.setMatrixAt(i, dummy.matrix);
    }
    ribbons.instanceMatrix.needsUpdate = true;

    // Distant convective dust devil patrolling far Jezero plain (well clear of colony & camera)
    const devilVis = profile.dustDevilStrength > 0.01;
    dustDevil.visible = devilVis;
    if (devilVis) {
      const orbitAngle = simTime * 0.032 + 2.35;
      const dx = -24 + Math.cos(orbitAngle) * 18;
      const dz = -34 + Math.sin(orbitAngle * 1.3) * 10;
      const dy = terrainHeight(dx, dz, terrainOpts);
      dustDevil.position.set(dx, dy - 0.15, dz);
      dustDevil.rotation.y = simTime * 2.1;
    }
  }

  // Initialize starting transforms cleanly on frame 0
  updateInstances(0, profile.baseWind);

  return {
    group,
    state,
    setWeather(presetId: string) {
      activePreset = presetId;
      profile = weatherProfileFor(presetId, layout.biome);
      grainMat.uniforms.uColor.value.set(profile.dustColor);
      grainMat.uniforms.uOpacity.value = profile.saltationOpacity;
      ribbonMat.uniforms.uColor.value.set(profile.dustColor);
      ribbonMat.uniforms.uOpacity.value = profile.ribbonOpacity;
      devilMat.uniforms.uColor.value.set(profile.dustColor);
      devilMat.uniforms.uStrength.value = profile.dustDevilStrength;
    },
    update(dt: number, reducedMotion = false) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      const step = reducedMotion ? clampedDt * 0.18 : clampedDt;
      simTime += step;

      const liveWind = sampleWindSpeed(simTime, profile);
      windTravel += liveWind * 0.52 * step;

      // Rotational inertia for MI-05 3-cup anemometers
      const targetOmega = liveWind * 0.72;
      anemometerOmega += (targetOmega - anemometerOmega) * Math.min(1, step * 2.4);
      for (const rotor of rotors) {
        rotor.rotation.y += anemometerOmega * step;
      }

      grainMat.uniforms.uTime.value = simTime;
      grainMat.uniforms.uTravel.value = windTravel;
      ribbonMat.uniforms.uTime.value = simTime;
      devilMat.uniforms.uTime.value = simTime;
      if (strobeMat) strobeMat.uniforms.uTime.value = simTime;
      if (cryoMat) {
        cryoMat.uniforms.uTime.value = simTime;
        cryoMat.uniforms.uWindSpeed.value = liveWind;
      }

      updateInstances(step, liveWind);
    },
    dispose() {
      for (const item of disposables) item.dispose();
      for (const rotor of rotors) {
        rotor.traverse(node => {
          if (node instanceof Mesh) node.geometry.dispose();
        });
      }
      ribbons.dispose();
    },
  };
}
