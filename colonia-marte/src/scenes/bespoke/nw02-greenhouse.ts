import { missionShell } from "./mission-shell";
import { CylinderGeometry, Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, makeMesh, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildGreenhouseBulkheads,
  buildGreenhouseLighting,
  NW02_DIMS,
} from "./nw02/hull-and-lighting";
import {
  buildGreenhouseCounterProps,
  buildHydroponicGrowTower,
  buildRaisedBotanicalIsland,
  createBotanicalPalette,
  type CropSpecies,
} from "./nw02/racks";
import { createGreenhouseScreens } from "./nw02/screens";
import { buildEastBriefingCounter } from "./nw12/stations";
import { buildHydroponicPlanter } from "./nw16/galley-veggie";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildPressurizedTank, buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW02_DIMS;

export interface GreenhouseBuildOptions {
  /** Omit static foliage in the two Chapter 3 interactive lettuce slots (`[3.55, 0.95, 4.75]` & `[5.85, 0.95, 4.75]`). */
  skipMissionTrays?: boolean;
}

export function applyBespokeGreenhouseCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151210");
}

/**
 * Assemble modular Subnautica-grade `nw-02` Indoor Hydroponic Greenhouse (12 x 8 x 3.04 m).
 * Preserves exact 4-tower coordinates and shelf heights (`0.31, 0.95, 1.59`) for Chapter 3 walking
 * and dynamic `mostrarCultivo` lettuce trays while delivering 0 ms AO & 65+ FPS.
 */
