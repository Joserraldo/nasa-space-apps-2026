/**
 * Reproduce grabaciones cortas (public/audio, generadas con ElevenLabs) con volumen y filtro que decide quien las llama.
 * Si una grabación todavía no cargó o falló, `una` y `lazo` devuelven false/null y el que llama usa su sonido por código:
 * el juego nunca queda mudo ni depende de la red.
 */
import { crearAlmacen, type Cargar } from "./grabados";

export interface ManijaDeLazo {
  /** Cambia volumen (0 a 1) y, si se da, hasta dónde llegan los agudos (Hz). */
  ajustar(volumen: number, corteHz?: number): void;
  parar(): void;
}

export interface Muestras {
  /** ¿Ya está cargada y lista para sonar? */
  lista(archivo: string): boolean;
  /** Suena una vez. Devuelve false si todavía no cargó (no suena nada). */
  una(archivo: string, opciones: { volumen: number; corteHz?: number }): boolean;
  /** Suena en lazo hasta `parar`. Devuelve null si todavía no cargó. */
  lazo(archivo: string, opciones: { volumen: number; corteHz?: number }): ManijaDeLazo | null;
}

const descargar: Cargar = (ruta) => fetch(ruta).then((r) => { if (!r.ok) throw new Error(ruta); return r.arrayBuffer(); });

/** `archivos` son rutas como `efectos/entrada-puerta-cierra.m4a`; se empiezan a cargar de una vez. */
export function crearMuestras(ctx: BaseAudioContext, destino: AudioNode, archivos: readonly string[], cargar: Cargar = descargar): Muestras {
  const almacen = crearAlmacen(ctx, cargar);
  for (const a of archivos) void almacen.pedir(a);

  function fuente(archivo: string, volumen: number, corteHz: number | undefined, lazo: boolean) {
    const audio = almacen.ya(archivo);
    if (!audio) { void almacen.pedir(archivo); return null; }
    const f = ctx.createBufferSource();
    f.buffer = audio; f.loop = lazo;
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = corteHz ?? 20000;
    const gain = ctx.createGain(); gain.gain.value = Math.max(0, volumen);
    f.connect(filtro); filtro.connect(gain); gain.connect(destino);
    f.start();
    return { f, filtro, gain };
  }

  return {
    lista: (a) => almacen.ya(a) !== null,
    una(archivo, { volumen, corteHz }) { return fuente(archivo, volumen, corteHz, false) !== null; },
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
