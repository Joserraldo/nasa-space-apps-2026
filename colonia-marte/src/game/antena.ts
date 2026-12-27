/**
 * La antena de la colonia: qué tan clara llega la señal según hacia dónde apunta el plato (docs/COLONIA-REAL.md §5).
 * Funciones puras, sin Three.js ni audio: reciben hacia dónde apunta el plato y dónde está la señal, y devuelven números.
 * El sonido (ruido que se limpia al acercarse) está en `src/audio/antena.ts` y usa `claridad` y `guia`.
 *
 * De dónde sale cada número:
 *  [F17] NASA/JPL, Red del Espacio Profundo (DSN), módulo 810-005/103 y mediciones de las antenas de 34 m y 70 m:
 *        el ancho del haz (a mitad de potencia) de una antena de 34 m es 0,240° en banda S, 0,063° en banda X y 0,017° en banda Ka.
 *        https://deepspace.jpl.nasa.gov/dsndocs/810-005/103/103D.pdf
 *        De esas medidas sale una constante de unas 60 longitudes de onda por diámetro: ancho = 60 · λ / D.
 *        (La regla de 70 λ/D que se enseña en general da un 15 % más ancho; se usa la que concuerda con la DSN.)
 *  [C]   cálculo nuestro a partir de una fuente (longitud de onda, ángulo entre dos direcciones, pérdida gaussiana).
 *        La pérdida por apuntar mal se aproxima con 12·(error / ancho)² dB en el lóbulo principal: a medio ancho de haz
 *        pierde 3 dB, que es la definición de ancho de haz. El documento 810-005/103 trae la ecuación exacta de la DSN en
 *        su apéndice; no se leyó, así que esto es la aproximación estándar y no la ecuación de NASA.
 *  [D]   decisión nuestra de diseño; se puede discutir.
 *  [S]   sin fuente todavía: valor provisorio, no se presenta como dato de NASA.
 */

/** Velocidad de la luz, m/s (valor exacto por definición del metro). */
export const VELOCIDAD_LUZ = 299_792_458;
/** [F17] Ancho de haz = K · λ / D, en grados. */
const K_ANCHO_HAZ = 60;
/** La pérdida deja de crecer cuando se sale del lóbulo principal: los lóbulos laterales dejan pasar algo, dB [D]. */
export const PERDIDA_MAXIMA_DB = 30;

export interface Antena {
  /** Diámetro del plato, m [D]. */
  diametroM: number;
  /** Frecuencia del enlace, GHz. La banda X (8,4 GHz) es la de las sondas de NASA en el espacio profundo [F17]. */
  frecuenciaGHz: number;
  /** Cuántos dB sobran con el plato bien apuntado: es lo que se puede perder antes de no entender nada [D]. */
  margenDb: number;
  /** Desde cuántos grados de error empieza a oírse una pista de que se va por buen camino; no es física, es ayuda de juego [D]. */
  ayudaGrados: number;
}

/** Hacia dónde apunta algo: azimut desde el norte en el sentido del reloj, elevación sobre el horizonte. */
export interface Rumbo {
  azimutGrados: number;
  elevacionGrados: number;
}

export const crearAntena = (opciones: Partial<Antena> = {}): Antena => ({ diametroM: 2, frecuenciaGHz: 8.4, margenDb: 20, ayudaGrados: 15, ...opciones });

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rad = (g: number) => (g * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Longitud de onda, m [C]. */
export const longitudDeOnda = (a: Pick<Antena, "frecuenciaGHz">): number => VELOCIDAD_LUZ / (a.frecuenciaGHz * 1e9);

/** Ancho del haz a mitad de potencia, grados [F17]. Un plato más grande o una frecuencia más alta lo hacen más angosto. */
export const anchoDeHazGrados = (a: Pick<Antena, "diametroM" | "frecuenciaGHz">): number => (K_ANCHO_HAZ * longitudDeOnda(a)) / a.diametroM;

/** Ángulo entre dos direcciones del cielo, grados de 0 a 180 [C]. */
export function separacionGrados(a: Rumbo, b: Rumbo): number {
  const v = (r: Rumbo) => [Math.cos(rad(r.elevacionGrados)) * Math.sin(rad(r.azimutGrados)), Math.cos(rad(r.elevacionGrados)) * Math.cos(rad(r.azimutGrados)), Math.sin(rad(r.elevacionGrados))] as const;
  const [x1, y1, z1] = v(a), [x2, y2, z2] = v(b);
  // atan2 del producto cruz y el punto: sin perder precisión cuando los dos rumbos casi coinciden (acos falla cerca de 1).
  const cruz = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2);
  return deg(Math.atan2(cruz, x1 * x2 + y1 * y2 + z1 * z2));
}

/** Lo que pierde la señal por apuntar mal, dB: 12·(error/ancho)², con tope [C]. */
export const perdidaPorPuntariaDb = (errorGrados: number, anchoGrados: number): number => Math.min(12 * (errorGrados / anchoGrados) ** 2, PERDIDA_MAXIMA_DB);

export interface Recepcion {
  /** Cuántos grados está el plato lejos de la señal. */
  errorGrados: number;
  /** Ancho del haz de este plato, grados. */
  anchoGrados: number;
  perdidaDb: number;
  /** Margen que queda: positivo se entiende, negativo no. */
  margenQuedaDb: number;
  /** Qué tan clara llega, de 0 (puro ruido) a 1 (limpia). Es lineal en dB, que es como oímos. */
  claridad: number;
  /** Lo contrario de la claridad: cuánto ruido hay. */
  ruido: number;
  /** Potencia que llega sobre la máxima, de 0 a 1 (es 10^(-pérdida/10)). */
  potenciaRelativa: number;
  /** Dentro de medio ancho de haz: la pérdida es de 3 dB o menos. */
  enfocada: boolean;
  /** Pista para apuntar de oído: 0 lejos, 1 en el centro. Empieza a `ayudaGrados` de distancia [D]. */
  guia: number;
}

/** Qué recibe un plato que apunta hacia `apunta` cuando la señal viene de `senal`. */
export function recibir(a: Antena, apunta: Rumbo, senal: Rumbo): Recepcion {
  const errorGrados = separacionGrados(apunta, senal);
  const anchoGrados = anchoDeHazGrados(a);
  const perdidaDb = perdidaPorPuntariaDb(errorGrados, anchoGrados);
  const margenQuedaDb = a.margenDb - perdidaDb;
  const claridad = clamp(margenQuedaDb / a.margenDb);
  return {
    errorGrados, anchoGrados, perdidaDb, margenQuedaDb, claridad, ruido: 1 - claridad,
    potenciaRelativa: 10 ** (-perdidaDb / 10), enfocada: errorGrados <= anchoGrados / 2,
    guia: 1 - clamp(errorGrados / a.ayudaGrados),
  };
}

/** Gira el plato con las manos: azimut sin límite (vuelve a 0 a los 360°) y elevación de 0 a 90 [C]. */
export const girarPlato = (r: Rumbo, deltaAzimutGrados: number, deltaElevacionGrados: number): Rumbo => ({
  azimutGrados: (((r.azimutGrados + deltaAzimutGrados) % 360) + 360) % 360,
  elevacionGrados: clamp(r.elevacionGrados + deltaElevacionGrados, 0, 90),
});
