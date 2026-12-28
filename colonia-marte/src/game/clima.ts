/**
 * El clima de Marte día a día en Jezero: cuánto polvo hay en el aire, qué viento hace, qué frío y hasta dónde se ve.
 * Funciones puras y sin Three.js. `energia-solar.ts` ya recibe el polvo (`tau`); esto decide cuánto hay cada día.
 *
 * Entra: la semilla de la partida, el sol (el día marciano, 0 es el primero; puede traer decimales) y la hora del día.
 * Sale: `tau`, viento en m/s, temperatura del aire, visibilidad en metros y en qué parte de una tormenta estamos.
 * La misma semilla da siempre el mismo clima, y nada salta de golpe entre una hora y la siguiente.
 *
 * De dónde sale cada número:
 *  [F15] Polvo en el aire (tau): normal cerca de 0,5; la tormenta global de 2007 llegó a 5,5 y la de 2018 a 10,8, el máximo medido
 *        en la superficie (mismas cifras que `energia-solar.ts`). https://www.jpl.nasa.gov/news/opportunity-hunkers-down-during-dust-storm/
 *  [F18] Temperatura del aire en Jezero (instrumento MEDA de Perseverance): de unos −83 °C antes del amanecer a unos −23 °C al
 *        mediodía; la superficie llega a +5 °C. https://www.jpl.nasa.gov/news/nasas-first-weather-report-from-jezero-crater-on-mars/
 *  [F19] Viento en Jezero: ráfagas de unos 10 m/s en las primeras mediciones; el viento cambia de dirección dos veces por día
 *        marciano; un remolino de polvo medido iba a unos 11 m/s; cada día pasan unos cuatro remolinos por el rover.
 *        https://www.jpl.nasa.gov/news/nasas-perseverance-studies-the-wild-winds-of-jezero-crater/
 *        Dato de Nature Geoscience (2022): Jezero tiene la mayor cantidad de remolinos vista por una misión en la superficie.
 *  [F20] Estación de polvo en Jezero (Perseverance, año marciano 36): poco polvo hasta Ls 130°, mucho de Ls 130° a 360°, y la primera
 *        tormenta regional sobre Jezero en Ls 153° a 156°. https://arxiv.org/pdf/2501.05337
 *  [C]   cálculo nuestro a partir de una fuente (visibilidad por la ley de Koschmieder: 3,912 dividido por la extinción).
 *  [D]   decisión nuestra de diseño; se puede discutir.
 *  [S]   sin fuente todavía: valor provisorio, no se presenta como dato de NASA.
 */
import { TAU } from "./energia-solar";

/** Un año de Marte, en soles (días marcianos) [C]: 668,6. */
export const SOLES_POR_ANIO = 668.6;
/**
 * Soles de cada ventana donde puede empezar una tormenta, y en cuántos de ellos [D]. Como una tormenta dura 22 soles y entre
 * dos ventanas hay al menos 22, nunca se pisan dos tormentas. Y la partida empieza siempre con tiempo tranquilo (ninguna
 * empieza antes del sol `PRIMER_SOL_CON_TORMENTA`).
 */
const VENTANA_SOLES = 30, INICIO_EN_VENTANA_SOLES = 8;
export const PRIMER_SOL_CON_TORMENTA = 10;
/** Cómo avanza una tormenta, en soles desde que empieza: crece, se queda arriba y baja de a poco [D]. */
const CRECE_SOLES = 6, ARRIBA_SOLES = 2, BAJA_SOLES = 14;
const DURACION_SOLES = CRECE_SOLES + ARRIBA_SOLES + BAJA_SOLES;
/** Probabilidad de tormenta en cada ventana: poca en la estación limpia (Ls menor que 130°) y mucha en la de polvo [F20] [D]. */
const PROB_LIMPIA = 0.1, PROB_POLVO = 0.5;
const LS_INICIO_POLVO = 130;
/** De cada 100 tormentas, 4 son globales (tau 10,8) [D]; las demás son regionales, de tau 2 a 5,5 [F15]. */
const PROB_GLOBAL = 0.04;
const TAU_REGIONAL: readonly [number, number] = [2, TAU.tormenta];
/** Aire claro: tau entre 0,35 y 0,65, alrededor de 0,5 [F15] [D]. */
const TAU_CLARO_ALREDEDOR = 0.15;

