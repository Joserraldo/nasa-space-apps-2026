import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { buildEastBriefingCounter } from "./nw12/stations";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildPolarBulkheads,
  buildPolarLighting,
  NW19_DIMS,
} from "./nw19/hull-and-lighting";
import {
  buildCryoIceStorageTank,
  buildCryoPipeArch,
  buildPressurizedIceDrillChamber,
  buildThermalIceMelter,
  createPolarCryoMaterials,
} from "./nw19/polar-hardware";
import { createPolarStationScreens } from "./nw19/screens";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW19_DIMS;

export function applyBespokePolarCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#101b28");
}

/**
 * Assemble modular Subnautica-grade `nw-19` North Polar Ice Station (10 x 10 x 3.04 m).
 * Features sealed pressurized ice-core drill chamber, crystalline cryo ice storage tanks,
 * thermal melter & water filtration unit, panoramic polar escarpment window & NEAR/FAR map.
 */
export function buildBespokePolarStationRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "POLAR OUTPOST AIRLOCK",
    airlockSubtitle: "ICE STATION NW-19   EXT -52 C   101.3 kPa",
    airlockAccent: "#76e0ff",
  });
  const screens = createPolarStationScreens();
  const cryo = createPolarCryoMaterials();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw19_polar_raw";
  const colliderSources: Object3D[] = [];

  // 1. Arctic Deck, Monolithic Bulkheads with East North-Polar Vista & Dual Louvered Domes
  const architecture = missionShell("nw19", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildPolarBulkheads(mats, screens.polarVistaMat));

  // 2. South Polar Airlock + South-East Corridor Hatch + West Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(3.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);
  southAirlock.animatedGroup.position.set(3.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const seHatch = buildRearSealedHatch(mats);
  seHatch.position.set(7.00, 0, D - 0.02);
  seHatch.rotation.y = Math.PI;
  rawStatic.add(seHatch);

  const westHatch = buildRearSealedHatch(mats);
  westHatch.position.set(0.02, 0, 7.15);
  westHatch.rotation.y = Math.PI / 2;
  rawStatic.add(westHatch);

  // 3. HERO 1 — Sealed Pressurized Ice-Core Drill Chamber (View 2 Centerpiece!)
  const drillChamber = buildPressurizedIceDrillChamber(mats, cryo, screens.drillControlScreen);
  drillChamber.position.set(3.05, 0, 4.45);
  rawStatic.add(drillChamber);
  colliderSources.push(drillChamber);

  // 4. HERO 2 — Twin Crystalline Cryo Ice-Storage Tanks + Thermal Ice Melter
  const iceTankW = buildCryoIceStorageTank(mats, cryo);
  iceTankW.position.set(1.12, 0, 3.45);
  rawStatic.add(iceTankW);
  colliderSources.push(iceTankW);

  const iceTankNE = buildCryoIceStorageTank(mats, cryo);
  iceTankNE.position.set(8.25, 0, 1.95);
  rawStatic.add(iceTankNE);
  colliderSources.push(iceTankNE);

  const melter = buildThermalIceMelter(mats);
  melter.position.set(7.15, 0, 4.95);
  melter.rotation.y = -0.36;
  rawStatic.add(melter);
  colliderSources.push(melter);

  // Overhead insulated titanium melt-water pipe arches linking cryo equipment cleanly
  rawStatic.add(buildCryoPipeArch(mats, [1.12, 2.02, 3.45], [3.05, 2.34, 4.45], 2.60));
  rawStatic.add(buildCryoPipeArch(mats, [8.25, 2.02, 1.95], [7.15, 1.78, 4.95], 2.58));

  // 5. Foreground Polar Cryo Analysis Workstation
  const polarDesk = buildSculptedWorkstation(mats, screens.drillControlScreen, {
    width: 1.42,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  polarDesk.position.set(7.55, 0, 7.15);
  polarDesk.rotation.y = -0.44;
  rawStatic.add(polarDesk);
  colliderSources.push(polarDesk);

  // 6. North Polar Zones NEAR/FAR Map Display, Cryo Prep Counter & Polar Boards
  const polarMap = buildWallBoard(mats, 3.04, 1.32, screens.polarZonesWall, true);
  polarMap.position.set(5.00, 1.58, 0.02);
  rawStatic.add(polarMap);

  const northCounter = buildEastBriefingCounter(mats);
  northCounter.position.set(5.00, 0, 0.02);
  northCounter.rotation.y = Math.PI / 2;
  rawStatic.add(northCounter);
  colliderSources.push(northCounter);

  const planBoard = buildWallBoard(mats, 1.52, 0.86, screens.polarPlanBoard, false);
  planBoard.position.set(1.85, 1.48, 0.02);
  rawStatic.add(planBoard);

  const lockerNW = buildOverheadLocker(mats, 1.40, 2);
  lockerNW.position.set(1.85, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const guideBoard = buildWallBoard(mats, 1.52, 0.86, screens.polarGuideBoard, false);
  guideBoard.position.set(8.15, 1.48, 0.02);
  rawStatic.add(guideBoard);

  // 7. Recessed Safety Alcove, CTB Cold-Weather Stowage & Mobility Handrails
  const safety = buildSafetyStation(mats);
  safety.position.set(0.02, 1.44, 5.20);
  safety.rotation.y = Math.PI / 2;
  rawStatic.add(safety);

  const ctbRack = buildCtbCargoRack(mats, 1.32);
  ctbRack.position.set(0.32, 0, 1.35);
  ctbRack.rotation.y = Math.PI / 2;
  rawStatic.add(ctbRack);
  colliderSources.push(ctbRack);

  for (const [hx, hy, hz, ry] of [
    [W - 0.02, 0.72, 4.10, -Math.PI / 2],
    [5.00, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.24, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw19_polar_batched");

  const group = new Group();
  group.name = "bespoke_nw19_polar";
  group.add(batchedStatic, southAirlock.animatedGroup, buildPolarLighting());

  const update = (dt: number) => {
    southAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    southAirlock.dispose();
    cryo.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokePolarCalibration,
    dispose,
  };
}
