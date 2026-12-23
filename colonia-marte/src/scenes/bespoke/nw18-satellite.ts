import { missionShell } from "./mission-shell";
import { Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { buildBridgeSpaceEnvironment } from "../bridge/space";
import { batchStaticMeshes, buildColliderProxies, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildObservationBulkheadAndConsole,
  buildRoboticGrappleArm,
  buildStowedMarsOrbiter,
} from "./nw18/bay-hardware";
import {
  buildSatelliteBayBulkheads,
  buildSatelliteBayLighting,
  NW18_DIMS,
} from "./nw18/hull-and-lighting";
import { createSatelliteBayScreens } from "./nw18/screens";
import {
  buildCtbCargoRack,
  buildOverheadLocker,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";

const { W, D } = NW18_DIMS;

export function applyBespokeSatelliteBayCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#03060d");
}

/**
 * Assemble modular Subnautica-grade `nw-18` Orbital Satellite Deployment Bay (12 x 12 x 3.04 m).
 * Completes the 4-room ARES-IV spacecraft suite (`nw-15`, `nw-16`, `nw-17`, `nw-18`).
 */
export function buildBespokeSatelliteBay(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "PAYLOAD BAY VACUUM LOCK",
    airlockSubtitle: "DECK 01   BAY DEPRESSURIZED   0.0 kPa",
    airlockAccent: "#f2ac3e",
  });
  const screens = createSatelliteBayScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw18_satellite_raw";
  const colliderSources: Object3D[] = [];

  // 1. Hull Floor, Monolithic Bulkheads with Mars Orbital Cupola & Dual Louvered Ceiling Domes
  const architecture = missionShell("nw18", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildSatelliteBayBulkheads(mats));

  // 2. North-East Chamfered Vacuum Payload Transfer Hatch
  const vacuumLock = buildAirlockAssembly(mats, { stormAlert: true });
  vacuumLock.staticGroup.position.set(9.00, 0, 0.01);
  rawStatic.add(vacuumLock.staticGroup);
  vacuumLock.animatedGroup.position.set(9.00, 0, 0.01);

  // 3. HERO 1 & 2 — Stowed Mars Orbiter Satellite + Twin Moonpool-Style Robotic Grapple Arms
  const orbiter = buildStowedMarsOrbiter(mats);
  orbiter.position.set(6.05, 0, 3.55);
  orbiter.rotation.y = -0.14;
  rawStatic.add(orbiter);
  colliderSources.push(orbiter);

  const armWest = buildRoboticGrappleArm(mats, -1);
  armWest.position.set(2.90, 0, 3.35);
  armWest.rotation.y = -0.18;
  rawStatic.add(armWest);
  colliderSources.push(armWest);

  const armEast = buildRoboticGrappleArm(mats, 1);
  armEast.position.set(9.15, 0, 3.35);
  armEast.rotation.y = 0.18;
  rawStatic.add(armEast);
  colliderSources.push(armEast);

  // 4. HERO 3 — Panoramic Pressurized Observation Bulkhead + Deployment Control Console
  const { bulkhead, console: deployConsole } = buildObservationBulkheadAndConsole(
    mats,
    screens.orbitConsole,
    screens.deployConsole,
    W,
  );
  rawStatic.add(bulkhead, deployConsole);
  colliderSources.push(bulkhead, deployConsole);

  // 5. Gallery Wall Telemetry Displays, Molded CTB Cargo Bay, Safety Alcove, Lockers & Handrails
  const westBoard = buildWallBoard(mats, 1.92, 1.12, screens.telemetryWall, true);
  westBoard.position.set(0.02, 1.50, 8.65);
  westBoard.rotation.y = Math.PI / 2;
  rawStatic.add(westBoard);

  const eastBoard = buildWallBoard(mats, 1.92, 1.12, screens.missionPlanBoard, true);
  eastBoard.position.set(W - 0.02, 1.50, 8.65);
  eastBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastBoard);

  const ctbBay = buildCtbCargoRack(mats, 1.38);
  ctbBay.position.set(W - 0.30, 0, 10.65);
  ctbBay.rotation.y = -Math.PI / 2;
  rawStatic.add(ctbBay);
  colliderSources.push(ctbBay);

  const safety = buildSafetyStation(mats);
  safety.position.set(1.55, 1.36, D - 0.02);
  safety.rotation.y = Math.PI;
  rawStatic.add(safety);

  for (const [lx, lz, ry] of [
    [0.02, 4.10, Math.PI / 2],
    [W - 0.02, 4.10, -Math.PI / 2],
  ] as const) {
    const locker = buildOverheadLocker(mats, 1.48, 2);
    locker.position.set(lx, 2.08, lz);
    locker.rotation.y = ry;
    rawStatic.add(locker);

    const acoustic = buildSculptedAcousticPanel(mats, 1.48, 0.72);
    acoustic.position.set(lx, 1.32, lz);
    acoustic.rotation.y = ry;
    rawStatic.add(acoustic);
  }

  for (const [hx, hy, hz, ry] of [
    [0.02, 1.06, 2.25, Math.PI / 2],
    [W - 0.02, 1.06, 2.25, -Math.PI / 2],
    [6.0, 1.08, D - 0.02, Math.PI],
  ] as const) {
    const rail = buildWallHandrail(mats, 1.24, false);
    rail.position.set(hx, hy, hz);
    rail.rotation.y = ry;
    rawStatic.add(rail);
  }

  const { colliders, proxyGeos } = buildColliderProxies(colliderSources);
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw18_satellite_batched");

  // 6. Real 3D Rotating Mars framed cleanly inside the North Orbital Space Cupola!
  const space = buildBridgeSpaceEnvironment({
    center: [6.0, 1.5, 6.0],
    marsPosition: [1.6, 2.1, -24.0],
    marsRadius: 8.6,
    sunDir: [0.68, 0.36, 0.64],
  });

  const group = new Group();
  group.name = "bespoke_nw18_satellite";
  group.add(space.group, batchedStatic, vacuumLock.animatedGroup, buildSatelliteBayLighting());

  const update = (dt: number) => {
    space.update(dt);
    vacuumLock.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    space.dispose();
    vacuumLock.dispose();
    screens.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    update,
    calibrate: applyBespokeSatelliteBayCalibration,
    dispose,
  };
}
