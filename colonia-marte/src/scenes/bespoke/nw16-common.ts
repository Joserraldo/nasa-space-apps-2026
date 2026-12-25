import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import type { createProductionRegistry } from "../../kit/pieces";
import { buildAirlockAssembly } from "../bridge/airlock";
import { buildBridgeSpaceEnvironment } from "../bridge/space";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { buildBriefingTableAndChairs } from "./nw16/briefing-table";
import { buildHydroponicPlanter, buildWestGalleyAndVeggie } from "./nw16/galley-veggie";
import {
  buildCommonBulkheads,
  buildCommonLighting,
  NW16_DIMS,
} from "./nw16/hull-and-lighting";
import { buildEastCrewSleepBerths, buildIrisChargingDock } from "./nw16/iris-and-berths";
import { createCommonRoomScreens } from "./nw16/screens";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW16_DIMS;

export function applyBespokeCommonCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#03060d");
}

/**
 * Assemble modular Subnautica-grade `nw-16` Transit Ship Common Room (10 x 12 x 3.04 m).
 * Shares identical pearl-white / dark-slate / hex-tread / ceiling-dome architectural DNA with `nw-15`.
 */
export function buildBespokeShipCommonRoom(
  registry?: ReturnType<typeof createProductionRegistry>,
): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "AFT SHELTER AIRLOCK",
    airlockSubtitle: "DECK 01   STORM SHELTER ACCESS   101.3 kPa",
    airlockAccent: "#6ed4f7",
  });
  const screens = createCommonRoomScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw16_common_raw";
  const colliderSources: Object3D[] = [];

  // 1. Hull Floor, Monolithic Bulkheads with Mars Viewports, Wall Arches & Tiered Ceiling Dome
  const architecture = missionShell("nw16", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildCommonBulkheads(mats));

  // 2. South Chamfered Pressurized Airlock leading to `nw-17` Storm Shelter
  const airlock = buildAirlockAssembly(mats);
  airlock.staticGroup.position.set(5.00, 0, D - 0.01);
  airlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(airlock.staticGroup);

  airlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  airlock.animatedGroup.rotation.y = Math.PI;

  // 3. Hero Crew Habitation Stations
  const briefingTable = buildBriefingTableAndChairs(mats, screens.tableBlueprint);
  rawStatic.add(briefingTable);
  colliderSources.push(briefingTable);

  const westGalley = buildWestGalleyAndVeggie(mats);
  rawStatic.add(westGalley);
  colliderSources.push(westGalley);

  const irisDock = buildIrisChargingDock(mats, screens.irisDockScreen);
  rawStatic.add(irisDock);
  colliderSources.push(irisDock);

  const sleepBerths = buildEastCrewSleepBerths(mats, screens.berthLabelMat, W);
  rawStatic.add(sleepBerths);
  colliderSources.push(sleepBerths);

  // 4. Sculpted Botanical Planters, Molded CTB Cargo Bay & Recessed Safety Alcove
  for (const [px, pz] of [
    [1.15, 1.35],
    [1.10, 10.65],
  ] as const) {
    const planter = buildHydroponicPlanter(mats);
    planter.position.set(px, 0, pz);
    rawStatic.add(planter);
    colliderSources.push(planter);
  }

  const ctbRack = buildCtbCargoRack(mats, 1.36);
  ctbRack.position.set(W - 0.30, 0, 10.75);
  ctbRack.rotation.y = -Math.PI / 2;
  rawStatic.add(ctbRack);
  colliderSources.push(ctbRack);

  const safety = buildSafetyStation(mats);
  safety.position.set(2.55, 1.34, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  // 5. Rounded Wall Displays, Overhead Cabin Lockers, Acoustic Panels & Zero-G Handrails
  const northBoard = buildWallBoard(mats, 3.36, 1.42, screens.northPlanBoard, true);
  northBoard.position.set(4.55, 1.44, 0.02);
  rawStatic.add(northBoard);

  const eastBoard = buildWallBoard(mats, 1.78, 1.04, screens.eastWhiteboard, true);
  eastBoard.position.set(W - 0.02, 1.48, 4.15);
  eastBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastBoard);

  const eastAcoustic = buildSculptedAcousticPanel(mats, 1.56, 0.62);
  eastAcoustic.position.set(W - 0.02, 0.56, 4.15);
  eastAcoustic.rotation.y = -Math.PI / 2;
  rawStatic.add(eastAcoustic);

  const southLockerL = buildOverheadLocker(mats, 1.36, 2);
  southLockerL.position.set(2.55, 2.08, D - 0.02);
  southLockerL.rotation.y = Math.PI;
  rawStatic.add(southLockerL);

  const southLockerR = buildOverheadLocker(mats, 1.36, 2);
  southLockerR.position.set(7.45, 2.08, D - 0.02);
  southLockerR.rotation.y = Math.PI;
  rawStatic.add(southLockerR);

  const southAcousticR = buildSculptedAcousticPanel(mats, 1.36, 0.68);
  southAcousticR.position.set(7.45, 1.34, D - 0.02);
  southAcousticR.rotation.y = Math.PI;
  rawStatic.add(southAcousticR);

  for (const [hx, hy, hz, ry] of [
    [1.60, 1.12, 0.02, 0],
    [W - 0.02, 1.12, 1.20, -Math.PI / 2],
    [7.45, 0.78, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.08, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  // 6. Extract Colliders BEFORE Static Draw-Call Batching
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw16_common_batched");

  // 7. Outer Space & 3D Rotating Mars framed cleanly across the West Panoramic Viewports
  const space = buildBridgeSpaceEnvironment({
    center: [5.0, 1.5, 6.0],
    marsPosition: [-22.0, 2.2, -13.5],
    marsRadius: 9.2,
    sunDir: [0.74, 0.34, 0.58],
  });

  // 8. Real CH-09 Iris Companion cleanly mounted on her inductive charging pad
  const irisHolder = new Group();
  if (registry) {
    try {
      const irisMesh = registry.build("CH-09", { expression: "happy" });
      irisMesh.position.set(7.96, 0.142, 2.62);
      irisMesh.rotation.y = -0.68;
      irisHolder.add(irisMesh);
    } catch {
      // Optional registry mesh
    }
  }

  const group = new Group();
  group.name = "bespoke_nw16_common";
  group.add(space.group, batchedStatic, airlock.animatedGroup, irisHolder, buildCommonLighting());

  const update = (dt: number) => {
    space.update(dt);
    airlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    space.dispose();
    airlock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeCommonCalibration,
    dispose,
  };
}
