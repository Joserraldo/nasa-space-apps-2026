/**
 * La cuenta del taladro del hielo (capítulo 5): cuánto empuja, cuándo se traba, cuánto pesa el cable y cuánto tarda en derretirse.
 * Funciones puras, sin dibujo. Metros, segundos, kilos, newtons, joules.
 *
 * Todavía no lo usa ninguna escena. Las medidas son las del plano `docs/colonia-real/HIELO.md`, que espera el visto bueno
 * de María Paula: si el plano cambia, se cambian aquí, en `MEDIDAS` y `RITMO`.
 *
 * De dónde sale cada número:
 *  [N1] CRREL CR-85-21, p. 7: pozo de 111 mm y cilindro de 76 mm. https://icedrill.org/sites/default/files/CR-85-21.pdf
 *  [N2] TRIDENT, LPSC 2024 n.º 1715, p. 2: la viruta traba el taladro. https://www.hou.usra.edu/meetings/lpsc2024/pdf/1715.pdf
 *  [N3] Barreno PICO 8507, p. 29: trabado, se gira al revés mientras se tira hacia arriba. https://icedrill.org/sites/default/files/8507-0009.pdf
 *  [N4] IAPWS R10-06 (asociación científica, no NASA), p. 12: densidad, calor específico y entalpía del hielo. https://iapws.org/technical-guidance/release/Ice-2009.download
 *  [C]  cálculo nuestro. [D] decisión de diseño, se puede discutir. [S] sin fuente.
 */
import { GRAVEDAD } from "./fisica-marte";

export const MEDIDAS = {
  /** Diámetros del pozo y del cilindro, m [N1]. */
  pozo: .111, cilindro: .076,
  /** Lo que baja en cada viaje, m, y cuántos viajes hacen el metro [D]. */
  tramo: .25, tramos: 4,
  /** Tubo vacío, kg [D]. */
  tubo: 18.8,
  /** Lugar para la viruta dentro del tubo, m³ [C]. */
  camara: .003048,
  /** kg/m³: hielo macizo [N4] y viruta suelta [S]. */
  hielo: 917, viruta: 500,
  /** Tambor, brazo de la manivela y polea, m [D]. */
  tambor: .05, manivela: .20, polea: 2.70,
  /** Reducción de la marcha lenta y parte de la fuerza que no se pierde [D]. */
  reductor: 30, rendimiento: .7,
  /** Altura de la punta para trabajar sobre la bandeja y para vaciar la viruta, m [D]. */
  bandeja: 1, descarga: .45,
  /** Litros que entran en el tanque de Jezero [D]: una carga de cuatro cilindros, no dos. */
  tanque: 7.8,
  /** Pa para partir el cilindro por abajo [S]. */
  resistencia: 1e6,
  /** Potencia en la broca, W [D], y vueltas por minuto [D], empujando con el peso del tubo vacío. */
  potencia: 150, vueltas: 100,
} as const;

/**
 * El tiempo de verdad no lo sabemos: el juego lo acorta y tiene que decirlo. Todo esto es regla de juego [D].
 * Que la viruta que no alcanza a subir sea lo que traba sí tiene fuente [N2].
 */
export const RITMO = {
  /** Freno suelto con el que se perfora bien, de 0 a 1. */
  bueno: .7,
  /** Segundos que dura un tramo con ese freno y el tubo vacío. */
  segundos: 20,
  /** Cuánta viruta puede subir, comparada con la que se corta a ese ritmo. */
  subida: 1.15,
  /** kg de viruta amontonada abajo que traban la broca. */
  atasco: .04,
  /** Segundos de girar al revés y tirar para soltar una broca trabada. */
  soltar: 3,
  /** N que hay que tirar del cable, además del peso, mientras gira al revés. */
  tirar: 20,
} as const;

const area = (d: number): number => (Math.PI / 4) * d * d;
const ANILLO = area(MEDIDAS.pozo) - area(MEDIDAS.cilindro);
/** kg de un cilindro entero y de la viruta de un tramo entero. */
export const MASA_CILINDRO = area(MEDIDAS.cilindro) * MEDIDAS.tramo * MEDIDAS.hielo;
export const MASA_VIRUTA = ANILLO * MEDIDAS.tramo * MEDIDAS.hielo;
/** kg de viruta que entran en la cámara. */
export const CABE_VIRUTA = MEDIDAS.camara * MEDIDAS.viruta;
const PESO_TUBO = MEDIDAS.tubo * GRAVEDAD;
/** N para partir el cilindro por abajo. */
export const FUERZA_DE_CORTE = area(MEDIDAS.cilindro) * MEDIDAS.resistencia;

