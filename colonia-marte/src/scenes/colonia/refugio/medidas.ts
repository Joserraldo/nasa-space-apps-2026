/**
 * The storm shelter (place 5 of docs/COLONIA-REAL.md): a round metal room of 4.4 m, small on purpose, with water all round it and earth on top.
 * Metres, floor at y = 0. The way in is at +z. Angles go round from there towards +x.
 */
export const R = 2.2;
/** Low on purpose: the less room, the less wall to fill. [D] */
export const ALTO = 2.06;
const grados = Math.PI / 180;

/** The wall is parted in twelve; two parts are the way in and the other ten hold a column of bags. [D] */
export const PARTES = 12;
export const COLUMNAS: readonly number[] = Array.from({ length: 10 }, (_, i) => (45 + 30 * i) * grados);
/** How they are found: the others filled these before she came. [D] */
export const LLENAS: readonly number[] = [0, 3, 6, 9];
/** Each column is three cells one over the other, joined: filled from below, the water climbs. */
export const CELDAS = 3;
export const BOLSA = {
  /** Middle plane of the bags: how far it is from the middle of the room. */ r: 1.94,
  ancho: .94, alto: .44, base: .56,
  /** Thickness of the water, metres. See `medidor.ts`. */ grueso: .16,
} as const;
export const ARRIBA = BOLSA.base + CELDAS * BOLSA.alto;
/** The lowest cell waits rolled up under the second one: its bar, before and after she pulls it down. */
export const BARRA = { arriba: BOLSA.base + BOLSA.alto - .055, abajo: BOLSA.base, fuera: .035, manos: .15 } as const;
/** The tap of each column, in the frame of the column (x to her right). It points along the pipe when it is open. */
export const LLAVE = { x: .15, y: .465, fuera: .065, largo: .085 } as const;
/** Water main round the room, from the life support next door. */
export const TUBERIA = { y: .41, r: 1.95, radio: .021 } as const;

/** Round bench in the middle: five people, back to back. */
export const BANCO = { fuera: .62, dentro: .34, alto: .34, respaldo: .66 } as const;
/** The meter stands on the back of the bench, seen from all round. */
export const MEDIDOR = { y0: .86, y1: 1.76, radio: .050 } as const;
export const PUERTA = { y: .70, r: .56, z: 2.0, /** Its wheel, and how far she turns it to shut it. */ rueda: { r: .15, z: 1.76, gira: 1.3 * Math.PI } } as const;

export interface Sitio { x: number; z: number; rumbo: number }
/** Where she stands to work a column, facing it. */
export const RADIO_SITIO = 1.65;
export const sitioDe = (i: number): Sitio => { const a = COLUMNAS[i]!; return { x: RADIO_SITIO * Math.sin(a), z: RADIO_SITIO * Math.cos(a), rumbo: a + Math.PI }; };
/** A point of a column: `x` to the right of who faces it, `y` over the floor, `fuera` metres from the plane of the bags towards the room. */
export function enColumna(i: number, x: number, y: number, fuera: number): [number, number, number] {
  const a = COLUMNAS[i]!, s = Math.sin(a), c = Math.cos(a), r = BOLSA.r - fuera; return [r * s - x * c, y, r * c + x * s];
}

/** Sitting on the bench: how far from the middle her boots stay, and how far back and down her hips go from there. The seat is 0.355 high. */
export const SENTADA = { pies: .71, atras: .215, caida: .11 } as const;
/** The lantern hangs on a bracket in the strip of bare wall between the way in and the last column. `r`: the middle of its grip. */
export const LINTERNA = { a: 330 * grados, r: 1.79, y: .90, agarre: .009 } as const;
/** The one drawer of the shelf that opens, under column `columna`: from `x0` to `x1` in the frame of the column. */
export const CAJON = { columna: 3, x0: -.10, x1: .34, mango: -.02, y: .295, frente: 1.87, saca: .22 } as const;
/** A point said by angle and distance from the middle, `x` metres to the right of who looks outwards. */
export function enRayo(a: number, r: number, y: number, x = 0): [number, number, number] { return [r * Math.sin(a) - x * Math.cos(a), y, r * Math.cos(a) + x * Math.sin(a)]; }

/** Fold-down dry toilet under a pre-filled column. Local +y rotates towards the room around the hinge. [D] */
export const RETRETE = { columna: 6, x: .12, y: .255, frente: 1.80, mango: -.195, alto: .234 } as const;
