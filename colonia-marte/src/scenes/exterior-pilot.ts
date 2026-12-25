import { DirectionalLight, HemisphereLight, MathUtils, Mesh, SphereGeometry, type Material } from "three";
import colonyJson from "../../data/layouts/colonies/exterior-pilot.json";
import demURL from "../../data/terrain/jezero-elevation.bin?url";
import { startLoop } from "../core/loop";
import { createRendering } from "../core/rendering";
import { createShell } from "../core/shell";
import { applyEnvironment } from "../environment/apply";
import { decodeJezeroDEM } from "../environment/dem";
import { createJezeroRockScatter, disposeRockScatter, type RockExclusionZone } from "../environment/rock-scatter";
import { createTerrain, terrainHeight } from "../environment/terrain";
import { createProductionRegistry } from "../kit/pieces";
import { parseColonyPaving, streetClearance } from "../kit/pieces/mars/colony-street";
import { plazaContains, plazaOutline } from "../kit/pieces/mars/colony-plaza";
import { LANDING_PAD_CLEARANCE } from "../kit/pieces/mars/landing-pad";
import { parseRoverTracks } from "../kit/pieces/mars/rover-tracks";
import { paletteHex } from "../materials/palette";
import { getScreens } from "../materials/screens";
import { materials, terrainUniforms } from "../materials/shared";
import { createJoystick } from "../navigation/joystick";
import { createResolutionGovernor, deviceProfile } from "../navigation/mobile-optimizer";
import { createNavigation } from "../navigation/mode-controller";
import { createButton } from "../ui";
import { buildColonyGroup, parseColonyLayout, type ColonyLayout, type ColonyViewSpec } from "./colony-layout";
import { buildColonyZoneGroup } from "./colony-zone-loader";
import { countColonyTriangles } from "./colony-batches";
import { composeColonyLayout } from "./colony-district";
import { selectColonyEnvironment } from "./colony-environment";
import { createFamilyArrival } from "./colony-arrival";
import { createOrbitalTransit } from "./colony-orbit";
import { createMarsExteriorDynamics } from "./mars-dynamics";
import { applyPolarAtmosphereCalibration, buildPolarIceFormations } from "./polar-outpost";

export { buildColonyGroup, parseColonyLayout };

export function buildColonyExclusions(layout: ColonyLayout): RockExclusionZone[] {
  const zones: RockExclusionZone[] = [
    { x: 0, z: 2, radius: 11.4 },
    { x: -3.6, z: -10.2, radius: 6.4 },
  ];
  for (const item of layout.placements) {
    if (item.id.startsWith("MT-")) continue;
    if (item.id === "NX-03") {
      const { path } = parseRoverTracks(item.params ?? {});
      const angle = MathUtils.degToRad(item.rot ?? 0);
      const c = Math.cos(angle), s = Math.sin(angle);
      const addTrackPoint = (lx: number, lz: number) =>
        zones.push({ x: item.at[0] + lx * c + lz * s, z: item.at[1] + lz * c - lx * s, radius: 4.4 });
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i];
        const [bx, bz] = path[i + 1];
        const segLen = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.ceil(segLen / 2.2));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          addTrackPoint(ax + (bx - ax) * t, az + (bz - az) * t);
        }
      }
      continue;
    }
    if (item.id === "MI-01") {
      const spec = parseColonyPaving(item.params ?? {});
      const angle = MathUtils.degToRad(item.rot ?? 0);
      const c = Math.cos(angle), s = Math.sin(angle);
      const addZone = (x: number, z: number, radius: number) =>
        zones.push({ x: item.at[0] + x * c + z * s, z: item.at[1] + z * c - x * s, radius });
      if (spec.layout === "plaza") {
        const [width, depth] = spec.size;
        const boundary = plazaOutline(spec);
        const cols = Math.ceil(width / 2.8), rows = Math.ceil(depth / 2.8);
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const x = width * ((i + 0.5) / cols - 0.5), z = depth * ((j + 0.5) / rows - 0.5);
          if (plazaContains(boundary, x, z)) addZone(x, z, 2.35);
        }
      } else for (const { center, radius } of streetClearance(spec)) {
        addZone(center.x, center.y, radius);
      }
      continue;
    }
    if (item.id === "MB-11") {
      for (const offset of [-3.4, 0, 3.4]) zones.push({ x: item.at[0] + offset, z: item.at[1], radius: 3.05 });
      continue;
    }
    const radius = item.id === "MI-07" ? LANDING_PAD_CLEARANCE
      : ["MB-04", "MB-05"].includes(item.id) ? 7.8
      : (["MB-10", "MB-09", "MB-08", "MB-07", "MB-02", "MI-03"].includes(item.id) ? 5.6 : 3.4);
    zones.push({ x: item.at[0], z: item.at[1], radius });
  }
  for (const view of layout.views) {
    zones.push({ x: view.position[0], z: view.position[2], radius: 3.4 });
  }
  zones.push({ x: -4.8, z: 15.2, radius: 4.4 });
  return zones;
}

