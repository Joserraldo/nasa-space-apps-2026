/**
 * El sonido de Jezero, todo por código. Marte es muy callado: la atmósfera es unas 100 veces menos densa que la
 * de la Tierra, el sonido viaja a ~240 m/s (no a ~340) y se apaga a unos 8 m, empezando por los agudos
 * (NASA/JPL, «What Sounds Captured by NASA's Perseverance Rover Reveal About Mars», abril de 2022).
 */
import { nota, ruido } from "./sintesis";

export const VELOCIDAD_SONIDO_MARTE = 240;
/** A esta distancia (m) ya no se oye nada. */
export const ALCANCE_M = 8;
/** Hasta aquí (m) se oye completo. */
export const CERCA_M = 1;
const CORTE_CERCA = 8000, CORTE_LEJOS = 150;

export interface Distancia {
  /** Ganancia de 0 a 1. */
  volumen: number;
  /** Frecuencia (Hz) por encima de la cual el filtro apaga los agudos. */
  corte: number;
  /** Segundos que tarda el sonido en llegar. */
  retraso: number;
}

/** Qué le pasa a un sonido a `metros` de distancia: a 1 m se oye completo y a 8 m, nada. */
export function distancia(metros: number): Distancia {
  const m = Number.isFinite(metros) ? Math.max(0, metros) : ALCANCE_M;
  const t = Math.min(1, Math.max(0, (m - CERCA_M) / (ALCANCE_M - CERCA_M)));
  return {
    volumen: m >= ALCANCE_M ? 0 : (1 - t) ** 2,
    corte: CORTE_CERCA * (CORTE_LEJOS / CORTE_CERCA) ** t,
    retraso: m / VELOCIDAD_SONIDO_MARTE,
  };
}

