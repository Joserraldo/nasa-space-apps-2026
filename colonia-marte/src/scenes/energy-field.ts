import { Mesh, SphereGeometry, type Material } from "three";
import energyJson from "../../data/layouts/colonies/energy-field.json";
import demURL from "../../data/terrain/jezero-elevation.bin?url";
import { startLoop } from "../core/loop";
import { createRendering } from "../core/rendering";
import { createShell } from "../core/shell";
import { applyEnvironment } from "../environment/apply";
import { decodeJezeroDEM } from "../environment/dem";
import { presets } from "../environment/presets";
import { createJezeroRockScatter, disposeRockScatter } from "../environment/rock-scatter";
import { createTerrain } from "../environment/terrain";
import { createProductionRegistry } from "../kit/pieces";
import { paletteHex } from "../materials/palette";
import { getScreens } from "../materials/screens";
import { materials, terrainUniforms } from "../materials/shared";
import { createJoystick } from "../navigation/joystick";
import { createResolutionGovernor, deviceProfile } from "../navigation/mobile-optimizer";
import { createNavigation } from "../navigation/mode-controller";
import { createButton } from "../ui";
import { countColonyTriangles } from "./colony-batches";
import { parseColonyLayout, type ColonyLayout, type ColonyViewSpec } from "./colony-layout";
import {
  buildColonyZoneGroup,
  buildZoneRockExclusions,
  inspectZoneRenderStats,
  type ColonyZoneGroup,
} from "./colony-zone-loader";
import { applyExteriorLightingCalibration } from "./exterior-pilot";

export type EnergyGridMode = "nominal" | "storm";

function buildModeAdjustedLayout(base: ColonyLayout, mode: EnergyGridMode): ColonyLayout {
  if (mode === "nominal") return base;
  return {
    ...base,
    placements: base.placements.map(item => {
      if (item.id === "NX-06") {
        return { ...item, params: { ...(item.params ?? {}), state: "dusty" } };
      }
      if (item.id === "NX-08") {
        const current = String(item.params?.charge ?? "high");
        const rationed = current === "full" ? "low" : "critical";
        return { ...item, params: { ...(item.params ?? {}), charge: rationed } };
      }
      return item;
    }),
  };
}