/**
 * Keep canonical Martian sky dome (AMB-04 caramel horizon/zenith) while balancing direct/hemisphere
 * lighting so exterior hulls read crisp white and cool gray (zero sandy beige tint) and Jezero
 * ground retains its warm earthy garnet-oxide read.
 */
export function applyExteriorLightingCalibration(rendering: ReturnType<typeof createRendering>): void {
  const sun = rendering.scene.children.find(n => n instanceof DirectionalLight) as DirectionalLight | undefined;
  const hemi = rendering.scene.children.find(n => n instanceof HemisphereLight) as HemisphereLight | undefined;
  if (sun) {
    sun.color.set("#f2f4f8");
    sun.intensity = 2.68;
  }
  if (hemi) {
    hemi.color.set("#e2e8f0");
    hemi.groundColor.set("#725054");
    hemi.intensity = 1.62;
  }
  rendering.renderer.toneMappingExposure = 1.03;
  rendering.bloom.intensity = 0.22;
}

export async function mountExteriorPilot(input: unknown = colonyJson): Promise<void> {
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

  camera.far = 60000;
  camera.near = 0.1;
  camera.updateProjectionMatrix();

  const registry = createProductionRegistry();
  const layout = composeColonyLayout(parseColonyLayout(input, registry), registry);
  document.title = `${layout.name} | Mars Colony`;

  const dem = layout.biome === "jezero" ? await loadExteriorDEM() : undefined;

  const sky = new SphereGeometry(48000, 48, 24);
  const skyMesh = new Mesh(sky, materials.M_sky);
  skyMesh.renderOrder = -10;
  skyMesh.material.depthWrite = false;
  scene.add(skyMesh);

  const isPolar = layout.biome === "polar";
  const terrainOpts = { biome: layout.biome, seed: layout.terrainSeed, dem };
  const terrain = createTerrain(terrainOpts);
  const iceFormations = isPolar ? buildPolarIceFormations(layout.terrainSeed) : undefined;
  const rockScatter = layout.biome === "jezero" ? createJezeroRockScatter({
    seed: layout.terrainSeed,
    lod: 1,
    dem,
    exclusions: buildColonyExclusions(layout),
  }) : undefined;
  terrainUniforms.biome.value = isPolar ? 1 : 0;
  terrainUniforms.useMask.value = 1;
  terrainUniforms.oxide.value.set(paletteHex("oxide"));
  terrainUniforms.shade.value.set(paletteHex(isPolar ? "oxide" : "regolithShade"));
  scene.add(terrain);
  if (iceFormations) scene.add(iceFormations);
  if (rockScatter) scene.add(rockScatter);

  const preset = selectColonyEnvironment(layout, query);
  applyEnvironment(rendering, preset);
  if (isPolar) applyPolarAtmosphereCalibration(rendering);
  else if (preset.id === "AMB-04") applyExteriorLightingCalibration(rendering);
  // Depth-aware upsampling keeps contact shadows without running AO at the full viewport size.
  rendering.ao.configuration.halfRes = true;
  // The colony is static. Reuse converged AO until the camera or visible geometry changes.
  rendering.ao.configuration.accumulate = true;

  const polarZone = isPolar ? buildColonyZoneGroup(layout, registry) : undefined;
  const jezeroColony = isPolar ? undefined : buildColonyGroup(layout, registry, dem, preset.id);
  const colony = polarZone ?? jezeroColony!;
  const padOffset = polarZone?.padHeight ?? 0;
  scene.add(colony);
  const dynamics = createMarsExteriorDynamics(layout, registry, terrainOpts, preset.id);
  scene.add(dynamics.group);
  // The light and terrain are static; refresh the shadow map only when a building changes detail.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const joystick = createJoystick(shell.joystick);
  const navigation = createNavigation(camera, renderer.domElement, joystick.state);
  const batchChapter = ["c4", "c5", "final"].includes(layout.id);
  const landingPad = layout.id === "final" ? layout.placements.find(item => item.id === "MI-07") : undefined;
  const orbitalTransit = layout.id === "final" ? createOrbitalTransit(registry) : undefined;
  if (orbitalTransit) scene.add(orbitalTransit.ship);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let arrival: ReturnType<typeof createFamilyArrival> | undefined;
  let arrivalAltitude: number | null = null;

  const applyView = (view: ColonyViewSpec) => {
    navigation.setMode("orbit");
    camera.fov = view.fov;
    const py = view.eyeHeight !== undefined
      ? terrainHeight(view.position[0], view.position[2], terrainOpts) + view.eyeHeight
      : view.position[1] + padOffset;
    camera.position.set(view.position[0], py, view.position[2]);
    navigation.orbit.target.set(view.target[0], view.target[1] + padOffset, view.target[2]);
    camera.updateProjectionMatrix();
    navigation.orbit.update();
    const landing = view.id === "family-arrival";
    if (orbitalTransit) orbitalTransit.ship.visible = landing || view.id === "chapter-overview";
    if (landing && landingPad && !arrival) {
      arrival = createFamilyArrival(landingPad, terrainHeight(...landingPad.at, terrainOpts), registry);
      scene.add(arrival.ship, arrival.dust);
    }
    const altitude = arrival?.show(landing, reducedMotion.matches);
    arrivalAltitude = landing ? altitude ?? null : null;
    if (jezeroColony) {
      if (batchChapter || view.id === "main-entrance") jezeroColony.optimizeStaticRender(camera);
      else jezeroColony.restoreStaticRender();
    } else {
      camera.updateMatrixWorld();
      colony.updateLods(camera);
    }
    renderer.shadowMap.needsUpdate = true;
    rendering.ao.firstFrame();
    skyMesh.position.copy(camera.position);
    joystick.setVisible(false);
    shell.orbit.setAttribute("aria-pressed", "true");
    shell.walk.setAttribute("aria-pressed", "false");
    shell.status.textContent = isPolar ? "POLAR OUTPOST" : "EXTERIOR";
    shell.fade.style.opacity = "0";
  };

  const viewParam = Number(query.get("view") ?? "1");
  const initialIdx = Number.isInteger(viewParam) && viewParam >= 1 ? viewParam - 1 : 0;
  applyView(layout.views[initialIdx] ?? layout.views[0]);

  const controls = document.getElementById("controls");
  if (controls) {
    const viewBar = document.createElement("div");
    viewBar.className = "modes";
    viewBar.style.flexWrap = "wrap";
    layout.views.forEach((view, idx) => {
      const btn = createButton({
        id: `ext-view-${idx + 1}`,
        label: idx === 0 ? "Overview (v3)" : idx === 1 ? "Eye 1.5 m" : view.label,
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
    const biomeLabel = layout.biome === "polar" ? "North polar terrain" : "Jezero stylized stone (DV-07)";
    const notice = preset.id === "solar-alert" ? " Cyan particles symbolize the alert, not visible radiation." : "";
    scopeNote.textContent = `${biomeLabel} + ${preset.name} + ${layout.placements.length} assets.${notice}`;
  }

  shell.reset.onclick = () => applyView(layout.views[0]);
  shell.orbit.onclick = () => applyView(layout.views[0]);
  shell.walk.onclick = () => {
    if (jezeroColony && !batchChapter) jezeroColony.restoreStaticRender();
    arrival?.show(false, false);
    if (orbitalTransit) orbitalTransit.ship.visible = false;
    arrivalAltitude = null;
    renderer.shadowMap.needsUpdate = true;
    rendering.ao.firstFrame();
    if (isPolar) {
      camera.position.set(0, padOffset + 1.65, 10.5);
    } else {
      const y = terrainHeight(-5.2, 20.8, terrainOpts) + 1.5;
      camera.position.set(-5.2, y, 20.8);
    }
    navigation.setMode("walk");
    joystick.setVisible(true);
    shell.orbit.setAttribute("aria-pressed", "false");
    shell.walk.setAttribute("aria-pressed", "true");
    shell.status.textContent = "WALK";
    renderer.domElement.focus({ preventScroll: true });
  };

  const profile = deviceProfile(matchMedia("(pointer: coarse)").matches, innerWidth, innerHeight, devicePixelRatio);
  const applyRatio = (ratio: number) => rendering.applyPixelRatio(ratio);
  const governor = createResolutionGovernor(profile.maxPixelRatio, applyRatio);
  shell.balanced.checked = profile.mode === "balanced" && query.get("quality") !== "high";
  applyRatio(profile.maxPixelRatio);
  shell.balanced.onchange = () => governor.reset();

  const usedMats = new Set<Material>([materials.M_terrain, materials.M_sky, materials.M_palette]);
  colony.traverse(node => {
    if (node instanceof Mesh) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      list.forEach(m => usedMats.add(m));
    }
  });

  const metrics = {
    calls: 0,
    triangles: 0,
    colonyTriangles: colony.detailedTriangles,
    terrainTriangles: countColonyTriangles(terrain)
      + (iceFormations ? countColonyTriangles(iceFormations) : 0)
      + (rockScatter ? countColonyTriangles(rockScatter) : 0),
    materials: usedMats.size,
    fps: 0,
    frames: 0,
    pixelRatio: renderer.getPixelRatio(),
    pieceCount: layout.placements.length,
    environment: preset.id,
    get arrivalAltitude() { return arrivalAltitude; },
    visibility: document.visibilityState,
  };

  let elapsed = 0;
  let sampleFrames = 0;
  const stop = startLoop(shell.viewport, dt => {
    renderer.info.reset();
    stats.begin();
    navigation.update(dt);
    camera.updateMatrixWorld();
    if (colony.updateLods(camera)) {
      renderer.shadowMap.needsUpdate = true;
      rendering.ao.firstFrame();
    }
    const nextAltitude = arrival?.advance(dt);
    if (typeof nextAltitude === "number") {
      arrivalAltitude = nextAltitude;
      rendering.ao.firstFrame();
    }
    dynamics.update(dt, reducedMotion.matches);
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
      elapsed = 0;
      sampleFrames = 0;
      shell.metrics.textContent = [
        `draw calls ${metrics.calls}`,
        `triangles ${metrics.triangles.toLocaleString("en-US")}`,
        `colony ${metrics.colonyTriangles.toLocaleString("en-US")}`,
        `fps ${metrics.fps}`,
      ].join(" | ");
    }
    if (shell.balanced.checked) governor.update(dt);
  });

  window.addEventListener("pagehide", () => {
    stop();
    navigation.dispose();
    joystick.dispose();
    sky.dispose();
    if (iceFormations) iceFormations.geometry.dispose();
    if (rockScatter) disposeRockScatter(rockScatter);
    colony.dispose();
    dynamics.dispose();
    arrival?.dispose();
    orbitalTransit?.dispose();
    rendering.dispose();
  }, { once: true });

  window.__exterior = {
    metrics,
    dynamics: dynamics.state,
    setWeather: (presetId: string) => dynamics.setWeather(presetId),
    setView: (index: number) => {
      const v = layout.views[index];
      if (v) applyView(v);
    },
    setCamera: (pos: [number, number, number], target: [number, number, number], fov = 50) => {
      navigation.setMode("orbit");
      camera.fov = fov;
      camera.position.set(pos[0], pos[1], pos[2]);
      navigation.orbit.target.set(target[0], target[1], target[2]);
      camera.updateProjectionMatrix();
      navigation.orbit.update();
      skyMesh.position.copy(camera.position);
    },
  };
}

async function loadExteriorDEM() {
  const response = await fetch(demURL);
  if (!response.ok) throw new Error(`DEM load failed: ${response.status}`);
  return decodeJezeroDEM(await response.arrayBuffer());
}

declare global {
  interface Window {
    __exterior?: {
      metrics: {
        calls: number;
        triangles: number;
        colonyTriangles: number;
        terrainTriangles: number;
        materials: number;
        fps: number;
        frames: number;
        pixelRatio: number;
        pieceCount: number;
        environment: string;
        arrivalAltitude: number | null;
        visibility: DocumentVisibilityState;
      };
      dynamics: {
        time: number;
        windSpeed: number;
        anemometerOmega: number;
        presetId: string;
        beaconCount: number;
        rotorCount: number;
        cryoVentCount: number;
      };
      setWeather: (presetId: string) => void;
      setView: (index: number) => void;
      setCamera: (pos: [number, number, number], target: [number, number, number], fov?: number) => void;
    };
  }
}
