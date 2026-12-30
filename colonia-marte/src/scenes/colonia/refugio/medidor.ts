/**
 * How much of a solar storm comes through the wall. The numbers are those of NASA TP-3079 (Simonsen and Nealy, 1991), for the ground of Mars:
 * https://ntrs.nasa.gov/api/citations/19910008686/downloads/19910008686.pdf
 *  - page 19: with 20 g/cm2 of earth of Mars the dose of a storm (February 1956, blood-forming organs) goes down from 9.9 to 6.3 rem.
 *  - page 9: earth shields about as aluminium does. Page 11: with water 15 to 30 percent less mass is needed than with aluminium.
 */
import { ALTO, BOLSA, CELDAS, COLUMNAS, PARTES } from "./medidas";
export const TORMENTA = { sin: 9.9, con: 6.3, tierra: 20 } as const;
/** Grams of water per square centimetre (the same number as centimetres of water) that do as those 20 of earth. [C] */
export const AGUA_IGUAL = TORMENTA.tierra * (1 - (.15 + .30) / 2);
/** Between the two values that the report gives, a smooth fall; past the second one nothing is supposed: it stays. */
export const pasa = (agua: number): number => Math.pow(TORMENTA.con / TORMENTA.sin, Math.min(1, Math.max(0, agua) / AGUA_IGUAL));
/** How much of its part of the wall a full column covers: there is a gap to each side, and wall under and over the bags. [C] */
export const CUBRE = BOLSA.ancho / (2 * Math.PI * BOLSA.r / PARTES) * CELDAS * BOLSA.alto / ALTO;
/** Part of the storm that comes in through the wall, 1 with no bags: each part of the wall counts the same, and the way in has no bags. [D] `llenas`: cells filled in each column, 0 to 3. */
export function entra(llenas: readonly number[]): number {
  let s = PARTES - COLUMNAS.length; for (const l of llenas) { const k = CUBRE * Math.min(1, l / CELDAS); s += k * pasa(BOLSA.grueso * 100) + 1 - k; } return s / PARTES;
}
/** Litres in one full cell: a cushion holds about seven tenths of its box. [C] */
export const LITROS_CELDA = BOLSA.ancho * BOLSA.alto * BOLSA.grueso * 1000 * .7;
