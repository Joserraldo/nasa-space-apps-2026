import { missionShell } from "./mission-shell";
import { CylinderGeometry, Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, makeMesh, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildServerBulkheads,
  buildServerLighting,
  NW01_DIMS,
} from "./nw01/hull-and-lighting";
import { createServerRoomScreens } from "./nw01/screens";
import { buildServerBladeCabinet } from "./nw01/server-hardware";
import { buildEastBriefingCounter } from "./nw12/stations";
import { buildHydroponicPlanter } from "./nw16/galley-veggie";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildHabitationChair,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildHoloCommandDais, buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW01_DIMS;

export function applyBespokeServerCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-01` Server & Computing Room (12 x 8 x 3.04 m).
 * Features 5 rad-hard liquid-cooled server cabinets along the North cold-aisle grating,
 * central octagonal colony data holotable, West Jezero Mars viewport & sysadmin workstations.
 */
export function buildBespokeServerRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "SERVER & COMPUTE BAY",
    airlockSubtitle: "IRIS CORE CLUSTER NW-01   SEALED 101.3 kPa",
    airlockAccent: "#56d6ff",
  });
  const screens = createServerRoomScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw01_server_raw";
  const colliderSources: Object3D[] = [];

  const architecture = missionShell("nw01", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildServerBulkheads(mats, screens.marsVistaMat));

  // South Chamfered Airlock + North-East Flush Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const neHatch = buildRearSealedHatch(mats);
  neHatch.position.set(9.15, 0, 0.02);
  rawStatic.add(neHatch);

  // HERO 1 — Five Liquid-Cooled Supercomputer Server Cabinets + Overhead Cooling Manifold
  const rackXs = [2.65, 3.80, 4.95, 6.10, 7.25];
  rackXs.forEach((rx, idx) => {
    const rack = buildServerBladeCabinet(mats, idx);
    rack.position.set(rx, 0, 0.56);
    rawStatic.add(rack);
    colliderSources.push(rack);
  });
  const coolingHeader = makeMesh(
    new CylinderGeometry(0.040, 0.040, 5.10, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  coolingHeader.position.set(4.95, 2.54, 0.56);
  rawStatic.add(coolingHeader);

  // HERO 2 — Central Octagonal Colony Data Holotable + 3 Contoured Crew Swivel Seats
  const holoTable = buildHoloCommandDais(mats, screens.holoDataDisc);
  holoTable.position.set(6.00, 0, 4.20);
  rawStatic.add(holoTable);
  colliderSources.push(holoTable);

  for (const [cx, cz, ry] of [
    [6.00, 6.12, 0],
    [4.05, 4.20, -Math.PI / 2],
    [7.95, 4.20, Math.PI / 2],
  ] as const) {
    const chair = buildHabitationChair(mats);
    chair.position.set(cx, 0, cz);
    chair.rotation.y = ry;
    rawStatic.add(chair);
    colliderSources.push(chair);
  }

  // Flanking West Sysadmin Workstations (clear of central panoramic Mars vista window!)
  const deskNW = buildSculptedWorkstation(mats, screens.sysLeftScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskNW.position.set(1.04, 0, 1.30);
  deskNW.rotation.y = Math.PI / 2;
  rawStatic.add(deskNW);
  colliderSources.push(deskNW);

  const deskSW = buildSculptedWorkstation(mats, screens.sysRightScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskSW.position.set(1.04, 0, 6.66);
  deskSW.rotation.y = Math.PI / 2;
  rawStatic.add(deskSW);
  colliderSources.push(deskSW);

  // East Diagnostics Counter, Compute Wall Board & Botanical Planter
  const eastCounter = buildEastBriefingCounter(mats);
  eastCounter.position.set(W - 0.02, 0, 4.20);
  rawStatic.add(eastCounter);
  colliderSources.push(eastCounter);

  const eastBoard = buildWallBoard(mats, 1.72, 1.00, screens.computeWallBoard, true);
  eastBoard.position.set(W - 0.02, 1.54, 4.20);
  eastBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastBoard);

  const nwAcoustic = buildSculptedAcousticPanel(mats, 1.24, 0.72);
  nwAcoustic.position.set(1.10, 1.46, 0.02);
  rawStatic.add(nwAcoustic);

  const planter = buildHydroponicPlanter(mats);
  planter.position.set(11.08, 0, 6.55);
  rawStatic.add(planter);
  colliderSources.push(planter);

  // South Recessed Safety Alcove, Spare-Parts CTB Rack & Mobility Handrails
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

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw01_server_batched");

  const group = new Group();
  group.name = "bespoke_nw01_server";
  group.add(batchedStatic, southAirlock.animatedGroup, buildServerLighting());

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
    calibrate: applyBespokeServerCalibration,
    dispose,
  };
}
