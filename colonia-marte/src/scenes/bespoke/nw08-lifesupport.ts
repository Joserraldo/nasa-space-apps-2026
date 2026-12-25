import { missionShell } from "./mission-shell";
import { CylinderGeometry, Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, makeMesh, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import { buildCentralWaterTriad, buildElectrolyzerCabinet } from "./nw08/eclss-hardware";
import {
  buildLifeSupportBulkheads,
  buildLifeSupportLighting,
  NW08_DIMS,
} from "./nw08/hull-and-lighting";
import { createLifeSupportScreens } from "./nw08/screens";
import { buildTacticalPodium } from "./nw12/stations";
import { buildHydroponicPlanter } from "./nw16/galley-veggie";
import { buildEmergencyScrubberUnit, buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW08_DIMS;

export function applyBespokeLifeSupportCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-08` Life Support — Oxygen & Water (12 x 8 x 3.04 m).
 * Features central pressurized H2O triad dais, 4 North O2 electrolyzer & Sabatier recycler cabinets,
 * West Jezero Mars vista window, twin East CDRA scrubbers & clean ECLSS telemetry.
 */
export function buildBespokeLifeSupportRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "ECLSS LIFE SUPPORT",
    airlockSubtitle: "O₂    +    H₂O     /     NW-08",
    airlockAccent: "#56d6ff",
  });
  const screens = createLifeSupportScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw08_lifesupport_raw";
  const colliderSources: Object3D[] = [];

  // 1. Grating Floor, Monolithic Bulkheads with West Mars Vista & Sculpted Louvered Ceiling Dome
  const architecture = missionShell("nw08", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildLifeSupportBulkheads(mats, screens.marsVistaMat));

  // 2. South Chamfered Airlock + North-East Flush Service Hatch
  const southAirlock = buildAirlockAssembly(mats);
  southAirlock.staticGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.staticGroup.rotation.y = Math.PI;
  rawStatic.add(southAirlock.staticGroup);

  southAirlock.animatedGroup.position.set(5.00, 0, D - 0.01);
  southAirlock.animatedGroup.rotation.y = Math.PI;

  const neHatch = buildRearSealedHatch(mats);
  neHatch.position.set(9.00, 0, 0.02);
  rawStatic.add(neHatch);

  // 3. HERO 1 — Central Pressurized Sapphire Water Tank Triad on Octagonal Hydraulic Dais
  const triad = buildCentralWaterTriad(mats);
  triad.position.set(6.00, 0, 3.92);
  rawStatic.add(triad);
  colliderSources.push(triad);

  // 4. HERO 2 — North Wall O2 Electrolyzer & Sabatier Water-Recycler Bank + Overhead Collector Bar
  const bankSpecs: Array<[number, "oxygen" | "recycler"]> = [
    [2.65, "oxygen"],
    [4.05, "recycler"],
    [5.45, "oxygen"],
    [6.85, "recycler"],
  ];
  for (const [bx, mode] of bankSpecs) {
    const unit = buildElectrolyzerCabinet(mats, mode);
    unit.position.set(bx, 0, 0.56);
    rawStatic.add(unit);
    colliderSources.push(unit);
  }
  const manifoldBar = makeMesh(
    new CylinderGeometry(0.042, 0.042, 4.70, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  manifoldBar.position.set(4.75, 2.54, 0.56);
  rawStatic.add(manifoldBar);

  // 5. Flanking West Telemetry Workstations (clear of panoramic Mars window!) + Monitoring Podium
  const deskNW = buildSculptedWorkstation(mats, screens.o2Screen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskNW.position.set(1.04, 0, 1.30);
  deskNW.rotation.y = Math.PI / 2;
  rawStatic.add(deskNW);
  colliderSources.push(deskNW);

  const deskSW = buildSculptedWorkstation(mats, screens.waterScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskSW.position.set(1.04, 0, 6.66);
  deskSW.rotation.y = Math.PI / 2;
  rawStatic.add(deskSW);
  colliderSources.push(deskSW);

  const podium = buildTacticalPodium(mats, screens.waterScreen);
  podium.position.set(3.35, 0, 5.55);
  podium.rotation.y = 2.48;
  rawStatic.add(podium);
  colliderSources.push(podium);

  // 6. East Twin CDRA Scrubber Pods, ECLSS Wall Telemetry Board & Botanical Planter
  for (const ez of [2.45, 4.95]) {
    const pod = buildEmergencyScrubberUnit(mats);
    pod.position.set(W - 0.54, 0, ez);
    pod.rotation.y = -Math.PI / 2;
    rawStatic.add(pod);
    colliderSources.push(pod);
  }

  const eastBoard = buildWallBoard(mats, 1.72, 1.00, screens.eclssWallBoard, true);
  eastBoard.position.set(W - 0.02, 1.50, 3.70);
  eastBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastBoard);

  const northGuide = buildWallBoard(mats, 1.48, 0.88, screens.bioWaterGuide, false);
  northGuide.position.set(10.88, 1.46, 0.02);
  rawStatic.add(northGuide);

  const nwAcoustic = buildSculptedAcousticPanel(mats, 1.26, 0.72);
  nwAcoustic.position.set(1.12, 1.46, 0.02);
  rawStatic.add(nwAcoustic);

  const planter = buildHydroponicPlanter(mats);
  planter.position.set(11.05, 0, 6.45);
  rawStatic.add(planter);
  colliderSources.push(planter);

  // 7. South Recessed Safety Alcove, CTB Filter Bay & Mobility Handrails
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
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw08_lifesupport_batched");

  const group = new Group();
  group.name = "bespoke_nw08_lifesupport";
  group.add(batchedStatic, southAirlock.animatedGroup, buildLifeSupportLighting());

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
    calibrate: applyBespokeLifeSupportCalibration,
    dispose,
  };
}
