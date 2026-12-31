/**
 * The entrance of the colony (place 6 of docs/COLONIA-REAL.md): an upright metal cylinder, part airlock and part place to work on the suits. Metres, with the floor at y = 0.
 * Outside is +z and the colony is -z. A place on the wall is an angle `a`: x = R sin a, z = R cos a, so 0 is the way out, a quarter turn is +x and half a turn is the way in.
 */
export const R = 2.2, ALTO = 2.6;
/** The wall that parts it, a little behind the middle as in the plan: the airlock (z over it) is the larger side. */
export const MAMPARO = { z: -.40, grueso: .10 } as const;
/** Round openings. `radio` is what is free to pass; `centro` its height: the lowest point is almost level with the floor, so that she walks through. */
export const PASO = { radio: .72, centro: .745 } as const;
export type Cual = "afuera" | "adentro";
/**
 * Both leaves are plugs: they close from the side with more air, so the air itself holds them shut. The outer one opens into the airlock and the inner one into the workshop.
 * `z`: plane of the seal. `gozne`: x of the hinge line. `hacia`: side the leaf opens to. Open, each one lies along its hinge, about 95 degrees away.
 */
export const ESCOTILLA = {
  afuera: { z: 1.98, gozne: -.88, hacia: -1 },
  adentro: { z: MAMPARO.z - MAMPARO.grueso / 2, gozne: .88, hacia: -1 },
} as const satisfies Record<Cual, { z: number; gozne: number; hacia: -1 | 1 }>;
export const HOJA = { radio: .80, grueso: .085, abierta: 95 * Math.PI / 180, volante: .19 } as const;
/** How far each leaf goes. The inner one would meet the round wall at 95 degrees. */
export const ABIERTA: Record<Cual, number> = { afuera: HOJA.abierta, adentro: 70 * Math.PI / 180 };
/** Three more round mouths, shut with a blind cover until there is something behind: the tunnel to the common room, the workshop and the rover. */
export const BOCAS = [{ a: Math.PI, a_que: "tunel" }, { a: -Math.PI / 2 + .12, a_que: "taller" }, { a: Math.PI / 2 - .12, a_que: "rover" }] as const;
/** Air control, on the airlock side of the parting wall: the hand wheel of the valve and the round gauge over it. `x`, `y` of the centre on the wall. */
export const TABLERO = { x: 1.18, valvula: .92, aguja: 1.30 } as const;
/** Kept free on the airlock side of the wall for the two suit ports of the next delivery. The one at +x shares its place with the board, that moves then. */
export const PUERTOS = [-1.32] as const;
/** Grate in the floor of the airlock, inside the outer hatch, where the dust falls. Half sizes. */
export const REJILLA = { x: .25, z: .95, medioX: .62, medioZ: .52 } as const;
/** Brush and vacuum hang on the curved wall of the airlock, at her right as she comes in facing the colony is -x, so they go at +x. */
export const LIMPIEZA = { cepillo: { a: .94, y: .95 }, aspiradora: { a: 1.13, y: .62 } } as const;
/** Workshop side: the bench follows the wall between these angles, `hondo` deep. The hooks and the ring for the helmet are over it. */
export const BANCO = { desde: Math.PI + .42, hasta: Math.PI + 1.18, alto: .62, hondo: .46 } as const;
export const GANCHOS = { y: 1.18, angulos: [Math.PI + .50, Math.PI + .66] } as const;
/** The pad of the helmet comes out over the bench: hung on the wall, her arms were 24 cm short of it. `fuera`: metres from the wall. */
export const ARO_CASCO = { a: Math.PI + .86, y: .86, fuera: .43 } as const;
/** Kilopascals. The air of the houses goes from 56.5 to 70.3 [F2]; outside there is about 0.65. */
export const PRESION = { casa: 65, marte: .65, tope: 80 } as const;
export { GRAVEDAD as G } from "../../../game/fisica-marte";
/** A place on the curved wall, `dentro` metres in from it. */
export const enPared = (a: number, dentro = 0): { x: number; z: number } => ({ x: (R - dentro) * Math.sin(a), z: (R - dentro) * Math.cos(a) });
/** Degrees, from the free edge, of the stiffeners on the pushed face of a leaf: clear of the window and the arrows. */
export const COSTILLAS = [40, 140, 218, 270, 322] as const;
/** The window of a leaf: height of its middle over the middle of the leaf, and the radius of its glass. */
export const VENTANILLA = { y: .43, radio: .088 } as const;
