/**
 * Física del cultivo hidropónico de la colonia (docs/COLONIA-REAL.md §3).
 * Funciones puras, sin Three.js: reciben el estado y las horas que pasaron, y devuelven el estado nuevo.
 *
 * De dónde sale cada número:
 *  [F4b] NASA, Life Support Baseline Values and Assumptions, 2022, tablas 4-89 a 4-91 (tabla de cultivos).
 *  [F5]  NASA, NASA's Contributions to Vertical Farming, 2020 (cámara de Kennedy: pH 5,8, 1,2 dS/m, 0,3 a 1,5 m/s, 0,31 m² por bandeja).
 *  [F7]  NASA, Growing Plants in Space (sin viento y con mucha agua sale moho).
 *  [C]   cálculo nuestro a partir de una fuente.
 *  [D]   decisión nuestra de diseño; se puede discutir.
 *  [S]   sin fuente todavía: valor provisorio, no se presenta como dato de NASA.
 */

export type CultivoId = "lechuga" | "rabano" | "tomate" | "frutilla" | "papa" | "trigo";

export interface Cultivo {
  /** Alto de la planta adulta, en m. */
  alto: number;
  /** Días del ciclo con todo bien. El trigo da 75 a 90 y se toma el medio. */
  dias: number;
  /** Horas de luz por día. El trigo da 20 a 24 y se toma 22. */
  horasLuz: number;
  /** Luz sobre las hojas, µmol/m²·s. */
  ppfd: number;
  /** Comida fresca, g/m²·día. */
  comida: number;
  /** Oxígeno, g/m²·día. */
  oxigeno: number;
  /** Agua que suda, kg/m²·día. */
  sudor: number;
  /** m² de este cultivo en la mezcla de referencia (54 m²). */
  mezclaM2: number;
  /** Plantas por m². Solo lechuga, tomate y papa tienen dato en [F5]. */
  plantasPorM2: number | null;
}

/** [F4b] tablas 4-89 a 4-91; separación entre plantas de [F5]. */
export const CULTIVOS: Record<CultivoId, Cultivo> = {
  lechuga: { alto: 0.25, dias: 28, horasLuz: 16, ppfd: 295, comida: 131, oxigeno: 7.8, sudor: 2.1, mezclaM2: 10, plantasPorM2: 19 },
  rabano: { alto: 0.2, dias: 25, horasLuz: 16, ppfd: 451, comida: 92, oxigeno: 11.9, sudor: 1.8, mezclaM2: 4, plantasPorM2: null },
  tomate: { alto: 0.4, dias: 85, horasLuz: 12, ppfd: 625, comida: 174, oxigeno: 26.4, sudor: 2.8, mezclaM2: 12, plantasPorM2: 6.4 },
  frutilla: { alto: 0.25, dias: 100, horasLuz: 12, ppfd: 509, comida: 78, oxigeno: 25.3, sudor: 2.2, mezclaM2: 6, plantasPorM2: null },
  papa: { alto: 0.65, dias: 132, horasLuz: 12, ppfd: 648, comida: 105, oxigeno: 32.2, sudor: 4.0, mezclaM2: 16, plantasPorM2: 6.4 },
  trigo: { alto: 0.5, dias: 83, horasLuz: 22, ppfd: 1452, comida: 23, oxigeno: 56.0, sudor: 11.8, mezclaM2: 6, plantasPorM2: null },
};

export const CULTIVO_IDS = Object.keys(CULTIVOS) as CultivoId[];

