/**
 * Circuito de agua y aire de la casa (docs/COLONIA-REAL.md §4, «Soporte vital»).
 * Funciones puras, sin Three.js: `avanzarVital` recibe el estado y las horas y devuelve un estado nuevo.
 *
 * Fuentes: [F8] NASA, Water Recovery Milestone, 2023 (98 % de recuperación con el procesador de salmuera, 93 a 94 % antes);
 * [F4b] NASA, Life Support Baseline Values and Assumptions, 2022 (cinco adultos).
 * [F21] ICES-2023-265, p. 5 y 9 (reactor Sabatier: CO₂ + 4 H₂ → CH₄ + 2 H₂O). https://ntrs.nasa.gov/citations/20230002103
 * [C] cálculo nuestro, [D] decisión de diseño,
 * [S] sin fuente todavía: valor provisorio, no se presenta como dato de NASA.
 */
import type { Estado as Cultivo } from "./cultivo-hidroponico";

/** Agua que se recupera de la orina sin el procesador de salmuera, y con él [F8]. */
export const RECUPERA_SIN_SALMUERA = 0.935;
export const RECUPERA_CON_SALMUERA = 0.98;
/** Gramos de agua que separa la electricidad por gramo de oxígeno: 36 g de agua dan 32 g de O₂ [C]. */
export const AGUA_POR_O2 = 36 / 32;

/** Gramos por mol, para la cuenta del reactor Sabatier [C]. */
const MOL = { h2: 2.016, o2: 31.998, agua: 18.015, co2: 44.009, metano: 16.043 } as const;
/** Gramos de hidrógeno que salen por cada gramo de oxígeno: 2 H₂O → 2 H₂ + O₂ [C]. */
export const H2_POR_O2 = (2 * MOL.h2) / MOL.o2;

// Provisorios [S]
const BEBE_L_DIA = 2.5;
/** Parte de lo que se bebe que sale como orina; el resto sale por la respiración y la piel. */
const ORINA_DE_LO_BEBIDO = 0.6;
/** Parte del vapor de la respiración y la piel que el deshumidificador condensa y manda al procesador de agua, como en la Estación [F8] [D]. */
const CONDENSA_DEL_VAPOR = 0.95;
/** Oxígeno que respira cada persona, g por hora (0,9 kg al día) [S]: la casa solo hace el que no dan las plantas. */
export const O2_PERSONA_G_H = 37.5;
const LAVADO_L_DIA = 3;
const ORINA_L_H = 3;
const SALMUERA_L_H = 0.5;
const AGUA_L_H = 5;
const GENERADOR_O2_G_H = 250;
const LIMPIEZA_CO2_G_H = 300;
/** El aire pasa por la limpieza a este ritmo: en cada hora saca esta fracción del CO₂ que hay (nunca más que `LIMPIEZA_CO2_G_H`) [D]. */
const LIMPIEZA_FRACCION_H = 0.25;
/**
 * CO₂ que aguanta un filtro antes de saturarse, g [D]. Cinco personas dan unos 6 kg al día y las plantas se llevan parte:
 * con 72 kg el filtro llega al 80 % en unas dos semanas de juego, un ritmo que un niño puede cuidar.
 */
export const FILTRO_CO2_G = 72000;
/** El filtro rinde a pleno hasta este nivel de saturación y después rinde cada vez menos [D]. */
const FILTRO_PLENO = 0.8;
const BOLSA_SALMUERA_L = 20;
/** Watts que usa cada equipo prendido. */
const WATTS = { orina: 400, salmuera: 600, agua: 300, oxigeno: 1500, aire: 500 } as const;
const G_CO2_POR_PPM_M3 = 1.13e-3;

