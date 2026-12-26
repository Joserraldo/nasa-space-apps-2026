/**
 * Único punto de entrada de las tarjetas de ciencia hacia `data/` (igual que motor.ts lo es hacia engine/missions).
 * Solo reexporta lo que `tarjetas.ts` lee del dataset: nunca se copian números a mano.
 */
export { artemis, fuenteCrater, luna, medicionLuna, radiacion, tarjetasCsa, tarjetasOsdr, referenciaDosis } from "../../../data/src/index";
export type { MedicionLuna } from "../../../data/src/index";