export function buildBespokeGreenhouse(options?: GreenhouseBuildOptions): BespokeRoomResult {
  const skipMission = Boolean(options?.skipMissionTrays);
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "HYDROPONIC GREENHOUSE",
    airlockSubtitle: "BIODOME 02   RH 68%   101.3 kPa",
    airlockAccent: "#5ce6a0",
  });
  const screens = createGreenhouseScreens();
  const flora = createBotanicalPalette();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw02_greenhouse_raw";
  const colliderSources: Object3D[] = [];

  // 1. Drainage Floor, Monolithic Bulkheads with Twin Jezero Mars Windows & Twin Louvered Skylight Domes
  const architecture = missionShell("nw02", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildGreenhouseBulkheads(mats, screens.marsVistaMat));

  // 2. South Chamfered Greenhouse Airlock + North-East Flush Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const neHatch = buildRearSealedHatch(mats);
  neHatch.position.set(10.95, 0, 0.02);
  rawStatic.add(neHatch);

  // 3. HERO 1 — Four 3-Tier Vertical Multi-Species Hydroponic Grow Towers (exact JSON coordinates!)
  const towerSpecs: Array<[number, number, [CropSpecies, CropSpecies, CropSpecies, CropSpecies, CropSpecies, CropSpecies], boolean]> = [
    [3.25, 2.55, ["lettuce", "kale", "tomato", "zinnia", "wheat", "pepper"], false],
    [5.55, 2.55, ["kale", "lettuce", "pepper", "zinnia", "tomato", "wheat"], false],
    [3.25, 4.75, ["kale", "tomato", "kale", "lettuce", "zinnia", "wheat"], skipMission],
    [5.55, 4.75, ["pepper", "kale", "lettuce", "lettuce", "zinnia", "tomato"], skipMission],
  ];
  for (const [tx, tz, crops, skipRightMid] of towerSpecs) {
    const tower = buildHydroponicGrowTower(mats, flora, crops, skipRightMid);
    tower.position.set(tx, 0, tz);
    rawStatic.add(tower);
    colliderSources.push(tower);
  }

  // 4. HERO 2 — Three North Pressurized Nutrient & Recycled Water Tanks + Overhead Manifold Pipe
  for (const wx of [2.95, 4.95, 6.95]) {
    const tank = buildPressurizedTank(mats, { radius: 0.32, height: 1.90, pipeDirZ: -0.34 });
    tank.position.set(wx, 0, 0.82);
    rawStatic.add(tank);
    colliderSources.push(tank);
  }
  const manifoldHeader = makeMesh(
    new CylinderGeometry(0.036, 0.036, 4.30, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  manifoldHeader.position.set(4.95, 2.56, 0.66);
  rawStatic.add(manifoldHeader);

  // 5. HERO 3 — Sculpted Raised Edible Botanical Planter Islands & Octagonal Planter
  const islandSE = buildRaisedBotanicalIsland(mats, flora, 1.54, 0.86);
  islandSE.position.set(8.45, 0, 5.15);
  islandSE.rotation.y = -0.26;
  rawStatic.add(islandSE);
  colliderSources.push(islandSE);

  const islandW = buildRaisedBotanicalIsland(mats, flora, 1.38, 0.68);
  islandW.position.set(0.92, 0, 4.00);
  islandW.rotation.y = Math.PI / 2;
  rawStatic.add(islandW);
  colliderSources.push(islandW);

  const cornerPlanter = buildHydroponicPlanter(mats);
  cornerPlanter.position.set(10.95, 0, 6.45);
  rawStatic.add(cornerPlanter);
  colliderSources.push(cornerPlanter);

  // 6. East Botany Analysis Workstation, Prep Counter & Telemetry Wall Boards
  const labDesk = buildSculptedWorkstation(mats, screens.botanyLabScreen, {
    width: 1.44,
    withChair: true,
    chairOffsetZ: 0.68,
  });
  labDesk.position.set(9.10, 0, 2.05);
  rawStatic.add(labDesk);
  colliderSources.push(labDesk);

  const eastCounter = buildEastBriefingCounter(mats);
  eastCounter.position.set(W - 0.02, 0, 2.65);
  rawStatic.add(eastCounter);
  colliderSources.push(eastCounter);

  const counterProps = buildGreenhouseCounterProps(mats, flora);
  counterProps.position.set(W - 0.38, 0.878, 2.65);
  rawStatic.add(counterProps);

  const cropGuide = buildWallBoard(mats, 1.62, 0.94, screens.cropGuideBoard, false);
  cropGuide.position.set(1.26, 1.44, 0.02);
  rawStatic.add(cropGuide);

  const lockerNW = buildOverheadLocker(mats, 1.46, 2);
  lockerNW.position.set(1.26, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const northAcoustic = buildSculptedAcousticPanel(mats, 1.56, 0.72);
  northAcoustic.position.set(8.95, 1.42, 0.02);
  rawStatic.add(northAcoustic);

  const bioBoard = buildWallBoard(mats, 1.72, 1.00, screens.greenhouseTelemetryBoard, true);
  bioBoard.position.set(W - 0.02, 1.48, 4.90);
  bioBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(bioBoard);

  // 7. South Recessed Safety Alcove, Seed CTB Stowage Bay & Zero-G Mobility Handrails
  const safety = buildSafetyStation(mats);
  safety.position.set(2.35, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const seedCtb = buildCtbCargoRack(mats, 1.32);
  seedCtb.position.set(9.55, 0, D - 0.28);
  seedCtb.rotation.y = Math.PI;
  rawStatic.add(seedCtb);
  colliderSources.push(seedCtb);

  for (const [hx, hy, hz, ry] of [
    [0.02, 0.72, 2.75, Math.PI / 2],
    [0.02, 0.72, 5.25, Math.PI / 2],
    [7.20, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.20, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  // 8. Extract Colliders BEFORE Static Batching (used by Chapter 3 `prepararPaseo`!)
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw02_greenhouse_batched");

  const group = new Group();
  group.name = "bespoke_nw02_greenhouse";
  group.add(batchedStatic, southAirlock.animatedGroup, buildGreenhouseLighting());

  const update = (dt: number) => {
    southAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    southAirlock.dispose();
    flora.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeGreenhouseCalibration,
    dispose,
  };
}
