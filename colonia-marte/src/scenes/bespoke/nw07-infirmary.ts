import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildInfirmaryBulkheads,
  buildInfirmaryLighting,
  NW07_DIMS,
} from "./nw07/hull-and-lighting";
import {
  buildMedDiagnosticScanner,
  buildMedRecoveryBed,
  buildMedVitalsCart,
} from "./nw07/med-hardware";
import { createInfirmaryScreens } from "./nw07/screens";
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
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW07_DIMS;

export function applyBespokeInfirmaryCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-07` Infirmary (10 x 10 x 3.04 m).
 * Features Bio-Diagnostic CT Scanner bed, clinical recovery bed, twin wheeled IV/vitals carts,
 * clinical triage desk, East Jezero Mars vista window & bright serene daylight illumination.
 */
export function buildBespokeInfirmaryRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "MEDICAL INFIRMARY",
    airlockSubtitle: "BIO-CLINIC NW-07   HEPA STERILE 101.3 kPa",
    airlockAccent: "#5ce6a0",
  });
  const screens = createInfirmaryScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw07_infirmary_raw";
  const colliderSources: Object3D[] = [];

  const architecture = missionShell("nw07", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildInfirmaryBulkheads(mats, screens.marsVistaMat));

  // South Main Medical Airlock + South-East Flush Corridor Hatch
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

  // HERO 1 — Bio-Diagnostic CT Scanner Bed + Bedside IV/Vitals Cart
  const scannerBed = buildMedDiagnosticScanner(mats);
  scannerBed.position.set(2.85, 0, 3.75);
  scannerBed.rotation.y = Math.PI / 2;
  rawStatic.add(scannerBed);
  colliderSources.push(scannerBed);

  const cart1 = buildMedVitalsCart(mats, screens.cartVitalsScreen);
  cart1.position.set(4.18, 0, 2.48);
  cart1.rotation.y = -0.35;
  rawStatic.add(cart1);
  colliderSources.push(cart1);

  // HERO 2 — Clinical Recovery Bed + Bedside IV/Vitals Cart
  const recoveryBed = buildMedRecoveryBed(mats);
  recoveryBed.position.set(7.15, 0, 3.85);
  recoveryBed.rotation.y = -Math.PI / 2;
  rawStatic.add(recoveryBed);
  colliderSources.push(recoveryBed);

  const cart2 = buildMedVitalsCart(mats, screens.cartVitalsScreen);
  cart2.position.set(6.28, 0, 5.25);
  cart2.rotation.y = -0.52;
  rawStatic.add(cart2);
  colliderSources.push(cart2);

  // HERO 3 — Foreground Clinical Triage Workstation (left of View 1 & View 2 sightlines)
  const triageDesk = buildSculptedWorkstation(mats, screens.triageDeskScreen, {
    width: 1.44,
    withChair: true,
    chairOffsetZ: 0.68,
  });
  triageDesk.position.set(3.10, 0, 6.65);
  triageDesk.rotation.y = 0.24;
  rawStatic.add(triageDesk);
  colliderSources.push(triageDesk);

  // North Wall Biomedical Vitals Display, Supply Counter & Protocol Boards
  const vitalsWall = buildWallBoard(mats, 2.50, 1.18, screens.vitalsWallBoard, true);
  vitalsWall.position.set(5.00, 1.56, 0.02);
  rawStatic.add(vitalsWall);

  const northCounter = buildEastBriefingCounter(mats);
  northCounter.position.set(5.00, 0, 0.02);
  northCounter.rotation.y = Math.PI / 2;
  rawStatic.add(northCounter);
  colliderSources.push(northCounter);

  const medGuide = buildWallBoard(mats, 1.54, 0.88, screens.medGuideBoard, false);
  medGuide.position.set(2.10, 1.44, 0.02);
  rawStatic.add(medGuide);

  const lockerNW = buildOverheadLocker(mats, 1.42, 2);
  lockerNW.position.set(2.10, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const medPlan = buildWallBoard(mats, 1.54, 0.88, screens.medPlanBoard, false);
  medPlan.position.set(7.90, 1.44, 0.02);
  rawStatic.add(medPlan);

  const lockerNE = buildOverheadLocker(mats, 1.42, 2);
  lockerNE.position.set(7.90, 2.26, 0.02);
  rawStatic.add(lockerNE);

  // West Clinical Supply Counter, Medical Trauma Alcove & CTB Supply Rack
  const westCounter = buildEastBriefingCounter(mats);
  westCounter.position.set(0.02, 0, 6.20);
  westCounter.rotation.y = Math.PI;
  rawStatic.add(westCounter);
  colliderSources.push(westCounter);

  const safety = buildSafetyStation(mats);
  safety.position.set(0.02, 1.54, 6.20);
  safety.rotation.y = Math.PI / 2;
  rawStatic.add(safety);

  const medCtb = buildCtbCargoRack(mats, 1.32);
  medCtb.position.set(0.28, 0, 1.65);
  medCtb.rotation.y = Math.PI / 2;
  rawStatic.add(medCtb);
  colliderSources.push(medCtb);

  const westAcoustic = buildSculptedAcousticPanel(mats, 1.54, 0.72);
  westAcoustic.position.set(0.02, 1.50, 3.85);
  westAcoustic.rotation.y = Math.PI / 2;
  rawStatic.add(westAcoustic);

  // East Corner Botanical Planter & Mobility Handrails
  const planter = buildHydroponicPlanter(mats);
  planter.position.set(8.85, 0, 6.95);
  rawStatic.add(planter);
  colliderSources.push(planter);

  for (const [hx, hy, hz, ry] of [
    [W - 0.02, 0.72, 4.20, -Math.PI / 2],
    [5.00, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.20, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw07_infirmary_batched");

  const group = new Group();
  group.name = "bespoke_nw07_infirmary";
  group.add(batchedStatic, southAirlock.animatedGroup, buildInfirmaryLighting());

  const update = (dt: number) => {
    southAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    southAirlock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeInfirmaryCalibration,
    dispose,
  };
}
