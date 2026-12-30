import { Color, DirectionalLight, Group, HemisphereLight, Mesh, SphereGeometry, type Material, type PerspectiveCamera } from "three";
import { buildRoomFromLayout, parseRoomLayout, type RoomCameraView } from "../catalog/layout";
import { startLoop } from "../core/loop";
import { deslizar, limitesDePaseo } from "../game/paseo";
import { createRendering } from "../core/rendering";
import { createShell } from "../core/shell";
import { applyEnvironment, disposeEnvironmentCache } from "../environment/apply";
import { presets } from "../environment/presets";
import { createProductionRegistry } from "../kit/pieces";
import { getScreens } from "../materials/screens";
import { materials as sharedMats } from "../materials/shared";
import { createJoystick } from "../navigation/joystick";
import { createResolutionGovernor, deviceProfile } from "../navigation/mobile-optimizer";
import { createNavigation } from "../navigation/mode-controller";
import { createButton } from "../ui";
import { bakeRoomAO } from "../../tools/bake-room-ao";
import { restoreAOCache, serializeAOCache, type AOCache } from "../../tools/bake-vertex-ao";
import { triangleCount } from "../../tools/geometry-inspection";

export interface RoomViewerMetrics {
  calls: number;
  triangles: number;
  sceneTriangles: number;
  materials: number;
  fps: number;
  frames: number;
  pixelRatio: number;
  aoBakeMs: number;
  pieceCount: number;
  visibility: DocumentVisibilityState;
}

function loadCachedAO(key: string): AOCache {
  try {
    const raw = localStorage.getItem(key);
    return raw ? restoreAOCache(raw) : new Map();
  } catch {
    return new Map();
  }
}

/**
 * Calibrate AMB-02 interior lighting to cancel #D4D2C2's warm blue deficit so interior walls and
 * furniture read crisp cool-neutral white (|R - B| < 8, zero cream/beige cast) matching v1-t016.10 & v2-t039.70.
 */
export function applyInteriorCalibration(
  rendering: ReturnType<typeof createRendering>,
  environmentId: string,
): void {
  const amb = presets.find(preset => preset.id === environmentId) ?? presets[1];
  applyEnvironment(rendering, amb);

  const skyUniforms = sharedMats.M_sky.uniforms;
  skyUniforms.zenith.value.set("#1a1f52");
  skyUniforms.horizon.value.set("#272f6b");
  skyUniforms.sunHalo.value.set("#36458a");
  skyUniforms.stars.value = 1.5;
  rendering.scene.background = new Color("#1a1f52");

  if (environmentId === "AMB-02") {
    const sun = rendering.scene.children.find(n => n instanceof DirectionalLight) as DirectionalLight | undefined;
    const hemi = rendering.scene.children.find(n => n instanceof HemisphereLight) as HemisphereLight | undefined;
    if (hemi) {
      hemi.color.set("#dbe2ec");
      hemi.groundColor.set("#363a42");
      hemi.intensity = 0.72;
    }
    if (sun) {
      sun.color.set("#ffe6c8");
      sun.intensity = 0.94;
      sun.position.set(5, 6, -4);
    }
    rendering.renderer.toneMappingExposure = 0.96;
    rendering.bloom.intensity = 0.22;
    rendering.bloom.mipmapBlurPass.radius = 0.34;
    rendering.ao.configuration.intensity = 2.40;
    rendering.ao.configuration.aoRadius = 0.56;
  } else if (environmentId === "AMB-03") {
    // Shelter alert: balanced neutral-warm fill so white/gray walls show crisp form without harsh corner darkening;
    // amber lives in emergency LED strips and localized shelter sconces.
    const sun = rendering.scene.children.find(n => n instanceof DirectionalLight) as DirectionalLight | undefined;
    const hemi = rendering.scene.children.find(n => n instanceof HemisphereLight) as HemisphereLight | undefined;
    if (hemi) {
      hemi.color.set("#f6f4fa");
      hemi.groundColor.set("#ccd0dc");
      hemi.intensity = 1.96;
    }
    if (sun) {
      sun.color.set("#fff6eb");
      sun.intensity = 1.44;
    }
    rendering.renderer.toneMappingExposure = 0.95;
    rendering.bloom.intensity = 0.16;
    rendering.bloom.mipmapBlurPass.radius = 0.30;
    rendering.ao.configuration.intensity = 0.85;
    rendering.ao.configuration.aoRadius = 0.34;
  }
}

