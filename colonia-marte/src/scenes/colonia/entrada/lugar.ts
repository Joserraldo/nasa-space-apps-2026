/** Where things are when they move: a point of a leaf that swings, what stops her, and how much air there is round the camera. No scene. */
import { Vector3 } from "three";
import type { Caja } from "../../jezero/recorrido";
import { ABIERTA, ALTO, ESCOTILLA, HOJA, MAMPARO, PASO, R, type Cual } from "./medidas";

/** Metres from the plane of the seal to the pin on which a leaf really turns (`escotilla.ts`). */
const EJE = .07;
const signo = (c: Cual) => -Math.sign(ESCOTILLA[c].gozne);
/** A point of the leaf open `abre`: `s` metres from the hinge towards the free edge, `n` out of its face on the side it opens to, at height `y`. */
export function enHoja(cual: Cual, abre: number, s: number, n: number, y: number, salida: Vector3): Vector3 {
  const e = ESCOTILLA[cual], t = abre * ABIERTA[cual], c = Math.cos(t), b = Math.sin(t), g = signo(cual);
  const m = n - EJE; return salida.set(e.gozne + g * (s * c - m * b), y, e.z + e.hacia * (EJE + s * b + m * c));
}
/** Heading of who looks straight at the face of the leaf from the side it opens to. */
export function deFrente(cual: Cual, abre: number, desdeAtras = false): number {
  const e = ESCOTILLA[cual], t = abre * ABIERTA[cual], k = desdeAtras ? 1 : -1, nx = -signo(cual) * Math.sin(t) * k, nz = e.hacia * Math.cos(t) * k; return Math.atan2(-nx, -nz);
}
export function cajaHoja(cual: Cual, abre: number): Caja {
  const e = ESCOTILLA[cual], t = abre * ABIERTA[cual], v = enHoja(cual, abre, Math.abs(e.gozne), .06, 0, new Vector3()); return { x: v.x, z: v.z, rumbo: Math.atan2(-e.hacia * Math.sin(t), signo(cual) * Math.cos(t)), medioX: HOJA.radio, medioZ: .10 };
}
/** What of the walls is in the way of her feet: the parting wall at both sides of its opening, and the frame of the way out. */
const PIE = .66;
export const MUROS: readonly Caja[] = [-1, 1].map((l) => ({ x: l * (PIE + (R - PIE) / 2), z: MAMPARO.z, rumbo: 0, medioX: (R - PIE) / 2, medioZ: MAMPARO.grueso / 2 + .03 }));
/** Beyond this she would be outside, or inside the wall. */
export const borde = (x: number, z: number): number => Math.max(Math.hypot(x, z) - (R - .09), z - (ESCOTILLA.afuera.z - .10));
/** The sill she steps over. */
export const UMBRAL = .03;
export const piso = (x: number, z: number): number => (Math.abs(x) < PASO.radio && (Math.abs(z - MAMPARO.z) < .11 || Math.abs(z - ESCOTILLA.afuera.z) < .07) ? UMBRAL : 0);

const caja = (p: Vector3, c: Caja, y0: number, y1: number): number => {
  const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), dx = p.x - c.x, dz = p.z - c.z, u = Math.abs(dx * k - dz * s) - c.medioX, v = Math.abs(dx * s + dz * k) - c.medioZ, w = Math.max(y0 - p.y, p.y - y1);
  return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(0, Math.max(u, v, w));
};
/** Metres from a place to the nearest thing, below zero inside it. `estorbos`: boxes with the height of their top. */
export function aire(p: Vector3, hojas: readonly Caja[], estorbos: readonly (Caja & { alto: number })[]): number {
  const hueco = Math.hypot(p.x, p.y - PASO.centro) - (PASO.radio - .02), dz = Math.abs(p.z - MAMPARO.z) - (MAMPARO.grueso / 2 + .04);
  let d = Math.min(R - .13 - Math.hypot(p.x, p.z), ESCOTILLA.afuera.z - .06 - p.z, p.y - .05, ALTO - .14 - p.y, hueco > 0 ? (dz > 0 ? dz : Math.max(dz, -hueco)) : dz > 0 ? Math.hypot(dz, hueco) : -hueco);
  for (const h of hojas) d = Math.min(d, caja(p, h, 0, PASO.centro + HOJA.radio));
  for (const e of estorbos) d = Math.min(d, caja(p, e, 0, e.alto));
  return d;
}
const _p = new Vector3();
/** From `a` towards `b`, how far a ball can go, from 0 to 1. */
export function camino(a: Vector3, b: Vector3, radio: number, mide: (p: Vector3) => number): number {
  const l = a.distanceTo(b); if (l < 1e-4) return 1; let t = 0;
  for (let i = 0; i < 28 && t < l; i++) { const d = mide(_p.copy(a).lerp(b, t / l)) - radio; if (d < .004) break; t += Math.max(.02, d); }
  return Math.min(1, t / l);
}
