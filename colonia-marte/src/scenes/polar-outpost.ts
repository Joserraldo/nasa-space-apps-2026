import {
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  SphereGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import polarJson from "../../data/layouts/colonies/polar-outpost.json";
import { startLoop } from "../core/loop";
import { createRendering } from "../core/rendering";
import { createShell } from "../core/shell";
import { applyEnvironment } from "../environment/apply";
import { presets } from "../environment/presets";
import { createTerrain, terrainHeight } from "../environment/terrain";
import { createProductionRegistry } from "../kit/pieces";
import { boulderGeometry } from "../kit/pieces/mars/terrain-geometry";
import { paletteHex } from "../materials/palette";
import { getScreens } from "../materials/screens";
import { materials, terrainUniforms } from "../materials/shared";
import { coloredGeometry } from "../materials/uv";
import { createJoystick } from "../navigation/joystick";
import { createResolutionGovernor, deviceProfile } from "../navigation/mobile-optimizer";
import { createNavigation } from "../navigation/mode-controller";
import { createButton } from "../ui";
import { countColonyTriangles } from "./colony-batches";
import { parseColonyLayout, type ColonyViewSpec } from "./colony-layout";
import { buildColonyZoneGroup, inspectZoneRenderStats } from "./colony-zone-loader";

/**
 * Build sculpted low-poly polar ice mounds, wind-carved snow ridges (sastrugi), and maroon Martian
 * rock shoulders peeking through perimeter ice hills — merged into 1 static `M_palette` mesh (`+1` call).
 */
export function buildPolarIceFormations(seed: number): Mesh {
  const parts: BufferGeometry[] = [];
  const sampleY = (x: number, z: number) => terrainHeight(x, z, { biome: "polar", seed });

  // 1. Rounded low-poly white ice mounds framing the polar outpost & midground horizon (like v3-t034.80)
  const mounds: readonly [number, number, number, number, number, number, number, boolean][] = [
    // [x, z, sx, sy, sz, rotY, boulderSeed, addMaroonShoulder]
    [-19.5, -14.5, 5.2, 2.95, 3.8, 0.35, 11, true],
    [-6.5, -21.0, 6.2, 3.35, 4.4, -0.22, 17, true],
    [9.8, -19.5, 6.4, 3.45, 4.5, 0.42, 23, true],
    [20.5, -13.5, 5.4, 2.95, 3.9, -0.48, 29, true],
    [17.2, 3.6, 3.8, 1.65, 2.7, 0.25, 37, true],
    [-17.8, 6.4, 3.8, 1.55, 2.7, -0.30, 41, true],
    [-25.0, -3.5, 5.6, 2.75, 4.0, 0.18, 47, true],
    [25.5, -2.5, 5.2, 2.55, 3.8, -0.28, 53, true],
  ];

  for (const [mx, mz, sx, sy, sz, rotY, bSeed, withRock] of mounds) {
    const gy = sampleY(mx, mz);
    const iceGeo = coloredGeometry(boulderGeometry(bSeed, 1.0, 0.72, 1), "ice", { weld: true });
    iceGeo.scale(sx, sy, sz);
    iceGeo.rotateY(rotY);
    iceGeo.translate(mx, gy - 0.18, mz);
    parts.push(iceGeo);

    if (withRock) {
      // Exposed maroon Martian regolith rock flank peeking out of the windward base of the snow mound
      const rockGeo = coloredGeometry(boulderGeometry(bSeed + 7, 1.0, 0.64, 1), "oxide", { weld: true });
      rockGeo.scale(sx * 0.56, sy * 0.62, sz * 0.48);
      rockGeo.rotateY(rotY + 0.55);
      rockGeo.translate(mx + Math.cos(rotY) * sx * 0.34, gy - 0.16, mz + Math.sin(rotY) * sz * 0.32 + 0.45);
      parts.push(rockGeo);
    }
  }

  // 2. Elongated low-poly wind-carved snow ridges (sastrugi drifts) casting crisp long shadows across the flats
  const ridges: readonly [number, number, number, number, number, number, number][] = [
    // [x, z, sx, sy, sz, rotY, boulderSeed]
    [-12.2, 11.8, 3.8, 0.78, 1.24, 0.36, 61],
    [12.4, 10.8, 4.0, 0.80, 1.26, 0.34, 67],
    [14.8, 1.0, 4.4, 0.88, 1.32, 0.32, 71],
    [-15.2, -1.5, 4.2, 0.82, 1.24, 0.38, 73],
    [1.6, -15.6, 5.2, 1.12, 1.52, 0.30, 79],
    [-6.0, -15.4, 4.4, 0.96, 1.38, 0.35, 83],
    [14.8, -12.6, 4.8, 1.02, 1.44, 0.33, 89],
    [-13.8, -12.2, 4.5, 0.96, 1.40, 0.36, 97],
    [7.8, 14.8, 3.2, 0.62, 1.08, 0.35, 101],
    [-8.8, 15.2, 3.4, 0.64, 1.10, 0.33, 103],
  ];

  for (const [rx, rz, sx, sy, sz, rotY, bSeed] of ridges) {
    const gy = sampleY(rx, rz);
    const drift = coloredGeometry(boulderGeometry(bSeed, 1.0, 0.52, 1), "ice", { weld: true });
    drift.scale(sx, sy, sz);
    drift.rotateY(rotY);
    drift.translate(rx, gy - 0.10, rz);
    parts.push(drift);
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach(p => p.dispose());
  const mesh = new Mesh(merged, materials.M_palette);
  mesh.name = "polar_ice_mounds_and_ridges";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Calibrate AMB-07 polar atmosphere per `MARTE.md` / C5 brief & `v3-t034.80.jpg`:
 * - Low front-quarter polar Sun (`y = 0.21`, ~12 deg elevation) casting long diagonal shadows across white ice
 *   and exposed maroon regolith while clearly illuminating light white/gray MV-01 trucks & expedition modules.
 * - Neutral white balance (`|R - B| < 8` on palette `ice`) with pale polar sky horizon.
 */
export function applyPolarAtmosphereCalibration(rendering: ReturnType<typeof createRendering>): void {
  const sun = rendering.scene.children.find(n => n instanceof DirectionalLight) as DirectionalLight | undefined;
  const hemi = rendering.scene.children.find(n => n instanceof HemisphereLight) as HemisphereLight | undefined;
  const iceColor = new Color(paletteHex("ice"));
  const skyHorizon = new Color(paletteHex("skyHorizon"));
  const skyZenith = new Color(paletteHex("skyZenith"));
  const sunHalo = new Color(paletteHex("sunHalo"));

  // Pale dusty-polar sky blending MARTE.md AMB-07 sky tokens with neutral icy pale horizon
  const zenithPal = skyZenith.clone().lerp(sunHalo, 0.58).lerp(iceColor, 0.28);
  const horizonPal = skyHorizon.clone().lerp(iceColor, 0.72);
  const haloPal = iceColor.clone();

  if (sun) {
    // Grazing low front-left polar Sun (~13.3 deg elevation): long ~4.2x shadows + bright front lighting on MV-01 & modules
    sun.color.set("#fffaf2");
    sun.intensity = 2.52;
    sun.position.set(-0.82, 0.23, 0.54).normalize().multiplyScalar(140);
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 52;
    sun.shadow.camera.bottom = -52;
    sun.shadow.camera.updateProjectionMatrix();
    terrainUniforms.sunDirection.value.copy(sun.position).normalize();
    materials.M_sky.uniforms.sunDirection.value.copy(sun.position).normalize();
  }
  if (hemi) {
    hemi.color.set("#f0f1f4");
    hemi.groundColor.set("#ba9fa3");
    hemi.intensity = 1.56;
  }
  const u = materials.M_sky.uniforms;
  u.zenith.value.copy(zenithPal);
  u.horizon.value.copy(horizonPal);
  u.sunHalo.value.copy(haloPal);
  u.haloSize.value = 0.14;

  rendering.scene.background = horizonPal.clone();
  rendering.scene.fog = new Fog(horizonPal, 620, 19000);
  rendering.renderer.toneMappingExposure = 0.83;
  rendering.bloom.intensity = 0.22;
}

export async function mountPolarOutpost(): Promise<void> {
  const shell = createShell(false);
  const query = new URLSearchParams(location.search);
  const rendering = createRendering(shell.viewport);
  getScreens();
  const { renderer, scene, camera, composer, stats } = rendering;
  if (query.get("clean") === "1") stats.dom.style.display = "none";

  camera.far = 60000;
  camera.near = 0.15;
  camera.updateProjectionMatrix();

  const registry = createProductionRegistry();
  const layout = parseColonyLayout(polarJson, registry);
  document.title = `${layout.name} | Mars Colony`;

  const sky = new SphereGeometry(48000, 48, 24);
  const skyMesh = new Mesh(sky, materials.M_sky);
  skyMesh.renderOrder = -10;
  skyMesh.material.depthWrite = false;
  scene.add(skyMesh);

  // Canonical polar biome (`biome.value = 1`): hard-edged neutral white water-ice over maroon Martian regolith!
  // Under grazing low polar Sun (terrainSun < 0.35 on flats), M_terrain samples `shade` on flat regolith:
  // use canonical `oxide` (`#734F4F`) so flat exposed regolith reads rich Martian maroon instead of crushing near black.
  const terrain = createTerrain({ biome: "polar", seed: layout.terrainSeed });
  const iceFormations = buildPolarIceFormations(layout.terrainSeed);
  terrainUniforms.biome.value = 1;
  terrainUniforms.useMask.value = 1;
  terrainUniforms.oxide.value.set(paletteHex("oxide"));
  terrainUniforms.shade.value.set(paletteHex("oxide"));
  scene.add(terrain, iceFormations);

  const preset = presets.find(p => p.id === layout.environment) ?? presets[6]; // AMB-07 North pole / C5
  applyEnvironment(rendering, preset);
  applyPolarAtmosphereCalibration(rendering);
  rendering.ao.configuration.halfRes = true;

  const zone = buildColonyZoneGroup(layout, registry);
  scene.add(zone);

  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const joystick = createJoystick(shell.joystick);
  const navigation = createNavigation(camera, renderer.domElement, joystick.state);

  const applyView = (view: ColonyViewSpec) => {
    navigation.setMode("orbit");
    camera.fov = view.fov;
    camera.position.set(view.position[0], zone.padHeight + view.position[1], view.position[2]);
    navigation.orbit.target.set(view.target[0], zone.padHeight + view.target[1], view.target[2]);
    camera.updateProjectionMatrix();
    navigation.orbit.update();
    camera.updateMatrixWorld();
    zone.updateLods(camera);
    renderer.shadowMap.needsUpdate = true;
    skyMesh.position.copy(camera.position);
    joystick.setVisible(false);
    shell.orbit.setAttribute("aria-pressed", "true");
    shell.walk.setAttribute("aria-pressed", "false");
    shell.status.textContent = "POLAR OUTPOST";
    shell.fade.style.opacity = "0";
  };

  const rawView = query.get("view") ?? "overview";
  const byId = layout.views.find(v => v.id === rawView);
  const numIdx = Number(rawView);
  const initialView =
    byId ?? (Number.isInteger(numIdx) && numIdx >= 1 ? layout.views[numIdx - 1] : undefined) ?? layout.views[0];
  applyView(initialView);

  const controls = document.getElementById("controls");
  if (controls) {
    const viewBar = document.createElement("div");
    viewBar.className = "modes";
    viewBar.style.flexWrap = "wrap";
    layout.views.forEach((view, idx) => {
      const btn = createButton({
        id: `polar-view-${idx + 1}`,
        label: view.label,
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
    scopeNote.textContent =
      "C5 North Polar Ice Expedition on polar biome (AMB-07 low Sun, pale sky): ice drill rig, melter/filters, water tanks, 2 expedition modules, MV-01, landing pad & NX-03 rover tracks (<= 50 draw calls).";
  }

  shell.reset.onclick = () => applyView(layout.views[0]);
  shell.orbit.onclick = () => applyView(layout.views[0]);
  shell.walk.onclick = () => {
    camera.position.set(0, zone.padHeight + 1.65, 10.5);
    navigation.setMode("walk");
    joystick.setVisible(true);
    shell.orbit.setAttribute("aria-pressed", "false");
    shell.walk.setAttribute("aria-pressed", "true");
    shell.status.textContent = "WALK";
    renderer.domElement.focus({ preventScroll: true });
  };

  const profile = deviceProfile(matchMedia("(pointer: coarse)").matches, innerWidth, innerHeight, devicePixelRatio);
  const applyRatio = (ratio: number) => {
    renderer.setPixelRatio(ratio);
    rendering.resize();
  };
  const governor = createResolutionGovernor(profile.maxPixelRatio, applyRatio);
  shell.balanced.checked = profile.mode === "balanced";
  applyRatio(profile.maxPixelRatio);
  shell.balanced.onchange = () => governor.reset();

  const usedMats = new Set<Material>([materials.M_terrain, materials.M_sky, materials.M_palette]);
  zone.traverse(node => {
    if (node instanceof Mesh) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      list.forEach(m => usedMats.add(m));
    }
  });

  const initialStats = inspectZoneRenderStats(zone);
  const metrics = {
    calls: 0,
    zoneCalls: initialStats.zoneCalls,
    instancedBatches: initialStats.instancedBatches,
    lodGroups: initialStats.lodGroups,
    triangles: 0,
    zoneTriangles: initialStats.zoneTriangles,
    detailedZoneTriangles: zone.detailedTriangles,
    terrainTriangles: countColonyTriangles(terrain) + countColonyTriangles(iceFormations),
    materials: usedMats.size,
    fps: 0,
    frames: 0,
    pixelRatio: renderer.getPixelRatio(),
    pieceCount: layout.placements.length,
    padHeight: zone.padHeight,
    visibility: document.visibilityState,
  };

  let elapsed = 0;
  let sampleFrames = 0;
  const stop = startLoop(shell.viewport, dt => {
    renderer.info.reset();
    stats.begin();
    navigation.update(dt);
    camera.updateMatrixWorld();
    if (zone.updateLods(camera)) {
      renderer.shadowMap.needsUpdate = true;
      const s = inspectZoneRenderStats(zone);
      metrics.zoneCalls = s.zoneCalls;
      metrics.zoneTriangles = s.zoneTriangles;
      metrics.instancedBatches = s.instancedBatches;
    }
    skyMesh.position.copy(camera.position);
    composer.render(dt);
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
      const s = inspectZoneRenderStats(zone);
      metrics.zoneCalls = s.zoneCalls;
      metrics.zoneTriangles = s.zoneTriangles;
      metrics.instancedBatches = s.instancedBatches;
      elapsed = 0;
      sampleFrames = 0;
      shell.metrics.textContent = [
        `zone calls ${metrics.zoneCalls} (scene ${metrics.calls})`,
        `instanced ${metrics.instancedBatches}`,
        `zone tris ${metrics.zoneTriangles.toLocaleString("en-US")}`,
        `fps ${metrics.fps}`,
      ].join(" | ");
    }
    if (shell.balanced.checked) governor.update(dt);
  });

  window.addEventListener(
    "pagehide",
    () => {
      stop();
      terrainUniforms.oxide.value.set(paletteHex("oxide"));
      terrainUniforms.shade.value.set(paletteHex("regolithShade"));
      navigation.dispose();
      joystick.dispose();
      sky.dispose();
      iceFormations.geometry.dispose();
      zone.dispose();
      rendering.dispose();
    },
    { once: true },
  );

  window.__polarOutpost = {
    metrics,
    setView: (idOrIndex: string | number) => {
      const v = typeof idOrIndex === "string"
        ? layout.views.find(x => x.id === idOrIndex)
        : layout.views[idOrIndex];
      if (v) applyView(v);
    },
    setCamera: (pos: [number, number, number], target: [number, number, number], fov = 44) => {
      navigation.setMode("orbit");
      camera.fov = fov;
      camera.position.set(pos[0], zone.padHeight + pos[1], pos[2]);
      navigation.orbit.target.set(target[0], zone.padHeight + target[1], target[2]);
      camera.updateProjectionMatrix();
      navigation.orbit.update();
      camera.updateMatrixWorld();
      zone.updateLods(camera);
      renderer.shadowMap.needsUpdate = true;
      skyMesh.position.copy(camera.position);
    },
  };
}

declare global {
  interface Window {
    __polarOutpost?: {
      metrics: {
        calls: number;
        zoneCalls: number;
        instancedBatches: number;
        lodGroups: number;
        triangles: number;
        zoneTriangles: number;
        detailedZoneTriangles: number;
        terrainTriangles: number;
        materials: number;
        fps: number;
        frames: number;
        pixelRatio: number;
        pieceCount: number;
        padHeight: number;
        visibility: DocumentVisibilityState;
      };
      setView: (idOrIndex: string | number) => void;
      setCamera: (pos: [number, number, number], target: [number, number, number], fov?: number) => void;
    };
  }
}