/** Se avanza siempre en pasos de esta duración, s: así trabarse no depende de los cuadros por segundo. */
const PASO = 1 / 240;
/** Holgura para comparar metros y kilos ya sumados en muchos cuadros. */
const POCO = 1e-9;
/** Un cuadro que no es un tiempo (tampoco infinito) no mueve nada, y uno de más de cinco segundos cuenta como cinco. */
const cuadro = (dt: number): number => (dt > 0 && Number.isFinite(dt) ? Math.min(dt, 5) : 0);
const entre = (v: number, a: number, b: number): number => (v > a ? Math.min(v, b) : a);

export interface Taladro {
  /** Altura de la punta sobre el hielo; bajo cero, dentro del pozo. */
  punta: number;
  /** Lo que ya se cortó del pozo, m. */
  hondo: number;
  /** Viruta guardada en la cámara y viruta amontonada en la broca, kg. */
  viruta: number; amontonada: number;
  trabado: boolean;
  /** Cuánto falta para soltarla, de 1 a 0. */
  apretado: number;
  /** El cilindro: `no` hay, está `unido` al hielo de abajo, o ya va `suelto` dentro del tubo. */
  cilindro: "no" | "unido" | "suelto";
  /** Cilindros ya sacados. */
  sacados: number;
  /** Tiempo de perforar que todavía no llega a un paso, s. */
  resto: number;
}
export const crearTaladro = (): Taladro => ({ punta: MEDIDAS.bandeja, hondo: 0, viruta: 0, amontonada: 0, trabado: false, apretado: 0, cilindro: "no", sacados: 0, resto: 0 });

/** kg que cuelgan del cable. El cilindro no pesa mientras siga unido al hielo. */
export const masaColgada = (t: Taladro): number => MEDIDAS.tubo + t.viruta + t.amontonada + (t.cilindro === "suelto" ? MASA_CILINDRO : 0);
export const pesoColgado = (t: Taladro): number => masaColgada(t) * GRAVEDAD;
/** Fondo del tramo que toca, m bajo el hielo. */
export const fondoDelTramo = (t: Taladro): number => Math.min(t.sacados + 1, MEDIDAS.tramos) * MEDIDAS.tramo;
const tocaFondo = (t: Taladro): boolean => t.punta <= -t.hondo + POCO;
export const tramoListo = (t: Taladro): boolean => t.hondo >= fondoDelTramo(t) - POCO;
export const pozoListo = (t: Taladro): boolean => t.sacados >= MEDIDAS.tramos;
/** Largo del péndulo, de la polea al centro del tubo, para `colgar`. `tubo` es su largo. */
export const largoColgado = (t: Taladro, tubo = 1.1): number => MEDIDAS.polea - (t.punta + tubo / 2);

/** Lo que empuja la broca, N, con el freno suelto de 0 (sostiene todo el cable) a 1 (todo el peso apoyado). */
export const empuje = (t: Taladro, suelto: number): number => (tocaFondo(t) && !t.trabado ? entre(suelto, 0, 1) * pesoColgado(t) : 0);
/** N·m con que gira la broca y que tiene que aguantar el collar. */
export const torsion = (t: Taladro, suelto: number): number => (MEDIDAS.potencia / ((MEDIDAS.vueltas * 2 * Math.PI) / 60)) * (empuje(t, suelto) / PESO_TUBO);
/** Cuán cerca está de trabarse, de 0 a 1: la aguja. */
export const aguja = (t: Taladro): number => (t.trabado ? 1 : Math.min(1, t.amontonada / RITMO.atasco));

/** m/s que baja la broca por cada newton, y kg/s de viruta que puede subir. */
const POR_NEWTON = MEDIDAS.tramo / RITMO.segundos / (RITMO.bueno * PESO_TUBO);
const SUBE_VIRUTA = RITMO.subida * (MASA_VIRUTA / RITMO.segundos);

