/**
 * La energía del Sol para los paneles de la colonia (docs/COLONIA-REAL.md §5).
 * Funciones puras, sin Three.js: reciben el estado y las horas que pasaron, y devuelven el estado nuevo.
 *
 * De dónde sale cada número:
 *  [F13] NASA GSFC, Mars Fact Sheet (actualizada el 19 de mayo de 2025): irradiancia solar media de Marte 586,2 W/m²;
 *        inclinación del eje 25,19°. https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
 *  [F14] Polvo sobre los paneles: pérdida típica de 0,2 % por sol; los rovers midieron entre 0,05 % y 2 % por sol
 *        (Lorenz y Reiss, con datos de Pathfinder, Spirit y Opportunity). https://hal.sorbonne-universite.fr/hal-03369920v1/document
 *        El viento y los remolinos limpian de golpe: Spirit pasó de 223 a 372 Wh por día tras una limpieza (2009).
 *        https://www.jpl.nasa.gov/news/spirit-gets-energy-boost-from-cleaner-solar-panels/
 *  [F15] Polvo en el aire (opacidad tau): normal cerca de 0,5; la tormenta global de 2007 llegó a 5,5; la de 2018, a 10,8
 *        (el máximo medido en la superficie). Opportunity necesitaba tau menor que 2 para volver a cargar.
 *        https://www.jpl.nasa.gov/news/opportunity-hunkers-down-during-dust-storm/
 *        https://www.jpl.nasa.gov/news/six-things-about-opportunitys-recovery-efforts/
 *  [F16] Celdas de triple unión (GaInP/GaAs/Ge), las de los rovers Spirit y Opportunity: 26,5 a 27 % en el espacio.
 *        https://ntrs.nasa.gov/citations/20090022293
 *  [C]   cálculo nuestro a partir de una fuente (geometría del Sol, Beer-Lambert).
 *  [D]   decisión nuestra de diseño; se puede discutir.
 *  [S]   sin fuente todavía: valor provisorio, no se presenta como dato de NASA.
 */

/** [F13] W/m² sobre la atmósfera de Marte, en promedio durante el año. */
export const IRRADIANCIA_W_M2 = 586.2;
/** [F13] Inclinación del eje de Marte, grados. */
export const INCLINACION_EJE_GRADOS = 25.19;
/** [C] Latitud de Jezero, grados norte (sitio de aterrizaje de Perseverance). */
export const LATITUD_JEZERO = 18.4;
/** [F16] Celda de triple unión: 26,5 a 27 % en el espacio; se redondea a 26 % por el espectro de Marte, que es más pobre en azul [C]. */
export const EFICIENCIA_CELDA = 0.26;
/** Opacidad del aire (tau) de referencia [F15]. */
export const TAU = { claro: 0.5, tormenta: 5.5, tormentaGlobal: 10.8, recarga: 2 } as const;

/** [F14] Pérdida de potencia por polvo en un sol, con el aire claro (tau 0,5). */
const POLVO_POR_SOL = 0.002;
/** El polvo se junta más rápido con el aire cargado; el rango medido es de 0,05 % a 2 % por sol [F14], así que el factor va de 1/4 a 10 [D]. */
const FACTOR_POLVO_MIN = 0.25, FACTOR_POLVO_MAX = 10;
/** Lo máximo que se tapa un panel: aun muy sucio, algo de luz pasa [D]. */
export const POLVO_MAXIMO = 0.85;
/** Luz difusa: parte de la luz del Sol que el polvo reparte por todo el cielo en vez de dejar pasar en línea recta [D].
 *  Los dos números se ajustaron para que con tau 10,8 el panel dé cerca del 3 % de un día claro (Opportunity en 2018 llegó a 21 Wh, [F15]). */
const DIFUSA_BASE = 0.3, DIFUSA_ABSORCION = 0.25;
/** La atmósfera se mide con el aire que atraviesa el rayo: 1/sen(altura). Cerca del horizonte se corta para no dividir por cero [C]. */
const ALTURA_MINIMA = 0.05;
/** Tramo de cálculo, horas de juego: la luz cambia durante el día [D]. */
const TRAMO_H = 0.25;