/** Optional hooks so overlays (the game HUD preview) or bespoke PBR rooms can plug in cleanly. */
export interface InteriorRoomHooks {
  onReady?: (context: { camera: PerspectiveCamera; viewport: HTMLElement; isWalking:()=>boolean }) => void;
  onFrame?: (dt: number) => void;
  customScene?: () => {
    group: Group;
    colliders?: Group["children"];
    dispose: () => void;
    calibrate: (rendering: ReturnType<typeof createRendering>) => void;
  };
}

export function mountInteriorRoom(
  rawLayout: unknown,
  cacheKey: string,
  walkStart?: [number, number, number],
  hooksOrExposure: InteriorRoomHooks | number = {},
): void {
  const hooks: InteriorRoomHooks = typeof hooksOrExposure === "number" ? {} : hooksOrExposure;
  const exposureOverride = typeof hooksOrExposure === "number" ? hooksOrExposure : undefined;
  const shell = createShell(false);
  const query = new URLSearchParams(location.search);
  const full = query.get("full") === "1";
  if (full) {
    Object.assign(shell.viewport.style, { position: "fixed", inset: "0", width: "100%", height: "100%", zIndex: "20" });
  }
  const rendering = createRendering(shell.viewport, { showStats: full ? false : undefined });
  getScreens();
  const { renderer, scene, camera, composer, stats } = rendering;
  if (query.get("clean") === "1") stats.dom.style.display = "none";

  const registry = createProductionRegistry();
  const layout = parseRoomLayout(rawLayout, registry);
  document.title = `${layout.name} | Mars Colony`;

  applyInteriorCalibration(rendering, layout.environment);
  if (exposureOverride !== undefined) {
    renderer.toneMappingExposure = exposureOverride;
  }

  let sceneRoot: Group;
  let aoBakeMs = 0;
  let pieceCount = 0;
  let customDispose: (() => void) | undefined;
  let skyDome: Mesh | undefined;
  let walkBounds: ReturnType<typeof limitesDePaseo> | undefined;
  const previous = camera.position.clone();

  if (hooks.customScene) {
    const custom = hooks.customScene();
    if (custom.colliders) walkBounds = limitesDePaseo(layout, custom.colliders);
    sceneRoot = custom.group;
    customDispose = custom.dispose;
    scene.add(sceneRoot);
    custom.calibrate(rendering);
    pieceCount = sceneRoot.children.length;
  } else {
    const built = buildRoomFromLayout(layout, registry);
    const versionedKey = `${cacheKey}-clean4`;
    const aoCache = loadCachedAO(versionedKey);
    const baked = bakeRoomAO(built.staticGroup, { samples: 48, radius: 0.85, strength: 0.62 }, aoCache);
    try {
      localStorage.setItem(versionedKey, serializeAOCache(aoCache));
    } catch {
      // Ignore storage quota errors
    }
    built.staticGroup.traverse(node => {
      if (node instanceof Mesh) node.geometry.dispose();
    });
    skyDome = new Mesh(new SphereGeometry(90, 24, 16), sharedMats.M_sky);
    skyDome.position.y = -16;
    skyDome.name = "interior_sky_dome";
    scene.add(skyDome, baked.group, built.lightsGroup);
    sceneRoot = baked.group;
    aoBakeMs = Number(baked.milliseconds.toFixed(1));
    pieceCount = built.pieceCount;
  }

  const joystick = createJoystick(shell.joystick);
  const navigation = createNavigation(camera, renderer.domElement, joystick.state, layout);

  const applyView = (view: RoomCameraView) => {
    navigation.setMode("orbit");
    camera.fov = view.fov;
    camera.position.fromArray(view.position);
    navigation.orbit.target.fromArray(view.target);
    camera.updateProjectionMatrix();
    navigation.orbit.update();
    joystick.setVisible(false);
    shell.orbit.setAttribute("aria-pressed", "true");
    shell.walk.setAttribute("aria-pressed", "false");
    shell.status.textContent = "ORBIT";
    shell.fade.style.opacity = "0";
  };

  const viewParam = Number(query.get("view") ?? "1");
  const initialIndex = Number.isInteger(viewParam) && viewParam >= 1 ? viewParam - 1 : 0;
  applyView(layout.views[initialIndex] ?? layout.views[0]);

  const controls = document.getElementById("controls");
  if (controls && layout.views.length > 0) {
    const viewBar = document.createElement("div");
    viewBar.className = "modes";
    layout.views.forEach((view, idx) => {
      const btn = createButton({
        id: `room-view-${idx + 1}`,
        label: `Ref View ${idx + 1}`,
        style: "Single Stroke",
        size: "Medium",
      });
      btn.onclick = () => applyView(view);
      viewBar.append(btn);
    });
    controls.prepend(viewBar);
  }

  const sideHeading = document.querySelector("aside h2");
  if (sideHeading) sideHeading.textContent = layout.name;
  const scopeNote = document.querySelector(".scope-note");
  if (scopeNote) {
    scopeNote.textContent = hooks.customScene
      ? `Bespoke PBR spacecraft interior + baked PCFSoftShadowMap + ${layout.environment}.`
      : `JSON layout (${pieceCount} pieces) + raytraced vertex AO + ${layout.environment}.`;
  }

  const defaultWalk: [number, number, number] = walkStart ?? [
    layout.size[0] * layout.module * 0.5,
    1.5,
    layout.size[1] * layout.module * 0.5,
  ];
  shell.reset.onclick = () => applyView(layout.views[0]);
  shell.orbit.onclick = () => applyView(layout.views[0]);
  shell.walk.onclick = () => {
    camera.position.fromArray(defaultWalk);
    navigation.setMode("walk");
    joystick.setVisible(true);
    shell.orbit.setAttribute("aria-pressed", "false");
    shell.walk.setAttribute("aria-pressed", "true");
    shell.status.textContent = "WALK";
    renderer.domElement.focus({ preventScroll: true });
  };
  if (walkBounds && query.get("walk") === "1") shell.walk.click();

  const profile = deviceProfile(matchMedia("(pointer: coarse)").matches, innerWidth, innerHeight, devicePixelRatio);
  const effectiveMaxDpr = Math.min(profile.maxPixelRatio, rendering.quality.maxPixelRatio);
  const applyRatio = (ratio: number) => rendering.applyPixelRatio(ratio);
  const governor = createResolutionGovernor(effectiveMaxDpr, applyRatio, rendering.quality.minPixelRatio);
  shell.balanced.checked = query.get("quality") !== "high" && (profile.mode === "balanced" || rendering.quality.tier !== "high");
  applyRatio(effectiveMaxDpr);
  shell.balanced.onchange = () => governor.reset();

  const usedMaterials = new Set<Material>();
  sceneRoot.traverse(node => {
    if (node instanceof Mesh) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      list.forEach(mat => usedMaterials.add(mat));
    }
  });

  const metrics: RoomViewerMetrics = {
    calls: 0,
    triangles: 0,
    sceneTriangles: triangleCount(sceneRoot),
    materials: usedMaterials.size,
    fps: 0,
    frames: 0,
    pixelRatio: renderer.getPixelRatio(),
    aoBakeMs,
    pieceCount,
    visibility: document.visibilityState,
  };

  let elapsed = 0;
  let sampleFrames = 0;
  const stop = startLoop(shell.viewport, dt => {
    renderer.info.reset();
    stats.begin();
    previous.copy(camera.position);
    navigation.update(dt);
    if (walkBounds && navigation.mode === "walk") deslizar(camera.position,previous,walkBounds.libre);
    composer.render(dt);
    hooks.onFrame?.(dt);
    stats.end();
    stats.update();

    metrics.calls = renderer.info.render.calls;
    metrics.triangles = renderer.info.render.triangles;
    metrics.frames += 1;
    metrics.visibility = document.visibilityState;
    elapsed += dt;
    sampleFrames += 1;
    if (elapsed >= 0.5) {
      metrics.fps = Math.round(sampleFrames / elapsed);
      metrics.pixelRatio = renderer.getPixelRatio();
      elapsed = 0;
      sampleFrames = 0;
      shell.metrics.textContent = [
        `draw calls ${metrics.calls}`,
        `triangles ${metrics.triangles.toLocaleString("en-US")}`,
        `materials ${metrics.materials}`,
        `fps ${metrics.fps}`,
        `AO ${metrics.aoBakeMs} ms`,
        `tier ${rendering.quality.tier}`,
      ].join(" | ");
    }
    if (shell.balanced.checked) governor.update(dt);
  });

  window.addEventListener("pagehide", () => {
    stop();
    skyDome?.geometry.dispose();
    customDispose?.();
    navigation.dispose();
    joystick.dispose();
    disposeEnvironmentCache(renderer);
    rendering.dispose();
  }, { once: true });

  const handle = {
    metrics,
    setView: (index: number) => {
      const targetView = layout.views[index];
      if (targetView) applyView(targetView);
    },
  };
  hooks.onReady?.({ camera, viewport: shell.viewport, isWalking:()=>navigation.mode==="walk" });
  window.__room = handle;
  window.__canteen = handle;
}

declare global {
  interface Window {
    __room?: { metrics: RoomViewerMetrics; setView: (index: number) => void };
    __canteen?: { metrics: RoomViewerMetrics; setView: (index: number) => void };
  }
}
