/**
 * The way Perseverance came: its tracks, from the foot of the south wall to where it stands, with two bends. Near her they are pressed in the
 * sand one tread at a time (huellas.ts); far away, where a tread is less than a point of the picture, a coarse map gives their shade.
 */
import { DataTexture, LinearFilter, RedFormat, UnsignedByteType, Vector4 } from "three";
import { noise } from "../../environment/noise";
import type { Huellas } from "./huellas";
import { EJES } from "./perseverance";
import { ROVER } from "./recorrido";

export interface Paso { x: number; z: number; rumbo: number; s: number }
/** Metres of tracks, the last ones worn by the wind, and between treads: 48 round a wheel of 52.5 cm. */
export const LARGO = 27, TACO = Math.PI * .525 / 48;
const GASTA = 8;
/** Where the middle of the rover was, from now backwards. */
export function camino(cada: number): Paso[] {
  const l: Paso[] = [], e = .01; let x: number = ROVER.en[0], z: number = ROVER.en[1], r: number = ROVER.rumbo, sigue = cada, volvio = false;
  l.push({ x, z, rumbo: r, s: 0 });
  for (let s = e; s < LARGO; s += e) {
    // Straight to its place; before that a bend of 3 m, and before that another, wider, the other way.
    if (s > 1.5 && !volvio) { r += e / 3; volvio = r >= 1.25; } else if (s > 12) r = Math.max(.65, r - e / 6);
    x += Math.sin(r) * e; z += Math.cos(r) * e;
    if (s >= sigue) { l.push({ x, z, rumbo: r, s }); sigue += cada; }
  }
  return l;
}
const CAMINO = camino(.25);
/** Metres from the middle of its way. */
export const aRodada = (x: number, z: number): number => { let d = Infinity; for (const p of CAMINO) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
/** Whether the wheels went over it. */
export const bajoRueda = (x: number, z: number): boolean => { const d = aRodada(x, z); return d > .80 && d < 1.45; };

/** Every tread of every wheel. All of them steer, so front and rear go over the same line; the middle ones run a little further out. */
export function tacos(): { x: number; z: number; rumbo: number }[] {
  const l: { x: number; z: number; rumbo: number }[] = [];
  const [delante, medio] = EJES, antes: Paso[] = [], c0 = Math.cos(ROVER.rumbo), s0 = Math.sin(ROVER.rumbo);
  for (let s = delante[2]; s < 0; s += TACO) antes.push({ x: ROVER.en[0] + s0 * s, z: ROVER.en[1] + c0 * s, rumbo: ROVER.rumbo, s });
  for (const p of [...antes, ...camino(TACO)]) for (const [ancho, , desde] of [delante, medio]) for (const lado of [-1, 1]) {
    if (p.s < desde) continue;
    const u = lado * ancho, x = p.x + u * Math.cos(p.rumbo), z = p.z - u * Math.sin(p.rumbo);
    // The wind fills the oldest ones, here and there first.
    if (noise(x * 1.1, z * 1.1, 17) < (p.s - (LARGO - GASTA)) / GASTA) continue;
    l.push({ x, z, rumbo: p.rumbo });
  }
  return l;
}
const PUNTOS = 512;
export class Rodada {
  readonly mapa: DataTexture; readonly uniformes;
  constructor(huellas: Huellas) {
    const l = tacos(), xs = l.map((o) => o.x), zs = l.map((o) => o.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), medio = Math.max(b - a, d - c) / 2 + 1, cx = (a + b) / 2, cz = (c + d) / 2, v = new Uint8Array(PUNTOS * PUNTOS), px = 2 * medio / PUNTOS;
    for (const o of l) {
      huellas.rueda(o.x, o.z, o.rumbo, .46, TACO * 2);
      for (let k = -.165; k < .17; k += px / 2) { const i = Math.floor((o.x + k * Math.cos(o.rumbo) - cx + medio) / px), j = Math.floor((o.z - k * Math.sin(o.rumbo) - cz + medio) / px); v[j * PUNTOS + i] = 200; }
    }
    this.mapa = new DataTexture(v, PUNTOS, PUNTOS, RedFormat, UnsignedByteType); this.mapa.minFilter = this.mapa.magFilter = LinearFilter; this.mapa.needsUpdate = true;
    this.uniformes = { tRodada: { value: this.mapa }, uRodada: { value: new Vector4(cx, cz, medio, 0) } };
  }
  dispose(): void { this.mapa.dispose(); }
}
