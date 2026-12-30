/**
 * Qué hizo ya la niña en la colonia y qué puede hacer ahora, a partir de lo guardado. Funciones puras.
 * No es una lista para mostrar en pantalla: sirve para que Iris dé una pista si pasan unos minutos sin avanzar.
 * El orden entre pasos es libre salvo por lo que cada uno necesita. [D] decisión de diseño.
 */
import type { ColoniaGuardada } from "./guardado-colonia";

export type PasoId =
  | "abrir-panel" | "conectar-manguera" | "abrir-llave" | "encender-aire" | "inflar-casa" | "apuntar-antena" | "llenar-refugio" | "sembrar";

interface Paso { necesita: readonly PasoId[]; hecho: (c: ColoniaGuardada) => boolean }

/** En el orden en que Iris los sugiere cuando hay varios posibles. */
export const PASOS: Record<PasoId, Paso> = {
  "abrir-panel": { necesita: [], hecho: (c) => c.paneles.some((p) => p.desplegado >= 1) },
  "conectar-manguera": { necesita: [], hecho: (c) => c.soporteVital.tubosConectados === true },
  // No se abre la llave sin la manguera conectada.
  "abrir-llave": { necesita: ["conectar-manguera"], hecho: (c) => c.soporteVital.llaveAbierta === true },
  // Sin un panel abierto no hay electricidad para el aire, la casa ni la antena.
  "encender-aire": { necesita: ["abrir-panel"], hecho: (c) => c.soporteVital.generadorEncendido === true && c.soporteVital.limpiezaEncendida === true },
  "inflar-casa": { necesita: ["abrir-panel"], hecho: (c) => c.casa.inflada >= 1 },
  "apuntar-antena": { necesita: ["abrir-panel"], hecho: (c) => c.antena.azimutGrados !== 0 || c.antena.elevacionGrados !== 0 },
  "llenar-refugio": { necesita: ["abrir-llave"], hecho: (c) => c.refugio.columnas.length > 0 && c.refugio.columnas.every((x) => x.agua > 0) },
  "sembrar": { necesita: ["abrir-llave", "inflar-casa"], hecho: (c) => (c.cultivo?.bandejas.length ?? 0) > 0 },
};

export const PASO_IDS = Object.keys(PASOS) as PasoId[];

export const hechos = (c: ColoniaGuardada): PasoId[] => PASO_IDS.filter((id) => PASOS[id].hecho(c));

/** Lo que todavía no hizo y ya puede hacer. */
export function posibles(c: ColoniaGuardada): PasoId[] {
  const ya = new Set(hechos(c));
  return PASO_IDS.filter((id) => !ya.has(id) && PASOS[id].necesita.every((n) => ya.has(n)));
}

/** Minutos sin avanzar antes de que Iris diga algo. */
export const MINUTOS_PARA_PISTA = 3;

export const pista = (c: ColoniaGuardada, minutosSinAvanzar: number): PasoId | null =>
  minutosSinAvanzar < MINUTOS_PARA_PISTA ? null : posibles(c)[0] ?? null;
