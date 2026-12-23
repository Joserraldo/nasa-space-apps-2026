import { BoxGeometry, CylinderGeometry, Group, MeshStandardMaterial, type Object3D } from "three";
import {
  buildRecessedCommsBay,
  buildRecessedSafetyAndLifeSupportBay,
  buildSculptedStowageBay,
} from "./bulkhead-bays";
import { buildCrewDragonCouch } from "./cockpit-couch";
import { buildCrewDragonFlightDeck, buildDeckFootRestraintBar, buildOverheadSwitchPanel } from "./cockpit-deck";
import type { EclssMode, MolaLayerMode } from "./live-screens";
import {
  buildCeilingSensorDome,
  buildOverheadWallLocker,
  buildSculptedAcousticRibPanel,
  buildVerticalConduitCluster,
  buildWallBoard,
  buildWallHandrail,
  buildWallVentGrille,
  makeMesh,
} from "./primitives";
import { buildCtbCargoRack } from "./station-cargo";
import { buildWestEclssBay } from "./station-eclss";
import { buildNasaEvaMissionLocker, buildPmadBreakerPanel } from "./station-hera-pmad";
import { buildMolaPlanningTable } from "./station-mola";
import type { BridgeMaterialSet } from "./textures";

export interface BridgeFurnitureResult {
  staticGroup: Group;
  animatedGroup: Group;
  colliders: Object3D[];
  setMolaLayer: (mode: MolaLayerMode) => void;
  setEclssMode: (mode: EclssMode) => void;
  setStormAlert: (active: boolean) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * High-level orchestrator composing modular bridge components (cockpit, stations, bulkhead-bays, primitives).
 * Splits static meshes (batchable) from lightweight animated assemblies (ECLSS turbines, HERA storm beacon).
 */
export function buildBridgeFurniture(mats: BridgeMaterialSet): BridgeFurnitureResult {
  const staticGroup = new Group();
  staticGroup.name = "bridge_furniture_static";

  const animatedGroup = new Group();
  animatedGroup.name = "bridge_furniture_animated";

  const colliders: Object3D[] = [];
  const fanRotors: Group[] = [];

  const place = (obj: Object3D, x: number, y: number, z: number, rotY = 0, collide = false) => {
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    staticGroup.add(obj);
    if (collide) colliders.push(obj);
  };

  // 1. North Flight Deck & Monocoque Pilot Couches
  place(buildCrewDragonFlightDeck(mats), 6.0, 0, 2.28, 0, true);
  place(buildCrewDragonCouch(mats, -1), 4.84, 0, 3.24, -0.14, true);
  place(buildCrewDragonCouch(mats, 1), 7.16, 0, 3.24, 0.14, true);

  const overheadConsole = buildOverheadSwitchPanel(mats);
  overheadConsole.position.set(6.0, 2.66, 0.335);
  overheadConsole.rotation.x = 0.62;
  staticGroup.add(overheadConsole);

  // 2. West Bulkhead: Sculpted ECLSS Pod, Foot Restraint, HERA Telemetry Pod, PMAD & West-Fwd Stowage Bay
  place(buildWestEclssBay(mats, fanRotors, 4.96), 0.0, 0, 4.96, 0, true);
  for (const fan of fanRotors) animatedGroup.add(fan);
  place(buildDeckFootRestraintBar(mats), 1.18, 0, 4.96);

  const eva = buildNasaEvaMissionLocker(mats);
  place(eva.staticLocker, 0.44, 0, 7.06, Math.PI / 2, true);
  eva.stormBeacon.position.set(0.56, 0.918, 6.82);
  eva.stormBeacon.rotation.y = Math.PI / 2 - 0.18;
  animatedGroup.add(eva.stormBeacon);

  place(buildPmadBreakerPanel(mats), 0.005, 1.50, 7.06, Math.PI / 2);
  place(buildOverheadWallLocker(mats, 1.12, 2), 0.005, 2.10, 7.06, Math.PI / 2);
  for (const lz of [6.68, 7.44]) {
    place(makeMesh(new CylinderGeometry(0.017, 0.017, 0.44, 10), mats.darkAnodized), 0.055, 0.96, lz);
    place(makeMesh(new BoxGeometry(0.055, 0.028, 0.058), mats.titaniumFrame), 0.035, 1.02, lz);
  }

  place(buildSculptedStowageBay(mats), 0.005, 0, 2.83, Math.PI / 2);
  place(buildWallHandrail(mats, 1.20), 0.005, 0.68, 1.00, Math.PI / 2);

  // 3. East Bulkhead: Seamoth MOLA Tactical Pod, Monitor Pods, DSN Radio Cradle, Cargo Bay & Acoustic Panel
  const mola = buildMolaPlanningTable(mats);
  place(mola.staticTable, 9.55, 0, 4.96, 0, true);
  place(buildCtbCargoRack(mats), 11.46, 0, 7.08, -Math.PI / 2, true);

  place(buildWallBoard(mats, 1.84, 1.12, mats.nasaFactsBoard, true), 11.99, 1.48, 4.96, -Math.PI / 2);
  place(buildWallBoard(mats, 1.18, 0.70, mats.screenComms, false), 11.99, 1.46, 2.83, -Math.PI / 2);
  place(buildOverheadWallLocker(mats, 1.18, 2), 11.99, 2.10, 2.83, -Math.PI / 2);
  place(buildVerticalConduitCluster(mats, 1.96), 11.99, 1.28, 2.18, -Math.PI / 2);
  place(buildSculptedAcousticRibPanel(mats, 1.16, 0.50), 11.995, 0.56, 2.90, -Math.PI / 2);

  const dsnCradle = new Group();
  dsnCradle.add(makeMesh(new BoxGeometry(0.28, 0.04, 0.14), mats.whiteShell));
  const dsnHandset = makeMesh(new BoxGeometry(0.20, 0.13, 0.032), mats.darkAnodized);
  dsnHandset.position.set(0, 0.085, 0.015);
  dsnHandset.rotation.x = -0.22;
  dsnCradle.add(dsnHandset);
  const dsnLed = makeMesh(new BoxGeometry(0.14, 0.012, 0.01), mats.cyanAccentEmissive, false, false);
  dsnLed.position.set(0, 0.125, 0.034);
  dsnCradle.add(dsnLed);
  place(dsnCradle, 11.92, 0.96, 2.83, -Math.PI / 2);

  place(buildWallHandrail(mats, 1.56), 11.995, 0.66, 4.96, -Math.PI / 2);
  place(buildWallHandrail(mats, 1.20), 11.995, 0.68, 1.00, -Math.PI / 2);
  for (const vz of [4.32, 5.60]) {
    place(buildWallVentGrille(mats, 0.56, 0.22), 11.995, 0.44, vz, -Math.PI / 2);
  }

  // 4. South Bulkhead: Recessed Comms Bay, Airlock/Ops Monitor Pods, Acoustic Panels, Bins & Safety/O2 Chase
  place(buildRecessedCommsBay(mats), 1.32, 0, 7.99, Math.PI);
  place(buildWallBoard(mats, 1.18, 0.74, mats.airlockPlacard, false), 2.74, 1.50, 7.99, Math.PI);
  place(buildOverheadWallLocker(mats, 1.34, 2), 2.74, 2.15, 7.99, Math.PI);
  place(buildSculptedAcousticRibPanel(mats, 1.30, 0.62), 2.74, 0.62, 7.995, Math.PI);
  place(buildWallHandrail(mats, 1.12), 2.74, 0.74, 7.968, Math.PI);

  place(buildWallBoard(mats, 1.24, 0.76, mats.transitOpsBoard, false), 7.28, 1.51, 7.99, Math.PI);
  place(buildOverheadWallLocker(mats, 1.38, 2), 7.28, 2.15, 7.99, Math.PI);
  place(buildSculptedAcousticRibPanel(mats, 1.34, 0.62), 7.28, 0.62, 7.995, Math.PI);
  place(buildWallHandrail(mats, 1.16), 7.28, 0.74, 7.968, Math.PI);

  place(buildRecessedSafetyAndLifeSupportBay(mats), 9.52, 0, 7.99, Math.PI);

  // 5. Ceiling Optical Sensor Domes
  for (const [sx, sz] of [
    [2.75, 1.32],
    [9.25, 1.32],
    [2.75, 6.68],
    [9.25, 6.68],
  ] as const) {
    place(buildCeilingSensorDome(mats), sx, 3.035, sz);
  }

  let fanRpmScale = 0.0;
  let fanSpinTimer = 0.0;
  let stormActive = false;
  let animTime = 0;

  const update = (dt: number) => {
    const clamped = Math.min(dt, 0.1);
    animTime += clamped;
    if (fanSpinTimer > 0) {
      fanSpinTimer = Math.max(0, fanSpinTimer - clamped);
      const speed = 7.5 * fanRpmScale * Math.min(1, fanSpinTimer / 0.8);
      for (let i = 0; i < fanRotors.length; i++) {
        fanRotors[i]!.rotation.x += clamped * (i % 2 === 0 ? speed : -speed * 1.08);
      }
    }
    if (stormActive) {
      const m = eva.stormBeacon.material as MeshStandardMaterial;
      m.emissiveIntensity = 1.4 + 1.4 * Math.abs(Math.sin(animTime * 4.5));
    }
  };

  return {
    staticGroup,
    animatedGroup,
    colliders,
    setMolaLayer: (_mode: MolaLayerMode) => {},
    setEclssMode: (mode: EclssMode) => {
      fanRpmScale = mode === 1 ? 2.2 : mode === 2 ? 1.4 : 0.9;
      fanSpinTimer = 3.6;
    },
    setStormAlert: (active: boolean) => {
      stormActive = active;
      eva.setStormBeacon(active);
    },
    update,
    dispose: () => eva.disposeEva(),
  };
}
