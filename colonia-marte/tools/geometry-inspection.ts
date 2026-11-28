import { Mesh, type Object3D, type BufferGeometry } from "three";

export function triangleCount(root: Object3D): number {
  let count = 0;
  root.traverse(node => {
    if (node instanceof Mesh) count += (node.geometry.index?.count ?? node.geometry.getAttribute("position").count) / 3 *
      ("isInstancedMesh" in node ? (node as Mesh & { count:number }).count : 1);
  });
  return count;
}

const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);

/** Includes transforms, indices, groups and every attribute, while excluding random UUIDs. */
export function geometryHash(root: Object3D): string {
  let hash = 2166136261;
  const mixInt = (n: number) => {
    hash = Math.imul(hash ^ (n & 0xff), 16777619);
    hash = Math.imul(hash ^ ((n >>> 8) & 0xff), 16777619);
    hash = Math.imul(hash ^ ((n >>> 16) & 0xff), 16777619);
    hash = Math.imul(hash ^ ((n >>> 24) & 0xff), 16777619);
  };
  const mixNumber = (value: number) => {
    if (!Number.isFinite(value)) throw new Error("Non-finite parameter");
    f64[0] = value === 0 ? 0 : value;
    mixInt(u32[0]);
    mixInt(u32[1]);
  };
  const mixString = (text: string) => {
    mixInt(text.length);
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  };

  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    mixInt(0x4d455348);
    const elements = node.matrixWorld.elements;
    for (let i = 0; i < 16; i++) mixNumber(elements[i]);
    const geometry = node.geometry as BufferGeometry;
    const index = geometry.index;
    if (index) {
      const arr = index.array;
      mixInt(arr.length);
      for (let i = 0; i < arr.length; i++) mixInt(arr[i]);
    } else {
      mixInt(-1);
    }
    const attrNames = Object.keys(geometry.attributes).sort((a, b) => a.localeCompare(b));
    mixInt(attrNames.length);
    for (const name of attrNames) {
      const attr = geometry.attributes[name];
      mixString(name);
      mixInt(attr.itemSize);
      mixInt(attr.normalized ? 1 : 0);
      const arr = attr.array;
      mixInt(arr.length);
      for (let i = 0; i < arr.length; i++) mixNumber(arr[i]);
    }
    const groups = geometry.groups;
    mixInt(groups.length);
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      mixInt(g.start);
      mixInt(g.count);
      mixInt(g.materialIndex ?? -1);
    }
  });
  return (hash >>> 0).toString(16);
}
