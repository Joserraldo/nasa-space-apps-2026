/**
 * El sonido de Jezero: pisadas, respiración dentro del casco, viento y ráfagas. Todo son grabaciones de ElevenLabs
 * (`public/audio/efectos/pasos/` y `.../jezero/`); aquí solo se decide cuándo suena cada una y con qué fuerza.
 *
 * Marte es muy callado: la atmósfera es unas 100 veces menos densa que la de la Tierra, el sonido viaja a ~240 m/s
 * (no a ~340) y se apaga a unos 8 m, empezando por los agudos (NASA/JPL, «What Sounds Captured by NASA's Perseverance
 * Rover Reveal About Mars», abril de 2022). Por eso lo que suena lejos llega más bajo, más sordo y con retraso.
 */
import type { Muestras } from "./muestras";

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

/** Azar repetible: la misma semilla suena igual en cada partida. */
function azar(semilla: number): () => number {
  let s = (semilla * 2654435761) >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Superficie que se pisa: tierra de Marte o el metal del suelo de la nave. */
export type Superficie = "tierra" | "metal";

export const VARIANTES_PASO = 4;

/** Las grabaciones de Jezero (public/audio/efectos). */
export const MUESTRAS_JEZERO = {
  respiracion: "efectos/jezero/respiracion.m4a",
  viento: "efectos/jezero/viento-lazo.m4a",
  rafaga: "efectos/jezero/rafaga.m4a",
  pasos: {
    tierra: [1, 2, 3, 4].map((n) => `efectos/pasos/arena-${n}.m4a`),
    metal: [1, 2, 3, 4].map((n) => `efectos/pasos/metal-${n}.m4a`),
  },
} as const;

/** Todo lo que hay que cargar para el ambiente de Jezero: se le pasa a `crearMuestras`. */
export const ARCHIVOS_JEZERO: readonly string[] = [
  MUESTRAS_JEZERO.respiracion, MUESTRAS_JEZERO.viento, MUESTRAS_JEZERO.rafaga,
  ...MUESTRAS_JEZERO.pasos.tierra, ...MUESTRAS_JEZERO.pasos.metal,
];

/** Cuánto suena cada cosa (0 a 1) respecto a la grabación [D]. */
export const VOLUMEN_JEZERO = { respiracion: 0.35, viento: 0.22, rafaga: 0.4, paso: 0.7 } as const;
/** Duración de una respiración grabada si todavía no se sabe (s). */
const RESPIRACION_S = 2.8;
const ADELANTO = 1.5;

/**
 * El ambiente de Jezero. Llamar `avanzar()` unas cinco veces por segundo: programa la respiración y las ráfagas con un
 * poco de adelanto y mantiene el viento. `esfuerzo` va de 0 (quieta) a 1 (trotando) y acelera la respiración.
 */
export function crearAmbienteJezero(ctx: BaseAudioContext, muestras: Muestras, semilla = 7) {
  const r = azar(semilla);
  let activo = false;
  let esfuerzo = 0;
  let respiraHasta = 0, rafagaEn = 0, paso = 0;
  let viento: ReturnType<Muestras["lazo"]> = null;
  return {
    arrancar(): void {
      activo = true;
      const ahora = ctx.currentTime;
      respiraHasta = ahora + 0.05;
      rafagaEn = ahora + 3 + r() * 3;
    },
    parar(): void { activo = false; viento?.parar(); viento = null; },
    ritmo(valor: number): void { esfuerzo = Math.min(1, Math.max(0, valor)); },
    /** Respiraciones por minuto: unas 14 en calma y unas 34 al trotar. */
    get respiracionesPorMinuto(): number { return 14 + 20 * esfuerzo; },
    avanzar(): void {
      if (!activo) return;
      const ahora = ctx.currentTime;
      const limite = ahora + ADELANTO;
      // El viento es un lazo que dura todo el rato; si la grabación aún no cargó, se intenta de nuevo en la próxima.
      viento ??= muestras.lazo(MUESTRAS_JEZERO.viento, { volumen: VOLUMEN_JEZERO.viento });
      while (respiraHasta < limite) {
        const periodo = 60 / this.respiracionesPorMinuto;
        // Si la respiración grabada dura más que el periodo (al trotar), se acelera un poco para que no se encimen.
        const dura = muestras.duracion(MUESTRAS_JEZERO.respiracion) ?? RESPIRACION_S;
        muestras.una(MUESTRAS_JEZERO.respiracion, {
          volumen: VOLUMEN_JEZERO.respiracion * (0.8 + 0.4 * esfuerzo),
          ritmo: Math.max(1, dura / periodo), retrasoS: Math.max(0, respiraHasta - ahora),
        });
        respiraHasta += periodo;
      }
      while (rafagaEn < limite) {
        muestras.una(MUESTRAS_JEZERO.rafaga, { volumen: VOLUMEN_JEZERO.rafaga * (0.5 + r() * 0.8), retrasoS: Math.max(0, rafagaEn - ahora) });
        rafagaEn += 5 + r() * 7;
      }
    },
    /** Una pisada en arena; cada una usa una variante distinta de la anterior. */
    pisarArena(metros = 0): void { this.pisar("tierra", metros); },
    /** Una pisada en `superficie`; a más de 1 m llega más baja, sorda y con retraso, y a 8 m no se oye. */
    pisar(superficie: Superficie, metros = 0): void {
      const d = distancia(metros);
      if (d.volumen <= 0) return;
      const archivo = MUESTRAS_JEZERO.pasos[superficie][paso++ % VARIANTES_PASO]!;
      muestras.una(archivo, { volumen: VOLUMEN_JEZERO.paso * d.volumen, corteHz: d.corte, retrasoS: d.retraso });
    },
  };
}
