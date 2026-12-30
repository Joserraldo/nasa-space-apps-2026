/**
 * Pale paving of the plain, as in the pictures of the crater floor: one flat bed of rock cracked into uneven pieces, with sand in the cracks.
 * Each piece is nearly level with the ground, leans a little, and some have one side already under the sand.
 */
import { cuadricula } from "./cuadricula";
import { BufferAttribute, BufferGeometry, Mesh, type Material } from "three";
import { noise } from "../../environment/noise";
import { SITIOS, type Punto2 } from "./recorrido";

/** Highest the edge of a stone stands over the ground (a little more in its middle, where the ground bends under it): she walks over them as over the ground itself. */
export const SALE = .022;
const RADIO = 8.5, CELDA = .82;
export interface Losa { centro: Punto2; borde: Punto2[]; inclina: Punto2; alto: number }

/** Half of the plane that is nearer to `a` than to `b`, cut from a polygon; `grieta` is the width left between them. */
function cortar(p: Punto2[], a: Punto2, b: Punto2, grieta: number): Punto2[] {
  const nx = b[0] - a[0], nz = b[1] - a[1], l = Math.hypot(nx, nz), lado = (q: Punto2) => ((q[0] - (a[0] + b[0]) / 2) * nx + (q[1] - (a[1] + b[1]) / 2) * nz) / l + grieta / 2;
  return p.flatMap((q, i) => {
    const r = p[(i + 1) % p.length]!, d = lado(q), e = lado(r), sale: Punto2[] = d <= 0 ? [q] : [];
    if (d * e < 0) { const t = d / (d - e); sale.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); }
    return sale;
  });
}

export function trazarLosas(): Losa[] {
  let s = 91;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, [cx, cz] = SITIOS["llanura-central"].en, puntos: Punto2[] = [], n = Math.ceil(RADIO / CELDA) + 1;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    // A piece missing from the grid leaves room for its neighbours to be larger.
    const p: Punto2 = [cx + (i + (azar() - .5) * .95) * CELDA, cz + (j + (azar() - .5) * .95) * CELDA];
    if (azar() > .26) puntos.push(p);
  }
  const losas: Losa[] = [];
  for (const c of puntos) {
    const lejos = Math.hypot(c[0] - cx, c[1] - cz), tapa = noise(c[0] / 2.6, c[1] / 2.6, 77), suerte = azar(), giro = azar() * 6.3, alto = .004 + .014 * azar(), pende = .004 + .012 * azar();
    // Sand covers whole patches, more of them away from the middle.
    if (lejos > RADIO || tapa + .15 * suerte < .28 + .34 * (lejos / RADIO) ** 2) continue;
    let p: Punto2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [c[0] + x! * CELDA * 1.25, c[1] + z! * CELDA * 1.25] as Punto2);
    for (const o of puntos) if (o !== c && Math.hypot(o[0] - c[0], o[1] - c[1]) < CELDA * 4) p = cortar(p, c, o, .05 + .07 * suerte);
    // Worn corners and a broken edge.
    p = p.flatMap((q, i) => { const r = p[(i + 1) % p.length]!; return [.16, .5, .84].map((t) => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t] as Punto2); });
    p = p.map(([x, z]) => { const k = .86 + .14 * noise(x * 6, z * 6, 13); return [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]; });
    if (p.length > 8) losas.push({ centro: c, borde: p, inclina: [Math.cos(giro) * pende, Math.sin(giro) * pende], alto });
  }
  return losas;
}

/** Height of a stone over the ground, before it is cut by `SALE`. */
const cuanto = ({ centro: [cx, cz], inclina, alto }: Losa, x: number, z: number) => Math.min(SALE, alto + (x - cx) * inclina[0] + (z - cz) * inclina[1]);

/** The ground with the stones on it. */
/** `quitada` says which ones are no longer there. */
export function sobreLosas(suelo: (x: number, z: number) => number, quitada: (x: number, z: number) => boolean = () => false): (x: number, z: number) => number {
  const l = trazarLosas().map((o) => ({ ...o, r: Math.max(...o.borde.map(([x, z]) => Math.hypot(x - o.centro[0], z - o.centro[1]))) })), cerca = cuadricula(l, ({ centro, r }) => ({ x: centro[0], z: centro[1], r }));
  return (x, z) => {
    const y = suelo(x, z), o = cerca(x, z).find(({ centro, borde, r }) => Math.hypot(x - centro[0], z - centro[1]) < r && !quitada(centro[0], centro[1]) && borde.reduce((dentro, q, i) => {
      const s = borde[(i + 1) % borde.length]!;
      return (q[1] > z) !== (s[1] > z) && x < (s[0] - q[0]) * (z - q[1]) / (s[1] - q[1]) + q[0] ? !dentro : dentro;
    }, false));
    return o ? Math.max(y, y + cuanto(o, x, z)) : y;
  };
}

export function losas(suelo: (x: number, z: number) => number, material: Material, guardar: <T extends { dispose(): void }>(x: T) => T): Mesh {
  const g = guardar(new BufferGeometry());
  trazarEn(g, suelo);
  const m = new Mesh(g, material);
  m.receiveShadow = true;
  return m;
}
/** Draws them again, for a ground that has changed. */
export function trazarEn(g: BufferGeometry, suelo: (x: number, z: number) => number, quitada: (x: number, z: number) => boolean = () => false): void {
  const p: number[] = [];
  for (const losa of trazarLosas()) {
    if (quitada(losa.centro[0], losa.centro[1])) continue;
    const { centro: [cx, cz], borde } = losa, cota = (x: number, z: number) => suelo(x, z) + cuanto(losa, x, z);
    const c = [cx, cota(cx, cz), cz], arriba = borde.map(([x, z]) => [x, cota(x, z), z]);
    const abajo = borde.map(([x, z]) => { const a = cx + (x - cx) * 1.07, b = cz + (z - cz) * 1.07; return [a, suelo(a, b) - .05, b]; });
    borde.forEach((_, i) => {
      const k = (i + 1) % borde.length, a = arriba[i]!, b = arriba[k]!, d = abajo[i]!, e = abajo[k]!;
      p.push(...c, ...b, ...a, ...a, ...b, ...d, ...b, ...e, ...d);
    });
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
}
