/**
 * Misiones extra: se desbloquean al ganar el Final (aprobado por Paula en #471, comentario 7251478947) y NO son capítulos.
 * Viven en `CAPITULOS_EXTRA` (historia.ts), fuera de `CAPITULOS`: C1 a C6 y el guardado no cambian.
 *
 * La puerta es `misionesExtraDesbloqueadas` (final-familias.ts): solo con `colonia.final.completo` en el guardado.
 * Patrón para sumar otra extra (luna-lado-visible, outpost-sorpresa): ver docs/EXTRAS.md.
 */
import { MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA, SEMILLA_DORADA } from "./motor";
import type { SettingsState } from "../ui/state/settings";
import { MISIONES_EXTRA, misionesExtraDesbloqueadas } from "./final-familias";
import { partidaNueva, type Juego } from "./flujo";
import { CAPITULOS, CAPITULOS_EXTRA } from "./historia";
import { MEMORIA_TRIPULACION_INICIAL } from "./tripulacion";
import { tarjetaDelMomento, tarjetaLunaMarte, tarjetaTresLugares, type Coleccion, type TarjetaDato } from "./tarjetas";

export interface ExtraDeLista {
  id: string;
  /** Clave i18n del nombre (ya cargada en i18n.ts). */
  nombreKey: string;
  /** El Final está completo en el guardado. */
  desbloqueada: boolean;
  /** Ya tiene historia jugable. Las que aún no la tienen aparecen «próximamente» (desbloqueadas pero no se pueden empezar). */
  jugable: boolean;
}

const NOMBRES: Record<(typeof MISIONES_EXTRA)[number], string> = {
  "luna-polo-sur": MISION_LUNA_POLO_SUR.nombreKey,
  "luna-lado-visible": MISION_LUNA_VISIBLE.nombreKey,
  "outpost-sorpresa": MISION_OUTPOST_SORPRESA.nombreKey,
};

/** Id de la extra → misión completa del motor que cuenta su historia. Aquí se registra cada extra nueva. */
const MISION_DE_EXTRA: Partial<Record<string, string>> = { "luna-polo-sur": MISION_LUNA_POLO_SUR.id, "luna-lado-visible": MISION_LUNA_VISIBLE.id, "outpost-sorpresa": MISION_OUTPOST_SORPRESA.id };

/** Índice de `Juego.capitulo` de una extra jugable, o -1 si el id no es una extra con historia. */
export function indiceDeExtra(id: string): number {
  const mision = MISION_DE_EXTRA[id];
  const i = CAPITULOS_EXTRA.findIndex((c) => c.mision.id === mision);
  return mision && i >= 0 ? CAPITULOS.length + i : -1;
}

/** Las tres extras para el menú de capítulos (pieza 4, «póster extra»): bloqueadas hasta ganar el Final. */
export function listaDeExtras(guardado: Parameters<typeof misionesExtraDesbloqueadas>[0]): ExtraDeLista[] {
  const abiertas = new Set(misionesExtraDesbloqueadas(guardado));
  return MISIONES_EXTRA.map((id) => ({ id, nombreKey: NOMBRES[id], desbloqueada: abiertas.has(id), jugable: indiceDeExtra(id) >= 0 }));
}

/**
 * Empieza una misión extra en la tarjeta de inicio. `null` si el Final no está completo en este guardado o si la extra
 * todavía no tiene historia. Conserva del guardado la colonia (con `final.completo`, así las otras extras siguen abiertas),
 * el viaje y la semilla. Desde aquí se juega con `empezarCapitulo`, `responder` y `continuar`, como cualquier capítulo;
 * al ganarla `continuar` termina el juego (fase `terminado`) y no encadena otro capítulo.
 */
export function empezarExtra(guardado: Pick<Juego, "colonia" | "viaje" | "semilla"> & Partial<Pick<Juego, "tripulacion">> | null | undefined, id: string, ajustes: SettingsState): Juego | null {
  if (!guardado || !misionesExtraDesbloqueadas(guardado).includes(id)) return null;
  const capitulo = indiceDeExtra(id);
  if (capitulo < 0) return null;
  const semilla = guardado.semilla ?? SEMILLA_DORADA;
  return {
    version: 1, fase: "tarjeta", capitulo, escena: 0, plan: null, intento: 0, semilla,
    tripulacion: guardado.tripulacion ?? MEMORIA_TRIPULACION_INICIAL,
    partida: partidaNueva(capitulo, 0, ajustes, semilla),
    ...(guardado.viaje && { viaje: guardado.viaje }),
    ...(guardado.colonia && { colonia: guardado.colonia }),
  };
}

/**
 * Tarjeta de ciencia (pieza 11) que dispara una escena de una misión extra, o null. Jaime decide dónde la muestra.
 * `out-sorpresa` da la de Artemis I (Orion midió la radiación camino a la Luna) salvo que `coleccion` ya la tenga: si C1 la mostró, no se repite.
 */
export function tarjetaDeEscenaExtra(escenaId: string, coleccion?: Coleccion): TarjetaDato | null {
  if (escenaId === "out-sorpresa") return tarjetaDelMomento("c1-refugio", { coleccion });
  if (escenaId === "luna-nia") return tarjetaLunaMarte();
  if (escenaId === "vis-respuesta") return tarjetaTresLugares();
  return null;
}