export interface Panel {
  /** Área de celdas cuando está desplegado entero, m² [D]. */
  areaM2: number;
  eficiencia: number;
  /** Inclinación de la pata respecto del suelo: 0 plano, 90 de canto [D]. */
  inclinacionGrados: number;
  /** Hacia dónde mira, desde el norte y en el sentido del reloj: 90 este, 180 sur, 270 oeste. */
  azimutGrados: number;
  /** Cuánto abrió, de 0 (plegado) a 1 (entero). */
  desplegado: number;
  /** Polvo encima, de 0 limpio a `POLVO_MAXIMO`: es la fracción de luz que no pasa [F14]. */
  polvo: number;
}

export interface Bateria {
  capacidadWh: number;
  cargaWh: number;
  /** Lo que queda guardado de cada Wh que entra. 1 es ideal [D]. */
  eficienciaCarga: number;
}

export interface Energia {
  /** Hora del día en Marte de 0 a 24; el mediodía es 12. */
  horaDelDia: number;
  /** Polvo en el aire (opacidad tau) [F15]. */
  tau: number;
  latitudGrados: number;
  /** Estación: altura del Sol al mediodía. 0 es el equinoccio. */
  declinacionGrados: number;
  paneles: Panel[];
  bateria: Bateria;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rad = (g: number) => (g * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

// ---------------------------------------------------------------- crear

export function crearPanel(opciones: Partial<Panel> = {}): Panel {
  return { areaM2: 30, eficiencia: EFICIENCIA_CELDA, inclinacionGrados: 30, azimutGrados: 180, desplegado: 1, polvo: 0, ...opciones };
}

export function crearEnergia(opciones: Partial<Energia> = {}): Energia {
  return {
    horaDelDia: 6, tau: TAU.claro, latitudGrados: LATITUD_JEZERO, declinacionGrados: 0,
    paneles: [crearPanel(), crearPanel()],
    bateria: { capacidadWh: 40000, cargaWh: 20000, eficienciaCarga: 1 },
    ...opciones,
  };
}

/** Altura del Sol sobre el plano del sol en cada estación: sen δ = sen(25,19°) · sen(Ls), con Ls la longitud solar (0 a 360°) [C]. */
export const declinacionDeMarte = (lsGrados: number): number => deg(Math.asin(Math.sin(rad(INCLINACION_EJE_GRADOS)) * Math.sin(rad(lsGrados))));

// ---------------------------------------------------------------- geometría del Sol

export interface DireccionSol {
  /** Altura sobre el horizonte, grados. Negativa de noche. */
  alturaGrados: number;
  /** Desde el norte, en el sentido del reloj. */
  azimutGrados: number;
}

/** Dónde está el Sol a esa hora del día: vector local (este, norte, arriba) [C]. */
export function direccionDelSol(horaDelDia: number, latitudGrados = LATITUD_JEZERO, declinacionGrados = 0): DireccionSol {
  const H = rad((horaDelDia - 12) * 15);
  const lat = rad(latitudGrados), dec = rad(declinacionGrados);
  const arriba = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  const este = -Math.cos(dec) * Math.sin(H);
  const norte = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H);
  return { alturaGrados: deg(Math.asin(clamp(arriba, -1, 1))), azimutGrados: (deg(Math.atan2(este, norte)) + 360) % 360 };
}

/** Coseno del ángulo entre el rayo del Sol y la normal del panel: 1 de frente, 0 de canto. Cero si el Sol está bajo el horizonte. */
export function cosenoDeIncidencia(sol: DireccionSol, panel: Pick<Panel, "inclinacionGrados" | "azimutGrados">): number {
  if (sol.alturaGrados <= 0) return 0;
  const a = rad(sol.alturaGrados), t = rad(panel.inclinacionGrados);
  const dAz = rad(sol.azimutGrados - panel.azimutGrados);
  return Math.max(0, Math.sin(a) * Math.cos(t) + Math.cos(a) * Math.sin(t) * Math.cos(dAz));
}

/** Cómo hay que poner el panel para mirar de frente al Sol ahora. */
export function orientacionAlSol(sol: DireccionSol): Pick<Panel, "inclinacionGrados" | "azimutGrados"> {
  return { inclinacionGrados: clamp(90 - sol.alturaGrados, 0, 90), azimutGrados: sol.azimutGrados };
}

// ---------------------------------------------------------------- luz y potencia

/** Luz W/m² que llega a un panel con esa orientación, con el aire de ese momento y sin polvo encima [C]. */
export function irradianciaEnPanel(sol: DireccionSol, tau: number, panel: Pick<Panel, "inclinacionGrados" | "azimutGrados">, irradiancia = IRRADIANCIA_W_M2): number {
  if (sol.alturaGrados <= 0) return 0;
  const sen = Math.sin(rad(sol.alturaGrados));
  // El rayo directo se apaga con el aire que atraviesa (Beer-Lambert).
  const directa = irradiancia * Math.exp(-tau / Math.max(sen, ALTURA_MINIMA)) * cosenoDeIncidencia(sol, panel);
  // La luz difusa llega de todo el cielo: un panel inclinado ve parte del cielo (1 + cos inclinación) / 2.
  const difusaHorizontal = irradiancia * sen * DIFUSA_BASE * (1 - Math.exp(-tau)) * Math.exp(-DIFUSA_ABSORCION * tau);
  const difusa = difusaHorizontal * (1 + Math.cos(rad(panel.inclinacionGrados))) / 2;
  return directa + difusa;
}

export function potenciaPanelW(e: Energia, i: number): number {
  const p = e.paneles[i]!;
  const sol = direccionDelSol(e.horaDelDia, e.latitudGrados, e.declinacionGrados);
  return p.areaM2 * p.desplegado * p.eficiencia * (1 - p.polvo) * irradianciaEnPanel(sol, e.tau, p);
}

export const potenciaTotalW = (e: Energia): number => e.paneles.reduce((s, _, i) => s + potenciaPanelW(e, i), 0);

/** Lo más que podría dar un panel ahora: limpio, entero y de frente al Sol. Es la escala de la aguja. */
export function potenciaPosibleW(e: Energia, i: number): number {
  const p = e.paneles[i]!;
  const sol = direccionDelSol(e.horaDelDia, e.latitudGrados, e.declinacionGrados);
  return p.areaM2 * p.eficiencia * irradianciaEnPanel(sol, e.tau, orientacionAlSol(sol));
}

// ---------------------------------------------------------------- avanzar

export interface Cuenta {
  estado: Energia;
  /** Lo que dieron los paneles, Wh. */
  entradaWh: number;
  /** Lo que se usó de verdad, Wh. */
  gastadoWh: number;
  /** Lo que cambió la batería, Wh: positivo si se cargó, negativo si se descargó. */
  guardadoWh: number;
  /** Lo que sobró con la batería llena, más lo que se pierde al cargar, Wh. */
  perdidoWh: number;
  /** Lo que se pidió y no hubo, Wh. */
  faltoWh: number;
}

/** Cuánto sube el polvo de un panel en `horas`: 0,2 % por sol con aire claro, más rápido con más polvo en el aire [F14] [D]. */
export function polvoDespues(polvo: number, horas: number, tau: number): number {
  const factor = clamp(tau / TAU.claro, FACTOR_POLVO_MIN, FACTOR_POLVO_MAX);
  return clamp(polvo + (POLVO_POR_SOL * factor * horas) / 24, 0, POLVO_MAXIMO);
}

/**
 * Avanza `horas` de juego y devuelve el estado nuevo con la cuenta de energía. `consumoW` es lo que pide la colonia.
 * La cuenta cierra siempre: entrada = gastado + guardado + perdido.
 */
export function avanzarEnergia(e: Energia, horas: number, consumoW: number): Cuenta {
  const estado = structuredClone(e);
  let falta = Math.max(0, horas);
  let entradaWh = 0, gastadoWh = 0, guardadoWh = 0, perdidoWh = 0, faltoWh = 0;
  const b = estado.bateria;
  while (falta > 1e-9) {
    const dt = Math.min(TRAMO_H, falta);
    // La luz se toma en la mitad del tramo.
    const medio = { ...estado, horaDelDia: (estado.horaDelDia + dt / 2) % 24 };
    const entrada = potenciaTotalW(medio) * dt;
    const pide = Math.max(0, consumoW) * dt;
    if (entrada >= pide) {
      const sobra = entrada - pide;
      const cabe = Math.max(0, b.capacidadWh - b.cargaWh);
      const entraAlaBateria = Math.min(sobra, cabe / b.eficienciaCarga);
      const guardado = entraAlaBateria * b.eficienciaCarga;
      b.cargaWh += guardado;
      gastadoWh += pide; guardadoWh += guardado; perdidoWh += sobra - guardado;
    } else {
      const saca = Math.min(pide - entrada, b.cargaWh);
      b.cargaWh -= saca;
      gastadoWh += entrada + saca; guardadoWh -= saca; faltoWh += pide - (entrada + saca);
    }
    entradaWh += entrada;
    for (const p of estado.paneles) p.polvo = polvoDespues(p.polvo, dt, estado.tau);
    estado.horaDelDia = (estado.horaDelDia + dt) % 24;
    falta -= dt;
  }
  return { estado, entradaWh, gastadoWh, guardadoWh, perdidoWh, faltoWh };
}

// ---------------------------------------------------------------- manos

const cambiado = (e: Energia, f: (n: Energia) => void): Energia => { const n = structuredClone(e); f(n); return n; };

export const desplegarPanel = (e: Energia, i: number, cuanto: number) => cambiado(e, (n) => { n.paneles[i]!.desplegado = clamp(cuanto); });
/** Girar la pata del panel hacia un rumbo (desde el norte, en el sentido del reloj). */
export const girarPanel = (e: Energia, i: number, azimutGrados: number) => cambiado(e, (n) => { n.paneles[i]!.azimutGrados = ((azimutGrados % 360) + 360) % 360; });
export const inclinarPanel = (e: Energia, i: number, grados: number) => cambiado(e, (n) => { n.paneles[i]!.inclinacionGrados = clamp(grados, 0, 90); });
/** Barrer con el cepillo: saca esa fracción del polvo (1 deja el panel limpio) [F14]. */
export const barrerPanel = (e: Energia, i: number, pasada = 0.5) => cambiado(e, (n) => { n.paneles[i]!.polvo *= 1 - clamp(pasada); });
/** Cambia el polvo del aire: claro, tormenta o lo que pida la historia. */
export const ponerPolvoEnAire = (e: Energia, tau: number) => cambiado(e, (n) => { n.tau = Math.max(0, tau); });

// ---------------------------------------------------------------- para dibujar

export interface VistaPanel {
  watts: number;
  /** Aguja del medidor, de 0 a 1: lo que da ahora sobre lo que daría limpio y de frente al Sol. Sube al girar y al barrer. */
  aguja: number;
  /** Qué tan de frente está al Sol: 1 de frente, 0 de canto o de noche. */
  deFrente: number;
  polvo: number;
  desplegado: number;
}
export interface VistaEnergia {
  paneles: VistaPanel[];
  wattsTotales: number;
  /** Carga de la batería, de 0 a 1. */
  carga: number;
  fase: "noche" | "tormenta" | "dia";
  alturaSolGrados: number;
  /** Sobre cero, la batería se carga; bajo cero, se gasta. Para la flecha del tablero. */
  balanceW: number;
}

export function vistaEnergia(e: Energia, consumoW = 0): VistaEnergia {
  const sol = direccionDelSol(e.horaDelDia, e.latitudGrados, e.declinacionGrados);
  const paneles = e.paneles.map((p, i) => {
    const watts = potenciaPanelW(e, i), posible = potenciaPosibleW(e, i);
    return { watts, aguja: posible > 0 ? clamp(watts / posible) : 0, deFrente: cosenoDeIncidencia(sol, p), polvo: p.polvo, desplegado: p.desplegado };
  });
  const wattsTotales = paneles.reduce((s, p) => s + p.watts, 0);
  return {
    paneles, wattsTotales, carga: clamp(e.bateria.cargaWh / e.bateria.capacidadWh),
    fase: sol.alturaGrados <= 0 ? "noche" : e.tau >= TAU.recarga ? "tormenta" : "dia",
    alturaSolGrados: sol.alturaGrados, balanceW: wattsTotales - consumoW,
  };
}