/** Límites de lo que puede salir: nada queda fuera de esto, con cualquier semilla. */
export const LIMITES = {
  tau: [TAU.claro - TAU_CLARO_ALREDEDOR, TAU.tormentaGlobal],
  /** Aire de Jezero, °C [F18]. */
  temperaturaC: [-83, -22],
  /** m/s. El tope es provisorio [S]: lo medido son ráfagas de unos 10 a 11 m/s [F19]; con tormenta se deja más margen. */
  vientoMs: [0, 25],
  /** m, por la visibilidad [C]. */
  visibilidadM: [3500, 100_000],
} as const;

/** Altura a la que se reparte el polvo, m: es la «escala» con que la opacidad se vuelve extinción por metro [S]. */
const ALTURA_POLVO_M = 10_000;

export type FaseTormenta = "ninguna" | "se-acerca" | "crece" | "maximo" | "baja";

export interface Clima {
  /** Opacidad del aire: lo que recibe `energia-solar.ts` [F15]. */
  tau: number;
  /** Viento a la altura de una persona, m/s. */
  vientoMs: number;
  /** Aire, °C [F18]. */
  temperaturaC: number;
  /** Hasta cuántos metros se ve [C]. */
  visibilidadM: number;
  /** ¿Pasa un remolino de polvo por la colonia ahora? [F19] */
  remolino: boolean;
  fase: FaseTormenta;
  /** 0 cuando no hay tormenta y 1 en su máximo: sirve para avisar que viene una. */
  intensidad: number;
}

// ---------------------------------------------------------------- azar con semilla

