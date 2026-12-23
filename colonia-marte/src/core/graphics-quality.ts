import { HemisphereLight, PointLight, SpotLight, type Scene, type WebGLRenderer } from "three";

export type GraphicsTier = "low" | "medium" | "high";
export type GraphicsPreset = "auto" | GraphicsTier;

export interface GraphicsProfile {
  preset: GraphicsPreset;
  tier: GraphicsTier;
  maxPixelRatio: number;
  minPixelRatio: number;
  useComposer: boolean;
  multisampling: number;
  enableAO: boolean;
  enableBloom: boolean;
  exteriorShadowSize: number;
  interiorShadowSize: number;
  maxInteriorPointLights: number;
  rendererInfo: string;
}

const STORAGE_KEY = "colonia-marte:quality";

const SOFTWARE_GPU_RE =
  /swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic render|warp|subzero/i;
const LEGACY_LOW_GPU_RE =
  /intel.*(?:hd graphics [23456]\d\d|uhd graphics 60\d|celeron|pentium)|mali-g[35]\d|mali-t|adreno\s*\(tm\)\s*[345]\d\d|powervr/i;

function parsePreset(value: string | null | undefined): GraphicsPreset | null {
  if (value === "auto" || value === "low" || value === "medium" || value === "high") return value;
  return null;
}

export function readSavedQualityPreset(): GraphicsPreset {
  if (typeof window === "undefined") return "auto";
  try {
    const query = new URLSearchParams(window.location.search).get("quality");
    const fromQuery = parsePreset(query);
    if (fromQuery) return fromQuery;
  } catch {
    // Ignore malformed query strings.
  }
  try {
    const fromStorage = parsePreset(window.localStorage.getItem(STORAGE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
  return "auto";
}

export function saveQualityPreset(preset: GraphicsPreset): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, preset);
  } catch {
    // Ignore storage quota or privacy restrictions.
  }
}