/** Área de una bandeja, m² [F5]. */
export const BANDEJA_M2 = 0.31;
/** pH y sales ideales del agua [F5]. */
export const PH_IDEAL = 5.8;
export const SALES_IDEAL = 1.2;
/** Litros que guarda la raíz y el canal por m² de bandeja [S]. */
const RAIZ_L_M2 = 3;
/** Caudal que corre por cada canal con la bomba y el filtro limpios: 2,4 L/min, el de la bandeja armada [D]. */
export const CAUDAL_CANAL_L_MIN = 2.4;
/** Lo mismo por m² de bandeja y hora, para las cuentas. */
const CAUDAL_L_M2_H = (CAUDAL_CANAL_L_MIN * 60) / 0.31;
/** El filtro tapado frena el caudal más que en proporción (resistencia del filtro): caudal = (1 - tapado)^4 [D]. */
const frenoFiltro = (tapado: number) => (1 - tapado) ** 4;
/** Agua que el serpentín deja en el vaso para beber antes de mandarla a los tanques, L [D]. */
const RESERVA_VASO_L = 2;
/** Con la bomba parada el canal se vacía hacia el tanque: fracción por hora [S]. */
const DRENAJE_POR_H = 0.7;
/** Lo que queda mojado en la raíz cuando el canal ya se vació [S]. */
const RESIDUAL = 0.25;
/** Agua en la planta fresca [D]. */
const AGUA_EN_PLANTA = 0.9;
/** Gramos de CO₂ que entran por gramo de oxígeno que sale (44/32) [C]. */
const CO2_POR_O2 = 44 / 32;
/** Gramos de CO₂ por ppm y m³ de aire a 63 kPa y 22 °C [C]. */
const G_CO2_POR_PPM_M3 = 1.13e-3;
/** Cuánto sube el pH, y cuánto bajan las sales, por gramo de planta nueva y litro de tanque [S]. */
const PH_SUBE = 0.006;
const SALES_BAJAN = 0.004;
/** Cuánto baja el pH por mL de ácido en 100 L, y cuánto suben las sales por mL de concentrado en 100 L [S]. */
const ACIDO_PH_POR_ML = 0.05;
const SALES_POR_ML = 0.02;

export interface Bandeja {
  cultivo: CultivoId;
  /** Índice del estante (su tanque, su bomba y su lámpara). */
  estante: number;
  m2: number;
  edadDias: number;
  /** Masa fresca acumulada, g. */
  masaG: number;
  /** Agua en la raíz y el canal, de 0 (seca) a 1 (llena). */
  aguaRaiz: number;
  /** Daño que no se recupera, de 0 a 1. */
  dano: number;
  /** Moho, de 0 a 1 [F7]. */
  moho: number;
}

export interface Estante {
  litros: number;
  litrosMax: number;
  pH: number;
  /** Sales del agua, dS/m. */
  sales: number;
  bomba: boolean;
  /** Filtro de la bomba: 0 limpio, 1 tapado. */
  filtro: number;
  /** Altura de la lámpara sobre la bandeja, m. */
  alturaLampara: number;
  /** Horas de luz por día de este estante. */
  horasLuz: number;
  lampara: boolean;
  /** Luz que da la lámpara a la altura ideal, µmol/m²·s. */
  ppfd: number;
}

export interface Sala {
  volumenM3: number;
  co2ppm: number;
  temperaturaC: number;
  vientoMs: number;
  /** Agua en el aire, L. */
  aguaAireL: number;
  /** Agua que juntó el serpentín y todavía no volvió al tanque ni a un vaso, L. */
  condensadoL: number;
  /** Oxígeno que dieron las plantas, g acumulados. */
  oxigenoG: number;
  /** Agua que sudaron las plantas, L acumulados (solo para medir: no es una reserva). */
  sudadoL: number;
  /** CO₂ que suma la gente cerca, g por hora. */
  personasCO2GH: number;
  /** Lo que hace el soporte vital con el aire: lo lleva hacia `co2ObjetivoPpm` a esta fracción por hora [D]. */
  co2ObjetivoPpm: number;
  intercambioPorHora: number;
}

