/** Pieces of many materials gathered in one mesh: colour, metal and wear travel with each point, so a whole room is a handful of draws. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, LatheGeometry, Matrix4, Mesh, Quaternion, TubeGeometry, Vector2, Vector3, type Material } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** `metal`: 0 paint or cloth, 1 bare metal. `gasto`: how much its edges are rubbed. `brillo`: 0 dull, 1 polished or wet. */
/** `chapa`: which fine sheet work it carries, see `chapa.ts`: 1 round wall, 2 parting wall, 3 pushed face of a leaf; 4 is window glass. It travels inside `brillo`. */
export interface Hecho { color: string; metal?: number; gasto?: number; brillo?: number; chapa?: 1 | 2 | 3 | 4 }
/** What things here are made of. Start from these; a new one goes here too. */
export const HECHOS = {
  /** Painted panel, the light one of the walls. */ blanca: { color: "#d9d2c6", metal: 0, gasto: .55, brillo: .25 },
  aluminio: { color: "#a9a9ab", metal: .85, gasto: .4, brillo: .5 },
  acero: { color: "#8d8f96", metal: 1, gasto: .6, brillo: .75 },
  /** Handrails and what is to be grabbed. */ agarre: { color: "#d9a23a", metal: 0, gasto: .9, brillo: .35 },
  /** Handles that must be found first. */ roja: { color: "#b8402c", metal: 0, gasto: .85, brillo: .35 },
  azul: { color: "#3d6a94", metal: 0, gasto: .7, brillo: .3 },
  goma: { color: "#2e2a30", metal: 0, gasto: .1, brillo: .1 },
  tela: { color: "#cfc5b4", metal: 0, gasto: 0, brillo: 0 },
  oscuro: { color: "#4a4650", metal: .3, gasto: .7, brillo: .3 },
  laton: { color: "#b08a4a", metal: 1, gasto: .4, brillo: .7 },
} as const satisfies Record<string, Hecho>;

