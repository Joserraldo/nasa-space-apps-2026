import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import type { createProductionRegistry } from "../../kit/pieces";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { buildRoverGarageDoor } from "./nw03/garage-hardware";
import {
  buildHangarCargoForklift,
  buildHangarFuelTank,
  buildHangarGantryCrane,
  buildLandingPadBeacon,
  buildRaisedControlBooth,
} from "./nw04/hangar-hardware";
import {
  buildHangarBulkheads,
  buildHangarLighting,
  NW04_DIMS,
} from "./nw04/hull-and-lighting";
import { createHangarScreens } from "./nw04/screens";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW04_DIMS;

export function applyBespokeHangarCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-04` Double-Height Landing Hangar (16 x 16 x 5.60 m).
 * Features octagonal recessed landing pad with real MV-12 Family Lander, full-bay overhead
 * gantry crane, raised glazed control booth with emerald landing-light switch, forklift & fuel tanks.
 */
export function buildBespokeHangarRoom(
  registry?: ReturnType<typeof createProductionRegistry>,
): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "COLONY HANGAR ACCESS",
    airlockSubtitle: "LANDING BAY NW-04   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createHangarScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw04_hangar_raw";
  const colliderSources: Object3D[] = [];

  // 1. Octagonal Pad Floor, Double-Height Monolithic Bulkheads & Giant Louvered Ceiling
  const architecture = missionShell("nw04", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildHangarBulkheads(mats));

  // 2. South Twin Habitat Airlocks + East Service Flush Hatch
  const airlockSW = buildAirlockAssembly(mats);
  airlockSW.staticGroup.position.set(3.00, 0, D - 0.01);
  airlockSW.staticGroup.rotation.y = Math.PI;
  rawStatic.add(airlockSW.staticGroup);
  airlockSW.animatedGroup.position.set(3.00, 0, D - 0.01);
  airlockSW.animatedGroup.rotation.y = Math.PI;

  const airlockSE = buildAirlockAssembly(mats);
  airlockSE.staticGroup.position.set(13.00, 0, D - 0.01);
  airlockSE.staticGroup.rotation.y = Math.PI;
  rawStatic.add(airlockSE.staticGroup);
  airlockSE.animatedGroup.position.set(13.00, 0, D - 0.01);
  airlockSE.animatedGroup.rotation.y = Math.PI;

  const eastHatch = buildRearSealedHatch(mats);
  eastHatch.position.set(W - 0.02, 0, 12.20);
  eastHatch.rotation.y = -Math.PI / 2;
  rawStatic.add(eastHatch);

  // 3. Twin Monumental North Hangar Blast Doors (w = 4.45 m, h = 4.05 m)
  for (const dx of [5.45, 10.55]) {
    const blastDoor = buildRoverGarageDoor(mats, 4.45, 4.05, true);
    blastDoor.position.set(dx, 0, 0.02);
    rawStatic.add(blastDoor);
  }

  // 4. HERO 1 — Full-Bay Overhead Gantry Crane spanning across the MV-12 Lander
  const gantry = buildHangarGantryCrane(mats, W - 0.56);
  gantry.position.set(W / 2, 0, 5.65);
  rawStatic.add(gantry);

  // 5. HERO 2 — Raised Glazed Hangar Control Booth with Emerald Switch Console (View 2 Hero!)
  const controlBooth = buildRaisedControlBooth(
    mats,
    screens.boothMainScreen,
    screens.boothSwitchScreen,
  );
  controlBooth.position.set(12.75, 0, 8.85);
  controlBooth.rotation.y = -0.78;
  rawStatic.add(controlBooth);
  colliderSources.push(controlBooth);

  // 6. HERO 3 — Electric Hangar Cargo Forklift + Four Corner Landing-Pad Beacons
  const forklift = buildHangarCargoForklift(mats);
  forklift.position.set(4.75, 0, 10.85);
  forklift.rotation.y = 1.28;
  rawStatic.add(forklift);
  colliderSources.push(forklift);

  for (const [bx, bz] of [
    [4.25, 2.65],
    [11.15, 2.65],
    [4.25, 9.75],
    [11.15, 9.75],
  ] as const) {
    const beacon = buildLandingPadBeacon(mats);
    beacon.position.set(bx, 0, bz);
    rawStatic.add(beacon);
  }

  // 7. HERO 4 — West Cryogenic Methalox Fuel Tanks & High Landing-Pad Telemetry Display
  for (const fz of [2.80, 8.15]) {
    const tank = buildHangarFuelTank(mats);
    tank.position.set(1.15, 0, fz);
    rawStatic.add(tank);
    colliderSources.push(tank);
  }

  const westMapWall = buildWallBoard(mats, 3.20, 1.56, screens.landingPadWall, true);
  westMapWall.position.set(0.04, 2.48, 5.45);
  westMapWall.rotation.y = Math.PI / 2;
  rawStatic.add(westMapWall);

  // 8. Operations Boards, Safety Alcove, Cargo Racks & Mobility Rails
  const planBoard = buildWallBoard(mats, 1.72, 0.96, screens.hangarPlanBoard, false);
  planBoard.position.set(14.35, 1.56, 0.04);
  rawStatic.add(planBoard);

  const guideBoard = buildWallBoard(mats, 1.72, 0.96, screens.hangarGuideBoard, false);
  guideBoard.position.set(1.65, 1.56, 0.04);
  rawStatic.add(guideBoard);

  const safety = buildSafetyStation(mats);
  safety.position.set(W - 0.04, 1.48, 4.45);
  safety.rotation.y = -Math.PI / 2;
  rawStatic.add(safety);

  for (const [cx, cz, ry] of [
    [1.15, 11.85, Math.PI / 2],
    [14.75, 2.25, -Math.PI / 2],
  ] as const) {
    const ctb = buildCtbCargoRack(mats, 1.42);
    ctb.position.set(cx, 0, cz);
    ctb.rotation.y = ry;
    rawStatic.add(ctb);
    colliderSources.push(ctb);
  }

  for (const [hx, hy, hz, ry] of [
    [6.60, 1.06, D - 0.04, Math.PI],
    [9.40, 1.06, D - 0.04, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.56, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw04_hangar_batched");

  // 9. Mount real Production Registry `MV-12` Family Lander on the central octagonal pad
  // Do NOT dispose registry-cached lander geometries on room teardown!
  const landerHolder = new Group();
  landerHolder.name = "nw04_registry_lander";
  if (registry) {
    try {
      const mv12 = registry.build("MV-12", { detail: "near" });
      mv12.position.set(7.45, 0, 5.95);
      mv12.rotation.y = (22 * Math.PI) / 180;
      landerHolder.add(mv12);
    } catch {
      // Optional registry spacecraft
    }
  }

  const group = new Group();
  group.name = "bespoke_nw04_hangar";
  group.add(
    batchedStatic,
    airlockSW.animatedGroup,
    airlockSE.animatedGroup,
    landerHolder,
    buildHangarLighting(),
  );

  const update = (dt: number) => {
    airlockSW.update(dt);
    airlockSE.update(dt);
  };

  const dispose = () => {
    batchedStatic.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    airlockSW.animatedGroup.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    airlockSE.animatedGroup.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    airlockSW.dispose();
    airlockSE.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeHangarCalibration,
    dispose,
  };
}
