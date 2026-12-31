/**
 * What the outside pieces decide, without drawing anything: how dust lies on a face and is swept off, how to walk round a thing. Energy
 * and signal are decided in src/game/. Sizes in metres, angles in radians. [S] = no source yet, [D] = our design choice.
 */
export interface Punto { x: number; z: number }
export interface Vec3 { x: number; y: number; z: number }
export interface Circulo extends Punto { r: number }
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const corto = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Unit vector of something that looks `az` round from +z towards +x, and `el` up. */
export const haciaDe = (az: number, el: number): Vec3 => ({ x: Math.sin(az) * Math.cos(el), y: Math.sin(el), z: Math.cos(az) * Math.cos(el) });
export const azDe = (v: Vec3): number => Math.atan2(v.x, v.z);
export const elDe = (v: Vec3): number => Math.asin(v.y / Math.hypot(v.x, v.y, v.z));
export const punto = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

// --- solar panel --------------------------------------------------------------------------------------------------------
/** Dust on a face, in a grid: `u` from -1 (left) to 1, `v` from 0 (bottom) to 1. */
export class Capa {
  readonly d: Float32Array;
  constructor(readonly nu = 28, readonly nv = 16, inicial = 0, semilla = 1) {
    this.d = new Float32Array(nu * nv);
    let s = semilla * 7919 % 2147483646 + 1;
    const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // More at the foot, where it slides to and piles up.
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.d[j * nu + i] = Math.min(1, inicial * (1.25 - .5 * (j + .5) / nv) * (.75 + .5 * azar()));
  }
  media(): number { let s = 0; for (const x of this.d) s += x; return s / this.d.length; }
  junta(cuanto: number): void { if (cuanto <= 0) return; for (let j = 0, k = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++, k++) this.d[k] = Math.min(1, this.d[k]! + cuanto * (1.25 - .5 * (j + .5) / this.nv)); }
  /** The brush is at (`u` in metres across, `v` in metres up from the bottom edge) and has `radio`; `fuerza` is the share taken away. Returns what came off. */
  barre(u: number, v: number, radio: number, fuerza: number, ancho: number, alto: number): number {
    let sale = 0;
    for (let j = 0, k = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++, k++) {
      const dx = (i + .5) / this.nu * ancho - ancho / 2 - u, dy = (j + .5) / this.nv * alto - v, q = Math.hypot(dx, dy) / radio;
      if (q >= 1) continue;
      const x = this.d[k]! * fuerza * (1 - suave((q - .5) * 2));
      this.d[k] = this.d[k]! - x; sale += x;
    }
    return sale / this.d.length;
  }
  /** Dust left on a column of the face, `u` from `a` to `b` in metres. */
  columna(a: number, b: number, ancho: number): number {
    let s = 0, n = 0;
    for (let j = 0, k = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++, k++) { const x = (i + .5) / this.nu * ancho - ancho / 2; if (x >= a && x < b) { s += this.d[k]!; n++; } }
    return n ? s / n : 0;
  }
}

// --- getting somewhere -------------------------------------------------------------------------------------------------------
/** Way to go from `p` to `meta` round the circles in between; each is a thing she must not walk into. `margen`: half her width and a little. */
export function rodeo(p: Punto, meta: Punto, cosas: readonly Circulo[], margen = .25): Punto {
  let x = meta.x, z = meta.z, mas = Infinity;
  for (const c of cosas) {
    const r = c.r + margen, dx = meta.x - p.x, dz = meta.z - p.z, l = Math.hypot(dx, dz);
    if (l < 1e-6 || Math.hypot(meta.x - c.x, meta.z - c.z) < r - .02) continue;
    const t = ((c.x - p.x) * dx + (c.z - p.z) * dz) / (l * l);
    if (t <= 0 || t >= 1 || t * l > mas || Math.hypot(p.x + dx * t - c.x, p.z + dz * t - c.z) >= r) continue;
    mas = t * l;
    // Round it by the side the straight line already passes, on a circle a little wider than the thing.
    const de = Math.atan2(p.x - c.x, p.z - c.z), a = Math.atan2(meta.x - c.x, meta.z - c.z), lado = Math.sign(corto(a - de)) || 1;
    const paso = de + lado * Math.min(.7, Math.abs(corto(a - de)));
    x = c.x + Math.sin(paso) * (r + .08); z = c.z + Math.cos(paso) * (r + .08);
  }
  return { x, z };
}

