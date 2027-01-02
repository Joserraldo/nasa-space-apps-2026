/** The shortest way on foot between two places outside, round what does not move: the rope, which is a wall but for its opening, the house with its steps, and the boxes. No scene. */
import type { Caja } from "../../jezero/recorrido";
import type { Punto } from "./fisica";

/** From the rope to the places by which it is gone round; what is kept from its posts; and from her middle to a box, going by and at its corners. */
const AL_LADO = .6, DE_POSTE = .3, /** Stretches lap over each other at a post, or a line right through it would touch neither. */ SOLAPA = .02, JUNTO = .26, ESQUINA = .42;
type Muro = readonly [Punto, Punto];
const cruzan = (a: Punto, b: Punto, c: Punto, d: Punto): boolean => {
  const lado = (p: Punto, q: Punto, r: Punto) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
};
/** Whether the straight way from `a` to `b` goes through a box made `mas` metres wider all round. */
function corta(a: Punto, b: Punto, c: Caja, mas: number): boolean {
  const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), ax = a.x - c.x, az = a.z - c.z, dx = b.x - a.x, dz = b.z - a.z; let entra = 0, sale = 1;
  for (const [o, d, m] of [[ax * k - az * s, dx * k - dz * s, c.medioX + mas], [ax * s + az * k, dx * s + dz * k, c.medioZ + mas]] as const) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o) >= m) return false; continue; }
    const p = (-m - o) / d, q = (m - o) / d; entra = Math.max(entra, Math.min(p, q)); sale = Math.min(sale, Math.max(p, q));
  }
  return entra < sale;
}
/** Metres from a place to the side of a box, the way boxes are widened; under zero, inside. */
function hastaLa(p: Punto, c: Caja): number { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), x = p.x - c.x, z = p.z - c.z; return Math.max(Math.abs(x * k - z * s) - c.medioX, Math.abs(x * s + z * k) - c.medioZ); }
const lejos = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Senda {
  private readonly justos: Muro[] = [];
  private readonly muros: Muro[] = [];
  private readonly pasos: Punto[] = [];
  /** Metres between places that see each other. */
  private readonly entre: number[][];
  private readonly cajas: readonly Caja[];
  constructor(ruta: readonly Punto[], hueco: number, cosas: readonly Caja[] = []) {
    // The posts take room too: between one of them and a box she may not fit.
    const cajas = this.cajas = [...cosas, ...ruta.map((p) => ({ ...p, rumbo: 0, medioX: .01, medioZ: .01 }))];
    const n = ruta.length - 1, pasos: Punto[] = [], va = (i: number) => { const a = ruta[i]!, b = ruta[i + 1]!, l = lejos(a, b); return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; };
    for (let i = 0; i < n; i++) if (i !== hueco) { const a = ruta[i]!, b = ruta[i + 1]!, d = va(i), p = i === 0 || i - 1 === hueco ? DE_POSTE : SOLAPA, q = i === n - 1 || i + 1 === hueco ? DE_POSTE : SOLAPA, largo = (p: number, q: number): Muro => [{ x: a.x - d.x * p, z: a.z - d.z * p }, { x: b.x + d.x * q, z: b.z + d.z * q }]; this.justos.push(largo(SOLAPA, SOLAPA)); this.muros.push(largo(p, q)); }
    for (let i = 0; i <= n; i++) {
      const c = ruta[i]!, a = va(Math.max(0, i - 1)), b = va(Math.min(n - 1, i)), l = Math.hypot(a.x + b.x, a.z + b.z), x = (a.x + b.x) / l, z = (a.z + b.z) / l;
      for (const s of [-1, 1]) pasos.push({ x: c.x - z * AL_LADO * s, z: c.z + x * AL_LADO * s });
      if (i === 0 || i === n) { const s = i ? 1 : -1; pasos.push({ x: c.x + x * AL_LADO * s, z: c.z + z * AL_LADO * s }); }
    }
    const h = va(hueco), a = ruta[hueco]!, b = ruta[hueco + 1]!; for (const s of [-1, 1]) pasos.push({ x: (a.x + b.x) / 2 - h.z * AL_LADO * s, z: (a.z + b.z) / 2 + h.x * AL_LADO * s });
    for (const c of cosas) { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo); for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = i * (c.medioX + ESQUINA), v = j * (c.medioZ + ESQUINA); pasos.push({ x: c.x + u * k + v * s, z: c.z - u * s + v * k }); } }
    this.pasos = pasos.filter((p) => !cajas.some((c) => corta(p, p, c, JUNTO)) && !this.muros.some(([c, d]) => { const l = lejos(c, d), t = Math.min(1, Math.max(0, ((p.x - c.x) * (d.x - c.x) + (p.z - c.z) * (d.z - c.z)) / (l * l))); return Math.hypot(p.x - c.x - (d.x - c.x) * t, p.z - c.z - (d.z - c.z) * t) < JUNTO; }));
    this.entre = this.pasos.map((p) => this.pasos.map((q) => (this.ve(p, q) ? lejos(p, q) : Infinity)));
  }
  private ve(a: Punto, b: Punto): boolean { return !this.muros.some(([c, d]) => cruzan(a, b, c, d)) && !this.cajas.some((c) => corta(a, b, c, JUNTO)); }
  /** From where she is, which can be right against something: she can always go on as near to it as she is, or as what she goes to is, not nearer. */
  private alcanza(p: Punto, b: Punto): boolean {
    return !this.justos.some(([c, d]) => cruzan(p, b, c, d)) && !this.cajas.some((c) => corta(p, b, c, Math.min(JUNTO - .02, hastaLa(p, c) - .005, hastaLa(b, c) - .005)));
  }
  /** Where to go first from `p` to get to `meta`: there, if nothing is in between. */
  hacia(p: Punto, meta: Punto): Punto {
    if (this.alcanza(p, meta)) return meta;
    const { pasos, entre } = this, largo = pasos.map((q) => (this.alcanza(meta, q) ? lejos(q, meta) : Infinity)), hecho = pasos.map(() => false);
    for (;;) {
      let i = -1; largo.forEach((l, k) => { if (!hecho[k] && l < Infinity && (i < 0 || l < largo[i]!)) i = k; }); if (i < 0) break; hecho[i] = true;
      entre[i]!.forEach((l, k) => { if (largo[i]! + l < largo[k]!) largo[k] = largo[i]! + l; });
    }
    let mejor = meta, nota = Infinity; pasos.forEach((q, k) => { const d = lejos(p, q), l = largo[k]! + d; if (l < nota && d > .02 && this.alcanza(p, q)) { nota = l; mejor = q; } });
    return mejor;
  }
}