export interface Vital {
  personas: number;
  /** Tanque de agua limpia y tanque de agua usada: son distintos entre sí. */
  limpiaL: number; limpiaMaxL: number;
  usadaL: number; usadaMaxL: number;
  /** Orina esperando en el procesador de orina. */
  orinaL: number;
  /** Salmuera que quedó, y lo que ya no tiene agua para sacar. */
  salmueraL: number; solidosL: number;
  /** Agua destilada que espera en el procesador de agua porque los tubos no están conectados o la llave está cerrada. */
  sinProcesarL: number;
  /** Salidas del circuito (para que la cuenta cierre): al aire por respirar y sudar, y al separar el oxígeno. */
  alAireL: number; electrolizadoL: number;
  /** Bolsa de salmuera: 0 vacía, 1 llena. */
  bolsaSalmuera: number;
  /** Procesador de agua: «se conectan los tubos y se abre la llave». */
  tubosConectados: boolean; llaveAbierta: boolean;
  salmueraEncendido: boolean; generadorEncendido: boolean; limpiezaEncendida: boolean;
  /** Filtro de CO₂: 0 limpio, 1 saturado. */
  filtroAire: number;
  /** Electricidad disponible, W. */
  potenciaW: number;
  /** Reactor Sabatier [F21]: junta el CO₂ de la limpieza con el hidrógeno del generador. Apagado, los dos salen afuera. */
  reactorEncendido: boolean;
  /** Cuenta del reactor desde que empezó: lo que entró (CO₂ e hidrógeno) y el metano que salió afuera, g; el agua que dio, L. */
  co2ReactorG: number; h2ReactorG: number; metanoG: number; aguaReactorL: number;
  /** Lo que se vio en la última hora, para los visores: burbujas, nivel y CO₂ sacado. */
  oxigenoGeneradoGH: number;
}

export function crearVital(opciones: Partial<Vital> = {}): Vital {
  return {
    personas: 5, limpiaL: 900, limpiaMaxL: 1000, usadaL: 0, usadaMaxL: 1000, orinaL: 0, salmueraL: 0, solidosL: 0,
    sinProcesarL: 0, alAireL: 0, electrolizadoL: 0, bolsaSalmuera: 0,
    tubosConectados: true, llaveAbierta: true, salmueraEncendido: true, generadorEncendido: true, limpiezaEncendida: true,
    filtroAire: 0, potenciaW: 5000, oxigenoGeneradoGH: 0,
    reactorEncendido: false, co2ReactorG: 0, h2ReactorG: 0, metanoG: 0, aguaReactorL: 0, ...opciones,
  };
}

/** Toda el agua del circuito, L. Solo cambia por lo que sale al aire o a la electrólisis, que se cuentan aparte, y por la que devuelve el reactor. */
export const aguaVitalL = (v: Vital): number =>
  v.limpiaL + v.usadaL + v.orinaL + v.salmueraL + v.solidosL + v.sinProcesarL + v.alAireL + v.electrolizadoL - v.aguaReactorL;

export interface Resultado { estado: Vital; co2RemovidoG: number; oxigenoG: number; /** Electricidad que usaron los equipos en estas horas, Wh. */ consumoWh: number }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/**
 * Avanza `horas` en tramos de una hora. `co2G` es el CO₂ que hay en la casa y puede sacar la limpieza de aire.
 * `oxigenoPedidoGH` es el oxígeno que falta en el aire, g por hora: el generador no hace más que eso (por defecto, a pleno).
 * Si falta electricidad, todos los equipos prendidos rinden menos, en la misma proporción.
 */
