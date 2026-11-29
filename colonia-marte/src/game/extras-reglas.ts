/**
 * Reglas propias de las misiones extra que el motor no modela (hoja pura, sin imports de historia ni de flujo).
 *
 * Micrometeorito de «Polo sur de la Luna»: MISION_LUNA_POLO_SUR.eventoPolvo dice que el panel pasa a dar la mitad
 * (`rendimientoPanel` 0,5) hasta que se repara, pero el motor no tiene consumo ni producción continua de módulos
 * (CONSUMO_MODULO_POR_TICK está vacío). Aquí la pérdida es una sola vez y sale de dos números que ya existen:
 *   pérdida = aporte del panel (MODULOS.panel_solar, vía costoDe) × (1 − rendimientoPanel)  =  14 × 0,5  =  7 de ⚡.
 * Reparar (acción reparar del motor) cuesta ⚡ −10, 🫁 −4 y da 🛡 +8: ninguna salida es estrictamente mejor.
 * Son valores de juego, no datos de NASA.
 */
import { aplicarEfecto, costoDe, elegir, hashSeed, MISION_LUNA_POLO_SUR, type GameState, type Mision } from "./motor";
import { terrenoLunaPoloSur } from "./puente-datos";

/** Acciones de misión extra (`Hecho` `{ tipo: "extra" }`). */
export const ACCIONES_EXTRA = ["panel-medio"] as const;
export type AccionExtra = (typeof ACCIONES_EXTRA)[number];

export function esAccionExtra(accion: string): accion is AccionExtra {
  return (ACCIONES_EXTRA as readonly string[]).includes(accion);
}

/** ⚡ que se pierde por dejar el panel golpeado a la mitad (ver la cabecera). */
export function perdidaPanelMedio(mision: Mision = MISION_LUNA_POLO_SUR): number {
  const aporte = costoDe({ tipo: "colocar_modulo", modulo: "panel_solar" }, mision).retrasado.energia ?? 0;
  const rendimiento = MISION_LUNA_POLO_SUR.eventoPolvo.rendimientoPanel;
  return Math.round(aporte * (1 - rendimiento));
}

/** Costo neto de una acción extra, para las flechas de la respuesta (`costoDe` de historia.ts). */
export function costoDeExtra(accion: AccionExtra): { energia: number } {
  switch (accion) {
    case "panel-medio": return { energia: -perdidaPanelMedio() };
  }
}

/**
 * Aplica una acción extra. Devuelve la misma partida (rechazada) si todavía no toca: «panel-medio» solo cuando
 * el micrometeorito ya averió el panel. La pérdida entra con el retraso de la dificultad, como cualquier beneficio.
 */
export function aplicarExtra(partida: GameState, accion: AccionExtra): GameState {
  if (partida.resultado !== "en_curso") return partida;
  switch (accion) {
    case "panel-medio":
      if (partida.equipos.panel_solar !== "averiado") return partida;
      return aplicarEfecto(partida, { inmediato: {}, retrasado: { energia: -perdidaPanelMedio() } }, "causa.extra.panel_medio", "panel-medio");
  }
}

/**
 * Sitio que el satélite resalta en «Polo sur de la Luna» (uno de los 4 que se pueden elegir; id de data/terreno/luna-polo-sur).
 * Misma semilla, mismo sitio; la elección del niño no cambia. Solo cambia la línea de la escena `luna-ruta`.
 */
export function sitioSugeridoLuna(semilla: string): string {
  const ofrecidos = new Set(MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => s.id as string));
  return elegir(hashSeed(`${semilla}#region`), terrenoLunaPoloSur.sitios.filter((s) => ofrecidos.has(s.id)).map((s) => s.id)).elegido;
}
