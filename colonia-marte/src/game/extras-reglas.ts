/**
 * Reglas propias de las misiones extra que el motor no modela (hoja pura, sin imports de historia ni de flujo).
 *
 * Micrometeorito («Polo sur de la Luna» y «Puesto sorpresa»): `eventoPolvo` dice que el panel pasa a dar la mitad
 * (`rendimientoPanel` 0,5) hasta que se repara, pero el motor no tiene consumo ni producción continua de módulos
 * (CONSUMO_MODULO_POR_TICK está vacío). Aquí la pérdida es una sola vez y sale de dos números que ya existen:
 *   pérdida = aporte del panel (MODULOS.panel_solar, vía costoDe) × (1 − rendimientoPanel)  =  14 × 0,5  =  7 de ⚡.
 * Reparar (acción reparar del motor) cuesta ⚡ −10, 🫁 −4 y da 🛡 +8: ninguna salida es estrictamente mejor.
 *
 * Panel averiado de «Puesto sorpresa» (`eventoPolvo.limpiar` es una `salida_exterior`): «panel-salida» hace esa salida con su costo y el panel
 * queda reparado; reparar con la acción `reparar` o dejarlo a la mitad siguen igual que en la Luna.
 *
 * Antena averiada de «Base lunar: la noche larga» (`AVERIA_ANTENA_LUNA_VISIBLE`): la misión dice que bloquea
 * `enviar_telemetria` y que se arregla con `reparar` o con una `salida_exterior`, pero el motor no bloquea nada ni
 * repara con la salida (solo `reparar` pone el equipo en «ok»). Aquí: `antenaBloquea` y la acción «antena-salida»
 * (la salida exterior del motor, con su costo, y la antena queda reparada).
 * Son valores de juego, no datos de NASA.
 */
import {
  aplicarAccion, aplicarEfecto, AVERIA_ANTENA_LUNA_VISIBLE, costoDe, elegir, hashSeed, MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE,
  type GameState, type Mision, type Resource,
} from "./motor";
import { terrenoLunaPoloSur, terrenoLunaVisible, tormentasCuradas } from "./puente-datos";

/** Acciones de misión extra (`Hecho` `{ tipo: "extra" }`). */
export const ACCIONES_EXTRA = ["panel-medio", "antena-salida", "panel-salida"] as const;
export type AccionExtra = (typeof ACCIONES_EXTRA)[number];

export function esAccionExtra(accion: string): accion is AccionExtra {
  return (ACCIONES_EXTRA as readonly string[]).includes(accion);
}

/** ⚡ que se pierde por dejar el panel golpeado a la mitad (ver la cabecera). Cero si la misión no tiene micrometeorito. */
export function perdidaPanelMedio(mision: Mision = MISION_LUNA_POLO_SUR): number {
  const rendimiento = mision.eventoPolvo?.rendimientoPanel;
  if (rendimiento === undefined) return 0;
  const aporte = costoDe({ tipo: "colocar_modulo", modulo: "panel_solar" }, mision).retrasado.energia ?? 0;
  return Math.round(aporte * (1 - rendimiento));
}

/** Acciones extra que arreglan un equipo con la `salida_exterior` del motor (el motor no lo pone en «ok» con la salida). */
const SALIDAS = {
  "antena-salida": { tipo: "salida_exterior", objetivo: "antena" },
  "panel-salida": { tipo: "salida_exterior", objetivo: "panel_solar" },
} as const;

/** Costo neto de una acción extra por medidor, para las flechas de la respuesta (`costoDe` de historia.ts). */
export function costoDeExtra(accion: AccionExtra, mision: Mision = MISION_LUNA_POLO_SUR): Partial<Record<Resource, number>> {
  switch (accion) {
    case "panel-medio": return { energia: -perdidaPanelMedio(mision) };
    case "antena-salida":
    case "panel-salida": {
      const c = costoDe(SALIDAS[accion], mision);
      const neto: Partial<Record<Resource, number>> = {};
      for (const r of ["energia", "soporte_vital", "blindaje"] as const) neto[r] = (c.inmediato[r] ?? 0) + (c.retrasado[r] ?? 0);
      return neto;
    }
  }
}