export class Obra {
  private piezas: BufferGeometry[] = [];
  /** Adds a piece; its geometry is taken as it is and may be thrown away afterwards. */
  pon(g: BufferGeometry, h: Hecho, m?: Matrix4): this {
    const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    q.morphAttributes = {}; q.clearGroups();
    if (!q.getAttribute("normal")) q.computeVertexNormals(); if (m) q.applyMatrix4(m);
    // A mirrored piece turns its faces round.
    if (m && m.determinant() < 0) for (const k of ["position", "normal"]) { const a = q.getAttribute(k); for (let i = 0; i + 2 < a.count; i += 3) { const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1); a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z); } }
    const n = q.getAttribute("position").count, c = new Color(h.color), col = new Float32Array(n * 3), hecho = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); hecho.set([h.metal ?? 0, h.gasto ?? 0, (h.brillo ?? 0) + 2 * (h.chapa ?? 0)], i * 3); }
    q.setAttribute("color", new BufferAttribute(col, 3)); q.setAttribute("aHecho", new BufferAttribute(hecho, 3)); this.piezas.push(q); return this;
  }
  /** Another piece of work, whole, set somewhere. */
  suma(o: Obra, m?: Matrix4): this { for (const p of o.piezas) this.piezas.push(m ? p.clone().applyMatrix4(m) : p); return this; }
  get triangulos(): number { return this.piezas.reduce((s, p) => s + p.getAttribute("position").count / 3, 0); }
  malla(material: Material, guardar: <T extends { dispose(): void }>(x: T) => T): Mesh {
    const g = guardar(mergeGeometries(this.piezas)!); g.computeBoundingSphere(); const m = new Mesh(g, material); m.castShadow = m.receiveShadow = true; this.piezas = []; return m;
  }
}
const Y = new Vector3(0, 1, 0);
export const en = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1): Matrix4 => { const m = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).scale(new Vector3(s, s, s)); return m.setPosition(x, y, z); };
/** On the curved wall at angle `a` and height `y`, `dentro` metres in: +z of the piece looks to the middle of the room. */
export const enMuro = (radio: number, a: number, y: number, dentro = 0): Matrix4 => en((radio - dentro) * Math.sin(a), y, (radio - dentro) * Math.cos(a), 0, a + Math.PI);
/** Box with worked edges: nothing real has a perfect corner. */
export const caja = (x: number, y: number, z: number, canto = .006): BufferGeometry => canto > 0 ? new RoundedBoxGeometry(x, y, z, 2, Math.min(canto, x / 2.01, y / 2.01, z / 2.01)) : new BoxGeometry(x, y, z);
/** Turned piece along +y from its outline [radius, height]. */
export const torno = (perfil: readonly (readonly [number, number])[], lados = 32): BufferGeometry => new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), lados);
/** Pipe or cable through these points, with round bends. */
export const tubo = (puntos: readonly (readonly [number, number, number])[], radio: number, lados = 10, tension = .5): BufferGeometry => { const c = new CatmullRomCurve3(puntos.map((p) => new Vector3(...p)), false, "catmullrom", tension); return new TubeGeometry(c, Math.max(4, Math.round(c.getLength() / .04)), radio, lados); };
/** Rigid pipe: straight runs and elbows of radius `codo`. */
export function cano(puntos: readonly (readonly [number, number, number])[], radio: number, codo = radio * 3, lados = 12): BufferGeometry {
  const p = puntos.map((q) => new Vector3(...q)), via: Vector3[] = [p[0]!.clone()];
  for (let i = 1; i < p.length - 1; i++) { const a = p[i]!, d0 = p[i - 1]!.clone().sub(a), d1 = p[i + 1]!.clone().sub(a), k = Math.min(codo, d0.length() * .45, d1.length() * .45), A = a.clone().addScaledVector(d0.normalize(), k), B = a.clone().addScaledVector(d1.normalize(), k); for (let t = 0; t <= 6; t++) { const u = t / 6; via.push(A.clone().multiplyScalar((1 - u) ** 2).addScaledVector(a, 2 * u * (1 - u)).addScaledVector(B, u * u)); } }
  via.push(p[p.length - 1]!.clone()); const g: BufferGeometry[] = [];
  // Rings along the way, each square to it.
  const pos: number[] = [], nor: number[] = [], ind: number[] = [], q = new Quaternion(), dir = new Vector3(), antes = Y.clone(), giro = new Quaternion(), v = new Vector3();
  via.forEach((c, i) => { dir.copy(via[Math.min(i + 1, via.length - 1)]!).sub(via[Math.max(0, i - 1)]!).normalize(); q.setFromUnitVectors(antes, dir); giro.premultiply(q); antes.copy(dir); for (let k = 0; k < lados; k++) { const a = k / lados * Math.PI * 2; v.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(giro); nor.push(v.x, v.y, v.z); pos.push(c.x + v.x * radio, c.y + v.y * radio, c.z + v.z * radio); } });
  for (let i = 0; i + 1 < via.length; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; ind.push(a, a + lados, b, b, a + lados, b + lados); }
  const t = new BufferGeometry(); t.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); t.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); t.setIndex(ind); g.push(t); return t;
}
/** Socket head screw; it sticks out along +z. */
export const tornillo = (r = .009): BufferGeometry => torno([[0, -.002], [r, -.002], [r, r * .7], [r * .86, r * .85], [r * .52, r * .85], [r * .46, r * .35], [0, r * .35]], 10).rotateX(Math.PI / 2);
export const varilla = (r: number, largo: number, lados = 14): BufferGeometry => new CylinderGeometry(r, r, largo, lados);
/** The same surface seen from its other side: faces and normals turned. */
export function alReves(g: BufferGeometry): BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g.clone(), n = q.getAttribute("normal"), p = q.getAttribute("position");
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  for (const a of [p, n]) for (let i = 0; i + 2 < a.count; i += 3) { const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1); a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z); }
  return q;
}
