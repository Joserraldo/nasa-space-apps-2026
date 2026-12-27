/**
 * S3, «seguir una partida empezada»: el punto guardado de la llegada a Jezero.
 * Del lado del juego: qué se guarda y a qué punto seguro se vuelve. La escena (`src/ui/organisms/llegada.ts`) aún tiene
 * que leerlo con `inicio` y avisar con `avanza` (pedido en #474); hasta entonces `main.ts` no lo usa.
 */
import type { Paso } from "../scenes/llegada/recorrido";

/** Todos los pasos de la visita; una prueba comprueba que son los mismos que recorre la escena. */
export const PASOS_LLEGADA: readonly Paso[] = ["andar", "asombro", "hangar", "cosa", "dentro", "elegir", "ver", "sala", "plantar", "regar", "gotas", "plantado"];

export const CLAVE_PUNTO_LLEGADA = "colonia.progress.llegada";

/**
 * Dónde se vuelve a empezar si se recarga en cada paso. Las vistas con algo en las manos (mirar una cosa, el mapa, las gotas)
 * vuelven a su lugar de origen; lo demás sigue donde estaba. Antes de llegar al hangar no hay nada que perder: arranca en el balcón.
 */
const REANUDA: Record<Paso, Paso> = {
  andar: "andar", asombro: "hangar", hangar: "hangar", cosa: "hangar", dentro: "dentro", elegir: "elegir",
  ver: "elegir", sala: "sala", plantar: "plantar", regar: "regar", gotas: "regar", plantado: "plantado",
};

export const puntoDeReanudacion = (paso: Paso): Paso => REANUDA[paso];

export function guardarPuntoLlegada(almacen: Pick<Storage, "setItem">, paso: Paso): void {
  try { almacen.setItem(CLAVE_PUNTO_LLEGADA, puntoDeReanudacion(paso)); } catch { /* Sin espacio o bloqueado: el juego sigue. */ }
}

/** El punto guardado, o `null` si no hay o ya no existe (por ejemplo, de una versión vieja). */
export function leerPuntoLlegada(almacen: Pick<Storage, "getItem">): Paso | null {
  try {
    const v = almacen.getItem(CLAVE_PUNTO_LLEGADA);
    return PASOS_LLEGADA.find((p) => p === v) ?? null;
  } catch { return null; }
}

export function borrarPuntoLlegada(almacen: Pick<Storage, "removeItem">): void {
  try { almacen.removeItem(CLAVE_PUNTO_LLEGADA); } catch { /* Nada que borrar. */ }
}
