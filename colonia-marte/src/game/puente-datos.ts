/**
 * Único puente del juego hacia `data/src` (el resto del juego importa del monorepo solo por `motor.ts`).
 * Se separa de motor.ts para no tocar un archivo que usa todo el juego.
 */
export { tormentasCuradas, tarjetaTormentaPorEvento, terrenoJezero, terrenoMarteNorte, terrenoLunaPoloSur, terrenoLunaVisible, UMBRAL_OBSERVADO } from "../../../data/src/index";
export type { Tormenta, TarjetaFuente } from "../../../data/src/index";
