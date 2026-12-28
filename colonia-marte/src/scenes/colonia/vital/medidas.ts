/**
 * Life support (place 4 of docs/COLONIA-REAL.md): a metal cylinder of 4.4 m lying on its side, 6 m long, with five racks of machines down each side.
 * Metres, floor at y = 0. +z is the way in (from the common room), -z the far end (the storm shelter is that way). x to the sides.
 */
/** Diameter 4.4 [F1], length 6 [D]. */
export const R = 2.2, LARGO = 6;
/** Height of the axis over the deck: the ceiling ends up at 2.75 and the deck 4.26 wide. [D] */
export const YE = .55;
/** The straight part of the shell goes from -RECTO to RECTO; past it, a dished head on each end. [D] */
export const HONDO = .42, RECTO = LARGO / 2 - HONDO;
export const ALTO = YE + R;
/** Inside face of the shell at height `y`: how far from the middle. [C] */
export const pared = (y: number): number => Math.sqrt(Math.max(0, R * R - (y - YE) ** 2));
/** A rack: 1.83 tall [F1], 0.77 wide so that it goes through a hatch [F1]. Its face is this far from the middle; its back follows the shell. [D] */
export const RACK = { alto: 1.83, ancho: .77, frente: 1.30, paso: .81 } as const;
export type Equipo = "orina" | "salmuera" | "usada" | "agua" | "limpia" | "oxigeno" | "co2" | "trazas" | "energia" | "repuestos";
/** `lado`: -1 the wall at -x, 1 the wall at +x. Water goes down the left wall from the way in to the far end; air and power have the right one. */
export const EQUIPOS: Readonly<Record<Equipo, { lado: 1 | -1; z: number }>> = {
  orina: { lado: -1, z: 1.62 }, salmuera: { lado: -1, z: .81 }, usada: { lado: -1, z: 0 }, agua: { lado: -1, z: -.81 }, limpia: { lado: -1, z: -1.62 },
  oxigeno: { lado: 1, z: -1.62 }, co2: { lado: 1, z: -.81 }, trazas: { lado: 1, z: 0 }, energia: { lado: 1, z: .81 }, repuestos: { lado: 1, z: 1.62 },
};
/** A point of a rack: `u` to the right of who faces it, `y` over the deck, `f` metres out of its face into the aisle. */
export function enRack(e: Equipo, u: number, y: number, f: number): [number, number, number] {
  const { lado, z } = EQUIPOS[e]; return [lado * (RACK.frente - f), y, z + lado * u];
}
/** The same on the left wall, said by the place along the room. */
export const enLinea = (z: number, y: number, f: number): [number, number, number] => [-RACK.frente + f, y, z];

/** Power socket on the crown of each rack: `u` of its cable, `y` of its top, `f` how far back. The board has a long one. [D] */
export const TOMA = { y: 1.885, f: -.26, u: { orina: -.22, salmuera: .14, agua: -.10, oxigeno: .2, co2: .2, trazas: .2 } } as const;
export const TOMA_TABLERO = { u0: -.29, u1: .25, f: -.14 } as const;

/** The water line she works: tap, clear stretch, union, loose hose with its plug, port of the water processor. All on the left wall. */
export const LINEA = { y: .70, f: .055, tanque: .26, llave: .10, visor: [.04, -.34], union: -.38 } as const;
/** Lever of the tap: it points up when shut and along the pipe when open. */
export const LLAVE = { fuera: .105, largo: .085 } as const;
/** The plug at the end of the hose and where it goes. `manos`: half the distance between its two grips; `giro`: how far the coupling turns. [D] */
export const ENCHUFE = { colgado: [-.50, .53, .085], boca: [-.66, .72, .040], antes: .085, manos: .072, giro: Math.PI / 3 } as const;

export interface Sitio { x: number; z: number; rumbo: number }
export type Cosa = "tubo" | "llave";
/** Where she stands for each thing, facing the left wall (her right is towards the far end). */
export const SITIOS: Readonly<Record<Cosa, Sitio>> = {
  tubo: { x: -RACK.frente + .275, z: -.61, rumbo: Math.PI / 2 },
  llave: { x: -RACK.frente + .285, z: .165, rumbo: Math.PI / 2 },
};