/** Baja el tubo: vacío, hasta el fondo del pozo; con viruta, solo hasta donde se descarga. No baja con un cilindro dentro ni con el pozo terminado. Devuelve los metros que bajó. */
export function bajar(t: Taladro, metros: number): number {
  const sucio = t.viruta + t.amontonada > 0;
  if (!(metros > 0) || t.trabado || t.cilindro !== "no" || (pozoListo(t) && !sucio)) return 0;
  const antes = t.punta, tope = sucio ? MEDIDAS.descarga : -t.hondo;
  t.punta = Math.min(antes, Math.max(tope, antes - metros)); t.resto = 0;
  return antes - t.punta;
}

/** Perfora con el freno suelto de 0 a 1. Si se corta más rápido de lo que sube la viruta, se amontona y traba. Devuelve los metros que avanzó. */
export function perforar(t: Taladro, suelto: number, dt: number): number {
  if (t.cilindro === "suelto" || !tocaFondo(t) || pozoListo(t)) return 0;
  const antes = t.hondo, fondo = fondoDelTramo(t), h = PASO, n = Math.floor((t.resto + cuadro(dt)) / h + 1e-6);
  t.resto = Math.max(0, t.resto + cuadro(dt) - n * h);
  for (let i = 0; i < n && !t.trabado; i++) {
    const baja = Math.min(empuje(t, suelto) * POR_NEWTON * h, Math.max(0, fondo - t.hondo));
    if (baja > 0) { t.hondo += baja; t.cilindro = "unido"; }
    t.amontonada += baja * ANILLO * MEDIDAS.hielo;
    const sube = Math.min(t.amontonada, SUBE_VIRUTA * h, Math.max(0, CABE_VIRUTA - t.viruta));
    t.amontonada -= sube; t.viruta += sube;
    if (fondo - t.hondo < POCO) t.hondo = fondo;
    t.punta = -t.hondo;
    if (t.amontonada >= RITMO.atasco) { t.trabado = true; t.apretado = 1; }
  }
  return t.hondo - antes;
}

/** Gira al revés mientras tira del cable con `tira` newtons además del peso [N3]. Las dos cosas a la vez, o no se suelta. Devuelve si quedó suelta. */
export function destrabar(t: Taladro, alReves: boolean, tira: number, dt: number): boolean {
  if (!t.trabado) return true;
  if (!alReves || !(tira >= RITMO.tirar)) return false;
  t.apretado = Math.max(0, t.apretado - cuadro(dt) / RITMO.soltar);
  if (t.apretado > POCO) return false;
  // Al aflojar, lo amontonado sube a la cámara.
  const sube = Math.min(t.amontonada, Math.max(0, CABE_VIRUTA - t.viruta));
  t.viruta += sube; t.amontonada -= sube; t.apretado = 0; t.trabado = false;
  return true;
}

/** N en la manivela para que el cable tire con `tension`; `lenta` usa la reducción. */
export const fuerzaDeManivela = (tension: number, lenta = false): number =>
  (tension * MEDIDAS.tambor) / (MEDIDAS.manivela * MEDIDAS.rendimiento * (lenta ? MEDIDAS.reductor : 1));
/** Al revés: con cuánto tira el cable si ella empuja la manivela con `mano` newtons. */
export const tensionDelCable = (mano: number, lenta = false): number => (mano > 0 ? mano / fuerzaDeManivela(1, lenta) : 0);

/** N con que tiene que tirar el cable para partir el cilindro: el hielo, y el peso de todo, cilindro incluido. */
export const tensionDePartir = (t: Taladro): number => FUERZA_DE_CORTE + pesoColgado(t) + MASA_CILINDRO * GRAVEDAD;
/** Parte el cilindro por abajo. Hace falta el tramo entero. */
export function partir(t: Taladro, tension: number): boolean {
  if (t.trabado || t.cilindro !== "unido" || !tramoListo(t) || !(tension >= tensionDePartir(t))) return false;
  t.cilindro = "suelto";
  return true;
}