export function inspectWebGLRendererInfo(renderer: WebGLRenderer): string {
  try {
    const gl = renderer.getContext();
    if (!gl) return "unknown";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const raw = ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    return typeof raw === "string" && raw.length > 0 ? raw : "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Keep full visual fidelity (high) on all modern desktops & laptops (discrete or modern Intel/AMD/Apple GPUs).
 * Reserve medium for touch tablets / older constrained laptops, and low only for phones / software / legacy GPUs.
 */
export function detectGraphicsTier(rendererInfo: string): GraphicsTier {
  if (SOFTWARE_GPU_RE.test(rendererInfo)) return "low";

  const hasWindow = typeof window !== "undefined";
  const coarse = hasWindow && typeof window.matchMedia === "function"
    ? window.matchMedia("(pointer: coarse)").matches
    : false;
  const minDim = hasWindow ? Math.min(window.innerWidth, window.innerHeight) : 1080;

  if (coarse && minDim <= 540) return "low";
  if (LEGACY_LOW_GPU_RE.test(rendererInfo)) return "low";

  const nav = typeof navigator !== "undefined"
    ? (navigator as Navigator & { deviceMemory?: number })
    : undefined;
  const memoryGb = nav?.deviceMemory ?? 0;
  const cores = nav?.hardwareConcurrency ?? 0;
  if ((memoryGb > 0 && memoryGb <= 4) || (cores > 0 && cores <= 4)) return "low";

  if (coarse && minDim <= 1080) return "medium";
  return "high";
}

export function buildGraphicsProfile(
  tier: GraphicsTier,
  preset: GraphicsPreset,
  rendererInfo: string,
): GraphicsProfile {
  if (tier === "high") {
    return {
      preset,
      tier,
      maxPixelRatio: 1.5,
      minPixelRatio: 1.0,
      useComposer: true,
      multisampling: 4,
      enableAO: true,
      enableBloom: true,
      exteriorShadowSize: 2048,
      interiorShadowSize: 1024,
      maxInteriorPointLights: 8,
      rendererInfo,
    };
  }
  if (tier === "medium") {
    // Always preserve hardware MSAA (4x) and full room lighting — never ship jagged zero-AA output.
    return {
      preset,
      tier,
      maxPixelRatio: 1.5,
      minPixelRatio: 1.0,
      useComposer: true,
      multisampling: 4,
      enableAO: false,
      enableBloom: true,
      exteriorShadowSize: 1024,
      interiorShadowSize: 1024,
      maxInteriorPointLights: 6,
      rendererInfo,
    };
  }
  // Low uses direct WebGLRenderer with native MSAA (antialias: true) + ACESFilmicToneMapping.
  return {
    preset,
    tier: "low",
    maxPixelRatio: 1.25,
    minPixelRatio: 0.85,
    useComposer: false,
    multisampling: 0,
    enableAO: false,
    enableBloom: false,
    exteriorShadowSize: 1024,
    interiorShadowSize: 512,
    maxInteriorPointLights: 2,
    rendererInfo,
  };
}

export function resolveGraphicsProfile(
  renderer: WebGLRenderer,
  requestedPreset?: GraphicsPreset,
): GraphicsProfile {
  const rendererInfo = inspectWebGLRendererInfo(renderer);
  const preset = requestedPreset ?? readSavedQualityPreset();
  const tier = preset === "auto" ? detectGraphicsTier(rendererInfo) : preset;
  return buildGraphicsProfile(tier, preset, rendererInfo);
}

/**
 * Apply hardware light/shadow budget without ever flattening desktop/tablet visuals.
 * Only low-tier (phones / legacy / software GPUs) trims secondary fill PointLights with smooth compensation.
 */
export function applyQualityToSceneLights(scene: Scene, profile: GraphicsProfile): void {
  const points: PointLight[] = [];
  const hemis: HemisphereLight[] = [];
  const spots: SpotLight[] = [];

  scene.traverse((obj) => {
    if (obj instanceof PointLight) {
      if (typeof obj.userData.__baseIntensity !== "number") {
        obj.userData.__baseIntensity = obj.intensity;
      }
      points.push(obj);
    } else if (obj instanceof HemisphereLight) {
      if (typeof obj.userData.__baseIntensity !== "number") {
        obj.userData.__baseIntensity = obj.intensity;
      }
      hemis.push(obj);
    } else if (obj instanceof SpotLight) {
      if (typeof obj.userData.__baseCastShadow !== "boolean") {
        obj.userData.__baseCastShadow = obj.castShadow;
      }
      spots.push(obj);
    }
  });

  points.sort(
    (a, b) => (b.userData.__baseIntensity as number) - (a.userData.__baseIntensity as number),
  );
  let culledIntensity = 0;
  for (let i = 0; i < points.length; i++) {
    const light = points[i]!;
    const base = light.userData.__baseIntensity as number;
    const keep = i < profile.maxInteriorPointLights;
    light.visible = keep;
    light.intensity = keep ? base : 0;
    if (!keep) culledIntensity += base;
  }

  for (const spot of spots) {
    const baseCast = spot.userData.__baseCastShadow as boolean;
    if (!baseCast) continue;
    if (profile.interiorShadowSize <= 0) {
      spot.castShadow = false;
      spot.shadow.map?.dispose();
      spot.shadow.map = null;
    } else {
      spot.castShadow = true;
      if (spot.shadow.mapSize.x !== profile.interiorShadowSize) {
        spot.shadow.mapSize.set(profile.interiorShadowSize, profile.interiorShadowSize);
        spot.shadow.map?.dispose();
        spot.shadow.map = null;
      }
    }
  }

  const fillBoost = culledIntensity > 0 ? Math.min(0.45, culledIntensity * 0.12) : 0;
  for (const hemi of hemis) {
    const base = hemi.userData.__baseIntensity as number;
    hemi.intensity = base + fillBoost;
  }
}
