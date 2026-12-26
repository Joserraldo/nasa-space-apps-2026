/**
 * Where exactly a house can stand near the place that was chosen: on ground with nothing on it, neither rocks nor the old rover, with room to walk round it, and turned
 * so that the Sun falls on the side the child will see. The nearer to the place, the better.
 */
import { SOL } from "./acuarela";
import { ROVER, type Punto2, type Redondo } from "./recorrido";
import { borde, enExplanada, type Explanada } from "./terreno";
export const EXPLANADA = { medioX: 3.0, medioZ: 5.1 } as const;
/** From the middle of the clearing to the origin of the house, along its own axis. */
export const ATRAS = 1.2;
/** Places used by the scene, in the axes of the house: where she appears, and where the camera looks from while she fills it. */
const PISADAS = [[4.2, 5.7, .9], [2.6, 3.8, .7], [0, 7.4, .9], [7.3, 3.9, .8]] as const;
export interface Lugar { x: number; z: number; rumbo: number; estorbos: number }
export function lugarDeCasa([cx, cz]: Punto2, rocas: readonly Redondo[]): Lugar {
  const cerca = [...rocas.filter((o) => Math.hypot(o.x - cx, o.z - cz) < 24), { x: ROVER.en[0], z: ROVER.en[1], r: 2.3 }], sol = Math.hypot(SOL.x, SOL.z); let mejor: Lugar | null = null, nota = -Infinity;
  for (let d = 0; d <= 12; d += 1.5) for (let a = 0; a < (d ? 12 : 1); a++) for (let k = 0; k < 24; k++) {
    const x = cx + Math.sin(a / 12 * Math.PI * 2) * d, z = cz + Math.cos(a / 12 * Math.PI * 2) * d, rumbo = k / 24 * Math.PI * 2, c = Math.cos(rumbo), s = Math.sin(rumbo);
    const lado = (c * SOL.x - s * SOL.z) / sol, frente = s * SOL.x + c * SOL.z > 0 ? 0 : .35, luz = -Math.abs(lado - .80) - frente - d * .07; if (luz <= nota) continue;
    const e: Explanada = { x, z, rumbo, ...EXPLANADA, y: 0 }, en = (u: number, w: number): Punto2 => [x + u * c + (w - ATRAS) * s, z - u * s + (w - ATRAS) * c];
    let estorbos = 0; for (const o of cerca) { if (enExplanada(e, o.x, o.z) > 0 || Math.hypot(o.x - x, o.z - z) < o.r + 3) estorbos++; for (const [u, w, r] of PISADAS) { const p = en(u, w); if (Math.hypot(o.x - p[0], o.z - p[1]) < o.r + r) estorbos++; } }
    for (const [u, w] of [[-3, -4], [3, -4], [-3, 6.3], [3, 6.3], [0, 7.6]] as const) if (borde(...en(u, w)) > -.4) estorbos++;
    const n = luz - estorbos * 3; if (n > nota) { nota = n; mejor = { x, z, rumbo, estorbos }; }
  }
  return mejor!;
}
