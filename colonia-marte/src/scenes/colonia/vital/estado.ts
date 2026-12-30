/** What moves in life support, and the numbers that will come from the game. No scene. */

/** Same names as `vistaVital` of src/game/soporte-vital.ts (branch of Santiago, not merged yet). Levels go from 0 to 1. */
export interface Vista {
  nivelLimpia: number; nivelUsada: number; nivelOrina: number;
  bolsaSalmuera: number; filtroAire: number; burbujas: number;
  tubosConAgua: boolean; faltaElectricidad: boolean;
}
/** Made-up values to look at the room until the game gives its own. [D] */
export const MUESTRA: Vista = { nivelLimpia: .72, nivelUsada: .55, nivelOrina: .40, bolsaSalmuera: .35, filtroAire: .45, burbujas: .7, tubosConAgua: false, faltaElectricidad: false };

export interface Estado {
  /** 0 the plug hangs in its hook, 1 it is in the port. */ toma: number;
  /** Coupling, 0 loose to 1 locked. */ giro: number;
  /** Tap, 0 shut to 1 open. */ llave: number;
  /** How far the water has gone along the clear stretch and the riser of the processor, 0 to 1. */ agua: number;
}
export const crearEstado = (): Estado => ({ toma: 0, giro: 0, llave: 0, agua: 0 });
export const conectado = (e: Estado): boolean => e.toma >= 1 && e.giro >= 1;
/** Water goes on only with the hose in and the tap open. */
export const corre = (e: Estado): boolean => conectado(e) && e.llave >= .5;
/** Share of the way that ends at the union: without the hose the water stops there, the coupling seals itself. [D] */
export const HASTA_UNION = .5;
/** Seconds for the water to go all the way. [D] */
export const AVANCE = 3;
export function avanzar(e: Estado, dt: number, tiene = false): void {
  // A plug let go halfway goes back to its hook.
  if (!tiene && !conectado(e)) { e.toma = Math.max(0, e.toma - dt * 1.2); e.giro = Math.max(0, e.giro - dt * 2); }
  const meta = e.llave < .5 ? 0 : conectado(e) ? 1 : HASTA_UNION, paso = dt / AVANCE * (meta < e.agua ? 1.6 : 1);
  e.agua = meta > e.agua ? Math.min(meta, e.agua + paso) : Math.max(meta, e.agua - paso);
}
