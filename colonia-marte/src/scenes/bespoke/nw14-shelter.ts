import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildColonyShelterBulkheads,
  buildColonyShelterLighting,
  NW14_DIMS,
} from "./nw14/hull-and-lighting";
import { createColonyShelterScreens } from "./nw14/screens";
import {
  buildEmergencyScrubberUnit,
  buildRearSealedHatch,
  buildShelterCrashBench,
} from "./nw17/shelter-stations";
import { buildWaterWallShieldRack } from "./nw17/water-shields";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildIssWrsFilterManifold, buildPressurizedTank, buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW14_DIMS;

export function applyBespokeColonyShelterCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#0c1118");
}

/**
 * Assemble modular Subnautica-grade `nw-14` Colony Radiation Storm Shelter (8 x 6 x 3.04 m).
 * Chapter 2 Jezero Colony storm bunker featuring East sealed blast airlock, twin H2O buffer columns,
 * pressurized water-wall radiation shielding, NASA SPE solar alert telemetry & portable CDRA scrubber.
 */
export function buildBespokeColonyStormShelter(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "COLONY STORM BUNKER",
    airlockSubtitle: "JEZERO SECTOR 02   SEALED 101.3 kPa",
    airlockAccent: "#f2ac3e",
  });
  const screens = createColonyShelterScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw14_shelter_raw";
  const colliderSources: Object3D[] = [];

  // 1. Armored Floor, Windowless Monolithic Bulkheads, Swept Vault Arches & Louvered Ceiling Dome
  const architecture = missionShell("nw14", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildColonyShelterBulkheads(mats));

  // 2. HERO 1 — East Chamfered Sealed Blast Airlock (stormAlert amber-locked beacons)
  const eastAirlock = buildAirlockAssembly(mats, { stormAlert: true });
  eastAirlock.staticGroup.position.set(W - 0.01, 0, 2.35);
  eastAirlock.staticGroup.rotation.y = -Math.PI / 2;
  rawStatic.add(eastAirlock.staticGroup);

  eastAirlock.animatedGroup.position.set(W - 0.01, 0, 2.35);
  eastAirlock.animatedGroup.rotation.y = -Math.PI / 2;

  // Flush South Rear Pressure Hatch behind Camera 1
  const rearHatch = buildRearSealedHatch(mats);
  rearHatch.position.set(3.00, 0, D - 0.02);
  rearHatch.rotation.y = Math.PI;
  rawStatic.add(rearHatch);

  // 3. HERO 2 — Twin Pressurized Water-Buffer Shield Columns, ISS WRS Filter Manifold & West Water-Wall
  for (const wx of [0.98, 1.92]) {
    const tank = buildPressurizedTank(mats, { radius: 0.30, height: 1.88, pipeDirZ: -0.34 });
    tank.position.set(wx, 0, 0.86);
    rawStatic.add(tank);
    colliderSources.push(tank);
  }

  const wrsManifold = buildIssWrsFilterManifold(mats);
  wrsManifold.position.set(2.68, 0, 0.02);
  rawStatic.add(wrsManifold);

  const westWaterWall = buildWaterWallShieldRack(mats, screens.waterShieldPlacard, 1.54);
  westWaterWall.position.set(0.02, 0, 2.35);
  westWaterWall.rotation.y = Math.PI / 2;
  rawStatic.add(westWaterWall);
  colliderSources.push(westWaterWall);

  // 4. HERO 3 — Angled Shelter Communications Workstation + Portable CDRA CO2 Scrubber Pod
  const commsDesk = buildSculptedWorkstation(mats, screens.shelterCommsScreen, {
    width: 1.44,
    withChair: true,
    chairOffsetZ: 0.68,
  });
  commsDesk.position.set(2.34, 0, 2.80);
  commsDesk.rotation.y = 1.15;
  rawStatic.add(commsDesk);
  colliderSources.push(commsDesk);

  const scrubber = buildEmergencyScrubberUnit(mats);
  scrubber.position.set(6.86, 0, 0.98);
  scrubber.rotation.y = -0.46;
  rawStatic.add(scrubber);
  colliderSources.push(scrubber);

  // 5. West Crash-Padded Storm Bench, Dosimeter Wall Board, Overhead Lockers & East CTB Provision Bay
  const westBench = buildShelterCrashBench(mats);
  westBench.position.set(0.02, 0, 4.65);
  westBench.rotation.y = Math.PI / 2;
  rawStatic.add(westBench);
  colliderSources.push(westBench);

  const dosimeterBoard = buildWallBoard(mats, 1.44, 0.80, screens.dosimeterWallBoard, false);
  dosimeterBoard.position.set(0.02, 1.58, 4.65);
  dosimeterBoard.rotation.y = Math.PI / 2;
  rawStatic.add(dosimeterBoard);

  const westLocker = buildOverheadLocker(mats, 1.36, 2);
  westLocker.position.set(0.02, 2.26, 4.65);
  westLocker.rotation.y = Math.PI / 2;
  rawStatic.add(westLocker);

  const eastCtb = buildCtbCargoRack(mats, 1.28);
  eastCtb.position.set(W - 0.28, 0, 4.78);
  eastCtb.rotation.y = -Math.PI / 2;
  rawStatic.add(eastCtb);
  colliderSources.push(eastCtb);

  // 6. North Wide NASA SPE Solar Storm Telemetry Board + Overhead Locker + Mobility Handrails
  const solarBoard = buildWallBoard(mats, 2.44, 1.16, screens.solarAlertBoard, false);
  solarBoard.position.set(4.42, 1.38, 0.02);
  rawStatic.add(solarBoard);

  const northLocker = buildOverheadLocker(mats, 1.84, 3);
  northLocker.position.set(4.42, 2.28, 0.02);
  rawStatic.add(northLocker);

  const northRail = buildWallHandrail(mats, 1.48, false);
  northRail.position.set(4.42, 0.56, 0.02);
  rawStatic.add(northRail);

  const safety = buildSafetyStation(mats);
  safety.position.set(1.30, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const southRail = buildWallHandrail(mats, 1.18, true);
  southRail.position.set(5.40, 1.10, D - 0.02);
  southRail.rotation.y = Math.PI;
  rawStatic.add(southRail);

  // 7. Extract Colliders BEFORE Static Batching
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw14_shelter_batched");

  const group = new Group();
  group.name = "bespoke_nw14_shelter";
  group.add(batchedStatic, eastAirlock.animatedGroup, buildColonyShelterLighting());

  const update = (dt: number) => {
    eastAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    eastAirlock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeColonyShelterCalibration,
    dispose,
  };
}
