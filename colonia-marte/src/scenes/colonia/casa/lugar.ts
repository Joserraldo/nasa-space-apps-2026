/** What stops her feet and how much air there is round the camera. No scene. */
import { Vector3 } from "three";
import type { Caja } from "../../jezero/recorrido";
import { camino } from "../entrada/lugar";
import { FRENTE, LITERAS, LLAVE, MESA, R, radio, YE, Z0 } from "./medidas";
export { camino };

export interface Mueble extends Caja { alto: number; desde?: number }
const caja = (x0: number, x1: number, z0: number, z1: number, alto: number): Mueble => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, rumbo: 0, medioX: (x1 - x0) / 2, medioZ: (z1 - z0) / 2, alto });
export const MUEBLES: readonly Mueble[] = [
  ...[...new Map(LITERAS.map((l) => [`${l.lado}${l.z0}`, l])).values()].map((l) => {
    const alto = LITERAS.some((o) => o.lado === l.lado && o.z0 === l.z0 && o.riel > 1.5) ? 1.90 : 1.14;
    return l.lado > 0 ? caja(FRENTE - .08, 1.8, l.z0 - .03, l.z1 + .03, alto) : caja(-1.8, -FRENTE + .08, l.z0 - .03, l.z1 + .03, alto);
  }),
  caja(MESA.x0, 1.8, MESA.z0, MESA.z1, .75),
  caja(LLAVE.x - .08, LLAVE.x + .08, LLAVE.z - .08, LLAVE.z + .08, .98),
];
/** Above zero she would be in the wall. The body radius is added by `chocar`. */
export const borde = (x: number, z: number): number => Math.max(Math.abs(x) - 1.38, z - 2.06, -2.80 - z, Math.hypot(x, Math.max(0, -1.9 - z) * 1.2) - 1.42);

const aCaja = (p: Vector3, c: Mueble): number => {
  const u = Math.abs(p.x - c.x) - c.medioX, v = Math.abs(p.z - c.z) - c.medioZ, w = Math.max((c.desde ?? 0) - p.y, p.y - c.alto);
  return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, v, w));
};
/** Metres from a place to the nearest thing, below zero inside it. */
export function aire(p: Vector3): number {
  let d = Math.min(radio(p.z) - .12 - Math.hypot(p.x, p.y - YE), Z0 - .10 - p.z, p.z + 3.0, p.y - .05, YE + R - .28 - p.y);
  for (const m of MUEBLES) d = Math.min(d, aCaja(p, m));
  return d;
}