/** Azar repetible: la misma variante suena igual en cada partida. */
function azar(semilla: number): () => number {
  let s = (semilla * 2654435761) >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Un nodo al que se conecta un sonido para que llegue como llegaría desde `metros`. */
export function aDistancia(ctx: BaseAudioContext, destino: AudioNode, metros: number): AudioNode {
  const d = distancia(metros);
  const entrada = ctx.createGain();
  const filtro = ctx.createBiquadFilter();
  const retraso = ctx.createDelay(1);
  const salida = ctx.createGain();
  filtro.type = "lowpass";
  filtro.frequency.value = d.corte;
  retraso.delayTime.value = Math.min(1, d.retraso);
  salida.gain.value = d.volumen;
  entrada.connect(filtro);
  filtro.connect(retraso);
  retraso.connect(salida);
  salida.connect(destino);
  return entrada;
}

export const VARIANTES_PASO = 6;

/** Una pisada en arena: un crujido seco y unos granos que se acomodan. */
export function pisadaArena(ctx: BaseAudioContext, destino: AudioNode, opciones: { en: number; variante: number; volumen?: number }): void {
  const { en, volumen = 1 } = opciones;
  const variante = ((Math.trunc(opciones.variante) % VARIANTES_PASO) + VARIANTES_PASO) % VARIANTES_PASO;
  const r = azar(variante + 1);
  ruido(ctx, destino, { en, dura: 0.07 + r() * 0.03, volumen: 0.2 * volumen, corte: 1700 + variante * 230, hasta: 500, ataque: 0.004 });
  ruido(ctx, destino, { en, dura: 0.12, volumen: 0.13 * volumen, corte: 280 + r() * 80, ataque: 0.006 });
  const granos = 3 + Math.floor(r() * 3);
  for (let i = 0; i < granos; i++) {
    ruido(ctx, destino, { en: en + 0.04 + r() * 0.16, dura: 0.02 + r() * 0.025, volumen: (0.05 + r() * 0.05) * volumen, corte: 2300 + r() * 1800, ataque: 0.003 });
  }
}

/** Superficie que se pisa: tierra de Marte o el metal del suelo de la nave. */
export type Superficie = "tierra" | "metal";

/** Una pisada en el suelo de metal de la nave: un golpe seco y un tañido hueco que se apaga rápido. */
export function pisadaMetal(ctx: BaseAudioContext, destino: AudioNode, opciones: { en: number; variante: number; volumen?: number }): void {
  const { en, volumen = 1 } = opciones;
  const variante = ((Math.trunc(opciones.variante) % VARIANTES_PASO) + VARIANTES_PASO) % VARIANTES_PASO;
  const base = 150 + variante * 14;
  ruido(ctx, destino, { en, dura: 0.03, volumen: 0.16 * volumen, corte: 3200, ataque: 0.001 });
  nota(ctx, destino, { hz: base, hasta: base * 0.9, en, dura: 0.16, volumen: 0.12 * volumen, onda: "triangle", ataque: 0.002 });
  nota(ctx, destino, { hz: base * 2.76, en, dura: 0.09, volumen: 0.04 * volumen, onda: "sine", ataque: 0.002 });
  nota(ctx, destino, { hz: base * 5.4 + variante * 40, en, dura: 0.05, volumen: 0.015 * volumen, onda: "sine", ataque: 0.001 });
}

/** Una pisada según el suelo. */
export function pisada(ctx: BaseAudioContext, destino: AudioNode, superficie: Superficie, opciones: { en: number; variante: number; volumen?: number }): void {
  (superficie === "metal" ? pisadaMetal : pisadaArena)(ctx, destino, opciones);
}

/** Una respiración dentro del casco: entra el aire y sale más lento. `dura` en segundos. */
export function respiracion(ctx: BaseAudioContext, destino: AudioNode, opciones: { en: number; dura: number; volumen?: number }): void {
  const { en, dura, volumen = 1 } = opciones;
  const entra = dura * 0.42;
  ruido(ctx, destino, { en, dura: entra, volumen: 0.07 * volumen, corte: 650, hasta: 1100, ataque: entra * 0.7 });
  ruido(ctx, destino, { en: en + entra + dura * 0.04, dura: dura * 0.5, volumen: 0.055 * volumen, corte: 900, hasta: 380, ataque: dura * 0.08 });
}

/** Una ráfaga: un soplo grave que crece y se va. Nunca un silbido (el corte queda por debajo de 400 Hz). */
export function rafaga(ctx: BaseAudioContext, destino: AudioNode, opciones: { en: number; dura: number; fuerza?: number }): void {
  const { en, dura, fuerza = 1 } = opciones;
  ruido(ctx, destino, { en, dura, volumen: 0.17 * fuerza, corte: 130, hasta: 300, ataque: dura * 0.45 });
}

/** El fondo del viento, siempre presente y muy bajo. */
export function vientoBase(ctx: BaseAudioContext, destino: AudioNode, opciones: { en: number; dura: number }): void {
  ruido(ctx, destino, { en: opciones.en, dura: opciones.dura, volumen: 0.07, corte: 110, ataque: Math.min(2.5, opciones.dura / 3) });
}

const ADELANTO = 1.5;

/**
 * El ambiente de Jezero. Llamar `avanzar()` unas cinco veces por segundo: programa la respiración, el viento
 * y las ráfagas con un poco de adelanto. `esfuerzo` va de 0 (quieta) a 1 (trotando) y acelera la respiración.
 */
export function crearAmbienteJezero(ctx: BaseAudioContext, destino: AudioNode, semilla = 7) {
  const r = azar(semilla);
  let activo = false;
  let esfuerzo = 0;
  let respiraHasta = 0, vientoHasta = 0, rafagaEn = 0, paso = 0;
  return {
    arrancar(): void {
      activo = true;
      const ahora = ctx.currentTime;
      respiraHasta = ahora + 0.05;
      vientoHasta = ahora + 0.05;
      rafagaEn = ahora + 3 + r() * 3;
    },
    parar(): void { activo = false; },
    ritmo(valor: number): void { esfuerzo = Math.min(1, Math.max(0, valor)); },
    /** Respiraciones por minuto: unas 14 en calma y unas 34 al trotar. */
    get respiracionesPorMinuto(): number { return 14 + 20 * esfuerzo; },
    avanzar(): void {
      if (!activo) return;
      const limite = ctx.currentTime + ADELANTO;
      while (respiraHasta < limite) {
        const dura = 60 / this.respiracionesPorMinuto;
        respiracion(ctx, destino, { en: respiraHasta, dura, volumen: 0.8 + 0.4 * esfuerzo });
        respiraHasta += dura;
      }
      while (vientoHasta < limite) {
        vientoBase(ctx, destino, { en: vientoHasta, dura: 6 });
        vientoHasta += 5;
      }
      while (rafagaEn < limite) {
        rafaga(ctx, destino, { en: rafagaEn, dura: 3 + r() * 3, fuerza: 0.5 + r() * 0.8 });
        rafagaEn += 5 + r() * 7;
      }
    },
    /** Una pisada en arena; cada una usa una variante distinta de la anterior. */
    pisarArena(metros = 0): void { this.pisar("tierra", metros); },
    /** Una pisada en `superficie`; a más de 1 m llega más baja, sorda y con retraso. */
    pisar(superficie: Superficie, metros = 0): void {
      const entrada = metros > 0 ? aDistancia(ctx, destino, metros) : destino;
      pisada(ctx, entrada, superficie, { en: ctx.currentTime + 0.01, variante: paso++ });
    },
  };
}
