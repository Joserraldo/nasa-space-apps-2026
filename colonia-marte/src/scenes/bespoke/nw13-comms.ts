import { missionShell, missionPhoto } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { buildCommandArcConsole, buildEastBriefingCounter } from "./nw12/stations";
import { buildExteriorDsnArray } from "./nw13/exterior-dish";
import {
  buildCommsBulkheads,
  buildCommsLighting,
  NW13_DIMS,
} from "./nw13/hull-and-lighting";
import { createCommsRoomScreens } from "./nw13/screens";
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
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW13_DIMS;

export function applyBespokeCommsCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-13` Deep-Space Communications Room (12 x 8 x 3.04 m).
 * Chapter 4 PLAYABLE first-person room featuring a 3-operator curved DSN comms console at `[5.55, 0, 4.65]`,
 * real 3D exterior steerable parabolic dish outside the West armored viewport, and Earth-link telemetry.
 */
export function buildBespokeCommsRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "DEEP-SPACE COMMS",
    airlockSubtitle: "DSN LINK BAY NW-13   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createCommsRoomScreens();

  missionPhoto(screens.commsGuideBoard, "pia10953");
  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw13_comms_raw";
  const colliderSources: Object3D[] = [];

  // 1. Tactical Deck, Monolithic Bulkheads with West Transparent DSN Viewport & Twin Louvered Domes
  const architecture = missionShell("nw13", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildCommsBulkheads(mats));

  // 2. South Chamfered Corridor Airlock + North-East Flush Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const neHatch = buildRearSealedHatch(mats);
  neHatch.position.set(9.00, 0, 0.02);
  rawStatic.add(neHatch);

  // 3. HERO 1 — 3-Operator Curved Deep-Space Comms Arc Console (exact JSON playable objective position!)
  const commsArc = buildCommandArcConsole(
    mats,
    screens.arcLeftScreen,
    screens.arcCenterScreen,
    screens.arcRightScreen,
  );
  commsArc.position.set(5.55, 0, 4.65);
  commsArc.rotation.y = 0.34;
  rawStatic.add(commsArc);
  colliderSources.push(commsArc);

  // 4. Flanking Operator Desks (clear of West panoramic DSN window & Southeast walking aisle!)
  const deskSW = buildSculptedWorkstation(mats, screens.arcLeftScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskSW.position.set(1.06, 0, 6.55);
  deskSW.rotation.y = Math.PI / 2;
  rawStatic.add(deskSW);
  colliderSources.push(deskSW);

  const deskNW = buildSculptedWorkstation(mats, screens.arcRightScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskNW.position.set(1.92, 0, 1.24);
  rawStatic.add(deskNW);
  colliderSources.push(deskNW);

  // 5. North DSN Earth-Delay Telemetry Wall Display, Guides & Lockers
  const dsnWall = buildWallBoard(mats, 3.36, 1.38, screens.dsnWallDisplay, true);
  dsnWall.position.set(5.00, 1.44, 0.02);
  rawStatic.add(dsnWall);

  const commsGuide = buildWallBoard(mats, 1.56, 0.88, screens.commsGuideBoard, false);
  commsGuide.position.set(1.48, 1.44, 0.02);
  rawStatic.add(commsGuide);

  const lockerNW = buildOverheadLocker(mats, 1.44, 2);
  lockerNW.position.set(1.48, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const northAcousticE = buildSculptedAcousticPanel(mats, 1.26, 0.72);
  northAcousticE.position.set(10.95, 1.44, 0.02);
  rawStatic.add(northAcousticE);

  // 6. East Comms Counter, Mission Schedule Board, Botanical Planter & CTB Bay
  const eastCounter = buildEastBriefingCounter(mats);
  eastCounter.position.set(W - 0.02, 0, 4.15);
  rawStatic.add(eastCounter);
  colliderSources.push(eastCounter);

  const eastAcoustic = buildSculptedAcousticPanel(mats, 1.86, 0.70);
  eastAcoustic.position.set(W - 0.02, 1.54, 4.15);
  eastAcoustic.rotation.y = -Math.PI / 2;
  rawStatic.add(eastAcoustic);

  const eastPlan = buildWallBoard(mats, 1.62, 0.92, screens.missionPlanBoard, false);
  eastPlan.position.set(W - 0.02, 1.46, 1.75);
  eastPlan.rotation.y = -Math.PI / 2;
  rawStatic.add(eastPlan);

  const planter = buildHydroponicPlanter(mats);
  planter.position.set(11.05, 0, 6.45);
  rawStatic.add(planter);
  colliderSources.push(planter);

  // 7. South Recessed Safety Alcove, CTB Stowage Bay & Zero-G Mobility Handrails
  const safety = buildSafetyStation(mats);
  safety.position.set(2.35, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const ctbSouth = buildCtbCargoRack(mats, 1.32);
  ctbSouth.position.set(8.45, 0, D - 0.28);
  ctbSouth.rotation.y = Math.PI;
  rawStatic.add(ctbSouth);
  colliderSources.push(ctbSouth);

  for (const [hx, hy, hz, ry] of [
    [0.02, 0.72, 4.00, Math.PI / 2],
    [6.75, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.20, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  // 8. HERO 2 — Real 3D Exterior Steerable Mars DSN Dish Outside the West Viewport
  const exteriorDsn = buildExteriorDsnArray(mats, screens.marsBackdropMat);
  rawStatic.add(exteriorDsn.group);

  // 9. Extract Colliders BEFORE Static Batching (used by Chapter 4 `prepararPaseo`!)
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw13_comms_batched");

  const group = new Group();
  group.name = "bespoke_nw13_comms";
  group.add(batchedStatic, southAirlock.animatedGroup, buildCommsLighting());

  const update = (dt: number) => {
    southAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    southAirlock.dispose();
    exteriorDsn.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeCommsCalibration,
    dispose,
  };
}
