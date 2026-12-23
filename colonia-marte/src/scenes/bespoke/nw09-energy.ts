import { missionShell } from "./mission-shell";
import { CylinderGeometry, Group, Mesh, type Object3D } from "three";
import type { createRendering } from "../../core/rendering";
import { buildAirlockAssembly } from "../bridge/airlock";
import { batchStaticMeshes, buildColliderProxies, makeMesh, type BespokeRoomResult } from "./geometry";
import { applyBespokeRoomCalibration } from "./hull-kit";
import { createCoreAerospaceMaterials } from "./materials";
import {
  buildEnergyBulkheads,
  buildEnergyLighting,
  NW09_DIMS,
} from "./nw09/hull-and-lighting";
import { buildBatteryPowerRack, buildEnergyShieldCore } from "./nw09/power-hardware";
import { createEnergyRoomScreens } from "./nw09/screens";
import { buildTacticalPodium } from "./nw12/stations";
import { buildRearSealedHatch } from "./nw17/shelter-stations";
import {
  buildCtbCargoRack,
  buildSafetyStation,
  buildSculptedAcousticPanel,
  buildWallBoard,
  buildWallHandrail,
} from "./props-kit";
import { buildSculptedWorkstation } from "./vista-kit";

const { W, D } = NW09_DIMS;

export function applyBespokeEnergyCalibration(rendering: ReturnType<typeof createRendering>): void {
  applyBespokeRoomCalibration(rendering, "#151110");
}

/**
 * Assemble modular Subnautica-grade `nw-09` Colony Energy & Shield Room (12 x 8 x 3.04 m).
 * Features central sculpted Kilopower & Magnetic Shield Core with manual breaker lever,
 * 4 North Li-Ion battery storage racks, West Jezero Mars vista window & balanced telemetry.
 */
export function buildBespokeEnergyRoom(): BespokeRoomResult {
  const mats = createCoreAerospaceMaterials({
    airlockTitle: "ENERGY & SHIELD CORE",
    airlockSubtitle: "MICRO-GRID NW-09   HIGH VOLTAGE 101.3 kPa",
    airlockAccent: "#f2ac3e",
  });
  const screens = createEnergyRoomScreens();

  const rawStatic = new Group();
  rawStatic.name = "bespoke_nw09_energy_raw";
  const colliderSources: Object3D[] = [];

  // 1. Grating Floor, Monolithic Bulkheads with West Mars Vista & Sculpted Ceiling Coffer
  const architecture = missionShell("nw09", mats);
  rawStatic.add(architecture.group);
  rawStatic.add(buildEnergyBulkheads(mats, screens.marsVistaMat));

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

  // 3. HERO 1 — Central Kilopower & Electromagnetic Shield Core with Manual Breaker Lever
  const core = buildEnergyShieldCore(mats);
  core.position.set(5.65, 0, 3.75);
  rawStatic.add(core);
  colliderSources.push(core);

  // 4. HERO 2 — North Wall High-Density Battery Bank + Overhead Busbar Collector Duct
  const rackSpecs: Array<[number, "nominal" | "charging"]> = [
    [2.75, "nominal"],
    [4.00, "charging"],
    [5.25, "nominal"],
    [6.50, "charging"],
  ];
  for (const [rx, mode] of rackSpecs) {
    const rack = buildBatteryPowerRack(mats, mode);
    rack.position.set(rx, 0, 0.56);
    rawStatic.add(rack);
    colliderSources.push(rack);
  }
  const busbar = makeMesh(
    new CylinderGeometry(0.042, 0.042, 4.30, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  busbar.position.set(4.62, 2.54, 0.56);
  rawStatic.add(busbar);

  // 5. Flanking West Power & Shield Operator Desks (clear of panoramic Mars window!) + Podium
  const deskNW = buildSculptedWorkstation(mats, screens.gridScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskNW.position.set(1.04, 0, 1.30);
  deskNW.rotation.y = Math.PI / 2;
  rawStatic.add(deskNW);
  colliderSources.push(deskNW);

  const deskSW = buildSculptedWorkstation(mats, screens.shieldScreen, {
    width: 1.38,
    withChair: true,
    chairOffsetZ: 0.66,
  });
  deskSW.position.set(1.04, 0, 6.66);
  deskSW.rotation.y = Math.PI / 2;
  rawStatic.add(deskSW);
  colliderSources.push(deskSW);

  const podium = buildTacticalPodium(mats, screens.gridScreen);
  podium.position.set(8.55, 0, 2.45);
  podium.rotation.y = -0.66;
  rawStatic.add(podium);
  colliderSources.push(podium);

  // 6. East Twin Inverter Racks + Main Energy Telemetry Wall Board + North Protocol Guide
  for (const [ez, mode] of [
    [2.35, "nominal"],
    [5.65, "charging"],
  ] as const) {
    const inv = buildBatteryPowerRack(mats, mode);
    inv.position.set(W - 0.56, 0, ez);
    inv.rotation.y = -Math.PI / 2;
    rawStatic.add(inv);
    colliderSources.push(inv);
  }

  const eastBoard = buildWallBoard(mats, 1.72, 1.00, screens.energyWallBoard, true);
  eastBoard.position.set(W - 0.02, 1.50, 4.00);
  eastBoard.rotation.y = -Math.PI / 2;
  rawStatic.add(eastBoard);

  const northGuide = buildWallBoard(mats, 1.48, 0.88, screens.powerGuideBoard, false);
  northGuide.position.set(10.88, 1.46, 0.02);
  rawStatic.add(northGuide);

  const nwAcoustic = buildSculptedAcousticPanel(mats, 1.26, 0.72);
  nwAcoustic.position.set(1.12, 1.46, 0.02);
  rawStatic.add(nwAcoustic);

  // 7. South Recessed Safety Alcove, CTB Tool Bay & Mobility Handrails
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
  const batchedStatic = batchStaticMeshes(rawStatic, "bespoke_nw09_energy_batched");

  const group = new Group();
  group.name = "bespoke_nw09_energy";
  group.add(batchedStatic, southAirlock.animatedGroup, buildEnergyLighting());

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
    calibrate: applyBespokeEnergyCalibration,
    dispose,
  };
}
