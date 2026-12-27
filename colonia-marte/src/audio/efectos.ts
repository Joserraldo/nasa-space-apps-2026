/**
 * Efectos por evento (docs/referenciapau/AUDIO.md §4 y los de la intro). Todos son grabaciones de ElevenLabs:
 * viven en `public/audio/efectos/<área>/` y `archivos.json` dice cuál corresponde a cada nombre. Aquí no se sintetiza nada.
 * El catálogo completo, con el texto con que se generó cada uno, está en `docs/SONIDOS.md`.
 */
export type Efecto =
  | "boton" | "aceptada" | "rechazada" | "gasto" | "beneficio" | "dano" | "recursoBajo" | "alerta"
  | "irisDanada" | "moduloInstalado" | "moduloOperativo" | "telemetriaEnviada" | "telemetriaRecibida" | "paso"
  | "pasoArena1" | "pasoArena2" | "pasoArena3" | "pasoArena4" | "pasoMetal1" | "pasoMetal2" | "pasoMetal3" | "pasoMetal4"
  | "motor" | "pulso" | "iris" | "clic" | "mapa" | "confirmar"
  /** La nave (sin peso) y la llegada al hangar: los avisa la escena de Paula con `ocurre(suceso)`. */
  | "toca" | "vuelta" | "atrapa" | "gota" | "junta" | "faros" | "tambores" | "grua" | "compuerta" | "suelta" | "tierra" | "llave";

/** Todos los efectos: cada uno tiene su grabación en `archivos.json` (lo comprueba una prueba). */
export const EFECTOS: readonly Efecto[] = [
  "boton", "aceptada", "rechazada", "gasto", "beneficio", "dano", "recursoBajo", "alerta",
  "irisDanada", "moduloInstalado", "moduloOperativo", "telemetriaEnviada", "telemetriaRecibida", "paso",
  "pasoArena1", "pasoArena2", "pasoArena3", "pasoArena4", "pasoMetal1", "pasoMetal2", "pasoMetal3", "pasoMetal4",
  "motor", "pulso", "iris", "clic", "mapa", "confirmar",
  "toca", "vuelta", "atrapa", "gota", "junta", "faros", "tambores", "grua", "compuerta", "suelta", "tierra", "llave",
];

export const MAXIMO_SIMULTANEOS = 3;

/**
 * Lleva la cuenta de lo que suena: como máximo tres efectos a la vez y ninguno repetido encima de sí.
 * `grabado` da el audio ya cargado de un efecto; si todavía no llegó, ese efecto no suena (nunca se inventa uno).
 */
export function crearEfectos(ctx: BaseAudioContext, destino: AudioNode, grabado: (efecto: Efecto) => AudioBuffer | null) {
  let sonando: { efecto: Efecto; fin: number }[] = [];
  return {
    tocar(efecto: Efecto): boolean {
      const ahora = ctx.currentTime;
      sonando = sonando.filter((s) => s.fin > ahora);
      if (sonando.length >= MAXIMO_SIMULTANEOS || sonando.some((s) => s.efecto === efecto)) return false;
      const audio = grabado(efecto);
      if (!audio) return false;
      const fuente = ctx.createBufferSource();
      fuente.buffer = audio;
      fuente.connect(destino);
      fuente.start(ahora + 0.01);
      sonando.push({ efecto, fin: ahora + audio.duration });
      return true;
    },
  };
}
