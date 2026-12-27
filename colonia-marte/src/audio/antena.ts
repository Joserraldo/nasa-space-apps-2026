/**
 * El sonido de la antena: ruido que se limpia a medida que el plato se acerca a la señal, hasta que queda un tono limpio.
 * Todo son grabaciones de ElevenLabs (`public/audio/efectos/antena/`): un ruido de radio en lazo, un tono limpio en lazo
 * y un tic. `claridad` y `guia` salen de `recibir()` en `src/game/antena.ts`.
 *
 * Qué se oye:
 *  - Lejos: puro ruido de radio, fuerte y brillante.
 *  - Al acercarse: el ruido baja y se vuelve más grave (el filtro se cierra); aparece el tono de la señal.
 *  - Muy cerca del centro: un tic como de detector que va más rápido cuanto más cerca (la pista de juego, `guia`).
 *  - Enfocada: casi sin ruido y el tono limpio.
 */
import type { ManijaDeLazo, Muestras } from "./muestras";

/** Las grabaciones de la antena (public/audio/efectos/antena). */
export const MUESTRAS_ANTENA = {
  ruido: "efectos/antena/ruido-lazo.m4a",
  tono: "efectos/antena/tono-lazo.m4a",
  tic: "efectos/antena/tic.m4a",
} as const;

/** Todo lo que hay que cargar para la antena: se le pasa a `crearMuestras`. */
export const ARCHIVOS_ANTENA: readonly string[] = Object.values(MUESTRAS_ANTENA);

/** Tics por segundo según la pista: de 1 a 8 [D]. */
export const TICS_POR_SEGUNDO = { min: 1, max: 8 } as const;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export interface MezclaAntena {
  /** Volumen del ruido, de 0 a 1. */
  ruido: number;
  /** Frecuencia de corte del ruido, Hz: baja a medida que se limpia. */
  corteHz: number;
  /** Volumen del tono de la señal, de 0 a 1. */
  tono: number;
  /** Volumen del tic de la pista, de 0 a 1. */
  tic: number;
  /** Tics por segundo (0 si no hay pista). */
  ticsPorSegundo: number;
}

/** Qué volumen y qué filtro lleva cada parte según qué tan clara llega la señal y qué tan cerca está la pista. */
export function mezclaDeAntena(claridad: number, guia: number): MezclaAntena {
  const c = clamp(claridad), g = clamp(guia);
  return {
    // El ruido baja con la claridad y se oscurece: de 6 kHz (nieve) a 900 Hz (zumbido) [D].
    ruido: 0.45 * (1 - c) ** 1.5,
    corteHz: 900 + 5100 * (1 - c) ** 2,
    // El tono de la señal solo se oye cuando ya se distingue del ruido: nace a la mitad de la claridad [D].
    tono: 0.4 * clamp((c - 0.35) / 0.65) ** 2,
    // El tic solo suena mientras no esté enfocada del todo: cuando llega, calla y deja el tono [D].
    tic: g > 0 && c < 0.97 ? 0.18 * Math.min(1, g * 3) : 0,
    ticsPorSegundo: g > 0 && c < 0.97 ? TICS_POR_SEGUNDO.min + (TICS_POR_SEGUNDO.max - TICS_POR_SEGUNDO.min) * g : 0,
  };
}

export interface SonidoAntena {
  /** Se llama cada vez que cambia hacia dónde apunta el plato. */
  actualizar(claridad: number, guia: number): void;
  /** Se llama en cada cuadro con los segundos que pasaron: programa los tics de la pista. */
  avanzar(segundos: number): void;
  parar(): void;
}

/** Empieza a sonar la antena. Las grabaciones salen de `muestras` (`crearMuestras(ctx, destino, ARCHIVOS_ANTENA)`). */
export function crearSonidoAntena(muestras: Muestras): SonidoAntena {
  const lazos: { ruido?: ManijaDeLazo; tono?: ManijaDeLazo } = {};
  let mezcla = mezclaDeAntena(0, 0);
  let acumulado = 0, parado = false;

  // Los lazos se piden cuando ya están cargados; hasta entonces no suenan y se reintenta en cada aviso.
  const aplicar = () => {
    lazos.ruido ??= muestras.lazo(MUESTRAS_ANTENA.ruido, { volumen: 0, corteHz: mezcla.corteHz }) ?? undefined;
    lazos.tono ??= muestras.lazo(MUESTRAS_ANTENA.tono, { volumen: 0 }) ?? undefined;
    lazos.ruido?.ajustar(mezcla.ruido, mezcla.corteHz);
    lazos.tono?.ajustar(mezcla.tono);
  };

  return {
    actualizar(claridad, guia) {
      if (parado) return;
      mezcla = mezclaDeAntena(claridad, guia);
      aplicar();
    },
    avanzar(segundos) {
      if (parado || segundos <= 0 || mezcla.ticsPorSegundo <= 0) { acumulado = 0; return; }
      acumulado += segundos * mezcla.ticsPorSegundo;
      // Con muchos cuadros perdidos no se acumulan tics: como mucho tres seguidos [D].
      let n = 0;
      while (acumulado >= 1 && n < 3) { acumulado -= 1; n++; muestras.una(MUESTRAS_ANTENA.tic, { volumen: mezcla.tic, retrasoS: (n - 1) / mezcla.ticsPorSegundo }); }
      if (acumulado > 3) acumulado = 0;
    },
    parar() {
      if (parado) return;
      parado = true;
      lazos.ruido?.parar();
      lazos.tono?.parar();
    },
  };
}
