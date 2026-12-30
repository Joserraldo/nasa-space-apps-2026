/**
 * Qué dice Iris en la colonia: mira el estado y elige **un** aviso, el más urgente. Funciones puras.
 * Dice lo que se ve, sin números: los textos están en `data/story/i18n/avisos-colonia-*.json` y son un borrador
 * que falta que revise María Paula. [D] decisión de diseño.
 */
import { climaEn } from "./clima";
import { condiciones, horaDe, solDe, type Colonia, type TipoSuceso } from "./dia-colonia";

export type AvisoId = Exclude<TipoSuceso, "tormenta-termina">;

/** Del más urgente al que puede esperar [D]. */
export const PRIORIDAD: readonly AvisoId[] = [
  "aire-cargado", "agua-baja", "bateria-vacia", "tormenta-se-acerca", "filtro-gastado", "bolsa-llena", "paneles-con-polvo", "planta-lista",
];
const URGENTES: ReadonlySet<AvisoId> = new Set(PRIORIDAD.slice(0, 4));

/** Horas entre dos avisos cualesquiera, y antes de repetir el mismo [D]. */
const ENTRE_AVISOS_H = 1, REPITE_URGENTE_H = 6, REPITE_H = 24;

export const claveDeAviso = (id: AvisoId): string => `colonia.aviso.${id}`;

export interface Memoria {
  /** A qué hora de la partida se dijo el último aviso, y cada uno. */
  ultimo: number | null;
  dichos: Partial<Record<AvisoId, number>>;
}

export const memoriaVacia = (): Memoria => ({ ultimo: null, dichos: {} });

/** Lo que está pasando y vale la pena decir ahora. */
function pendientes(c: Colonia): AvisoId[] {
  const s = condiciones(c);
  // La tormenta se anuncia mientras llega, no mientras se va.
  const fase = climaEn(c.semilla, solDe(c), horaDe(c)).fase;
  if (fase !== "se-acerca" && fase !== "crece") s.delete("tormenta-se-acerca");
  return PRIORIDAD.filter((id) => s.has(id));
}

/** El aviso de este momento, o `null`. Devuelve también la memoria nueva; no cambia la que recibe. */
export function elegirAviso(c: Colonia, memoria: Memoria): { aviso: AvisoId | null; memoria: Memoria } {
  const nada = { aviso: null, memoria };
  if (memoria.ultimo !== null && c.horas - memoria.ultimo < ENTRE_AVISOS_H - 1e-9) return nada;
  const aviso = pendientes(c).find((id) => {
    const antes = memoria.dichos[id];
    return antes === undefined || c.horas - antes >= (URGENTES.has(id) ? REPITE_URGENTE_H : REPITE_H) - 1e-9;
  });
  return aviso ? { aviso, memoria: { ultimo: c.horas, dichos: { ...memoria.dichos, [aviso]: c.horas } } } : nada;
}
