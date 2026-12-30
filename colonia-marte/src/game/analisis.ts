/**
 * El laboratorio: un frasco de agua o de aire en el lector dice si se puede tomar o respirar.
 * Funciones puras y sin Three.js. Sale cada medida, si está bien, dudosa o mal, y de qué equipo viene el problema.
 *
 * Límites (número de página del PDF):
 *  [W] NASA, JSC 63414, Spacecraft Water Exposure Guidelines (2017). Columna de 1000 días, salvo el carbono orgánico,
 *      que solo tiene la de 100 días. https://www.nasa.gov/wp-content/uploads/2015/03/jsc_63414_final_with_signature.pdf
 *  [A] NASA, JSC 20584 Rev C, Spacecraft Maximum Allowable Concentrations (2024), columna de 180 días.
 *      https://ntrs.nasa.gov/citations/20240007713
 *  [S] sin fuente: valor provisorio, no se presenta como dato de NASA. El perclorato no está en [W] y el CO₂ se sacó de [A].
 *  [D] decisión de diseño: cuánto sube cada medida con cada descuido es del juego, no una medición.
 */
import type { Vital } from "./soporte-vital";

export type Muestra = "agua" | "aire";
export type EstadoMedida = "bien" | "dudosa" | "mal";
export type Equipo = "hielo" | "salmuera" | "procesadorAgua" | "filtroAire";
export type MedidaId = "perclorato" | "manganeso" | "amoniacoAgua" | "carbonoOrganico" | "co2" | "monoxido" | "formaldehido" | "amoniacoAire";

export interface Limite { muestra: Muestra; limite: number; unidad: "mg/L" | "ppm"; fuente: string }

export const LIMITES_LAB: Record<MedidaId, Limite> = {
  perclorato: { muestra: "agua", limite: 0.015, unidad: "mg/L", fuente: "[S]" },
  manganeso: { muestra: "agua", limite: 0.3, unidad: "mg/L", fuente: "[W] p. 9" },
  amoniacoAgua: { muestra: "agua", limite: 1, unidad: "mg/L", fuente: "[W] p. 6" },
  carbonoOrganico: { muestra: "agua", limite: 5, unidad: "mg/L", fuente: "[W] p. 12" },
  co2: { muestra: "aire", limite: 5000, unidad: "ppm", fuente: "[S]" },
  monoxido: { muestra: "aire", limite: 15, unidad: "ppm", fuente: "[A] p. 11" },
  formaldehido: { muestra: "aire", limite: 0.1, unidad: "ppm", fuente: "[A] p. 15" },
  amoniacoAire: { muestra: "aire", limite: 3, unidad: "ppm", fuente: "[A] p. 9" },
};

/** Desde esta parte del límite la medida es dudosa: todavía se puede, pero conviene mirar el equipo [D]. */
const DUDOSA_DESDE = 0.5;

export interface Colonia {
  vital: Vital;
  /** CO₂ del aire de la casa (`cultivo.sala.co2ppm`). */
  co2ppm: number;
  /** Parte del agua del tanque que vino de hielo sin limpiar, de 0 a 1. */
  hieloSinLimpiar: number;
}

export interface Medida extends Limite {
  id: MedidaId;
  valor: number;
  estado: EstadoMedida;
  /** `null` cuando está bien. */
  equipo: Equipo | null;
}

const entre = (x: number) => Math.min(1, Math.max(0, x));
/** 0 hasta el 80 % de lleno o saturado y 1 al 100 %: es cuando se empieza a notar [D]. */
const pasado = (x: number) => entre((x - 0.8) / 0.2);

/** Cada medida con el equipo que la mueve [D]. */
function valores(c: Colonia): Record<MedidaId, [number, Equipo]> {
  const hielo = entre(c.hieloSinLimpiar), bolsa = pasado(c.vital.bolsaSalmuera), filtro = pasado(c.vital.filtroAire);
  const parado = c.vital.tubosConectados && c.vital.llaveAbierta ? 0 : 1;
  return {
    perclorato: [0.001 + 1 * hielo, "hielo"],
    manganeso: [0.01 + 1 * hielo, "hielo"],
    amoniacoAgua: [0.2 + 2 * bolsa, "salmuera"],
    carbonoOrganico: [0.5 + 8 * parado, "procesadorAgua"],
    co2: [c.co2ppm, "filtroAire"],
    monoxido: [1 + 25 * filtro, "filtroAire"],
    formaldehido: [0.02 + 0.2 * filtro, "filtroAire"],
    amoniacoAire: [0.5 + 5 * bolsa, "salmuera"],
  };
}

/** Lo que dice el lector de una muestra de agua o de aire. */
export function analizar(c: Colonia, muestra: Muestra): Medida[] {
  const v = valores(c);
  return (Object.keys(LIMITES_LAB) as MedidaId[]).filter((id) => LIMITES_LAB[id].muestra === muestra).map((id) => {
    const [valor, equipo] = v[id], { limite } = LIMITES_LAB[id];
    const estado: EstadoMedida = valor > limite ? "mal" : valor > limite * DUDOSA_DESDE ? "dudosa" : "bien";
    return { id, ...LIMITES_LAB[id], valor, estado, equipo: estado === "bien" ? null : equipo };
  });
}
