/**
 * Reproduce grabaciones (public/audio, generadas con ElevenLabs) con volumen, filtro, ritmo y retraso que decide quien las llama.
 * Todos los sonidos del juego son grabaciones: aquí no se sintetiza nada. Si una grabación todavía no cargó o falló,
 * `una` y `lazo` devuelven false/null y simplemente no suena (se vuelve a pedir en el siguiente aviso).
 */
import { crearAlmacen, type Cargar } from "./grabados";
import { crearCargador } from "./paquetes";

/** Un cargador para todo el juego: así cada paquete de efectos se baja una sola vez. */
export const cargadorDelJuego: Cargar = crearCargador();

export interface ManijaDeLazo {
  /** Cambia volumen (0 a 1) y, si se da, hasta dónde llegan los agudos (Hz). */
  ajustar(volumen: number, corteHz?: number): void;
  parar(): void;
}

export interface Muestras {
  /** ¿Ya está cargada y lista para sonar? */
  lista(archivo: string): boolean;
  /** Cuánto dura (segundos), o null si todavía no cargó. */
  duracion(archivo: string): number | null;
  /**
   * Suena una vez. `ritmo` acelera (>1) o frena (<1) la grabación; `retrasoS` la hace empezar más tarde.
   * Devuelve false si todavía no cargó (no suena nada).
   */
  una(archivo: string, opciones: { volumen: number; corteHz?: number; ritmo?: number; retrasoS?: number }): boolean;
  /** Suena en lazo hasta `parar`. Devuelve null si todavía no cargó. */
  lazo(archivo: string, opciones: { volumen: number; corteHz?: number }): ManijaDeLazo | null;
}

/** `archivos` son rutas como `efectos/entrada-puerta-cierra.m4a`; se empiezan a cargar de una vez. */
export function crearMuestras(ctx: BaseAudioContext, destino: AudioNode, archivos: readonly string[], cargar: Cargar = cargadorDelJuego): Muestras {
  const almacen = crearAlmacen(ctx, cargar);
  for (const a of archivos) void almacen.pedir(a);

  function fuente(archivo: string, volumen: number, corteHz: number | undefined, lazo: boolean, ritmo = 1, retrasoS = 0) {
    const audio = almacen.ya(archivo);
    if (!audio) { void almacen.pedir(archivo); return null; }
    const f = ctx.createBufferSource();
    f.buffer = audio; f.loop = lazo;
    f.playbackRate.value = Math.max(0.25, ritmo);
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = corteHz ?? 20000;
    const gain = ctx.createGain(); gain.gain.value = Math.max(0, volumen);
    f.connect(filtro); filtro.connect(gain); gain.connect(destino);
    f.start(ctx.currentTime + Math.max(0, retrasoS));
    return { f, filtro, gain };
  }

  return {
    lista: (a) => almacen.ya(a) !== null,
    duracion: (a) => almacen.ya(a)?.duration ?? null,
    una(archivo, { volumen, corteHz, ritmo, retrasoS }) { return fuente(archivo, volumen, corteHz, false, ritmo, retrasoS) !== null; },
    lazo(archivo, { volumen, corteHz }) {
      const s = fuente(archivo, volumen, corteHz, true);
      if (!s) return null;
      let parado = false;
      return {
        ajustar(v, c) { if (parado) return; s.gain.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.06); if (c !== undefined) s.filtro.frequency.setTargetAtTime(c, ctx.currentTime, 0.06); },
        parar() { if (parado) return; parado = true; s.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); try { s.f.stop(ctx.currentTime + 0.6); } catch { /* ya parada */ } },
      };
    },
  };
}