/**
 * Aplica una acción extra. Devuelve la misma partida (rechazada) si todavía no toca: «panel-medio» solo cuando
 * el micrometeorito ya averió el panel y «antena-salida» solo con la antena averiada. La pérdida entra con el
 * retraso de la dificultad, como cualquier beneficio.
 */
export function aplicarExtra(partida: GameState, accion: AccionExtra, mision: Mision = MISION_LUNA_POLO_SUR): GameState {
  if (partida.resultado !== "en_curso") return partida;
  switch (accion) {
    case "panel-medio":
      if (partida.equipos.panel_solar !== "averiado") return partida;
      return aplicarEfecto(partida, { inmediato: {}, retrasado: { energia: -perdidaPanelMedio(mision) } }, "causa.extra.panel_medio", "panel-medio");
    case "antena-salida":
    case "panel-salida": {
      const salida = SALIDAS[accion];
      if (partida.equipos[salida.objetivo] !== "averiado") return partida;
      const salio = aplicarAccion(partida, salida, mision);
      return salio === partida ? partida : { ...salio, equipos: { ...salio.equipos, [salida.objetivo]: "ok" } };
    }
  }
}

/** ¿La antena averiada impide hoy hablar con la Tierra? Solo en «Base lunar: la noche larga» (`AVERIA_ANTENA_LUNA_VISIBLE.bloquea`). */
export function antenaBloquea(partida: GameState, mision: Mision): boolean {
  return mision.id === MISION_LUNA_VISIBLE.id && partida.equipos[AVERIA_ANTENA_LUNA_VISIBLE.equipo] === "averiado";
}

/**
 * Sitio que el satélite resalta en «Polo sur de la Luna» (uno de los 4 que se pueden elegir; id de data/terreno/luna-polo-sur).
 * Misma semilla, mismo sitio; la elección del niño no cambia. Solo cambia la línea de la escena `luna-ruta`.
 */
export function sitioSugeridoLuna(semilla: string): string {
  const ofrecidos = new Set(MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => s.id as string));
  return elegir(hashSeed(`${semilla}#region`), terrenoLunaPoloSur.sitios.filter((s) => ofrecidos.has(s.id)).map((s) => s.id)).elegido;
}

/** Igual para «Base lunar: la noche larga»: uno de los 3 sitios Apolo (id de data/terreno/luna-visible). */
export function sitioSugeridoVisible(semilla: string): string {
  const ofrecidos = new Set(MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => s.id as string));
  return elegir(hashSeed(`${semilla}#visible`), terrenoLunaVisible.sitios.filter((s) => ofrecidos.has(s.id)).map((s) => s.id)).elegido;
}

/**
 * La fuente de una escena de «Puesto sorpresa» sale de la tormenta de la partida (la de C1 no se repite, ver variedad.ts):
 * `out-aviso` cita la llamarada y la nube de ese evento; `out-vera`, su fase de partículas (SEP). Undefined si la escena no varía.
 */
export function fuenteDeEscenaOutpost(escenaId: string, tormentaId: string | undefined): { fuente: string; urlFuente: string } | undefined {
  const t = tormentasCuradas.find((x) => x.id === tormentaId);
  if (!t) return undefined;
  const fase = (tipo: string) => t.fases.find((f) => f.tipo === tipo);
  if (escenaId === "out-aviso" && fase("FLR")) return { fuente: `extra.outpost.fuente.${t.id}`, urlFuente: fase("FLR")!.url };
  if (escenaId === "out-vera" && fase("SEP")) return { fuente: "fuente.donki", urlFuente: fase("SEP")!.url };
  return undefined;
}

/** Clave de la línea que cambia con la semilla en una escena de extra, o undefined si la escena no varía. */
export function lineaPorSemilla(escenaId: string, semilla: string): string | undefined {
  if (escenaId === "luna-ruta") return `extra.luna.ruta.${sitioSugeridoLuna(semilla)}`;
  if (escenaId === "vis-ruta") return `extra.visible.ruta.${sitioSugeridoVisible(semilla)}`;
  return undefined;
}
