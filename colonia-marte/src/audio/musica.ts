/** Música: temas grabados (ElevenLabs, public/audio/musica) que se repiten con fundido. Aquí no se sintetiza nada. */

export type Tema = "calma" | "curiosa" | "tension" | "final";

export const FUNDIDO = 1.5;

export interface Reproductor {
  /** Cambia de tema con fundido; `null` deja silencio. */
  poner(tema: Tema | null): void;
  /** Programa lo que toca en los próximos segundos. Se llama a menudo. */
  avanzar(): void;
  readonly tema: Tema | null;
}

const ADELANTO = 1;

/** Una vuelta de un tema grabado, con entrada y salida suaves para encadenar la siguiente. */
function programarGrabado(ctx: BaseAudioContext, destino: AudioNode, audio: AudioBuffer, en: number): number {
  const fuente = ctx.createBufferSource();
  const gain = ctx.createGain();
  const paso = Math.max(audio.duration / 2, audio.duration - FUNDIDO);
  fuente.buffer = audio;
  gain.gain.setValueAtTime(0.0001, en);
  gain.gain.linearRampToValueAtTime(1, en + FUNDIDO);
  gain.gain.setValueAtTime(1, en + paso);
  gain.gain.linearRampToValueAtTime(0.0001, en + audio.duration);
  fuente.connect(gain);
  gain.connect(destino);
  fuente.start(en);
  return paso;
}

/** `grabado` da el audio ya cargado de un tema; mientras no llegue, ese tema no suena (se vuelve a intentar en `avanzar`). */
export function crearReproductor(
  ctx: BaseAudioContext, destino: AudioNode, grabado: (tema: Tema) => AudioBuffer | null,
): Reproductor {
  let actual: { tema: Tema; canal: GainNode; siguiente: number; n: number } | null = null;
  const reproductor: Reproductor = {
    get tema() { return actual?.tema ?? null; },
    poner(tema) {
      if (tema === (actual?.tema ?? null)) return;
      const ahora = ctx.currentTime;
      if (actual) {
        const viejo = actual.canal;
        viejo.gain.setValueAtTime(viejo.gain.value, ahora);
        viejo.gain.linearRampToValueAtTime(0.0001, ahora + FUNDIDO);
      }
      actual = null;
      if (!tema) return;
      const canal = ctx.createGain();
      canal.gain.setValueAtTime(0.0001, ahora);
      canal.gain.linearRampToValueAtTime(1, ahora + FUNDIDO);
      canal.connect(destino);
      actual = { tema, canal, siguiente: ahora + 0.05, n: 0 };
      reproductor.avanzar();
    },
    avanzar() {
      if (!actual) return;
      // El tema final suena una vez; los demás se repiten.
      const audio = grabado(actual.tema);
      if (!audio) return;
      const tope = actual.tema !== "final" ? Infinity : 1;
      while (actual.n < tope && actual.siguiente < ctx.currentTime + ADELANTO) {
        actual.siguiente += programarGrabado(ctx, actual.canal, audio, actual.siguiente);
        actual.n++;
      }
    },
  };
  return reproductor;
}