export interface Estado {
  /** Hora del día de 0 a 24; la luz empieza en 0. */
  horaDelDia: number;
  bandejas: Bandeja[];
  estantes: Estante[];
  sala: Sala;
  /** Agua que ya se bebió, L: sale del circuito. */
  bebidoL: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- crear

export function crearEstante(cultivo: CultivoId, opciones: Partial<Estante> = {}): Estante {
  const c = CULTIVOS[cultivo];
  return {
    litros: 1000, litrosMax: 1000, pH: PH_IDEAL, sales: SALES_IDEAL, bomba: true, filtro: 0,
    alturaLampara: c.alto + 0.25, horasLuz: c.horasLuz, lampara: true, ppfd: c.ppfd, ...opciones,
  };
}

export function crearBandeja(cultivo: CultivoId, estante: number, m2 = BANDEJA_M2, opciones: Partial<Bandeja> = {}): Bandeja {
  return { cultivo, estante, m2, edadDias: 0, masaG: 0, aguaRaiz: 1, dano: 0, moho: 0, ...opciones };
}

/** Humedad máxima del aire en g/m³ a esa temperatura (Magnus) [C]. */
function vaporMaximoGM3(tC: number): number {
  const hPa = 6.112 * Math.exp((17.62 * tC) / (243.12 + tC));
  return (216.7 * hPa) / (tC + 273.15);
}

export function crearSala(opciones: Partial<Sala> = {}, humedadInicial = 0.55): Sala {
  const base: Sala = {
    volumenM3: 600, co2ppm: 1100, temperaturaC: 22, vientoMs: 0.8, aguaAireL: 0, condensadoL: 0, oxigenoG: 0, sudadoL: 0, personasCO2GH: 0, co2ObjetivoPpm: 1100, intercambioPorHora: 0.15, ...opciones,
  };
  if (opciones.aguaAireL === undefined) base.aguaAireL = (humedadInicial * vaporMaximoGM3(base.temperaturaC) * base.volumenM3) / 1000;
  return base;
}

/** Un invernadero que funciona: un estante por cultivo con los m² de la mezcla de [F4b]. `edad` es la fracción del ciclo ya hecha. */
export function crearMezcla(ids: readonly CultivoId[] = CULTIVO_IDS, edad = 0): Estado {
  const estantes = ids.map((id) => crearEstante(id, { litros: 2000, litrosMax: 2000 }));
  const bandejas = ids.map((id, i) => {
    const c = CULTIVOS[id];
    return crearBandeja(id, i, c.mezclaM2, { edadDias: edad * c.dias, masaG: edad * c.comida * c.dias * c.mezclaM2 });
  });
  // Cinco adultos respiran unos 6 kg de CO₂ por día (4,5 kg de oxígeno, [F4b]): 250 g por hora.
  return { horaDelDia: 0, bandejas, estantes, sala: crearSala({ personasCO2GH: 250 }), bebidoL: 0 };
}

// ---------------------------------------------------------------- cuentas

export const aguaRaizL = (b: Bandeja): number => b.aguaRaiz * RAIZ_L_M2 * b.m2;
export const metaG = (b: Bandeja): number => CULTIVOS[b.cultivo].comida * CULTIVOS[b.cultivo].dias * b.m2;
export const lista = (b: Bandeja): boolean => b.edadDias >= CULTIVOS[b.cultivo].dias - 1e-6 && b.masaG >= metaG(b) * 0.995;

/** Todo el agua del circuito, L. El agua no aparece ni desaparece: esta suma solo cambia si alguien bebe (cuenta en `bebidoL`). */
export function aguaTotalL(e: Estado): number {
  return e.estantes.reduce((s, x) => s + x.litros, 0)
    + e.bandejas.reduce((s, b) => s + aguaRaizL(b) + (b.masaG / 1000) * AGUA_EN_PLANTA, 0)
    + e.sala.aguaAireL + e.sala.condensadoL + e.bebidoL;
}

export function humedadRelativa(s: Sala): number {
  return clamp((s.aguaAireL * 1000) / s.volumenM3 / vaporMaximoGM3(s.temperaturaC), 0, 1.5) * 100;
}

/** Cuánto de la luz de un día de ese cultivo entra en este tramo: horas con lámpara prendida dentro del tramo. */
function horasDeLuz(horaDelDia: number, dt: number, horasLuz: number): number {
  const a = horaDelDia % 24;
  const solape = (x: number, y: number) => Math.max(0, Math.min(a + dt, y) - Math.max(a, x));
  return solape(0, horasLuz) + solape(24, 24 + horasLuz);
}

const factorTemperatura = (t: number) => (t >= 18 && t <= 26 ? 1 : t < 18 ? clamp((t - 5) / 13) : clamp((38 - t) / 12)); // [D]
const factorPH = (pH: number) => clamp(1 - Math.max(0, Math.abs(pH - PH_IDEAL) - 0.3) / 1.2); // [D]
const factorSales = (s: number) => clamp(1 - Math.max(0, Math.abs(s - SALES_IDEAL) - 0.2) / 1.0); // [D]
/** Más cerca de la planta quema; más lejos, la planta se estira y le llega menos luz [D]. */
function factorAltura(distancia: number): number {
  if (distancia < 0.12) return 0.5;
  if (distancia <= 0.6) return 1;
  return clamp(1 - (distancia - 0.6) / 0.75, 0.3, 1);
}
const etapa = (b: Bandeja) => 0.15 + 0.85 * clamp(b.edadDias / (0.3 * CULTIVOS[b.cultivo].dias)); // [D]

// ---------------------------------------------------------------- avanzar

function paso(e: Estado, dt: number): void {
  const { sala } = e;
  const caudal = e.estantes.map((s) => (s.bomba && s.litros > 0 ? frenoFiltro(s.filtro) * CAUDAL_L_M2_H : 0));
  const crecidoG = e.estantes.map(() => 0);
  let sudorL = 0, o2G = 0;
  const hum = humedadRelativa(sala);

  for (const b of e.bandejas) {
    const c = CULTIVOS[b.cultivo], s = e.estantes[b.estante], cap = RAIZ_L_M2 * b.m2;
    let raiz = b.aguaRaiz * cap;

    // El agua sube con la bomba; sin bomba el canal se vacía hacia el tanque y queda lo que mojó la raíz.
    if (caudal[b.estante] > 0) {
      const sube = Math.min(caudal[b.estante] * b.m2 * dt, s.litros, cap - raiz);
      s.litros -= sube; raiz += sube;
    } else {
      const vuelve = Math.max(0, raiz - RESIDUAL * cap) * (1 - Math.exp(-DRENAJE_POR_H * dt));
      raiz -= vuelve; s.litros += vuelve;
    }

    const altura = c.alto * clamp(b.edadDias / c.dias);
    const distancia = s.alturaLampara - altura;
    const luz = (horasDeLuz(e.horaDelDia, dt, s.horasLuz) * (s.lampara ? 1 : 0)) / c.horasLuz;
    const agua = clamp(raiz / cap / 0.4);
    const factorCO2 = clamp(sala.co2ppm / 200);
    const factor = (1 - b.dano) * agua * factorPH(s.pH) * factorSales(s.sales) * factorTemperatura(sala.temperaturaC) * Math.min(1, s.ppfd / c.ppfd) * factorAltura(distancia) * factorCO2;

    let crece = Math.max(0, Math.min(c.comida * b.m2 * luz * factor, metaG(b) - b.masaG));
    let suda = c.sudor * b.m2 * luz * agua * factorTemperatura(sala.temperaturaC) * etapa(b);
    let oxigeno = c.oxigeno * b.m2 * luz * factor * etapa(b);
    // Solo se puede gastar el agua que tiene la raíz.
    const pide = suda + (crece / 1000) * AGUA_EN_PLANTA;
    if (pide > raiz) { const k = pide > 0 ? raiz / pide : 0; crece *= k; suda *= k; oxigeno *= k; }
    raiz -= suda + (crece / 1000) * AGUA_EN_PLANTA;

    b.masaG += crece; crecidoG[b.estante] += crece; sudorL += suda; o2G += oxigeno;
    const r = raiz / cap;
    b.aguaRaiz = clamp(r);
    b.edadDias += dt / 24;

    // Daño: raíz seca, lámpara pegada a las hojas, moho por poco viento y mucha humedad.
    if (r < 0.3) b.dano += 0.05 * dt * (1 - r / 0.3);
    if (distancia < 0.12) b.dano += 0.02 * dt;
    if (hum > 75 && sala.vientoMs < 0.3) { const m = 0.05 * dt; b.moho = clamp(b.moho + m); b.dano += 0.5 * m; }
    b.dano = clamp(b.dano);
  }

  // El agua suda al aire; el serpentín la junta y vuelve a los tanques.
  sala.aguaAireL += sudorL;
  const limite = (0.6 * vaporMaximoGM3(sala.temperaturaC) * sala.volumenM3) / 1000;
  const condensa = Math.max(0, sala.aguaAireL - limite) * (1 - Math.exp(-1.5 * dt));
  sala.aguaAireL -= condensa; sala.condensadoL += condensa;
  // Lo que junta el serpentín vuelve a los tanques en proporción a lo que transpira cada estante (el trigo suda mucho más que la lechuga).
  // Se deja un poco en el vaso para beber, y un tanque lleno no recibe más.
  const sudaEstante = e.estantes.map((_, i) => e.bandejas.filter((b) => b.estante === i).reduce((t, b) => t + CULTIVOS[b.cultivo].sudor * b.m2, 0));
  const totalSuda = sudaEstante.reduce((t, x) => t + x, 0);
  let aDevolver = Math.max(0, sala.condensadoL - RESERVA_VASO_L) * (1 - Math.exp(-3 * dt));
  for (let ronda = 0; ronda < 3 && aDevolver > 1e-9 && totalSuda > 0; ronda++) {
    let dado = 0;
    e.estantes.forEach((s, i) => {
      const da = Math.min(aDevolver * (sudaEstante[i]! / totalSuda), Math.max(0, s.litrosMax - s.litros));
      s.litros += da; dado += da;
    });
    sala.condensadoL -= dado; aDevolver -= dado;
    if (dado < 1e-9) break;
  }

  // Aire y agua del tanque: la planta toma CO₂, da oxígeno, sube el pH y bajan las sales.
  sala.oxigenoG += o2G; sala.sudadoL += sudorL;
  sala.co2ppm = Math.max(0, sala.co2ppm + (sala.personasCO2GH * dt - o2G * CO2_POR_O2) / (sala.volumenM3 * G_CO2_POR_PPM_M3));
  sala.co2ppm += (sala.co2ObjetivoPpm - sala.co2ppm) * (1 - Math.exp(-sala.intercambioPorHora * dt));
  e.estantes.forEach((s, i) => {
    const gPorL = crecidoG[i] / Math.max(1, s.litros);
    s.pH += PH_SUBE * gPorL; s.sales = Math.max(0, s.sales - SALES_BAJAN * gPorL);
  });
  e.horaDelDia = (e.horaDelDia + dt) % 24;
}

/** Avanza `horas` de juego (en tramos de una hora como mucho) y devuelve un estado nuevo; no toca el que recibe. */
export function avanzar(e: Estado, horas: number): Estado {
  const nuevo = structuredClone(e);
  let falta = Math.max(0, horas);
  while (falta > 1e-9) { const dt = Math.min(1, falta); paso(nuevo, dt); falta -= dt; }
  return nuevo;
}

// ---------------------------------------------------------------- manos

const cambiado = (e: Estado, f: (n: Estado) => void): Estado => { const n = structuredClone(e); f(n); return n; };

export const ponerBomba = (e: Estado, estante: number, encendida: boolean) => cambiado(e, (n) => { n.estantes[estante]!.bomba = encendida; });
export const ponerLampara = (e: Estado, estante: number, encendida: boolean) => cambiado(e, (n) => { n.estantes[estante]!.lampara = encendida; });
export const bajarLampara = (e: Estado, estante: number, alturaM: number) => cambiado(e, (n) => { n.estantes[estante]!.alturaLampara = clamp(alturaM, 0.1, 1.5); });
/** Sacar el filtro tapado, enjuagarlo y ponerlo. */
export const limpiarFiltro = (e: Estado, estante: number) => cambiado(e, (n) => { n.estantes[estante]!.filtro = 0; });
export const tapar = (e: Estado, estante: number, cuanto: number) => cambiado(e, (n) => { n.estantes[estante]!.filtro = clamp(cuanto); });
export const dosificarAcido = (e: Estado, estante: number, mL: number) => cambiado(e, (n) => { const s = n.estantes[estante]!; s.pH = Math.max(3, s.pH - (ACIDO_PH_POR_ML * mL * 100) / Math.max(1, s.litros)); });
export const dosificarSales = (e: Estado, estante: number, mL: number) => cambiado(e, (n) => { const s = n.estantes[estante]!; s.sales += (SALES_POR_ML * mL * 100) / Math.max(1, s.litros); });
export const ponerViento = (e: Estado, ms: number) => cambiado(e, (n) => { n.sala.vientoMs = clamp(ms, 0, 1.5); });

/** Beber un vaso del agua que sudaron las plantas. Si no hay, no pasa nada. */
export function beberVaso(e: Estado, litros = 0.25): Estado {
  return cambiado(e, (n) => { const toma = Math.min(litros, n.sala.condensadoL); n.sala.condensadoL -= toma; n.bebidoL += toma; });
}

/** Cortar una bandeja lista: devuelve los gramos y deja la bandeja vacía para sembrar otra vez. La masa que sale deja el circuito con su agua. */
export function cosechar(e: Estado, bandeja: number): { estado: Estado; gramos: number } {
  const b = e.bandejas[bandeja]!;
  if (!lista(b)) return { estado: e, gramos: 0 };
  const gramos = b.masaG;
  return { gramos, estado: cambiado(e, (n) => { const x = n.bandejas[bandeja]!; n.bebidoL += (gramos / 1000) * AGUA_EN_PLANTA; x.masaG = 0; x.edadDias = 0; x.dano = 0; x.moho = 0; }) };
}

// ---------------------------------------------------------------- para dibujar

export interface VistaBandeja {
  /** Ángulo de la hoja: 35° firme, hasta 100° caída. Cambia antes que el color. */
  anguloHojaGrados: number;
  verde: number;
  amarillo: number;
  bordeSeco: number;
  alturaM: number;
  moho: number;
  raiz: number;
  lista: boolean;
}
export interface VistaEstante {
  /** Caudal que corre por cada canal, L/min. */
  caudalCanalLMin: number;
  nivelTanque: number;
  /** Aguja de cada sonda, de 0 a 1, y la marca donde debe quedar. */
  agujaPH: number; marcaPH: number;
  agujaSales: number; marcaSales: number;
  bomba: "parada" | "normal" | "forzada";
  lampara: boolean;
  alturaLampara: number;
}
export interface Vista {
  bandejas: VistaBandeja[];
  estantes: VistaEstante[];
  sala: { co2ppm: number; humedad: number; temperaturaC: number; vientoMs: number };
}

export function vista(e: Estado): Vista {
  return {
    bandejas: e.bandejas.map((b) => {
      const c = CULTIVOS[b.cultivo], r = b.aguaRaiz;
      const caida = 1 - suave(0, 0.5, r);
      const amarillo = suave(0.25, 0.8, b.dano);
      return {
        anguloHojaGrados: 35 + 65 * Math.max(caida, 0.8 * b.dano),
        verde: 1 - amarillo, amarillo, bordeSeco: suave(0.6, 1, b.dano),
        alturaM: c.alto * clamp(b.edadDias / c.dias), moho: b.moho, raiz: r, lista: lista(b),
      };
    }),
    estantes: e.estantes.map((s) => {
      const caudal = s.bomba && s.litros > 0 ? frenoFiltro(s.filtro) * CAUDAL_L_M2_H : 0;
      return {
        caudalCanalLMin: (caudal * BANDEJA_M2) / 60,
        nivelTanque: clamp(s.litros / s.litrosMax),
        agujaPH: clamp((s.pH - 4) / 4), marcaPH: (PH_IDEAL - 4) / 4,
        agujaSales: clamp(s.sales / 3), marcaSales: SALES_IDEAL / 3,
        bomba: !s.bomba ? "parada" : s.filtro > 0.5 ? "forzada" : "normal",
        lampara: s.lampara, alturaLampara: s.alturaLampara,
      };
    }),
    sala: { co2ppm: e.sala.co2ppm, humedad: humedadRelativa(e.sala), temperaturaC: e.sala.temperaturaC, vientoMs: e.sala.vientoMs },
  };
}
