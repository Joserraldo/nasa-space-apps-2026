import {
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { createRendering } from "../../core/rendering";
import {
  createChamferedHolePath,
  createChamferedRectShape,
  createRoundedRectShape,
  makeMesh,
  scaleGeometryUVs,
} from "../bridge/primitives";

export {
  createChamferedHolePath,
  createChamferedRectShape,
  createRoundedRectShape,
  makeMesh,
  scaleGeometryUVs,
};

export interface BespokeRoomResult {
  group: Group;
  colliders: Object3D[];
  update: (dt: number) => void;
  calibrate: (rendering: ReturnType<typeof createRendering>) => void;
  dispose: () => void;
}

/** Extract world-space Box3 collider proxies BEFORE batching static meshes. */
export function buildColliderProxies(sources: Object3D[]): { colliders: Object3D[]; proxyGeos: BufferGeometry[] } {
  const colliders: Object3D[] = [];
  const proxyGeos: BufferGeometry[] = [];
  const size = new Vector3();
  const center = new Vector3();
  for (const col of sources) {
    col.updateMatrixWorld(true);
    const box = new Box3().setFromObject(col);
    box.getSize(size);
    box.getCenter(center);
    const geo = new BoxGeometry(Math.max(0.05, size.x), Math.max(0.05, size.y), Math.max(0.05, size.z));
    proxyGeos.push(geo);
    const proxy = new Mesh(geo);
    proxy.position.copy(center);
    proxy.updateMatrixWorld(true);
    colliders.push(proxy);
  }
  return { colliders, proxyGeos };
}

/** Merge all static meshes sharing the same material + shadow flags into lean GPU draw calls. */
export function batchStaticMeshes(source: Group, name: string): Group {
  source.updateMatrixWorld(true);
  const buckets = new Map<
    string,
    { mat: Material; cast: boolean; receive: boolean; geos: BufferGeometry[] }
  >();
  const matIds = new Map<Material, number>();
  let nextMatId = 1;
  const originals: BufferGeometry[] = [];

  source.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (Array.isArray(node.material)) return;
    const mat = node.material;
    let mid = matIds.get(mat);
    if (mid === undefined) {
      mid = nextMatId++;
      matIds.set(mat, mid);
    }
    const key = `${mid}_${node.castShadow ? 1 : 0}_${node.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, cast: node.castShadow, receive: node.receiveShadow, geos: [] };
      buckets.set(key, bucket);
    }

    originals.push(node.geometry);
    const cloned = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    cloned.applyMatrix4(node.matrixWorld);

    if (!cloned.attributes.normal) cloned.computeVertexNormals();
    const posCount = cloned.attributes.position.count;
    if (!cloned.attributes.uv) {
      cloned.setAttribute("uv", new BufferAttribute(new Float32Array(posCount * 2), 2));
    }
    for (const attrName of Object.keys(cloned.attributes)) {
      if (attrName !== "position" && attrName !== "normal" && attrName !== "uv") {
        cloned.deleteAttribute(attrName);
      }
    }
    bucket.geos.push(cloned);
  });

  const batched = new Group();
  batched.name = name;

  for (const { mat, cast, receive, geos } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new Mesh(merged, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    batched.add(mesh);
  }

  for (const geo of new Set(originals)) geo.dispose();
  return batched;
}
