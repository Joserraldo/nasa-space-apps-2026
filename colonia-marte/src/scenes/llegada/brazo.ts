/**
 * What the right hand does in the greenhouse, written as the place its palm must be; the arm of the person follows.
 * Positions are metres in the frame of the body: x to the right, y up, -z forward.
 */
import { GRAVEDAD } from "../../game/fisica-marte";
import { mezcla } from "./recorrido";

export type V3 = [number, number, number];
/** From the base of the tin to where the palm holds it. */
export const ALTO_AGARRE = .055;
/** Seconds of the planting gesture. The sprout is let go five centimetres above its place. */
export const CAIDA = .05, SUELTA = 1.5, TOCA = SUELTA + Math.sqrt(2 * CAIDA / GRAVEDAD);
/** Seconds of the valve gesture: the hand arrives, turns the wheel and lets go. */
export const LLEGA_LLAVE = 1.1, FIN_GIRO = 2;
export const ARO = .045;
const DESDE = .6, HASTA = -1.15;

const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const entre = (a: V3, b: V3, t: number): V3 => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];

export interface Gesto {
  /** Centre of the palm, and where fingers and thumb point. */
  palma: V3; dedos: V3; pulgar: V3;
  /** 0 open, 1 fist. */
  cierre: number;
  /** 1 obeys the gesture, 0 hangs free. */
  peso: number;
  /** Lean of the trunk (radians) and bend of the knees (metres) that help the reach. */
  inclina: number; baja: number;
}
const LLEVA = { dedos: [-.45, .05, -.89] as V3, pulgar: [0, 1, .05] as V3 };

/** Carries the tin over the cup, lowers it, opens the fingers, draws back and lets the arm hang. */
export function plantarMano(t: number, lleva: V3, hueco: V3): Gesto {
  const sobre = suma(hueco, [0, ALTO_AGARRE + .15, 0]), cerca = suma(hueco, [0, ALTO_AGARRE + CAIDA, 0]), libre = suma(cerca, [.07, .07, .09]);
  const cuerpo = mezcla(0, 1, t / 1.2) * (1 - mezcla(0, 1, (t - 1.95) / 1.1)), g = { ...LLEVA, inclina: .42 * cuerpo, baja: .055 * cuerpo };
  if (t < .85) { const p = entre(lleva, sobre, t / .85); p[1] += Math.sin(Math.PI * t / .85) * .03; return { ...g, palma: p, cierre: .5, peso: 1 }; }
  if (t < SUELTA) return { ...g, palma: entre(sobre, cerca, (t - .85) / (SUELTA - .95)), cierre: .5, peso: 1 };
  const cierre = mezcla(.5, .10, (t - SUELTA) / .22);
  if (t < 1.85) return { ...g, palma: cerca, cierre, peso: 1 };
  return { ...g, palma: entre(cerca, libre, (t - 1.85) / .5), cierre, peso: 1 - mezcla(0, 1, (t - 2.2) / .9) };
}

/** Angle of the wheel, turned by the hand and by nothing else. */
export const anguloLlave = (t: number) => (HASTA - DESDE) * mezcla(0, 1, (t - LLEGA_LLAVE) / (FIN_GIRO - LLEGA_LLAVE));

/** Reaches for the wheel, holds its rim, turns it and returns. */
export function llaveMano(t: number, rueda: V3): Gesto {
  const a = DESDE + anguloLlave(t), c = Math.cos(a), s = Math.sin(a);
  const aro = suma(rueda, [ARO * c, ARO * s, 0]), antes = suma(aro, [.05, .01, .09]);
  const fuera = t - FIN_GIRO - .12, cuerpo = mezcla(0, 1, t / LLEGA_LLAVE) * (1 - mezcla(0, 1, fuera / 1.2));
  const g = { dedos: [-.30 * c, -.30 * s, -.95] as V3, pulgar: [-s, c, 0] as V3, inclina: .20 * cuerpo, baja: 0 };
  if (t < LLEGA_LLAVE) return { ...g, palma: entre(antes, aro, (t - .7) / .4), cierre: mezcla(.12, .62, (t - .85) / .25), peso: mezcla(0, 1, t / .75) };
  if (fuera < 0) return { ...g, palma: aro, cierre: .62, peso: 1 };
  return { ...g, palma: entre(aro, antes, fuera / .35), cierre: mezcla(.62, .12, fuera / .2), peso: 1 - mezcla(0, 1, (fuera - .2) / .9) };
}
