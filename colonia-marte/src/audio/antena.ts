/**
 * El sonido de la antena: ruido que se limpia a medida que el plato se acerca a la señal, hasta que queda un tono limpio.
 * Todo por código (no hay grabaciones). `claridad` y `guia` salen de `recibir()` en `src/game/antena.ts`.
 *
 * Qué se oye:
 *  - Lejos: puro ruido de radio, fuerte y brillante.
 *  - Al acercarse: el ruido baja y se vuelve más grave; aparece el tono de la señal.
 *  - Muy cerca del centro: un tic como de detector que va más rápido cuanto más cerca (la pista de juego, `guia`).
 *  - Enfocada: casi sin ruido y el tono limpio.
 */
import { hz } from "./sintesis";

/** Tono de la señal de la Tierra: un La cerca de 880 Hz con una quinta muy baja que le da cuerpo [D]. */
export const TONO_SENAL_HZ = hz(81);
/** Tic de la pista de juego, Hz [D]. */
export const TONO_TIC_HZ = hz(93);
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
  parar(): void;
}

/** Empieza a sonar la antena. Funciona en un AudioContext normal y en uno sin conexión. */
export function crearSonidoAntena(ctx: BaseAudioContext, destino: AudioNode): SonidoAntena {
  const salida = ctx.createGain();
  salida.gain.value = 1;
  salida.connect(destino);

  // Ruido de radio: un segundo de ruido determinista, en lazo.
  const largo = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  let semilla = 48271;
  for (let i = 0; i < largo; i++) { semilla = (semilla * 48271) % 2147483647; datos[i] = (semilla / 2147483647) * 2 - 1; }
  const ruido = ctx.createBufferSource();
  ruido.buffer = buffer; ruido.loop = true;
  const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass";
  const gRuido = ctx.createGain(); gRuido.gain.value = 0;
  ruido.connect(filtro); filtro.connect(gRuido); gRuido.connect(salida);

  // Tono de la señal: dos senos, el segundo una quinta más grave y suave.
  const gTono = ctx.createGain(); gTono.gain.value = 0;
  const principal = ctx.createOscillator(); principal.type = "sine"; principal.frequency.value = TONO_SENAL_HZ;
  const grave = ctx.createOscillator(); grave.type = "sine"; grave.frequency.value = TONO_SENAL_HZ / 1.5;
  const gGrave = ctx.createGain(); gGrave.gain.value = 0.35;
  principal.connect(gTono); grave.connect(gGrave); gGrave.connect(gTono); gTono.connect(salida);

  // Tic de la pista: un tono que se enciende y apaga con una onda cuadrada lenta (gana entre 0 y `tic`).
  const gTic = ctx.createGain(); gTic.gain.value = 0;
  const tic = ctx.createOscillator(); tic.type = "triangle"; tic.frequency.value = TONO_TIC_HZ;
  const lfo = ctx.createOscillator(); lfo.type = "square"; lfo.frequency.value = TICS_POR_SEGUNDO.min;
  const gLfo = ctx.createGain(); gLfo.gain.value = 0;
  tic.connect(gTic); gTic.connect(salida);
  lfo.connect(gLfo); gLfo.connect(gTic.gain);

  const ahora = () => ctx.currentTime;
  ruido.start(); principal.start(); grave.start(); tic.start(); lfo.start();
  let parado = false;

  return {
    actualizar(claridad, guia) {
      if (parado) return;
      const m = mezclaDeAntena(claridad, guia), t = ahora();
      gRuido.gain.setTargetAtTime(m.ruido, t, 0.04);
      filtro.frequency.setTargetAtTime(m.corteHz, t, 0.04);
      gTono.gain.setTargetAtTime(m.tono, t, 0.06);
      // El tic va de 0 a su volumen: la onda cuadrada de ±0,5 sube a `tic` y baja a 0 [C].
      gTic.gain.setTargetAtTime(m.tic * 0.5, t, 0.04);
      gLfo.gain.setTargetAtTime(m.tic * 0.5, t, 0.04);
      lfo.frequency.setTargetAtTime(Math.max(m.ticsPorSegundo, TICS_POR_SEGUNDO.min), t, 0.08);
    },
    parar() {
      if (parado) return;
      parado = true;
      const t = ahora();
      salida.gain.setTargetAtTime(0, t, 0.05);
      for (const f of [ruido, principal, grave, tic, lfo]) { try { f.stop(t + 0.3); } catch { /* ya parada */ } }
    },
  };
}