/** Un número entre 0 y 1 que depende solo de la semilla y de los enteros que se le den. */
export function azar(semilla: string, ...enteros: number[]): number {
  let h = 2166136261 >>> 0;
  const mezclar = (n: number) => { h ^= n >>> 0; h = Math.imul(h, 16777619) >>> 0; };
  for (let i = 0; i < semilla.length; i++) mezclar(semilla.charCodeAt(i));
  for (const n of enteros) { mezclar(Math.floor(n) | 0); mezclar(0x9e3779b9); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const suave = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

/** Ruido continuo entre −1 y 1: valores al azar cada `paso` horas, unidos con una curva suave. */
function ruido(semilla: string, canal: number, horas: number, paso: number): number {
  const k = Math.floor(horas / paso), f = suave(horas / paso - k);
  const a = azar(semilla, canal, k) * 2 - 1, b = azar(semilla, canal, k + 1) * 2 - 1;
  return a + (b - a) * f;
}

// ---------------------------------------------------------------- estación y tormentas

/** Longitud solar, grados: dónde está Marte en su año (0 a 360) [C]. */
export const longitudSolar = (sol: number): number => (((sol / SOLES_POR_ANIO) * 360) % 360 + 360) % 360;

interface Tormenta { inicio: number; tauMax: number }

/** Las tormentas que pueden estar activas cerca de `sol`: salen de la semilla y no cambian nunca. */
function tormentasCerca(semilla: string, sol: number): Tormenta[] {
  const lista: Tormenta[] = [];
  const ventana = Math.floor(sol / VENTANA_SOLES);
  const atras = Math.ceil(DURACION_SOLES / VENTANA_SOLES) + 1;
  for (let v = ventana - atras; v <= ventana + 1; v++) {
    const inicio = v * VENTANA_SOLES + azar(semilla, 1, v) * INICIO_EN_VENTANA_SOLES;
    if (inicio < PRIMER_SOL_CON_TORMENTA) continue;
    const ls = longitudSolar(inicio);
    const prob = ls >= LS_INICIO_POLVO ? PROB_POLVO : PROB_LIMPIA;
    if (azar(semilla, 2, v) >= prob) continue;
    const global = azar(semilla, 3, v) < PROB_GLOBAL;
    const tauMax = global ? TAU.tormentaGlobal : TAU_REGIONAL[0] + azar(semilla, 4, v) * (TAU_REGIONAL[1] - TAU_REGIONAL[0]);
    lista.push({ inicio, tauMax });
  }
  return lista;
}

/** De 0 a 1: cuánto de su fuerza tiene una tormenta `x` soles después de empezar. Crece, se queda y baja suave hasta cero. */
function forma(x: number): number {
  if (x <= 0 || x >= DURACION_SOLES) return 0;
  if (x < CRECE_SOLES) return suave(x / CRECE_SOLES);
  if (x < CRECE_SOLES + ARRIBA_SOLES) return 1;
  const b = (x - CRECE_SOLES - ARRIBA_SOLES) / BAJA_SOLES;
  return (1 - b) * (1 - b);
}

function faseDe(x: number, intensidad: number): FaseTormenta {
  if (intensidad < 0.02) return "ninguna";
  if (x < CRECE_SOLES * 0.3) return "se-acerca";
  if (x < CRECE_SOLES) return "crece";
  if (x < CRECE_SOLES + ARRIBA_SOLES) return "maximo";
  return "baja";
}

// ---------------------------------------------------------------- el clima

/**
 * El clima en `sol` (día marciano, 0 es el primero) a la hora `hora` (0 a 24, el mediodía es 12).
 * No tiene memoria: se puede preguntar por cualquier momento, en cualquier orden.
 */
export function climaEn(semilla: string, sol: number, hora: number): Clima {
  const horas = Math.max(0, sol) * 24 + clamp(hora, 0, 24);   // el tiempo corrido: la base de todo lo continuo
  const solContinuo = horas / 24;
  const h = clamp(hora, 0, 24);

  // Polvo en el aire: aire claro que varía de a poco, más las tormentas encima [F15].
  const claro = TAU.claro + TAU_CLARO_ALREDEDOR * ruido(semilla, 10, horas, 36);
  let tau = claro, domina: { x: number; f: number } = { x: 0, f: 0 };
  for (const t of tormentasCerca(semilla, solContinuo)) {
    const x = solContinuo - t.inicio, f = forma(x);
    if (f <= 0) continue;
    tau += (t.tauMax - claro) * f;
    if (f > domina.f) domina = { x, f };
  }
  tau = clamp(tau, LIMITES.tau[0], LIMITES.tau[1]);
  const intensidad = clamp((tau - TAU.claro) / (TAU.tormentaGlobal - TAU.claro), 0, 1);
  const fase = faseDe(domina.x, domina.f);
  const tormenta = domina.f;   // 0 a 1 de la tormenta que manda

  // Temperatura: la curva del día va de −83 antes del amanecer a −23 a media tarde [F18]. Con polvo en el aire el día es más frío
  // y la noche más tibia, así que la diferencia se achica (sentido cierto; cuánto, [S]).
  const dia = Math.sin(((h - 8.5) / 24) * 2 * Math.PI) * 0.5 + 0.5;   // 0 a las 2:30, 1 a las 14:30
  const amplitud = 1 - 0.55 * Math.min(1, tormenta + intensidad * 0.5);
  const centro = (-83 + -23) / 2 + 3 * ruido(semilla, 11, horas, 72) * 0.5;
  const temperaturaC = clamp(centro + (dia - 0.5) * 60 * amplitud, LIMITES.temperaturaC[0], LIMITES.temperaturaC[1]);

  // Viento: de día sopla más que de noche; con tormenta, bastante más; hay ráfagas que suben y bajan suave [F19] [S].
  const base = 2.5 + 3 * dia;
  const rafaga = 2.5 * (0.5 + 0.5 * ruido(semilla, 12, horas, 0.5)) * (0.5 + dia);
  const vientoMs = clamp((base + rafaga) * (1 + 1.6 * tormenta), LIMITES.vientoMs[0], LIMITES.vientoMs[1]);

  // Remolinos: unos cuatro por día pasan cerca [F19], más de día (0,03 por tramo de 10 min en promedio); cada uno dura unos minutos [S].
  const tramo = Math.floor(horas * 6), enTramo = horas * 6 - tramo;   // tramos de 10 minutos
  const remolino = azar(semilla, 13, tramo) < 0.01 + 0.04 * dia && enTramo < 0.6;

  // Visibilidad con la ley de Koschmieder: 3,912 dividido por la extinción, que es tau sobre la altura del polvo [C] [S].
  const visibilidadM = clamp((3.912 * ALTURA_POLVO_M) / tau, LIMITES.visibilidadM[0], LIMITES.visibilidadM[1]);

  return { tau, vientoMs, temperaturaC, visibilidadM, remolino, fase, intensidad };
}
