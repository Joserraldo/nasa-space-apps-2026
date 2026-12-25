import { missionShell, missionPhoto } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import {
  buildAerospaceCrewWardrobe,
  buildBulkheadRetentionShelf,
  buildHydroponicBioPod,
  buildSpaceshipLoungeSuite,
  buildSpaceshipSleepingPod,
  buildSpaceshipWorkstation,
} from "./ap/cabin-furniture";
import { createCabinSpacecraftMaterials } from "./ap/cabin-materials";
import {
  AP_DIMS,
  buildCabinBulkheads,
  buildCabinLighting,
} from "./ap/hull-and-lighting";
import { createCabinScreens } from "./ap/screens";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { createBotanicalPalette } from "./nw02/botany-flora";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = AP_DIMS;

export function applyBespokeCabinCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble true Mars Spacecraft `ap` Crew Quarters — Own Cabin (8 x 8 x 3.04 m).
 * Inspired by Star Citizen Carrack & Elysium Planitia: modular aerospace composite deck plating
 * with inset illuminated hatch plate, sculpted chamfered sleeping pod wrapping the Mars viewport
 * with warm amber indirect lighting & bedside telemetry, cantilevered spacecraft workstation console,
 * molded crew lounge banquette, illuminated hydroponic bio-pods & pressurized bulkhead lockers.
 */
export function buildBespokeOwnCabinRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "CREW QUARTERS 01",
    airlockSubtitle: "HABITAT CABIN AP   SEALED 101.3 kPa",
    airlockAccent: "#f2ac3e",
  });
  const cMats = createCabinSpacecraftMaterials();
  const flora = createBotanicalPalette();
  const screens = createCabinScreens();

  missionPhoto(screens.marsSunsetArt, "pia24802");
  const rawStatic = new Group();
  rawStatic.name = "bespoke_ap_cabin_raw";
  const colliderSources: Object3D[] = [];

  const architecture = missionShell("ap", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildCabinBulkheads(mats, cMats, screens.marsVistaMat));

  // North-East Chamfered Pressurized Cabin Door
  const northAirlock = buildAirlockAssembly(mats);
  northAirlock.staticGroup.position.set(6.65, 0, 0.01);
  rawStatic.add(northAirlock.staticGroup);
  northAirlock.animatedGroup.position.set(6.65, 0, 0.01);

  // HERO 1 — Sculpted Chamfered Spacecraft Sleeping Pod wrapping the North-West Martian Viewport!
  const sleepingPod = buildSpaceshipSleepingPod(mats, cMats, screens.berthMiniScreen);
  sleepingPod.position.set(1.55, 0, 0.72);
  rawStatic.add(sleepingPod);
  colliderSources.push(sleepingPod);

  // HERO 2 — East Wall Cantilevered Spacecraft Workstation Console + Ergonomic Flight Chair (100% clear of ribs!)
  const workstation = buildSpaceshipWorkstation(mats, cMats, screens.cabinStudyScreen);
  workstation.position.set(7.22, 0, 3.55);
  workstation.rotation.y = -Math.PI / 2;
  rawStatic.add(workstation);
  colliderSources.push(workstation);

  const studyLocker = buildOverheadLocker(mats, 1.50, 2);
  studyLocker.position.set(W - 0.02, 2.14, 3.55);
  studyLocker.rotation.y = -Math.PI / 2;
  rawStatic.add(studyLocker);

  const retentionShelf = buildBulkheadRetentionShelf(mats, cMats);
  retentionShelf.position.set(W - 0.02, 1.24, 4.92);
  retentionShelf.rotation.y = -Math.PI / 2;
  rawStatic.add(retentionShelf);

  // HERO 3 — North Framed Mission Triptych + Molded Spacecraft Lounge Suite + Pressurized Wardrobe
  const sunsetArt = buildWallBoard(mats, 1.66, 0.94, screens.marsSunsetArt, false);
  sunsetArt.position.set(4.32, 1.38, 0.02);
  rawStatic.add(sunsetArt);

  const northLocker = buildOverheadLocker(mats, 1.50, 2);
  northLocker.position.set(4.32, 2.14, 0.02);
  rawStatic.add(northLocker);

  const lounge = buildSpaceshipLoungeSuite(mats, cMats);
  lounge.position.set(3.45, 0, 4.92);
  lounge.rotation.y = 0.06;
  rawStatic.add(lounge);
  colliderSources.push(lounge);

  const wardrobe = buildAerospaceCrewWardrobe(mats, cMats);
  wardrobe.position.set(0.30, 0, 4.35);
  wardrobe.rotation.y = Math.PI / 2;
  rawStatic.add(wardrobe);
  colliderSources.push(wardrobe);

  const eastPlan = buildWallBoard(mats, 1.32, 0.82, screens.cabinPlanBoard, false);
  eastPlan.position.set(W - 0.02, 1.48, 6.65);
  eastPlan.rotation.y = -Math.PI / 2;
  rawStatic.add(eastPlan);

  // Illuminated Cylindrical Aerospace Micro-Hydroponics Bio-Pods (biophilic sci-fi accent!)
  for (const [px, pz] of [
    [5.46, 0.68],
    [7.28, 1.88],
  ] as const) {
    const bioPod = buildHydroponicBioPod(mats, cMats, flora);
    bioPod.position.set(px, 0, pz);
    rawStatic.add(bioPod);
    colliderSources.push(bioPod);
  }

  // South Wall Safety Alcove, Acoustic Panel, Personal CTB Rack & Handrail
  const safety = buildSafetyStation(mats);
  safety.position.set(1.55, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const southAcoustic = buildSculptedAcousticPanel(mats, 1.80, 0.76);
  southAcoustic.position.set(4.00, 1.46, D - 0.02);
  southAcoustic.rotation.y = Math.PI;
  rawStatic.add(southAcoustic);

  const gearCtb = buildCtbCargoRack(mats, 1.32);
  gearCtb.position.set(6.75, 0, D - 0.28);
  gearCtb.rotation.y = Math.PI;
  rawStatic.add(gearCtb);
  colliderSources.push(gearCtb);

  const southRail = buildWallHandrail(mats, 1.18, false);
  southRail.position.set(4.00, 0.76, D - 0.02);
  southRail.rotation.y = Math.PI;
  rawStatic.add(southRail);

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_ap_cabin_batched");

  const group = new Group();
  group.name = "bespoke_ap_cabin";
  group.add(batchedStatic, northAirlock.animatedGroup, buildCabinLighting());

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
    flora.dispose();
    cMats.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeCabinCalibration,
    dispose,
  };
}
