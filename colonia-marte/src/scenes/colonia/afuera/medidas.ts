/**
 * Where each thing stands on the ground of Jezero and how big it is. Metres; +x east, +z south. All of it is game size [D]: she is 1.12 m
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