export function avanzarVital(e: Vital, horas: number, co2G = Infinity, oxigenoPedidoGH = Infinity): Resultado {
  const v = structuredClone(e);
  let falta = Math.max(0, horas), co2Quitado = 0, o2Hecho = 0, co2Hay = co2G, usadoWh = 0;
  while (falta > 1e-9) {
    const dt = Math.min(1, falta); falta -= dt;

    // La gente bebe y se lava: del tanque limpio sale; parte va a la orina, parte al aire y el lavado al tanque usado.
    const bebe = Math.min(v.limpiaL, (v.personas * BEBE_L_DIA * dt) / 24);
    v.limpiaL -= bebe; v.orinaL += bebe * ORINA_DE_LO_BEBIDO;
    // El resto sale como vapor: casi todo se condensa y va al procesador de agua; lo demás se pierde.
    const vapor = bebe * (1 - ORINA_DE_LO_BEBIDO);
    v.sinProcesarL += vapor * CONDENSA_DEL_VAPOR; v.alAireL += vapor * (1 - CONDENSA_DEL_VAPOR);
    const lava = Math.min(v.limpiaL, (v.personas * LAVADO_L_DIA * dt) / 24, v.usadaMaxL - v.usadaL);
    v.limpiaL -= lava; v.usadaL += lava;

    // Cuánto pide cada equipo y qué fracción de lo pedido se puede dar con la electricidad que hay.
    const orinaPide = v.orinaL > 0;
    const salmueraPide = v.salmueraEncendido && v.salmueraL > 0 && v.bolsaSalmuera < 1;
    const aguaPide = v.tubosConectados && v.llaveAbierta && v.usadaL + v.sinProcesarL > 0;
    const oxigenoPide = v.generadorEncendido && v.limpiaL > 0 && oxigenoPedidoGH > 0;
    const aireEncendido = v.limpiezaEncendida && v.filtroAire < 1 && co2Hay > 0;
    const pide = (orinaPide ? WATTS.orina : 0) + (salmueraPide ? WATTS.salmuera : 0) + (aguaPide ? WATTS.agua : 0)
      // El generador gasta en proporción a lo que hace: si solo falta la mitad del oxígeno, usa la mitad de la electricidad.
      + (oxigenoPide ? WATTS.oxigeno * Math.min(1, oxigenoPedidoGH / GENERADOR_O2_G_H) : 0) + (aireEncendido ? WATTS.aire : 0);
    const k = pide > 0 ? Math.min(1, v.potenciaW / pide) : 1;
    usadoWh += pide * k * dt;

    // Procesador de orina: destila y deja salmuera.
    const orina = Math.min(v.orinaL, ORINA_L_H * dt * k);
    v.orinaL -= orina;
    const destilada = orina * RECUPERA_SIN_SALMUERA;
    v.salmueraL += orina - destilada;
    v.sinProcesarL += destilada;

    // Procesador de salmuera: saca el agua que queda; el resto es sólido y llena la bolsa.
    if (salmueraPide) {
      const salmuera = Math.min(v.salmueraL, SALMUERA_L_H * dt * k);
      const agua = (salmuera * (RECUPERA_CON_SALMUERA - RECUPERA_SIN_SALMUERA)) / (1 - RECUPERA_SIN_SALMUERA);
      v.salmueraL -= salmuera; v.sinProcesarL += agua; v.solidosL += salmuera - agua;
      v.bolsaSalmuera = clamp(v.bolsaSalmuera + (salmuera - agua) / BOLSA_SALMUERA_L);
    }

    // Procesador de agua: con los tubos conectados y la llave abierta, limpia el agua y vuelve al tanque limpio.
    if (aguaPide) {
      const del = Math.min(v.sinProcesarL, AGUA_L_H * dt * k);
      v.sinProcesarL -= del; v.limpiaL += del;
      const delUsada = Math.min(v.usadaL, Math.max(0, AGUA_L_H * dt * k - del), v.limpiaMaxL - v.limpiaL);
      v.usadaL -= delUsada; v.limpiaL += delUsada;
    }

    // Generador de oxígeno: electricidad parte el agua.
    let o2 = 0;
    if (oxigenoPide) {
      o2 = Math.min(Math.min(GENERADOR_O2_G_H, oxigenoPedidoGH) * dt * k, (v.limpiaL * 1000) / AGUA_POR_O2);
      const agua = (o2 * AGUA_POR_O2) / 1000;
      v.limpiaL -= agua; v.electrolizadoL += agua; o2Hecho += o2;
    }
    v.oxigenoGeneradoGH = dt > 0 ? o2 / dt : 0;

    // Limpieza de aire: saca CO₂ y el filtro se satura.
    if (aireEncendido) {
      const alAire = co2Hay * (1 - Math.exp(-LIMPIEZA_FRACCION_H * dt * k));
      const rinde = Math.min(1, (1 - v.filtroAire) / (1 - FILTRO_PLENO));
      const saca = Math.min(LIMPIEZA_CO2_G_H * dt * k * rinde, alAire * rinde, co2Hay);
      co2Hay -= saca; co2Quitado += saca;
      v.filtroAire = clamp(v.filtroAire + saca / FILTRO_CO2_G);

      // Reactor Sabatier [F21]: usa lo que haya de los dos en esta hora, hasta que se acaba uno. No se guardan gases [D]
      // y se toma la reacción completa [S]: un reactor real convierte menos.
      if (v.reactorEncendido) {
        const moles = Math.min(saca / MOL.co2, (o2 * H2_POR_O2) / (4 * MOL.h2));
        const agua = (2 * moles * MOL.agua) / 1000;
        v.co2ReactorG += moles * MOL.co2; v.h2ReactorG += 4 * moles * MOL.h2; v.metanoG += moles * MOL.metano;
        v.aguaReactorL += agua; v.sinProcesarL += agua;
      }
    }
  }
  return { estado: v, co2RemovidoG: co2Quitado, oxigenoG: o2Hecho, consumoWh: usadoWh };
}

// ---------------------------------------------------------------- manos

const cambiado = (e: Vital, f: (n: Vital) => void): Vital => { const n = structuredClone(e); f(n); return n; };