/**
 * Which way to walk from `p`, asked to go along (`dx`, `dz`), of length one: straight on, or turned as little as it takes to pass beside the thin things that stand
 * ahead. They are too thin for how she looks where she goes, so she would push against them for ever. `junto`: from her middle to the middle of the thing as she goes by.
 * `cabe` tells whether anything else is in that way. `lado` is the side she last took: she does not change her mind in front of it. Null if there is nowhere to go.
 */
export function esquiva(p: Punto, dx: number, dz: number, palos: readonly Circulo[], junto: number, cabe: (dx: number, dz: number) => boolean, lado: 1 | -1 = 1, mira = .8): { x: number; z: number; lado: 1 | -1 } | null {
  const cerca = palos.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < mira + junto);
  const libre = (x: number, z: number) => cerca.every((c) => { const u = c.x - p.x, v = c.z - p.z, r = c.r + junto, t = u * x + v * z; return t <= 0 || t > mira || Math.abs(u * z - v * x) >= Math.min(r, Math.hypot(u, v) - 1e-6); });
  if (libre(dx, dz)) return { x: dx, z: dz, lado };
  for (let a = .1; a < 1.9; a += .1) for (const s of [lado, -lado as 1 | -1]) { const c = Math.cos(a * s), n = Math.sin(a * s), x = dx * c + dz * n, z = dz * c - dx * n; if (libre(x, z) && cabe(x, z)) return { x, z, lado: s }; }
  return null;
}

/** Nearest point of a run of posts and rope to `p`: how far along it (metres), how far off, and which way it goes there. */
export function enRuta(ruta: readonly Punto[], p: Punto): { s: number; lejos: number; x: number; z: number; dx: number; dz: number } {
  let mejor = { s: 0, lejos: Infinity, x: 0, z: 0, dx: 0, dz: 1 }, s0 = 0;
  for (let i = 0; i + 1 < ruta.length; i++) {
    const a = ruta[i]!, b = ruta[i + 1]!, ex = b.x - a.x, ez = b.z - a.z, l = Math.hypot(ex, ez), t = Math.min(1, Math.max(0, ((p.x - a.x) * ex + (p.z - a.z) * ez) / (l * l)));
    const x = a.x + ex * t, z = a.z + ez * t, lejos = Math.hypot(p.x - x, p.z - z);
    if (lejos < mejor.lejos) mejor = { s: s0 + l * t, lejos, x, z, dx: ex / l, dz: ez / l };
    s0 += l;
  }
  return mejor;
}
export function largoRuta(ruta: readonly Punto[]): number { let s = 0; for (let i = 0; i + 1 < ruta.length; i++) s += Math.hypot(ruta[i + 1]!.x - ruta[i]!.x, ruta[i + 1]!.z - ruta[i]!.z); return s; }
export function puntoEnRuta(ruta: readonly Punto[], s: number): { x: number; z: number; dx: number; dz: number } {
  let queda = Math.max(0, s);
  for (let i = 0; i + 1 < ruta.length; i++) {
    const a = ruta[i]!, b = ruta[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    if (queda <= l || i + 2 === ruta.length) { const u = Math.min(l, queda); return { x: a.x + dx * u, z: a.z + dz * u, dx, dz }; }
    queda -= l;
  }
  return { x: ruta[0]!.x, z: ruta[0]!.z, dx: 0, dz: 1 };
}
/** Which stretch of the run a place `s` metres along it is on. */
export function tramoDe(ruta: readonly Punto[], s: number): number {
  let queda = s, i = 0;
  for (; i + 2 < ruta.length; i++) { const l = Math.hypot(ruta[i + 1]!.x - ruta[i]!.x, ruta[i + 1]!.z - ruta[i]!.z); if (queda <= l) break; queda -= l; }
  return i;
}
