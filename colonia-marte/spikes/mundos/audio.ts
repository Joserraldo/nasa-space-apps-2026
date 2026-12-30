import { crearMuestras, type Muestras } from "../../src/audio/muestras";

/** El visor corre sin el mezclador del juego. Solo abre el audio tras un gesto. */
export function audioSala<T>(archivos: readonly string[], conectar: (m: Muestras) => (aviso: T) => void) {
  let contexto: AudioContext | undefined;
  let avisar: ((aviso: T) => void) | undefined;
  const eventos = new AbortController();
  function activar() {
    if (!window.AudioContext) return;
    try {
      if (!contexto) {
        contexto = new AudioContext();
        avisar = conectar(crearMuestras(contexto, contexto.destination, archivos));
      }
      if (contexto.state !== "running") void contexto.resume().catch(() => {});
    } catch {
      // Una restricción de audio del navegador no debe bloquear el movimiento.
      eventos.abort();
    }
  }
  for (const tipo of ["keydown", "pointerdown", "pointerup"]) {
    window.addEventListener(tipo, activar, { signal: eventos.signal, capture: true });
  }
  return {
    ocurre(aviso: T) { if (contexto?.state === "running") avisar?.(aviso); },
    cerrar() {
      eventos.abort();
      avisar = undefined;
      if (contexto && contexto.state !== "closed") void contexto.close().catch(() => {});
      contexto = undefined;
    },
  };
}
