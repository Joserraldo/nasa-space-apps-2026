import { missionShell, missionPhoto } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildLabBulkheads,
  buildLabLighting,
  NW10_DIMS,
} from "./nw10/hull-and-lighting";
import {
  buildMicroscopeWorkbench,
  buildSampleGloveboxChamber,
  createLabSpecimenMats,
} from "./nw10/lab-hardware";
import { createScienceLabScreens } from "./nw10/screens";
import { buildEastBriefingCounter } from "./nw12/stations";
import { buildHydroponicPlanter } from "./nw16/galley-veggie";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW10_DIMS;

export function applyBespokeLabCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-10` Science Laboratory (12 x 12 x 3.04 m).
 * Features twin sealed Martian rock & polar-ice glovebox containment chambers, central optical
 * microscope & spectrometry workbench, twin East Mars vista windows & Raman telemetry displays.
 */
export function buildBespokeScienceLabRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "SCIENCE LABORATORY",
    airlockSubtitle: "ASTROBIOLOGY LAB NW-10   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createScienceLabScreens();
  const specimens = createLabSpecimenMats();

  missionPhoto(screens.labGuideBoard, "pia24683");
  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw10_lab_raw";
  const colliderSources: Object3D[] = [];

  const architecture = missionShell("nw10", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildLabBulkheads(mats, screens.marsVistaMat));

  // South Main Lab Airlock + South-East Flush Corridor Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(3.40, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(3.40, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const seHatch = buildRearSealedHatch(mats);
  seHatch.position.set(8.60, 0, D - 0.02);
  seHatch.rotation.y = Math.PI;
  rawStatic.add(seHatch);

  // HERO 1 & 2 — Twin Sealed Martian Sample Glovebox Chambers (Basalt Rock + Polar Ice Core)
  const rockBox = buildSampleGloveboxChamber(mats, specimens, "rock");
  rockBox.position.set(4.55, 0, 4.55);
  rawStatic.add(rockBox);
  colliderSources.push(rockBox);

  const iceBox = buildSampleGloveboxChamber(mats, specimens, "ice");
  iceBox.position.set(7.45, 0, 4.55);
  rawStatic.add(iceBox);
  colliderSources.push(iceBox);

  // HERO 3 — Central Optical Microscope & Spectrometry Island
  const scopeBench = buildMicroscopeWorkbench(mats, screens.benchScreen);
  scopeBench.position.set(6.00, 0, 7.10);
  rawStatic.add(scopeBench);
  colliderSources.push(scopeBench);

  // North Hero Microscope Wall Display, Prep Counter & Scientific Guides
  const scopeWall = buildWallBoard(mats, 3.20, 1.34, screens.microscopeWall, true);
  scopeWall.position.set(6.00, 1.56, 0.02);
  rawStatic.add(scopeWall);

  const northCounter = buildEastBriefingCounter(mats);
  northCounter.position.set(6.00, 0, 0.02);
  northCounter.rotation.y = Math.PI / 2;
  rawStatic.add(northCounter);
  colliderSources.push(northCounter);

  const planBoard = buildWallBoard(mats, 1.62, 0.90, screens.labPlanBoard, false);
  planBoard.position.set(2.30, 1.44, 0.02);
  rawStatic.add(planBoard);

  const lockerNW = buildOverheadLocker(mats, 1.48, 2);
  lockerNW.position.set(2.30, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const guideBoard = buildWallBoard(mats, 1.62, 0.90, screens.labGuideBoard, false);
  guideBoard.position.set(9.70, 1.44, 0.02);
  rawStatic.add(guideBoard);

  const lockerNE = buildOverheadLocker(mats, 1.48, 2);
  lockerNE.position.set(9.70, 2.26, 0.02);
  rawStatic.add(lockerNE);

  // West Wall Counters, Analysis Telemetry Board, Safety Station & Specimen CTB Rack
  for (const wz of [4.25, 7.55]) {
    const counter = buildEastBriefingCounter(mats);
    counter.position.set(0.02, 0, wz);
    counter.rotation.y = Math.PI;
    rawStatic.add(counter);
    colliderSources.push(counter);
  }

  const westAnalysis = buildWallBoard(mats, 2.10, 1.06, screens.labAnalysisWall, true);
  westAnalysis.position.set(0.02, 1.56, 4.25);
  westAnalysis.rotation.y = Math.PI / 2;
  rawStatic.add(westAnalysis);

  const safety = buildSafetyStation(mats);
  safety.position.set(0.02, 1.54, 7.55);
  safety.rotation.y = Math.PI / 2;
  rawStatic.add(safety);

  const specimenCtb = buildCtbCargoRack(mats, 1.38);
  specimenCtb.position.set(0.30, 0, 10.65);
  specimenCtb.rotation.y = Math.PI / 2;
  rawStatic.add(specimenCtb);
  colliderSources.push(specimenCtb);

  // East Workstation (between North corner & first window!) + Corner Botanical Planters
  const eastDesk = buildSculptedWorkstation(mats, screens.benchScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  eastDesk.position.set(10.85, 0, 1.45);
  eastDesk.rotation.y = -Math.PI / 2;
  rawStatic.add(eastDesk);
  colliderSources.push(eastDesk);

  for (const [px, pz] of [
    [1.15, 1.25],
    [10.90, 10.65],
  ] as const) {
    const planter = buildHydroponicPlanter(mats);
    planter.position.set(px, 0, pz);
    rawStatic.add(planter);
    colliderSources.push(planter);
  }

  for (const [hx, hy, hz, ry] of [
    [W - 0.02, 0.72, 3.90, -Math.PI / 2],
    [W - 0.02, 0.72, 8.10, -Math.PI / 2],
    [6.00, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.24, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw10_lab_batched");

  const group = new Group();
  group.name = "bespoke_nw10_lab";
  group.add(batchedStatic, southAirlock.animatedGroup, buildLabLighting());

  const update = (dt: number) => {
    southAirlock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    southAirlock.dispose();
    specimens.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeLabCalibration,
    dispose,
  };
}
