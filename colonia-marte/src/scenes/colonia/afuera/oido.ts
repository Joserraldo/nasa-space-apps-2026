/** The antenna as `src/game/antena.ts` hears it: where the dish looks goes in, how clear the signal comes goes out. */
import { crearAntena, recibir, type Recepcion, type Rumbo } from "../../../game/antena";
import { rumboDe } from "./energia";
import { ANTENA, META } from "./medidas";

/** The dish as it is drawn: 0.88 m across. Its beam is near 2.4 degrees wide. */
export const PLATO = crearAntena({ diametroM: 2 * ANTENA.radio });
export const rumbo = (az: number, el: number): Rumbo => ({ azimutGrados: rumboDe(az), elevacionGrados: el * 180 / Math.PI });
export const SENAL: Rumbo = rumbo(META.az, META.el);
export const oye = (az: number, el: number): Recepcion => recibir(PLATO, rumbo(az, el), SENAL);
/** How clear it must come, and for how long with the dish still, for the link to be made. [D] */
export const ENLAZA = { claridad: .6, segundos: 1 } as const;
/** Radians each second: she turns it slower the closer it sounds, or she would go past a beam this narrow. [D] */
export const pulso = (guia: number): number => .035 + .30 * (1 - guia);
