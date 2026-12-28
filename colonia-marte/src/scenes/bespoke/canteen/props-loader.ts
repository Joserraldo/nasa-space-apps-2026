import {
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  TextureLoader,
  Vector3,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export type CanteenHeroAsset = "chair" | "food-tray" | "harvest-crate" | "dispenser" | "habitat";

const ASSET_URLS: Record<CanteenHeroAsset, string> = {
  habitat: "/models/props/v32/canteen-habitat.gltf",
  chair: "/models/props/canteen-chair.glb",
  "food-tray": "/models/props/canteen-food-tray.glb",
  "harvest-crate": "/models/props/v24/canteen-cosecha.glb",
  dispenser: "/models/props/canteen-dispenser.glb",
};

interface CachedSubMesh {
  mesh: Mesh;
  localMatrix: Matrix4;
}

const templateCache = new Map<CanteenHeroAsset, Promise<CachedSubMesh[]>>();

function loadTemplate(asset: CanteenHeroAsset): Promise<CachedSubMesh[]> {
  let promise = templateCache.get(asset);
  if (!promise) {
    promise = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ASSET_URLS[asset]).then((gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      const subs: CachedSubMesh[] = [];
      root.traverse((obj: Object3D) => {
        if (!(obj instanceof Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof MeshStandardMaterial) {
            if (/Laminado|C3 \| Visor/.test(m.name)) {
              if ("transmission" in m) m.transmission = 0;
              m.transparent = true;
              m.opacity = .16;
              m.depthWrite = false;
              m.color.set("#90cde8");
            }
            m.envMapIntensity = 0.85;
            m.needsUpdate = true;
          }
        }
        if (obj.name.startsWith("Distrito_") && obj.material instanceof MeshStandardMaterial) {
          const {color,map,side,vertexColors}=obj.material;
          obj.material=new MeshBasicMaterial({color,map,side,vertexColors});
        }
        subs.push({ mesh: obj, localMatrix: obj.matrixWorld.clone() });
      });
      return subs;
    });
    templateCache.set(asset, promise);
    void promise.catch(() => {
      if (templateCache.get(asset) === promise) templateCache.delete(asset);
    });
  }
  return promise;
}

export async function preloadCanteen(): Promise<void> {
  await Promise.all([loadTemplate("habitat"), loadTemplate("harvest-crate")]);
}

// Materiales compartidos por todas las instancias. La vista previa funciona sin red.
const upgrading = new WeakSet<MeshStandardMaterial>();
async function refineSurface(material: MeshStandardMaterial) {
  const preview = material.roughnessMap;
  const url = material.userData.detail;
  if (!preview || !url || upgrading.has(material)) return;
  upgrading.add(material);
  try {
    const detail = await new TextureLoader().loadAsync(url);
    detail.flipY = preview.flipY;
    detail.wrapS = preview.wrapS;
    detail.wrapT = preview.wrapT;
    material.roughnessMap = detail;
    if (material.metalnessMap === preview) material.metalnessMap = detail;
    preview.dispose();
  } catch {
    upgrading.delete(material);
  }
}

export interface CanteenMountSpec {
  asset: CanteenHeroAsset;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}

/**
 * Mount sculpted Blender GLB hero props using GPU InstancedMesh per sub-mesh primitive,
 * collapsing 17+ prop clones into lean instanced draw calls while keeping 100% Blender fidelity.
 */
export function mountCanteenBlenderProps(
  holder: Group,
  specs: readonly CanteenMountSpec[],
  isDisposed: () => boolean,
  onReady?: () => void,
): void {
  if (typeof window === "undefined" || typeof fetch === "undefined") return;

  const grouped = new Map<CanteenHeroAsset, CanteenMountSpec[]>();
  for (const spec of specs) {
    const list = grouped.get(spec.asset) ?? [];
    list.push(spec);
    grouped.set(spec.asset, list);
  }

  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const instMat = new Matrix4();
  const combined = new Matrix4();

  for (const [asset, list] of grouped) {
    const castsShadow = asset !== "habitat";
    void loadTemplate(asset)
      .then((subs) => {
        if (isDisposed()) return;
        const batches = new Map<string,CachedSubMesh[]>();
        for (const sub of subs) {
          const key = sub.mesh.name.startsWith("Huerto_")
            ? `${sub.mesh.geometry.uuid}:${sub.mesh.material instanceof MeshStandardMaterial ? sub.mesh.material.uuid : sub.mesh.uuid}`
            : sub.mesh.uuid;
          const batch = batches.get(key) ?? [];
          batch.push(sub);
          batches.set(key,batch);
        }
        for (const batch of batches.values()) {
          const sub = batch[0]!;
          const im = new InstancedMesh(sub.mesh.geometry, sub.mesh.material, list.length*batch.length);
          im.castShadow = castsShadow || (asset === "habitat" && !/^(Jezero_Regolito|Piso|Distrito_|Huerto_)/.test(sub.mesh.name));
          im.receiveShadow = true;
          im.name = asset === "habitat" ? sub.mesh.name : asset;
          for (let i = 0; i < list.length; i++) {
            const spec = list[i]!;
            pos.set(spec.position[0], spec.position[1], spec.position[2]);
            quat.setFromEuler(new Euler(0, spec.rotationY ?? 0, 0));
            const s = spec.scale ?? 1;
            scl.set(s, s, s);
            instMat.compose(pos, quat, scl);
            for (const [j,part] of batch.entries()) {
              combined.multiplyMatrices(instMat, part.localMatrix);
              im.setMatrixAt(i*batch.length+j, combined);
            }
          }
          im.computeBoundingSphere();
          im.instanceMatrix.needsUpdate = true;
          im.matrixAutoUpdate = false;
          im.updateMatrix();
          holder.add(im);
        }
        onReady?.();
        if (asset === "habitat") {
          for (const { mesh } of subs) {
            if (mesh.material instanceof MeshStandardMaterial) void refineSurface(mesh.material);
          }
        }
      })
      .catch((error) => {
        if (!isDisposed()) console.warn("Canteen model unavailable", asset, error);
      });
  }
}
