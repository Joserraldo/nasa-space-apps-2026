import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import type { createProductionRegistry } from "../../kit/pieces";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildCommandBulkheads,
  buildCommandLighting,
  NW12_DIMS,
} from "./nw12/hull-and-lighting";
import { createCommandCenterScreens } from "./nw12/screens";
import {
  buildCommandArcConsole,
  buildEastBriefingCounter,
  buildTacticalPodium,
} from "./nw12/stations";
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
import { buildHoloCommandDais, buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW12_DIMS;

export function applyBespokeCommandCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-12` Colony Command Center (12 x 8 x 3.04 m).
 * Chapter 3 Jezero Colony strategic hub featuring panoramic Jezero Mars vista viewport,
 * octagonal holographic colony dais, 3-operator curved command arc, CH-09 Iris & tactical displays.
 */
export function buildBespokeCommandCenter(
  registry?: ReturnType<typeof createProductionRegistry>,
): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "JEZERO COMMAND CENTER",
    airlockSubtitle: "COLONY HUB 01   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createCommandCenterScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw12_command_raw";
  const colliderSources: Object3D[] = [];

  // 1. Tactical Deck, Monolithic Bulkheads with West Jezero Mars Vista & Twin Louvered Ceiling Domes
  const architecture = missionShell("nw12", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildCommandBulkheads(mats, screens.marsVistaMat));

  // 2. South Chamfered Colony Corridor Airlock + North-East Flush Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const neHatch = buildRearSealedHatch(mats);
  neHatch.position.set(10.95, 0, 0.02);
  rawStatic.add(neHatch);

  // 3. HERO 1 — Sculpted Octagonal Tactical Holotable Dais
  const holoDais = buildHoloCommandDais(mats, screens.holoMapDisc);
  holoDais.position.set(8.00, 0, 4.00);
  rawStatic.add(holoDais);
  colliderSources.push(holoDais);

  // 4. HERO 2 — 3-Operator Curved Command Arc Console + Tactical Briefing Podium
  const commandArc = buildCommandArcConsole(
    mats,
    screens.cmdLeftScreen,
    screens.cmdCenterScreen,
    screens.cmdRightScreen,
  );
  commandArc.position.set(4.18, 0, 4.38);
  commandArc.rotation.y = 0.14;
  rawStatic.add(commandArc);
  colliderSources.push(commandArc);

  const podium = buildTacticalPodium(mats, screens.cmdCenterScreen);
  podium.position.set(9.55, 0, 1.80);
  podium.rotation.y = -0.68;
  rawStatic.add(podium);
  colliderSources.push(podium);

  // 5. Flanking West Operator Workstations (clear of central panoramic Mars vista window!)
  const deskNW = buildSculptedWorkstation(mats, screens.cmdLeftScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskNW.position.set(1.02, 0, 1.30);
  deskNW.rotation.y = Math.PI / 2;
  rawStatic.add(deskNW);
  colliderSources.push(deskNW);

  const deskSW = buildSculptedWorkstation(mats, screens.cmdRightScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskSW.position.set(1.02, 0, 6.66);
  deskSW.rotation.y = Math.PI / 2;
  rawStatic.add(deskSW);
  colliderSources.push(deskSW);

  // 6. North Wall Tactical Displays, Overhead Lockers & East Briefing Counter + Planter
  const colonyMap = buildWallBoard(mats, 3.36, 1.38, screens.colonyMapWall, true);
  colonyMap.position.set(5.05, 1.44, 0.02);
  rawStatic.add(colonyMap);

  const commsGuide = buildWallBoard(mats, 1.56, 0.88, screens.commsGuideBoard, false);
  commsGuide.position.set(1.58, 1.44, 0.02);
  rawStatic.add(commsGuide);

  const lockerNW = buildOverheadLocker(mats, 1.44, 2);
  lockerNW.position.set(1.58, 2.26, 0.02);
  rawStatic.add(lockerNW);

  const missionBoard = buildWallBoard(mats, 1.66, 0.92, screens.missionPlanBoard, false);
  missionBoard.position.set(8.62, 1.44, 0.02);
  rawStatic.add(missionBoard);

  const lockerNE = buildOverheadLocker(mats, 1.50, 2);
  lockerNE.position.set(8.62, 2.26, 0.02);
  rawStatic.add(lockerNE);

  const eastCounter = buildEastBriefingCounter(mats);
  eastCounter.position.set(W - 0.02, 0, 3.60);
  rawStatic.add(eastCounter);
  colliderSources.push(eastCounter);

  const eastAcoustic = buildSculptedAcousticPanel(mats, 1.86, 0.72);
  eastAcoustic.position.set(W - 0.02, 1.54, 3.60);
  eastAcoustic.rotation.y = -Math.PI / 2;
  rawStatic.add(eastAcoustic);

  const eastPowerBoard = buildWallBoard(mats, 1.24, 0.72, screens.cmdLeftScreen, false);
  eastPowerBoard.position.set(W - 0.02, 1.48, 1.25);
  eastPowerBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastPowerBoard);

  const planter = buildHydroponicPlanter(mats);
  planter.position.set(11.08, 0, 5.55);
  rawStatic.add(planter);
  colliderSources.push(planter);

  // 7. South Recessed Safety Alcove, Molded CTB Bay & Zero-G Mobility Handrails
  const safety = buildSafetyStation(mats);
  safety.position.set(2.45, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  const ctbSouth = buildCtbCargoRack(mats, 1.34);
  ctbSouth.position.set(8.35, 0, D - 0.28);
  ctbSouth.rotation.y = Math.PI;
  rawStatic.add(ctbSouth);
  colliderSources.push(ctbSouth);

  for (const [hx, hy, hz, ry] of [
    [0.02, 0.74, 4.00, Math.PI / 2],
    [6.75, 1.06, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.24, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  // 8. Extract Colliders BEFORE Static Batching
  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw12_command_batched");

  // 9. Real CH-09 Iris Companion standing cleanly beside the Tactical Holotable
  const irisHolder = new Group();
  if (registry) {
    try {
      const irisMesh = registry.build("CH-09", { expression: "curious" });
      irisMesh.position.set(6.85, 0, 2.28);
      irisMesh.rotation.y = 0.28;
      irisHolder.add(irisMesh);
    } catch {
      // Optional registry mesh
    }
  }

  const group = new Group();
  group.name = "bespoke_nw12_command";
  group.add(batchedStatic, southAirlock.animatedGroup, irisHolder, buildCommandLighting());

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
    calibrate: applyBespokeCommandCalibration,
    dispose,
  };
}
