import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import type { createProductionRegistry } from "../../kit/pieces";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildGarageToolStation,
  buildHydraulicRoverLift,
  buildRoverChargingPylon,
  buildRoverGarageDoor,
} from "./nw03/garage-hardware";
import {
  buildGarageBulkheads,
  buildGarageLighting,
  NW03_DIMS,
} from "./nw03/hull-and-lighting";
import { createGarageScreens } from "./nw03/screens";
import { buildPressureControlKiosk } from "./nw05/decon-hardware";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW03_DIMS;

export function applyBespokeGarageCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-03` Vehicle Garage (14 x 12 x 3.04 m).
 * Features twin pressurized roll-up rover doors, central Wall Charge Meter display, 4-post
 * hydraulic rover service lift, mounted MV-01 & MV-03 Mars rovers, charging pylons & tool bay.
 */
export function buildBespokeGarageRoom(
  registry?: ReturnType<typeof createProductionRegistry>,
): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "GARAGE ACCESS AIRLOCK",
    airlockSubtitle: "VEHICLE BAY NW-03   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createGarageScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw03_garage_raw";
  const colliderSources: Object3D[] = [];

  // 1. Fleet Deck, Monolithic Bulkheads & Twin-Dome Coffer Ceiling
  const architecture = missionShell("nw03", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildGarageBulkheads(mats));

  // 2. East Habitat Airlock + South Corridor Flush Hatch
  const eastAirlock = buildAirlockAssembly(mats);
  eastAirlock.staticGroup.position.set(W - 0.01, 0, 2.85);
  eastAirlock.staticGroup.rotation.y = -Math.PI / 2;
  rawStatic.add(eastAirlock.staticGroup);
  eastAirlock.animatedGroup.position.set(W - 0.01, 0, 2.85);
  eastAirlock.animatedGroup.rotation.y = -Math.PI / 2;

  const southHatch = buildRearSealedHatch(mats);
  southHatch.position.set(7.00, 0, D - 0.02);
  southHatch.rotation.y = Math.PI;
  rawStatic.add(southHatch);

  // 3. HERO 1 — Twin Monumental North Pressurized Rover Roll-Up Doors
  const leftDoor = buildRoverGarageDoor(mats, 3.70, 2.48, false);
  leftDoor.position.set(3.90, 0, 0.02);
  rawStatic.add(leftDoor);

  const rightDoor = buildRoverGarageDoor(mats, 3.70, 2.48, true);
  rightDoor.position.set(10.10, 0, 0.02);
  rawStatic.add(rightDoor);

  // 4. HERO 2 — Center North Wall Charge Meter Display & Interlock Kiosk (View 2 Hero!)
  const chargeWall = buildWallBoard(mats, 1.88, 0.96, screens.chargeMeterWall, true);
  chargeWall.position.set(7.00, 1.56, 0.02);
  rawStatic.add(chargeWall);

  const chargeKiosk = buildPressureControlKiosk(mats, screens.diagScreen);
  chargeKiosk.position.set(7.00, 0, 0.48);
  rawStatic.add(chargeKiosk);
  colliderSources.push(chargeKiosk);

  // 5. HERO 3 — 4-Post Hydraulic Rover Service Lift Bay (`deckY = 0.68 m`)
  const liftBay = buildHydraulicRoverLift(mats, 0.68);
  liftBay.position.set(10.10, 0, 4.45);
  rawStatic.add(liftBay);
  colliderSources.push(liftBay);

  // 6. Rover Fast-Charging Pylons flanking both bays cleanly outside View 2 sightline
  const pylonConfigs: Array<[number, number, number]> = [
    [5.82, 2.55, 0.28],
    [8.25, 7.85, -0.32],
    [1.12, 4.85, Math.PI / 2],
  ];
  for (const [px, pz, ry] of pylonConfigs) {
    const pylon = buildRoverChargingPylon(mats);
    pylon.position.set(px, 0, pz);
    pylon.rotation.y = ry;
    rawStatic.add(pylon);
    colliderSources.push(pylon);
  }

  // 7. East Tool Station, Diagnostic Workstation, Maintenance Boards, Safety & CTB Racks
  const toolStation = buildGarageToolStation(mats);
  toolStation.position.set(W - 0.34, 0, 5.95);
  toolStation.rotation.y = -Math.PI / 2;
  rawStatic.add(toolStation);
  colliderSources.push(toolStation);

  const diagDesk = buildSculptedWorkstation(mats, screens.diagScreen, {
    width: 1.44,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  diagDesk.position.set(12.88, 0, 8.65);
  diagDesk.rotation.y = -Math.PI / 2;
  rawStatic.add(diagDesk);
  colliderSources.push(diagDesk);

  const guideBoard = buildWallBoard(mats, 1.48, 0.84, screens.garageGuideBoard, false);
  guideBoard.position.set(13.02, 1.46, 0.02);
  rawStatic.add(guideBoard);

  const planBoard = buildWallBoard(mats, 1.66, 0.92, screens.garagePlanBoard, false);
  planBoard.position.set(0.02, 1.48, 7.65);
  planBoard.rotation.y = Math.PI / 2;
  rawStatic.add(planBoard);

  const safety = buildSafetyStation(mats);
  safety.position.set(0.02, 1.46, 2.45);
  safety.rotation.y = Math.PI / 2;
  rawStatic.add(safety);

  for (const [cx, cz, ry] of [
    [0.34, 9.85, Math.PI / 2],
    [11.85, D - 0.32, Math.PI],
  ] as const) {
    const ctb = buildCtbCargoRack(mats, 1.38);
    ctb.position.set(cx, 0, cz);
    ctb.rotation.y = ry;
    rawStatic.add(ctb);
    colliderSources.push(ctb);
  }

  for (const [hx, hy, hz, ry] of [
    [3.80, 1.06, D - 0.02, Math.PI],
    [9.40, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.24, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw03_garage_batched");

  // 8. Mount real Production Registry Mars Rovers (`MV-01` & `MV-03`) outside static batching
  // Do NOT dispose registry-cached vehicle geometries on room teardown!
  const vehiclesHolder = new Group();
  vehiclesHolder.name = "nw03_registry_rovers";
  if (registry) {
    try {
      const mv01 = registry.build("MV-01", { detail: "middle" });
      mv01.position.set(3.90, 0, 4.75);
      vehiclesHolder.add(mv01);
    } catch {
      // Optional registry vehicle
    }
    try {
      const mv03 = registry.build("MV-03", { detail: "middle" });
      mv03.position.set(10.10, 0.68, 4.45);
      vehiclesHolder.add(mv03);
    } catch {
      // Optional registry vehicle
    }
  }

  const group = new Group();
  group.name = "bespoke_nw03_garage";
  group.add(batchedStatic, eastAirlock.animatedGroup, vehiclesHolder, buildGarageLighting());

  const update = (dt: number) => {
    eastAirlock.update(dt);
  };

  const dispose = () => {
    batchedStatic.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    eastAirlock.animatedGroup.traverse((obj) => {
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
    calibrate: applyBespokeGarageCalibration,
    dispose,
  };
}
