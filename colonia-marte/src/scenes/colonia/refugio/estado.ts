/** What moves in the shelter. No scene. */
import { CELDAS, COLUMNAS, LLENAS } from "./medidas";
export interface Columna { /** 0 its lowest cell rolled up, 1 pulled down. */ baja: number; /** Held below by its hooks. */ enganchada: boolean; /** Tap, 0 shut to 1 open. */ llave: number; /** Cells with water, 0 to 3. */ agua: number }
export interface Estado { columnas: Columna[] }
/** Seconds a column takes to fill. A real one would take minutes. [D] */
export const LLENAR = 6;
export const crearEstado = (llenas: readonly number[] = LLENAS): Estado => ({ columnas: COLUMNAS.map((_, i) => { const si = llenas.includes(i); return { baja: +si, enganchada: si, llave: +si, agua: si ? CELDAS : 0 }; }) });
/** A bar let go before it is hooked goes back up by itself; a tap let go before half way shuts again; with it open the water climbs. Says which columns have just filled. */
export function avanzar(e: Estado, dt: number, tiene = -1): number[] {
  const llenas: number[] = [];
  e.columnas.forEach((c, i) => {
    if (!c.enganchada && i !== tiene) c.baja = Math.max(0, c.baja - dt * 1.6);
    if (c.llave < .5 && i !== tiene) c.llave = Math.max(0, c.llave - dt * 2);
    const habia = c.agua; if (c.enganchada && c.llave > .5) c.agua = Math.min(CELDAS, c.agua + dt * CELDAS / LLENAR * (c.llave * 2 - 1));
    if (habia < CELDAS && c.agua >= CELDAS) llenas.push(i);
  }); return llenas;
}
/** How round a cell is with this much water in its column. */
export const celda = (agua: number, k: number): number => { const t = Math.min(1, Math.max(0, agua - k)); return Math.pow(t, .75); };