export const conectarTubos = (e: Vital, conectados: boolean) => cambiado(e, (n) => { n.tubosConectados = conectados; });
export const abrirLlave = (e: Vital, abierta: boolean) => cambiado(e, (n) => { n.llaveAbierta = abierta; });
export const encenderReactor = (e: Vital, encendido: boolean) => cambiado(e, (n) => { n.reactorEncendido = encendido; });
export const cambiarFiltroAire = (e: Vital) => cambiado(e, (n) => { n.filtroAire = 0; });
/** Cambiar la bolsa de salmuera: lo que tenía sale del circuito con su agua ya recuperada. */
export const cambiarBolsa = (e: Vital) => cambiado(e, (n) => { n.bolsaSalmuera = 0; });
export const ponerPotencia = (e: Vital, watts: number) => cambiado(e, (n) => { n.potenciaW = Math.max(0, watts); });

// ---------------------------------------------------------------- para dibujar

export interface VistaVital {
  nivelLimpia: number; nivelUsada: number; nivelOrina: number;
  bolsaSalmuera: number; filtroAire: number;
  /** Burbujas del visor del generador: 0 apagado, 1 a tope. */
  burbujas: number;
  /** Los tubos del procesador de agua llevan agua solo con tubos conectados y llave abierta. */
  tubosConAgua: boolean;
  faltaElectricidad: boolean;
}

export function vistaVital(v: Vital): VistaVital {
  const pide = WATTS.orina + WATTS.salmuera + WATTS.agua + WATTS.oxigeno + WATTS.aire;
  return {
    nivelLimpia: clamp(v.limpiaL / v.limpiaMaxL), nivelUsada: clamp(v.usadaL / v.usadaMaxL), nivelOrina: clamp(v.orinaL / 10),
    bolsaSalmuera: v.bolsaSalmuera, filtroAire: v.filtroAire,
    burbujas: clamp(v.oxigenoGeneradoGH / GENERADOR_O2_G_H),
    tubosConAgua: v.tubosConectados && v.llaveAbierta,
    faltaElectricidad: v.potenciaW < pide,
  };
}

// ---------------------------------------------------------------- con el invernadero

/**
 * La casa entera durante `horas`: el invernadero y el soporte vital comparten el aire.
 * El CO₂ de la sala lo saca solo la limpieza de aire de este módulo. El "limpiador de reemplazo" de la sala
 * (`co2ObjetivoPpm` e `intercambioPorHora`, que existe para probar el invernadero solo) se apaga mientras corre la casa:
 * si no, el CO₂ se limpiaría dos veces. Se avanza de hora en hora para que la limpieza vea el CO₂ que de verdad hay.
 * El agua que sudaron las plantas ya vuelve a los tanques del invernadero (lo hace `cultivo-hidroponico`).
 * Devuelve los dos estados nuevos y la electricidad que gastó el soporte vital (Wh), y no toca los que recibe.
 */
export function avanzarCasa(vital: Vital, cultivo: Cultivo, horas: number, avanzarCultivo: (c: Cultivo, h: number) => Cultivo): { vital: Vital; cultivo: Cultivo; consumoWh: number } {
  const intercambio = cultivo.sala.intercambioPorHora;
  let v = vital, c = cultivo, falta = Math.max(0, horas), usadoWh = 0;
  while (falta > 1e-9) {
    const dt = Math.min(1, falta);
    const sinReemplazo = structuredClone(c);
    sinReemplazo.sala.intercambioPorHora = 0;
    const o2Antes = sinReemplazo.sala.oxigenoG;
    c = avanzarCultivo(sinReemplazo, dt);
    // Las plantas ya dan parte del oxígeno de la gente: el generador solo hace lo que falta.
    const deLasPlantasGH = (c.sala.oxigenoG - o2Antes) / dt;
    const falta_o2GH = Math.max(0, v.personas * O2_PERSONA_G_H - deLasPlantasGH);
    const r = avanzarVital(v, dt, c.sala.co2ppm * c.sala.volumenM3 * G_CO2_POR_PPM_M3, falta_o2GH);
    c.sala.co2ppm = Math.max(0, c.sala.co2ppm - r.co2RemovidoG / (c.sala.volumenM3 * G_CO2_POR_PPM_M3));
    v = r.estado; usadoWh += r.consumoWh;
    falta -= dt;
  }
  if (c === cultivo) return { vital: v, cultivo: structuredClone(cultivo), consumoWh: usadoWh };
  c.sala.intercambioPorHora = intercambio;
  return { vital: v, cultivo: c, consumoWh: usadoWh };
}
