import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { mountArtemisOcssSuit } from "./nasa-suit-loader";
import {
  buildEvaDonningBench,
  buildPressureControlKiosk,
  type SuitAccentTone,
} from "./nw05/decon-hardware";
import {
  buildEvaLockerBank,
  buildEvaSuitAlcoveBay,
  buildHelmetServiceShelf,
} from "./nw06/eva-hardware";
import {
  buildEvaBulkheads,
  buildEvaLighting,
  NW06_DIMS,
} from "./nw06/hull-and-lighting";
import { createEvaRoomScreens } from "./nw06/screens";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW06_DIMS;

export function applyBespokeEvaCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-06` EVA Suit Room (8 x 10 x 3.04 m).
 * Features 2 backlit Martian xEMU EVA suit alcove bays along West wall, backlit North gold-visor
 * helmet service shelf, pressure check kiosk, North airlock access door, crew lockers & benches.
 */
export function buildBespokeEvaRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "AIRLOCK ACCESS NW-05",
    airlockSubtitle: "EVA READY ROOM NW-06   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createEvaRoomScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw06_eva_raw";
  const colliderSources: Object3D[] = [];

  // 1. Hex-Tread Dressing Deck, Monolithic Bulkheads & Twin-Dome Coffer Ceiling
  const architecture = missionShell("nw06", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildEvaBulkheads(mats));

  // 2. North Chamfered Airlock Access Door + South Corridor Flush Hatch
  const northAirlock = buildAirlockAssembly(mats);
  northAirlock.staticGroup.position.set(5.65, 0, 0.01);
  rawStatic.add(northAirlock.staticGroup);
  northAirlock.animatedGroup.position.set(5.65, 0, 0.01);

  const southHatch = buildRearSealedHatch(mats);
  southHatch.position.set(3.00, 0, D - 0.02);
  southHatch.rotation.y = Math.PI;
  rawStatic.add(southHatch);

  // 3. HERO 1 — Two pressure suit stations along West Wall
  const suitHolder = new Group();
  suitHolder.name = "bespoke_nw06_artemis_suits";
  let disposed = false;

  const suitSpecs: Array<[number, SuitAccentTone, "orange" | "tan"]> = [
    [2.45, "white", "orange"],
    [4.12, "crimson", "tan"],

  ];
  for (const [sz, tone, variant] of suitSpecs) {
    const bay = buildEvaSuitAlcoveBay(mats, tone);
    bay.position.set(0.38, 0, sz);
    bay.rotation.y = Math.PI / 2;
    rawStatic.add(bay);
    colliderSources.push(bay);

    const suitSlot = new Group();
    suitSlot.position.set(0.52, 0.148, sz);
    suitSlot.rotation.y = Math.PI / 2;
    suitHolder.add(suitSlot);
    mountArtemisOcssSuit(suitSlot, { variant, scale: 0.96, isDisposed: () => disposed });
  }

  // 4. HERO 2 — North Wall Gold-Visor Helmet Service Shelf + Suit Check Kiosk (View 2 Hero!)
  const helmetShelf = buildHelmetServiceShelf(mats);
  helmetShelf.position.set(2.62, 0, 0.28);
  rawStatic.add(helmetShelf);
  colliderSources.push(helmetShelf);

  const checkKiosk = buildPressureControlKiosk(mats, screens.suitCheckScreen);
  checkKiosk.position.set(3.92, 0, 0.46);
  rawStatic.add(checkKiosk);
  colliderSources.push(checkKiosk);

  // 5. HERO 3 — East Wall Modular 5-Bay EVA Crew Locker Bank
  const lockers = buildEvaLockerBank(mats, 5);
  lockers.position.set(W - 0.28, 0, 4.25);
  lockers.rotation.y = -Math.PI / 2;
  rawStatic.add(lockers);
  colliderSources.push(lockers);

  // 6. Central Twin EVA Donning Benches
  for (const bz of [3.55, 6.15]) {
    const bench = buildEvaDonningBench(mats, 1.56);
    bench.position.set(4.05, 0, bz);
    bench.rotation.y = Math.PI / 2;
    rawStatic.add(bench);
    colliderSources.push(bench);
  }

  // 7. EVA Protocol Boards, Recessed Safety Alcove, CTB Gear Rack & Mobility Handrails
  const planBoard = buildWallBoard(mats, 1.38, 0.80, screens.evaPlanBoard, false);
  planBoard.position.set(0.95, 1.46, 0.02);
  rawStatic.add(planBoard);

  const guideBoard = buildWallBoard(mats, 0.90, 0.74, screens.evaGuideBoard, false);
  guideBoard.position.set(7.42, 1.46, 0.02);
  rawStatic.add(guideBoard);

  const safety = buildSafetyStation(mats);
  safety.position.set(W - 0.02, 1.42, 7.65);
  safety.rotation.y = -Math.PI / 2;
  rawStatic.add(safety);

  const ctbSouth = buildCtbCargoRack(mats, 1.32);
  ctbSouth.position.set(0.30, 0, 8.55);
  ctbSouth.rotation.y = Math.PI / 2;
  rawStatic.add(ctbSouth);
  colliderSources.push(ctbSouth);

  for (const [hx, hy, hz, ry] of [
    [5.80, 1.06, D - 0.02, Math.PI],
    [W - 0.02, 1.06, 9.00, -Math.PI / 2],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.18, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw06_eva_batched");

  const group = new Group();
  group.name = "bespoke_nw06_eva";
  group.add(batchedStatic, northAirlock.animatedGroup, suitHolder, buildEvaLighting());

  const update = (dt: number) => {
    northAirlock.update(dt);
  };

  const dispose = () => {
    disposed = true;
    // Detach shared cached NASA GLB holder BEFORE geometry traversal so cached meshes stay intact
    group.remove(suitHolder);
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
    calibrate: applyBespokeEvaCalibration,
    dispose,
  };
}
