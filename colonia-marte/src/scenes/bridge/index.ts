import { missionShell } from "../bespoke/mission-shell";
import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  Group,
  Mesh,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { buildAirlockAssembly } from "./airlock";
import { buildBridgeFurniture } from "./furniture";
import { buildBridgeLighting } from "./hull-ceiling";
import { BRIDGE_DIMS } from "./hull-floor";
import { buildFullTransverseHullRib, buildHullBulkheads, buildNorthMarsCupola } from "./hull-walls";
import {
  attachBridgeInteractions,
  type BridgeInteractiveActions,
  type BridgeInteractionController,
  type BridgeSceneContext,
} from "./interactions";
import type { EclssMode, MolaLayerMode } from "./live-screens";
import { applyBespokeBridgeCalibration, batchStaticBridgeMeshes } from "./rendering-guards";
import { buildBridgeSpaceEnvironment } from "./space";
import { createBridgeMaterials } from "./textures";

export { applyBespokeBridgeCalibration };
export type { BridgeSceneContext };

export interface BespokeBridgeResult {
  group: Group;
  colliders: Object3D[];
  actions: BridgeInteractiveActions;
  update: (dt: number) => void;
  attachInteractions: (
    camera: PerspectiveCamera,
    canvas: HTMLCanvasElement,
    layer: HTMLElement,
    isMainPromptActive: () => boolean,
    context?: BridgeSceneContext,
  ) => BridgeInteractionController;
  dispose: () => void;
}

/**
 * Assemble the modular sculpted `nw-15` Puente de mando spacecraft bridge.
 * Delegates room architecture (`hull.ts`), reusable kit widgets (`primitives.ts`),
 * flight deck (`cockpit.ts`), stations (`stations.ts`), niches (`bulkhead-bays.ts`),
 * airlock (`airlock.ts`), space (`space.ts`), and WebGL/AO guards (`rendering-guards.ts`).
 */
export function buildBespokeBridge(): BespokeBridgeResult {
  const mats = createBridgeMaterials();
  const geometryRoot = new Group();
  geometryRoot.name = "bespoke_nw15_bridge_raw";

  const architecture = missionShell("nw15", mats);
  geometryRoot.add(architecture.group);
  geometryRoot.add(buildNorthMarsCupola(mats));
  geometryRoot.add(buildHullBulkheads(mats));


  for (const rz of [2.00, 3.66, 6.26]) {
    const rib = buildFullTransverseHullRib(mats);
    rib.position.set(BRIDGE_DIMS.W / 2, 0, rz);
    geometryRoot.add(rib);
  }

  const airlock = buildAirlockAssembly(mats);
  airlock.staticGroup.position.set(5.00, 0, 7.99);
  airlock.staticGroup.rotation.y = Math.PI;
  geometryRoot.add(airlock.staticGroup);
  airlock.animatedGroup.position.set(5.00, 0, 7.99);
  airlock.animatedGroup.rotation.y = Math.PI;

  const furniture = buildBridgeFurniture(mats);
  geometryRoot.add(furniture.staticGroup);

  geometryRoot.updateMatrixWorld(true);
  const colliders: Object3D[] = [];
  const proxySize = new Vector3();
  const proxyCenter = new Vector3();
  const proxyGeos: BufferGeometry[] = [];
  for (const col of furniture.colliders) {
    const box = new Box3().setFromObject(col);
    box.getSize(proxySize);
    box.getCenter(proxyCenter);
    const sx = Math.max(0.24, proxySize.x - 0.04);
    const sz = Math.max(0.24, proxySize.z - 0.04);
    const proxyGeo = new BoxGeometry(sx, proxySize.y, sz);
    proxyGeos.push(proxyGeo);
    const proxy = new Mesh(proxyGeo);
    proxy.position.copy(proxyCenter);
    proxy.updateMatrixWorld(true);
    colliders.push(proxy);
  }

  const batchedMeshes = batchStaticBridgeMeshes(geometryRoot);
  const space = buildBridgeSpaceEnvironment();

  const group = new Group();
  group.name = "bespoke_nw15_bridge";
  group.add(space.group, batchedMeshes, airlock.animatedGroup, furniture.animatedGroup, buildBridgeLighting());

  let molaMode: MolaLayerMode = 0;
  let eclssMode: EclssMode = 0;

  const actions: BridgeInteractiveActions = {
    triggerAirlock: () => airlock.triggerTestCycle(),
    cycleMola: () => {
      molaMode = ((molaMode + 1) % 3) as MolaLayerMode;
      mats.liveScreens.setMolaLayer(molaMode);
      furniture.setMolaLayer(molaMode);
      return molaMode;
    },
    cycleEclss: () => {
      eclssMode = ((eclssMode + 1) % 3) as EclssMode;
      mats.liveScreens.setEclssMode(eclssMode);
      furniture.setEclssMode(eclssMode);
      return eclssMode;
    },
    triggerDsnPing: (station) => mats.liveScreens.triggerDsnPing(station),
    setStormAlert: (active) => {
      mats.liveScreens.setStormAlert(active);
      furniture.setStormAlert(active);
    },
  };

  const update = (dt: number) => {
    space.update(dt);
    airlock.update(dt, (testing, kpa) => mats.liveScreens.setAirlockState(testing, kpa));
    furniture.update(dt);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const pg of proxyGeos) pg.dispose();
    space.dispose();
    airlock.dispose();
    furniture.dispose();
    architecture.dispose();
    mats.dispose();
  };

  return {
    group,
    colliders,
    actions,
    update,
    attachInteractions: (camera, canvas, layer, isMainPromptActive, context) =>
      attachBridgeInteractions(actions, camera, canvas, layer, group, isMainPromptActive, context),
    dispose,
  };
}
