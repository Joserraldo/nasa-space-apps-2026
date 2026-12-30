/**
 * Loose stones, from the size of a nut to a football: the shapes of `piedras.ts`, half sunk, gathered in patches. The whole plain has them, but only
 * the ones round her are drawn. Each square of ground always gives the same stones, so they are there when she comes back.
 */
import { Matrix4, Quaternion, Vector3, type BatchedMesh, type Color, type Material } from "three";
import { noise } from "../../environment/noise";
import { arribaDe, FORMAS as MOLDES, lote, perfil, tallar, tono as tonoDe, type Perfil } from "./piedras";
const CELDA = 4, ALCANCE = 17, FORMAS = MOLDES.length, GRANDE = .06, CABEN = 900;
interface China { x: number; y: number; z: number; r: number; ancho: number; alto: number; giro: number; forma: number; m: Matrix4; tono: Color }
type Suelo = (x: number, z: number) => number;
export class Chinas {
  /** All of them in one call. */
  readonly malla: BatchedMesh; private ids: number[]; private puestas = 0; private celdas = new Map<string, China[]>(); private perfiles: Perfil[]; private x = NaN; private z = NaN;
  /** `cabe` says whether a stone of this size may lie there. */
  constructor(private suelo: Suelo, material: Material, private cabe: (x: number, z: number, r: number) => boolean, guardar: <T extends { dispose(): void }>(x: T) => T) {
    const geos = Array.from({ length: FORMAS * 2 }, (_, k) => tallar(k % FORMAS, k < FORMAS ? 4 : 2));
    this.perfiles = geos.slice(0, FORMAS).map(perfil);
    ({ malla: this.malla, ids: this.ids } = lote(geos, CABEN, material, guardar));
    geos.forEach((g) => g.dispose());
    for (let i = 0; i < CABEN; i++) this.malla.setVisibleAt(this.malla.addInstance(this.ids[0]!), false);
    this.malla.castShadow = true;
  }
  private celda(i: number, j: number): China[] {
    const k = `${i},${j}`, hay = this.celdas.get(k); if (hay) return hay;
    let s = Math.abs((i * 73856093) ^ (j * 19349663)) % 2147483646 + 1; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, l: China[] = [], q = new Quaternion(), e = new Vector3(), t = new Vector3(), v = new Vector3(); azar(); azar();
    for (let n = 0; n < 15; n++) {
      const x = (i + azar()) * CELDA, z = (j + azar()) * CELDA, monton = noise(x * .35, z * .35, 21) >= .46 + .25 * azar(), r = .022 + .16 * azar() ** 5 + .03 * azar();
      const giro = azar() * 6.283; q.setFromAxisAngle(e.set(0, 1, 0), giro); t.set(r, r * (.7 + .45 * azar()), r);
      const f = Math.floor(azar() * FORMAS), y = this.suelo(x, z) - t.y * .12 * azar(), tono = tonoDe(azar(), azar());
      if (monton && this.cabe(x, z, r)) l.push({ x, y, z, r, ancho: r, alto: t.y, giro, forma: f + (r > GRANDE ? 0 : FORMAS), m: new Matrix4().compose(v.set(x, y, z), q, t), tono });
    }
    this.celdas.set(k, l); return l;
  }
  /** Someone has moved the ground: they are laid out again. */
  olvidar(): void { this.celdas.clear(); this.x = NaN; }
  seguir(x: number, z: number): void {
    if (Math.hypot(x - this.x, z - this.z) < 2) return;
    this.x = x; this.z = z; const a = Math.ceil(ALCANCE / CELDA), i = Math.floor(x / CELDA), j = Math.floor(z / CELDA), antes = this.puestas; let n = 0;
    for (let u = -a; u <= a; u++) for (let w = -a; w <= a; w++) for (const o of this.celda(i + u, j + w)) if (Math.hypot(o.x - x, o.z - z) < ALCANCE && n < CABEN) {
      this.malla.setGeometryIdAt(n, this.ids[o.forma]!); this.malla.setMatrixAt(n, o.m); this.malla.setColorAt(n, o.tono); this.malla.setVisibleAt(n++, true);
    }
    for (let k = n; k < antes; k++) this.malla.setVisibleAt(k, false);
    this.puestas = n;
  }
  /** Height of the ground with the stones on it. */
  sobre = (x: number, z: number): number => {
    let h = this.suelo(x, z); const i = Math.floor(x / CELDA), j = Math.floor(z / CELDA);
    for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { if ((u && Math.abs((u > 0 ? i + 1 : i) * CELDA - x) > .3) || (w && Math.abs((w > 0 ? j + 1 : j) * CELDA - z) > .3)) continue; for (const o of this.celda(i + u, j + w)) {
      const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz >= o.r * o.r) continue;
      const c = Math.cos(o.giro), s = Math.sin(o.giro), top = arribaDe(this.perfiles[o.forma % FORMAS]!, (dx * c - dz * s) / o.ancho, (dx * s + dz * c) / o.ancho);
      if (top > 0) h = Math.max(h, o.y + o.alto * top);
    } }
    return h;
  };
}