/** Sube el tubo girando la manivela `vueltas`. No sube si está trabado, si el cilindro sigue unido o si la mano no puede con el peso. Devuelve los metros. */
export function subir(t: Taladro, vueltas: number, mano: number, lenta = false): number {
  if (!(vueltas > 0) || t.trabado || t.cilindro === "unido" || tensionDelCable(mano, lenta) < pesoColgado(t)) return 0;
  const antes = t.punta;
  t.punta = Math.min(MEDIDAS.bandeja, t.punta + (vueltas * 2 * Math.PI * MEDIDAS.tambor) / (lenta ? MEDIDAS.reductor : 1));
  return t.punta - antes;
}

/** Saca el cilindro sobre la bandeja. Devuelve sus kilos, o 0. */
export function sacarCilindro(t: Taladro): number {
  if (t.cilindro !== "suelto" || t.punta < MEDIDAS.bandeja - POCO) return 0;
  t.cilindro = "no"; t.sacados++;
  return MASA_CILINDRO;
}

/** Vacía la viruta en el montón, con la punta a la altura de la descarga o más arriba. Devuelve los kilos que cayeron. */
export function vaciar(t: Taladro): number {
  if (t.punta < MEDIDAS.descarga - POCO) return 0;
  const cae = t.viruta + t.amontonada;
  t.viruta = 0; t.amontonada = 0;
  return cae;
}

// ---------------------------------------------------------------- derretir

/** J/kg para volver agua el hielo a 0 °C [C]: del hielo (−333.444 J/kg en el punto triple [N4]) al agua (casi 0), redondeado. */
export const CALOR_DE_FUSION = 333_400;
/** Calor específico del hielo a 0 °C, J/(kg·K), y cuánto baja por cada grado menos: recta entre −80 y 0 °C que se aparta 0,2 % en el total [N4] [C]. */
const CALOR_HIELO = 2096.8, CALOR_POR_GRADO = 7.2;
/** J/kg para llevar hielo de `grados` (°C, de −100 a 0) hasta 0 °C. */
export const calorHastaCero = (grados: number): number => { const f = -entre(grados, -100, 0); return CALOR_HIELO * f - (CALOR_POR_GRADO / 2) * f * f; };

export interface Tanque { hielo: number; agua: number; /** Temperatura del hielo, °C. */ grados: number }
/** Mete hielo en el tanque. No lo admite si queda agua (primero se pasa a la colonia) ni si no va a caber derretido. Si ya había hielo, la temperatura queda en el medio según el calor de cada parte. */
export function echarHielo(q: Tanque, kilos: number, grados = -80): boolean {
  if (!(kilos > 0) || !Number.isFinite(kilos + grados) || q.agua > 0 || q.hielo + kilos > MEDIDAS.tanque) return false;
  const falta = (q.hielo * calorHastaCero(q.grados) + kilos * calorHastaCero(grados)) / (q.hielo + kilos);
  q.hielo += kilos; q.grados = gradosCon(falta);
  return true;
}
/** Pasa el agua a la colonia, cuando ya no queda hielo. Devuelve los litros. */
export function pasarAgua(q: Tanque): number {
  if (q.hielo > 0) return 0;
  const litros = q.agua; q.agua = 0;
  return litros;
}
/** Temperatura del hielo al que le faltan `falta` J/kg para llegar a 0 °C. */
const gradosCon = (falta: number): number => -(CALOR_HIELO - Math.sqrt(Math.max(0, CALOR_HIELO ** 2 - 2 * CALOR_POR_GRADO * falta))) / CALOR_POR_GRADO;

/** Calienta el tanque cerrado con `vatios` durante `segundos` de Marte, sin pérdidas. Primero se entibia el hielo y después se derrite; el agua queda a 0 °C. Devuelve los litros nuevos. */
export function derretir(q: Tanque, vatios: number, segundos: number): number {
  if (!(vatios > 0) || !(segundos > 0) || !(q.hielo > 0)) return 0;
  let calor = vatios * segundos;
  const falta = q.hielo * calorHastaCero(q.grados);
  if (calor < falta) { q.grados = gradosCon((falta - calor) / q.hielo); return 0; }
  calor -= falta; q.grados = 0;
  const nueva = Math.min(q.hielo, calor / CALOR_DE_FUSION);
  q.hielo -= nueva; q.agua += nueva;
  return nueva;
}
/** Segundos de Marte para derretir todo lo que hay. */
export const tiempoDeDerretir = (q: Tanque, vatios: number): number => (q.hielo * (calorHastaCero(q.grados) + CALOR_DE_FUSION)) / vatios;
