import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildShelterBulkheads,
  buildShelterLighting,
  NW17_DIMS,
} from "./nw17/hull-and-lighting";
import { createShelterScreens } from "./nw17/screens";
import {
  buildEmergencyScrubberUnit,
  buildRearSealedHatch,
  buildShelterCrashBench,
} from "./nw17/shelter-stations";
import { buildCornerWaterColumn, buildWaterWallShieldRack } from "./nw17/water-shields";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW17_DIMS;

export function applyBespokeShelterCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#0c1118");
}

/**
 * Assemble modular Subnautica-grade `nw-17` Transit Ship Solar Storm Shelter (6 x 8 x 3.04 m).
 * Windowless NASA Orion radiation vault sharing identical sculpted pearl-white / dark-slate / hex-tread DNA
 * with `nw-15` and `nw-16`, anchored by pressurized sapphire H2O shield walls and storm telemetry.
 */
export function buildBespokeShipStormShelter(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "ORION STORM SHELTER",
    airlockSubtitle: "RADIATION LOCK   SEALED 101.3 kPa",
    airlockAccent: "#f2ac3e",
  });
  const screens = createShelterScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw17_shelter_raw";
  const colliderSources: Object3D[] = [];

  // 1. Armored Shelter Deck, Windowless Monolithic Bulkheads, Swept Arches & Vault Ceiling Dome
  const architecture = missionShell("nw17", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildShelterBulkheads(mats));

  // 2. North Chamfered Sealed Blast Airlock (stormAlert amber-locked beacons!)
  const northAirlock = buildAirlockAssembly(mats, { stormAlert: true });
  northAirlock.staticGroup.position.set(3.0, 0, 0.01);
  rawStatic.add(northAirlock.staticGroup);
  northAirlock.animatedGroup.position.set(3.0, 0, 0.01);

  // Flush South Rear Bulkhead Hatch matching chamfered airlock design (68 cm clear behind Camera 1)
  const rearHatch = buildRearSealedHatch(mats);
  rearHatch.position.set(3.0, 0, D - 0.02);
  rearHatch.rotation.y = Math.PI;
  rawStatic.add(rearHatch);

  // 3. HERO 1 & 2 — Pressurized NASA Orion H2O Water-Wall Radiation Shields & Corner Water Columns
  for (const [wx, wz] of [
    [0.78, 0.92],
    [5.22, 0.92],
  ] as const) {
    const col = buildCornerWaterColumn(mats);
    col.position.set(wx, 0, wz);
    rawStatic.add(col);
    colliderSources.push(col);
  }

  const waterWallW = buildWaterWallShieldRack(mats, screens.waterWallPlacard, 1.66);
  waterWallW.position.set(0.02, 0, 2.75);
  waterWallW.rotation.y = Math.PI / 2;
  rawStatic.add(waterWallW);
  colliderSources.push(waterWallW);

  const waterWallE = buildWaterWallShieldRack(mats, screens.waterWallPlacard, 1.66);
  waterWallE.position.set(W - 0.02, 0, 2.75);
  waterWallE.rotation.y = -Math.PI / 2;
  rawStatic.add(waterWallE);
  colliderSources.push(waterWallE);

  // 4. Dense Strapped NASA Orion Provision & CTB Shielding Bays (East & West Aft)
  const ctbEast = buildCtbCargoRack(mats, 1.44);
  ctbEast.position.set(W - 0.28, 0, 6.95);
  ctbEast.rotation.y = -Math.PI / 2;
  rawStatic.add(ctbEast);
  colliderSources.push(ctbEast);

  const ctbWest = buildCtbCargoRack(mats, 1.44);
  ctbWest.position.set(0.28, 0, 6.95);
  ctbWest.rotation.y = Math.PI / 2;
  rawStatic.add(ctbWest);
  colliderSources.push(ctbWest);

  // 5. Twin Sculpted Crash-Padded Storm Seating Benches & Portable CDRA CO2 Scrubber Pod
  const benchW = buildShelterCrashBench(mats);
  benchW.position.set(0.02, 0, 4.95);
  benchW.rotation.y = Math.PI / 2;
  rawStatic.add(benchW);
  colliderSources.push(benchW);

  const benchE = buildShelterCrashBench(mats);
  benchE.position.set(W - 0.02, 0, 4.95);
  benchE.rotation.y = -Math.PI / 2;
  rawStatic.add(benchE);
  colliderSources.push(benchE);

  const scrubber = buildEmergencyScrubberUnit(mats);
  scrubber.position.set(4.54, 0, 1.14);
  scrubber.rotation.y = -0.35;
  rawStatic.add(scrubber);
  colliderSources.push(scrubber);

  // 6. Anti-Glare NASA DONKI & Orion HERA Wall Displays + Overhead Stowage Lockers
  const stormBoard = buildWallBoard(mats, 1.54, 0.88, screens.solarStormBoard, false);
  stormBoard.position.set(0.02, 1.58, 4.95);
  stormBoard.rotation.y = Math.PI / 2;
  rawStatic.add(stormBoard);

  const dosimeterBoard = buildWallBoard(mats, 1.50, 0.86, screens.orionDosimeterBoard, false);
  dosimeterBoard.position.set(W - 0.02, 1.58, 4.95);
  dosimeterBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(dosimeterBoard);

  const lockerW = buildOverheadLocker(mats, 1.38, 2);
  lockerW.position.set(0.02, 2.26, 4.95);
  lockerW.rotation.y = Math.PI / 2;
  rawStatic.add(lockerW);

  const lockerE = buildOverheadLocker(mats, 1.38, 2);
  lockerE.position.set(W - 0.02, 2.26, 4.95);
  lockerE.rotation.y = -Math.PI / 2;
  rawStatic.add(lockerE);

  // 7. Recessed Safety Alcove & Zero-G Mobility Handrails
  const safety = buildSafetyStation(mats);
  safety.position.set(1.18, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const southRail = buildWallHandrail(mats, 0.96, false);
  southRail.position.set(4.82, 1.18, D - 0.02);
  southRail.rotation.y = Math.PI;
  rawStatic.add(southRail);

  // 8. Extract Colliders BEFORE Static Batching
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw17_shelter_batched");

  const group = new Group();
  group.name = "bespoke_nw17_shelter";
  group.add(batchedStatic, northAirlock.animatedGroup, buildShelterLighting());

  const update = (dt: number) => {
    northAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    northAirlock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeShelterCalibration,
    dispose,
  };
}