export async function mountEnergyField(): Promise<void> {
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
  const baseLayout = parseColonyLayout(energyJson, registry);
  document.title = `${baseLayout.name} | Mars Colony`;

  const response = await fetch(demURL);
  if (!response.ok) throw new Error(`DEM load failed: ${response.status}`);
  const dem = decodeJezeroDEM(await response.arrayBuffer());

  const sky = new SphereGeometry(48000, 48, 24);
  const skyMesh = new Mesh(sky, materials.M_sky);
  skyMesh.renderOrder = -10;
  skyMesh.material.depthWrite = false;
  scene.add(skyMesh);

  const terrain = createTerrain({ biome: baseLayout.biome, seed: baseLayout.terrainSeed, dem });
  const rockScatter = createJezeroRockScatter({
    seed: baseLayout.terrainSeed,
    lod: 0,
    dem,
    exclusions: buildZoneRockExclusions(baseLayout, 3.6),
  });
  terrainUniforms.biome.value = 0;
  terrainUniforms.useMask.value = 1;
  terrainUniforms.oxide.value.set(paletteHex("oxide"));
  terrainUniforms.shade.value.set(paletteHex("regolithShade"));
  scene.add(terrain, rockScatter);

  const preset = presets.find(p => p.id === baseLayout.environment) ?? presets[3];
  applyEnvironment(rendering, preset);
  applyExteriorLightingCalibration(rendering);
  rendering.ao.configuration.halfRes = true;

  let activeMode: EnergyGridMode = query.get("mode") === "storm" ? "storm" : "nominal";
  let zone: ColonyZoneGroup = buildColonyZoneGroup(buildModeAdjustedLayout(baseLayout, activeMode), registry, dem);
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
    shell.status.textContent = activeMode === "storm" ? "ENERGY (STORM RATIONING)" : "ENERGY FIELD";
    shell.fade.style.opacity = "0";
  };

  const setGridMode = (mode: EnergyGridMode) => {
    if (mode === activeMode) return;
    activeMode = mode;
    scene.remove(zone);
    zone.dispose();
    zone = buildColonyZoneGroup(buildModeAdjustedLayout(baseLayout, activeMode), registry, dem);
    scene.add(zone);
    camera.updateMatrixWorld();
    zone.updateLods(camera);
    renderer.shadowMap.needsUpdate = true;
    shell.status.textContent = activeMode === "storm" ? "ENERGY (STORM RATIONING)" : "ENERGY FIELD";
  };

  const rawView = query.get("view") ?? "overview";
  const byId = baseLayout.views.find(v => v.id === rawView);
  const numIdx = Number(rawView);
  const initialView =
    byId ?? (Number.isInteger(numIdx) && numIdx >= 1 ? baseLayout.views[numIdx - 1] : undefined) ?? baseLayout.views[0];
  applyView(initialView);

  const controls = document.getElementById("controls");
  if (controls) {
    const viewBar = document.createElement("div");
    viewBar.className = "modes";
    viewBar.style.flexWrap = "wrap";
    baseLayout.views.forEach((view, idx) => {
      const btn = createButton({
        id: `energy-view-${idx + 1}`,
        label: view.label,
        style: "Single Stroke",
        size: "Medium",
      });
      btn.onclick = () => applyView(view);
      viewBar.append(btn);
    });
    const modeNominalBtn = createButton({
      id: "energy-mode-nominal",
      label: "Nominal Grid",
      style: "Single Stroke",
      size: "Medium",
    });
    modeNominalBtn.onclick = () => setGridMode("nominal");
    const modeStormBtn = createButton({
      id: "energy-mode-storm",
      label: "Storm Rationing",
      style: "Single Stroke",
      size: "Medium",
    });
    modeStormBtn.onclick = () => setGridMode("storm");
    viewBar.append(modeNominalBtn, modeStormBtn);
    controls.prepend(viewBar);
  }

  const sideHeading = document.querySelector("aside h2");
  if (sideHeading) sideHeading.textContent = baseLayout.name;
  const scopeNote = document.querySelector(".scope-note");
  if (scopeNote) {
    scopeNote.textContent =
      "C4 Energy Zone: tilted solar farm (clean/dusty), 4 partly-buried NASA Kilopower fission reactors, battery bank with cyan charge meters, and colony power lines (<= 50 draw calls).";
  }

  shell.reset.onclick = () => applyView(baseLayout.views[0]);
  shell.orbit.onclick = () => applyView(baseLayout.views[0]);
  shell.walk.onclick = () => {
    camera.position.set(8.5, zone.padHeight + 1.65, 6.0);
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
    terrainTriangles: countColonyTriangles(terrain) + countColonyTriangles(rockScatter),
    materials: usedMats.size,
    fps: 0,
    frames: 0,
    pixelRatio: renderer.getPixelRatio(),
    pieceCount: baseLayout.placements.length,
    padHeight: zone.padHeight,
    mode: activeMode,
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
    metrics.mode = activeMode;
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
      navigation.dispose();
      joystick.dispose();
      sky.dispose();
      disposeRockScatter(rockScatter);
      zone.dispose();
      rendering.dispose();
    },
    { once: true },
  );

  window.__energyField = {
    metrics,
    setView: (idOrIndex: string | number) => {
      const v = typeof idOrIndex === "string"
        ? baseLayout.views.find(x => x.id === idOrIndex)
        : baseLayout.views[idOrIndex];
      if (v) applyView(v);
    },
    setMode: setGridMode,
    setCamera: (pos: [number, number, number], target: [number, number, number], fov = 42) => {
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
    __energyField?: {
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
        mode: EnergyGridMode;
        visibility: DocumentVisibilityState;
      };
      setView: (idOrIndex: string | number) => void;
      setMode: (mode: EnergyGridMode) => void;
      setCamera: (pos: [number, number, number], target: [number, number, number], fov?: number) => void;
    };
  }
}
