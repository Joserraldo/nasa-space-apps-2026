/** What the house is set to: curtains, window cover, lights and grille, and how each one travels to where it was left. No scene. */
import { ancho } from "./cortina";
import { FRENTE, LITERAS, TAPA, VENTANA_EN, SUBE_VENTANA, type Litera } from "./medidas";

export interface Mueve { v: number; meta: number; /** Full travel per second. */ por: number; /** Slows it while her hand lags behind. */ ritmo: number }
const mueve = (v: number, por: number): Mueve => ({ v, meta: v, por, ritmo: 1 });
export function crearEstado() {
  return {
    cortinas: LITERAS.map((l) => mueve(l.abierta, .42)),
    /** 0 shut, 1 open. */
    tapa: mueve(1, .55),
    /** 0 daylight, 1 warm light. */
    luz: mueve(0, .55),
    lectura: mueve(0, 4),
    /** 1 the louvres are open and air comes out. */
    rejilla: mueve(1, 1.4),
  };
}
export type Estado = ReturnType<typeof crearEstado>;
export function avanzar(e: Estado, dt: number): void {
  for (const m of [...e.cortinas, e.tapa, e.luz, e.lectura, e.rejilla]) { const d = m.meta - m.v, p = m.por * m.ritmo * dt; m.v = Math.abs(d) <= p ? m.meta : m.v + Math.sign(d) * p; }
}
/** z of the leading edge of a curtain: where the hand takes it. */
export function borde(l: Litera, a: number): number { const w = ancho(a, l.z1 - l.z0); return l.junta === "z0" ? l.z0 + w : l.z1 - w; }
/** Where her hand takes it: a tab near the lower end for the upper bunks, at waist height for the low ones. */
export const altoTirador = (l: Litera): number => (l.base > 1 ? 1.18 : .80);
export const xRiel = (l: Litera, u = 1): number => l.lado * (FRENTE - .055 - .022 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
/** The handle of the window cover when it is open `a`: on the far half of the disc, under its middle. */
export function manija(a: number): { x: number; y: number; z: number } {
  const t = a * TAPA.abre, c = Math.cos(SUBE_VENTANA), s = Math.sin(SUBE_VENTANA), hz = VENTANA_EN.z - TAPA.radio - .02, largo = .43, baja = .15, fuera = .09;
  // Hinge on the wall, turned about the up tangent of the window; `dentro` is how far the handle has come into the room.
  const dentro = largo * Math.sin(t) + fuera * Math.cos(t), z = hz + largo * Math.cos(t) - fuera * Math.sin(t);
  return { x: VENTANA_EN.x - c * dentro + s * baja, y: VENTANA_EN.y - s * dentro - c * baja, z };
}
