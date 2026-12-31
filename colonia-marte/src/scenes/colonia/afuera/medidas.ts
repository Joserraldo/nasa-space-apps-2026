/**
 * Where each thing stands on the central plain and how big it is; plano.ts has the other two places. Metres; +x east, +z south. All of it is game size [D]: she is 1.12 m
 * tall, hair and all, as measured in the game, and what she uses is within her reach. Real arrays for people on Mars are far larger.
 */
import type { Punto } from "./fisica";
/** Horizontal way to the Sun of Jezero (acuarela.ts). The panels stand in a row across it, so that none shades the next. */
const SOL_X = -.967, SOL_Z = .256;
const CAMPO: Punto = { x: -8.0, z: .2 }, ENTRE = 3.1;
/** `de`: how far the panel starts turned away from the Sun. */
export const PANELES = [-1, 0, 1].map((k, i) => {
  const en = { x: CAMPO.x - SOL_Z * ENTRE * k, z: CAMPO.z - SOL_X * ENTRE * k };
  // Its control post: towards the Sun and to one side, outside what the panel sweeps.
  const mando = { x: en.x + (SOL_X * .7 - SOL_Z * .7) * 1.30, z: en.z + (SOL_Z * .7 + -SOL_X * .7) * 1.30 };
  return { en, mando, de: [1.9, -1.5, 2.4][i]! };
});
export const PANEL = {
  /** Middle leaf and each wing, their height, and the height of the middle over the ground. */
  centro: .70, ala: .35, alto: .86, eje: .87,
  /** It leans back a little from upright: the Sun is ten degrees up. */
  alza: 12 * Math.PI / 180,
  /** Where the face is ahead of the post. */
  cara: .085,
  /** What it sweeps as it turns. */
  barrido: .76,
} as const;
export const MANDO = { alto: .72, volante: .095, /** The rail for her left hand. */ baranda: .145 } as const;
/** `mando`: the loudspeaker, out of the ring she walks. `barra`: the bar behind the dish that she holds, from its hinge and square to it. */
export const ANTENA = { en: { x: -7.6, z: -5.7 }, mando: { x: -6.55, z: -4.55 }, eje: 1.08, radio: .44, barra: { atras: .62, abajo: .10, medio: .19, mano: .14 } } as const;
/** The relay it looks for: a place in the sky chosen for the game, not an ephemeris. [D] */
export const META = { az: 2.25, el: 36 * Math.PI / 180 } as const;
export const CENTRAL: Punto = { x: -5.95, z: -.55 };
/** The inlet of the house, said in the axes of the house (the door looks to +z). */
export const TOMA_CASA = { u: 2.44, w: 2.78 } as const;
/** The guide rope: from beside the steps of the house, clear of where she turns to go up, past the hub, to the panels. One stretch is left open, to cross by: at chest height a rope is a wall. */
export const CUERDA: readonly Punto[] = [{ x: -4.7, z: -2.93 }, { x: -5.0, z: -2.0 }, { x: -4.9, z: -.85 }, { x: -4.85, z: .55 }, { x: -5.45, z: 1.6 }, { x: -6.35, z: 2.85 }];
/** Which stretch is the opening, counted from 0. */
export const CUERDA_HUECO = 2;
export const CUERDA_ALTO = .62;
/** From the back of each panel to the hub. */
export const DE_PANEL: readonly (readonly Punto[])[] = [[{ x: -6.5, z: -2.8 }, { x: -6.5, z: -1.2 }], [{ x: -7.25, z: -.45 }], [{ x: -7.95, z: 2.35 }, { x: -7.0, z: .7 }]];
/** Cables lie on the ground: from where to where, through these places. */
export const RECORRIDOS = {
  casa: [{ x: -5.0, z: -.45 }, { x: -4.2, z: .15 }, { x: -3.5, z: .05 }],
  antena: [{ x: -7.0, z: -6.35 }, { x: -6.1, z: -4.7 }, { x: -5.9, z: -2.0 }],
} as const;
