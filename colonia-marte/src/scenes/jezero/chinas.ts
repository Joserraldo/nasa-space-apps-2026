/**
 * Loose stones, from the size of a nut to a football: broken planes worn at the corners, half sunk, gathered in patches. The whole plain has them, but only
 * the ones round her are drawn. Each square of ground always gives the same stones, so they are there when she comes back.
 */
import { Color, IcosahedronGeometry, InstancedMesh, Matrix4, Quaternion, Vector3, type Material } from "three";
import { noise } from "../../environment/noise";
const CELDA = 4, ALCANCE = 17, FORMAS = 7, GRANDE = .06, CABEN = 420;
interface China { x: number; y: number; z: number; r: number; alto: number; forma: number; m: Matrix4; tono: Color }
type Suelo = (x: number, z: number) => number;
/** A stone of its own: a ball cut by planes. `detalle` splits its faces. */
function forma(f: number, detalle: number): IcosahedronGeometry {
  let s = 77 + f * 131; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, v = new Vector3(), g = new IcosahedronGeometry(1, detalle), p = g.getAttribute("position");
  const planos = Array.from({ length: 9 + f }, () => ({ n: new Vector3(azar() - .5, (azar() - .5) * .9, azar() - .5).normalize(), d: .52 + .36 * azar() }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let k = 1.05;
    for (const { n, d } of planos) { const c = v.dot(n); if (c > .05) { const w = d / c; k = Math.min(k, w) - Math.max(0, .06 - Math.abs(k - w)) * .35; } }
    k += (noise(v.x * 5 + 3, v.y * 5 + v.z * 4, f) - .5) * .09 + (noise(v.x * 13, v.z * 13 + v.y * 9, f + 9) - .5) * .035; p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals(); return g;
}
export class Chinas {
  readonly mallas: InstancedMesh[]; private celdas = new Map<string, China[]>(); private x = NaN; private z = NaN;
  /** `cabe` says whether a stone of this size may lie there. */
  constructor(private suelo: Suelo, material: Material, private cabe: (x: number, z: number, r: number) => boolean, guardar: <T extends { dispose(): void }>(x: T) => T) {
    this.mallas = Array.from({ length: FORMAS * 2 }, (_, k) => { const m = guardar(new InstancedMesh(guardar(forma(k % FORMAS, k < FORMAS ? 5 : 2)), material, CABEN)); m.setColorAt(0, new Color()); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; });
  }
  private celda(i: number, j: number): China[] {
    const k = `${i},${j}`, hay = this.celdas.get(k); if (hay) return hay;
    let s = Math.abs((i * 73856093) ^ (j * 19349663)) % 2147483646 + 1; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, l: China[] = [], q = new Quaternion(), e = new Vector3(), t = new Vector3(), v = new Vector3(); azar(); azar();
    for (let n = 0; n < 15; n++) {
      const x = (i + azar()) * CELDA, z = (j + azar()) * CELDA, monton = noise(x * .35, z * .35, 21) >= .40 + .25 * azar(), r = .022 + .16 * azar() ** 5 + .03 * azar();
      q.setFromAxisAngle(e.set(azar() - .5, 3, azar() - .5).normalize(), azar() * 6.283); t.set(r * (.8 + .5 * azar()), r * (.55 + .35 * azar()), r * (.8 + .5 * azar()));
      const f = Math.floor(azar() * FORMAS), y = this.suelo(x, z) + t.y * (.05 + .25 * azar()), tono = new Color().setHSL(.02 + .03 * azar(), .16 + .22 * azar(), .20 + .26 * azar() ** 1.5);
      if (monton && this.cabe(x, z, r)) l.push({ x, y, z, r: (t.x + t.z) / 2 * .84, alto: t.y * .80, forma: f + (r > GRANDE ? 0 : FORMAS), m: new Matrix4().compose(v.set(x, y, z), q, t), tono });
    }
    this.celdas.set(k, l); return l;
  }
  /** Someone has moved the ground: they are laid out again. */
  olvidar(): void { this.celdas.clear(); this.x = NaN; }
  seguir(x: number, z: number): void {
    if (Math.hypot(x - this.x, z - this.z) < 2) return;
    this.x = x; this.z = z; const n = this.mallas.map(() => 0), a = Math.ceil(ALCANCE / CELDA), i = Math.floor(x / CELDA), j = Math.floor(z / CELDA);
    for (let u = -a; u <= a; u++) for (let w = -a; w <= a; w++) for (const o of this.celda(i + u, j + w)) if (Math.hypot(o.x - x, o.z - z) < ALCANCE && n[o.forma]! < CABEN) { this.mallas[o.forma]!.setMatrixAt(n[o.forma]!, o.m); this.mallas[o.forma]!.setColorAt(n[o.forma]!++, o.tono); }
    this.mallas.forEach((m, k) => { m.count = n[k]!; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; });
  }
  /** Height of the ground with the stones on it. */
  sobre = (x: number, z: number): number => {
    let h = this.suelo(x, z); const i = Math.floor(x / CELDA), j = Math.floor(z / CELDA);
    for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { if ((u && Math.abs((u > 0 ? i + 1 : i) * CELDA - x) > .3) || (w && Math.abs((w > 0 ? j + 1 : j) * CELDA - z) > .3)) continue; for (const o of this.celda(i + u, j + w)) { const d = (x - o.x) ** 2 + (z - o.z) ** 2; if (d < o.r * o.r) h = Math.max(h, o.y + o.alto * Math.sqrt(1 - d / (o.r * o.r))); } }
    return h;
  };
}
