/**
 * The house from inside (place 3 of docs/COLONIA-REAL.md): the body of cloth that `jezero/tela.ts` inflates, seen from within. Same radius, length and window.
 * Metres, floor at y = 0. +z is the end where the capsule is (the way in), -z the closed dome. x to the sides.
 */
import { BOCA, EJE, FONDO as LARGO_CUPULA, perfil, RADIO, RECTO, VENTANA } from "../../jezero/tela";

/** Height of the deck over the ground of the house. Under it there is room for tanks and stores; the window of the cloth ends up at the height of a child's eyes. [D] */
export const CUBIERTA = 1.2;
export const R = RADIO;
/** Height of the axis of the tube over the floor. */
export const YE = EJE - CUBIERTA;
export const Z0 = BOCA, Z1 = BOCA - RECTO, ZF = Z1 - LARGO_CUPULA;
/** Radius of the body at this place along it: the same outline as the cloth. */
export function radio(z: number): number {
  if (z >= Z1) return R;
  let s = RECTO; while (s < 8 && perfil(s).z > z && perfil(s).r > .35) s += .03;
  return Math.max(.3, perfil(s).r);
}
export const TECHO = YE + R;
/** Half width of the floor. */
export const MEDIO_PISO = Math.sqrt(R * R - YE * YE);
/** How far the wall is from the middle at height `y`. */
export const anchoEn = (y: number, z = 0): number => Math.sqrt(Math.max(0, radio(z) ** 2 - (y - YE) ** 2));

/** The window of the cloth: middle of its frame (on the +x side). Its mirror on -x is shut. */
export const SUBE_VENTANA = (-90 + 180 * VENTANA.u) * Math.PI / 180;
export const VENTANA_EN = { x: R * Math.cos(SUBE_VENTANA), y: YE + R * Math.sin(SUBE_VENTANA), z: BOCA - VENTANA.s } as const;
/** Radius of the round opening seen from inside. [D]: outside the frame is a rounded rectangle of 0.52 x 0.30 m. */
export const OJO = .23;
/** The cover: a disc hinged on the side towards the dome, swinging into the room. */
export const TAPA = { radio: .27, abre: 150 * Math.PI / 180 } as const;

/** Front of the bunks: beyond this x, at each side, is bed. */
export const FRENTE = .90;
export interface Litera { lado: 1 | -1; z0: number; z1: number; /** Height of the mattress and of the curtain rail. */ base: number; riel: number; /** The curtain gathers at this end of z. */ junta: "z0" | "z1"; color: string; /** How it is found: 0 shut, 1 open. */ abierta: number; suya?: boolean }
export const LITERAS: readonly Litera[] = [
  { lado: 1, z0: .34, z1: 2.02, base: .34, riel: 1.04, junta: "z0", color: "#c9603f", abierta: .82, suya: true },
  { lado: 1, z0: .34, z1: 2.02, base: 1.12, riel: 1.80, junta: "z1", color: "#4f7f8c", abierta: 0 },
  { lado: -1, z0: .30, z1: 2.04, base: .34, riel: 1.04, junta: "z0", color: "#7d8a52", abierta: .45 },
  { lado: -1, z0: .30, z1: 2.04, base: 1.12, riel: 1.80, junta: "z1", color: "#8a6f9e", abierta: .1 },
  { lado: -1, z0: -2.16, z1: -.52, base: .34, riel: 1.04, junta: "z0", color: "#c99b45", abierta: .7 },
];
export interface Sitio { x: number; z: number; rumbo: number }
/** Heading of who faces +x or -x. */
export const hacia = (lado: 1 | -1): number => -lado * Math.PI / 2;
/** Post with the knob of the general light, in the gap on the -x side. */
export const LLAVE = { x: -1.06, z: -.13, y: .84 } as const;
/** Her reading lamp, with its button, at the head of her bunk. */
export const LECTURA = { x: .97, z: 1.80, y: .66 } as const;
/** Air grille in the dome, with the lever that shuts its louvres. */
export const REJILLA = { x: 0, y: .98, z: -2.98, ancho: .46, alto: .30 } as const;
export const PALANCA = { x: .37, y: .80, z: -2.90 } as const;
/** Fold-down desk, +x side. */
export const MESA = { x0: 1.08, z0: -2.10, z1: -1.24, y: .60 } as const;
export const SITIOS = {
  luz: { x: -.72, z: LLAVE.z + .06, rumbo: hacia(-1) },
  lectura: { x: .56, z: LECTURA.z - .14, rumbo: hacia(1) },
  rejilla: { x: .26, z: -2.52, rumbo: 0 },
} as const satisfies Record<string, Sitio>;
