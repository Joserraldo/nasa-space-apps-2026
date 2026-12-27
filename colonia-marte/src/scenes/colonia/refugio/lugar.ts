/** What stops her feet and how much air there is round the camera. No scene. */
import { Vector3 } from "three";
import type { Redondo } from "../../jezero/recorrido";
import { camino } from "../entrada/lugar";
import { ALTO, BANCO, BOLSA, CAJON, enColumna, MEDIDOR, PUERTA, type Sitio } from "./medidas";
export { camino };
export const REDONDOS: readonly Redondo[] = [{ x: 0, z: 0, r: BANCO.fuera }];
const [cx, , cz] = enColumna(CAJON.columna, (CAJON.x0 + CAJON.x1) / 2 + .05, 0, BOLSA.r - 1.74);
/** The same with the drawer left open: her boots do not go into it. */
export const CON_CAJON: readonly Redondo[] = [...REDONDOS, { x: cx, z: cz, r: .12 }];
/** Zero at the face of the full bags; the body is added by `chocar`. */
export const borde = (x: number, z: number): number => Math.hypot(x, z) - (BOLSA.r - .065);
export function aire(p: Vector3): number {
  const r = Math.hypot(p.x, p.z), dy = Math.max(0, p.y - BANCO.alto - .02), asiento = Math.hypot(Math.max(0, r - BANCO.fuera), dy);
  const poste = Math.hypot(Math.max(0, r - (p.y < BANCO.respaldo + .1 ? .30 : MEDIDOR.radio + .03)));
  const hoja = p.z > 0 && Math.abs(p.x) < PUERTA.r + .1 ? PUERTA.z - .20 - p.z : 9;
  return Math.min(BOLSA.r - .13 - r, ALTO - .12 - p.y, p.y - .05, asiento, poste, hoja);
}
const VUELTA = Math.PI * 2;
/** The next place to go for on the way to `s`: round the bench, never through it. */
export function rodeo(p: { x: number; z: number }, s: Sitio): Sitio {
  const a = Math.atan2(p.x, p.z), b = Math.atan2(s.x, s.z), d = ((b - a) % VUELTA + VUELTA * 1.5) % VUELTA - Math.PI;
  if (Math.abs(d) < .42) return s; const c = a + Math.sign(d) * .42, r = 1.28; return { x: r * Math.sin(c), z: r * Math.cos(c), rumbo: s.rumbo };
}
