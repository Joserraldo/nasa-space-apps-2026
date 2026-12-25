import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { mountArtemisOcssSuit } from "./nasa-suit-loader";
import {
  buildDeconShowerBay,
  buildEvaDonningBench,
  buildEvaSuitStand,
  buildPressureControlKiosk,
} from "./nw05/decon-hardware";
import {
  buildAirlockBulkheads,
  buildAirlockLighting,
  NW05_DIMS,
} from "./nw05/hull-and-lighting";
import { createAirlockScreens } from "./nw05/screens";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW05_DIMS;

export function applyBespokeAirlockCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-05` Airlock & Decontamination Chamber (8 x 8 x 3.04 m).
 * Features North Exterior Mars Airlock with UV mist decontamination bay, East Interior Habitat
 * Airlock, pressure interlock kiosks, standby EVA suit dock, donning bench & telemetry displays.
 */
export function buildBespokeAirlockRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "EXTERIOR MARS AIRLOCK",
    airlockSubtitle: "CHAMBER NW-05   DECON ACTIVE   101.3 kPa",
    airlockAccent: "#f2ac3e",
  });
  const screens = createAirlockScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw05_airlock_raw";
  const colliderSources: Object3D[] = [];

  // 1. Drainage Floor, Monolithic Bulkheads & Sculpted Coffer Ceiling
  const architecture = missionShell("nw05", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildAirlockBulkheads(mats));

  // 2. North Exterior Airlock (amber exterior alert) + East Interior Airlock + South Corridor Hatch
  const extAirlock = buildAirlockAssembly(mats, { stormAlert: true });
  extAirlock.staticGroup.position.set(2.00, 0, 0.01);
  rawStatic.add(extAirlock.staticGroup);
  extAirlock.animatedGroup.position.set(2.00, 0, 0.01);

  const intAirlock = buildAirlockAssembly(mats);
  intAirlock.staticGroup.position.set(W - 0.01, 0, 3.65);
  intAirlock.staticGroup.rotation.y = -Math.PI / 2;
  rawStatic.add(intAirlock.staticGroup);
  intAirlock.animatedGroup.position.set(W - 0.01, 0, 3.65);
  intAirlock.animatedGroup.rotation.y = -Math.PI / 2;

  const southHatch = buildRearSealedHatch(mats);
  southHatch.position.set(3.00, 0, D - 0.02);
  southHatch.rotation.y = Math.PI;
  rawStatic.add(southHatch);

  // 3. HERO 1 — NW UV Mist Decontamination Shower Arch Bay
  const deconBay = buildDeconShowerBay(mats);
  rawStatic.add(deconBay);
  colliderSources.push(deconBay);

  // 4. HERO 2 — Pressure Cycling Interlock Kiosks (North & East)
  const northKiosk = buildPressureControlKiosk(mats, screens.kioskScreen);
  northKiosk.position.set(4.55, 0, 0.62);
  rawStatic.add(northKiosk);
  colliderSources.push(northKiosk);

  const eastKiosk = buildPressureControlKiosk(mats, screens.kioskScreen);
  eastKiosk.position.set(7.35, 0, 1.85);
  eastKiosk.rotation.y = -Math.PI / 2;
  rawStatic.add(eastKiosk);
  colliderSources.push(eastKiosk);

  // 5. HERO 3 — Standby NASA Artemis OCSS International-Orange Spacesuit Dock & Central EVA Bench
  const suitHolder = new Group();
  suitHolder.name = "bespoke_nw05_artemis_suit";
  let disposed = false;

  const standbyDock = buildEvaSuitStand(mats, "crimson");
  standbyDock.position.set(5.95, 0, 0.78);
  rawStatic.add(standbyDock);
  colliderSources.push(standbyDock);

  const standbySlot = new Group();
  standbySlot.position.set(5.95, 0.062, 0.78);
  suitHolder.add(standbySlot);
  mountArtemisOcssSuit(standbySlot, { scale: 0.96, isDisposed: () => disposed });

  const evaBench = buildEvaDonningBench(mats, 1.62);
  evaBench.position.set(5.45, 0, 4.15);
  rawStatic.add(evaBench);
  colliderSources.push(evaBench);

  // 6. Wall Pressure Telemetry Display, Protocol Board, Overhead Lockers, Safety & CTB Stowage
  const pressureWall = buildWallBoard(mats, 1.88, 0.94, screens.pressureWall, true);
  pressureWall.position.set(4.75, 1.72, 0.02);
  rawStatic.add(pressureWall);

  const deconGuide = buildWallBoard(mats, 1.56, 0.88, screens.deconGuideBoard, false);
  deconGuide.position.set(0.02, 1.48, 5.10);
  deconGuide.rotation.y = Math.PI / 2;
  rawStatic.add(deconGuide);

  const lockerW = buildOverheadLocker(mats, 1.46, 2);
  lockerW.position.set(0.02, 2.26, 5.10);
  lockerW.rotation.y = Math.PI / 2;
  rawStatic.add(lockerW);

  const safety = buildSafetyStation(mats);
  safety.position.set(W - 0.02, 1.40, 6.25);
  safety.rotation.y = -Math.PI / 2;
  rawStatic.add(safety);

  const ctbRack = buildCtbCargoRack(mats, 1.24);
  ctbRack.position.set(6.95, 0, 0.56);
  rawStatic.add(ctbRack);
  colliderSources.push(ctbRack);

  for (const [hx, hy, hz, ry] of [
    [0.02, 1.06, 6.85, Math.PI / 2],
    [5.80, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.18, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw05_airlock_batched");

  const group = new Group();
  group.name = "bespoke_nw05_airlock";
  group.add(batchedStatic, extAirlock.animatedGroup, intAirlock.animatedGroup, suitHolder, buildAirlockLighting());

  const update = (dt: number) => {
    extAirlock.update(dt);
    intAirlock.update(dt);
  };

  const dispose = () => {
    disposed = true;
    // Detach shared cached NASA GLB holder BEFORE geometry traversal so cached meshes stay intact
    group.remove(suitHolder);
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    extAirlock.dispose();
    intAirlock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeAirlockCalibration,
    dispose,
  };
}
