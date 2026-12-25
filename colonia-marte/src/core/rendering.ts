import * as THREE from "three";
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { N8AOPostPass } from "n8ao";
import Stats from "stats-gl";
import {
  resolveGraphicsProfile,
  type GraphicsPreset,
  type GraphicsProfile,
} from "./graphics-quality";

export interface RenderingOptions {
  /** Enable stats-gl overlay (disabled in /play to avoid per-frame GPU query stalls). */
  showStats?: boolean;
  /** Override automatic GPU tier detection ("auto" | "low" | "medium" | "high"). */
  quality?: GraphicsPreset;
}

export interface AoPassHandle {
  enabled: boolean;
  configuration: {
    aoRadius: number;
    distanceFalloff: number;
    intensity: number;
    color: THREE.Color;
    gammaCorrection: boolean;
    halfRes: boolean;
    accumulate?: boolean;
    transparencyAware?: boolean;
  };
  setQualityMode(mode: "Performance" | "Low" | "Medium" | "High" | "Ultra"): void;
  firstFrame(): void;
}

export interface BloomHandle {
  intensity: number;
  mipmapBlurPass: { radius: number };
}

export interface ComposerHandle {
  render(deltaTime?: number): void;
  setSize(width: number, height: number): void;
  dispose(): void;
}

export interface StatsHandle {
  dom: HTMLElement;
  begin(): void;
  end(): void;
  update(): void;
}

function createNoopAo(): AoPassHandle {
  const configuration: AoPassHandle["configuration"] = {
    aoRadius: 0.6,
    distanceFalloff: 1,
    intensity: 0,
    color: new THREE.Color("#101725"),
    gammaCorrection: false,
    halfRes: true,
    accumulate: false,
    transparencyAware: false,
  };
  return {
    get enabled() { return false; },
    set enabled(_value: boolean) { /* AO disabled on low/medium hardware tiers. */ },
    configuration,
    setQualityMode() {},
    firstFrame() {},
  };
}

function createNoopBloom(): BloomHandle {
  return { intensity: 0, mipmapBlurPass: { radius: 0.2 } };
}

function createNoopStats(): StatsHandle {
  const dom = document.createElement("div");
  dom.hidden = true;
  return { dom, begin() {}, end() {}, update() {} };
}

function wantsGpuStatsOverlay(showStats?: boolean): { show: boolean; trackGPU: boolean } {
  if (showStats === false) return { show: false, trackGPU: false };
  if (typeof window === "undefined") return { show: Boolean(showStats), trackGPU: false };
  const params = new URLSearchParams(window.location.search);
  const explicitGpu = params.get("gpu") === "1";
  const explicitStats = params.get("stats") === "1";
  return { show: showStats ?? (true || explicitStats), trackGPU: explicitGpu };
}

/**
 * Adaptive 3-tier WebGL2 rendering pipeline:
 * - High (discrete GPU): HalfFloat EffectComposer MSAA 4x + halfRes Performance N8AO + single Bloom+ACES pass.
 * - Medium (iGPU / tablet): HalfFloat EffectComposer + halfRes Bloom+ACES (no N8AO, no separate SMAA pass).
 * - Low (budget PC / Chromebook / phone / software GPU): direct renderer.render with native ACES + AA.
 */
export function createRendering(container: HTMLElement, options: RenderingOptions = {}) {
  // Probe hardware capability first via a WebGL2 context using high-performance preference.
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    stencil: false,
    powerPreference: "high-performance",
  });
  const quality: GraphicsProfile = resolveGraphicsProfile(renderer, options.quality);

  const rawSetPixelRatio = renderer.setPixelRatio.bind(renderer);
  let activeDpr = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, quality.maxPixelRatio);
  rawSetPixelRatio(activeDpr);

  renderer.toneMapping = quality.useComposer ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.info.autoReset = false;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive 3D kit preview. Equivalent asset list is available in the catalog.",
  );
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#19232d");
  scene.add(new THREE.HemisphereLight("#edf5ff", "#596372", 2.2));
  const key = new THREE.DirectionalLight("#fff5e5", 2.8);
  key.position.set(2, 8, 5);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(54, 1, 0.05, 150);

  let composer: ComposerHandle;
  let ao: AoPassHandle;
  let bloom: BloomHandle;

  if (quality.useComposer) {
    const effectComposer = new EffectComposer(renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: quality.multisampling,
    });
    effectComposer.addPass(new RenderPass(scene, camera));

    if (quality.enableAO) {
      const n8ao = new N8AOPostPass(scene, camera, 1, 1);
      n8ao.configuration.aoRadius = 0.6;
      n8ao.configuration.distanceFalloff = 1;
      n8ao.configuration.intensity = 3.5;
      n8ao.configuration.color = new THREE.Color("#101725");
      n8ao.configuration.gammaCorrection = false;
      n8ao.configuration.halfRes = true;
      n8ao.setQualityMode("Performance");
      effectComposer.addPass(n8ao);
      ao = n8ao as unknown as AoPassHandle;
    } else {
      ao = createNoopAo();
    }

    const bloomEffect = new BloomEffect({
      luminanceThreshold: 1,
      luminanceSmoothing: 0.15,
      intensity: 0.45,
      mipmapBlur: true,
      resolutionScale: 0.5,
    });
    effectComposer.addPass(
      new EffectPass(
        camera,
        bloomEffect,
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      ),
    );
    bloom = bloomEffect as unknown as BloomHandle;
    composer = effectComposer;
  } else {
    ao = createNoopAo();
    bloom = createNoopBloom();
    composer = {
      render() {
        renderer.render(scene, camera);
      },
      setSize() {},
      dispose() {},
    };
  }

  const statsCfg = wantsGpuStatsOverlay(options.showStats);
  let stats: StatsHandle;
  if (statsCfg.show) {
    const realStats = new Stats({ trackGPU: statsCfg.trackGPU, horizontal: true });
    if (statsCfg.trackGPU) void realStats.init(renderer.domElement);
    realStats.dom.classList.add("stats");
    container.append(realStats.dom);
    stats = realStats;
  } else {
    stats = createNoopStats();
  }

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
  };

  const applyPixelRatio = (ratio: number) => {
    const clamped = Math.max(0.5, Math.min(ratio, quality.maxPixelRatio));
    if (Math.abs(clamped - activeDpr) < 0.005 && Math.abs(renderer.getPixelRatio() - clamped) < 0.005) {
      return;
    }
    activeDpr = clamped;
    rawSetPixelRatio(clamped);
    resize();
  };

  // Clamp external setPixelRatio calls so showcase wrappers cannot overwrite the active hardware tier cap.
  renderer.setPixelRatio = (ratio: number) => {
    activeDpr = Math.max(0.5, Math.min(ratio, quality.maxPixelRatio));
    rawSetPixelRatio(activeDpr);
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
  };
  const onContextRestored = () => {
    renderer.shadowMap.needsUpdate = true;
    resize();
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);
  renderer.domElement.addEventListener("webglcontextrestored", onContextRestored, false);

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    renderer,
    scene,
    camera,
    composer,
    stats,
    resize,
    applyPixelRatio,
    quality,
    ao,
    bloom,
    dispose() {
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      composer.dispose();
      renderer.dispose();
      stats.dom.remove();
    },
  };
}
