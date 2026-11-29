/**
 * Variedad entre partidas: cada partida cuenta una tormenta real distinta (del catálogo curado de data/)
 * y el satélite sugiere otra región de Jezero. Puro y determinista: misma semilla, misma partida.
 *
 * Grupos (derivados de data/curated/*.json, nunca escritos a mano):
 *  - C1 (viaje): eventos con una fase SEP, las partículas que afectan a la nave.
 *      2017-09-06-x93, 2017-09-10-x82, 2024-05-10-gannon, 2024-05-11-x58, 2024-10-10-g4
 *  - C2 (Jezero): eventos con medicionMarte, el detector RAD de Curiosity (factor de aumento medido).
 *      2024-05-20-marte (x19,4), 2017-09-10-x82 (x2,3), 2017-09-06-x93, 2024-05-10-gannon,
 *      2024-05-11-x58 (x1), 2024-05-14-x87 (x0,9)
 *
 * La semilla dorada (SEMILLA_DORADA) conserva las tormentas de siempre (las de MISION_VIAJE_MARTE y
 * MISION_JEZERO): la demo, las voces grabadas y los tests no cambian.
 */
import { elegir, hashSeed, MISION_JEZERO, MISION_MARTE_POLO_NORTE, MISION_VIAJE_MARTE, regionPorSemilla, semillaDelDia, SEMILLA_DORADA, type Mision } from "./motor";
import { tarjetaTormentaPorEvento, terrenoJezero, terrenoMarteNorte, tormentasCuradas, UMBRAL_OBSERVADO, type TarjetaFuente, type Tormenta } from "./puente-datos";
import type { Idioma, Vars } from "./i18n";

export type CapituloVariable = "c1" | "c2";

const tieneSep = (t: Tormenta) => t.fases.some((f) => f.tipo === "SEP");
const tieneMedicion = (t: Tormenta) => t.medicionMarte !== undefined;

/** Ids de las tormentas que puede tener cada capítulo, en el orden de data/curated/index.json. */
export function gruposDeTormenta(): Record<CapituloVariable, string[]> {
  return {
    c1: tormentasCuradas.filter(tieneSep).map((t) => t.id),
    c2: tormentasCuradas.filter(tieneMedicion).map((t) => t.id),
  };
}

const DORADA: Record<CapituloVariable, string> = { c1: MISION_VIAJE_MARTE.tormentaId, c2: MISION_JEZERO.tormentaId };

/** Semilla del modo reto de la clase: la misma fecha da las mismas tormentas a todo el salón. */
export const semillaDeReto = (fechaISO: string): string => semillaDelDia(fechaISO);

/** Tormenta (id) de un capítulo para una semilla. La dorada devuelve la de siempre. */
export function tormentaDeCapitulo(capitulo: CapituloVariable, semilla: string): string {
  if (semilla === SEMILLA_DORADA) return DORADA[capitulo];
  // C2 nunca repite la tormenta de C1: el viaje y la llegada están separados por meses.
  const grupo = gruposDeTormenta()[capitulo].filter((id) => capitulo === "c1" || id !== tormentaDeCapitulo("c1", semilla));
  return elegir(hashSeed(`${semilla}#${capitulo}`), grupo).elegido;
}

/**
 * Tormenta de la misión extra «Puesto sorpresa» (capítulo 9, una nave en el espacio profundo): del grupo SEP de C1, porque
 * en una nave importan las partículas, y nunca la que C1 contó en esta semilla (las dos son naves). Misma semilla, misma tormenta.
 */
export function tormentaDeOutpost(semilla: string): string {
  const deC1 = tormentaDeCapitulo("c1", semilla);
  return elegir(hashSeed(`${semilla}#outpost`), gruposDeTormenta().c1.filter((id) => id !== deC1)).elegido;
}

/** Copia de la misión con otra tormenta. No muta la original. */
export function misionConTormenta<M extends Mision>(mision: M, tormentaId: string): M {
  return mision.tormentaId === tormentaId ? mision : { ...mision, tormentaId };
}

/** La misión de un capítulo variable con la tormenta de su semilla (otros capítulos: sin cambios; el 9 es la extra «Puesto sorpresa»). */
export function misionDeSemilla<M extends Mision>(mision: M, capitulo: number, semilla: string): M {
  if (capitulo === 9) return misionConTormenta(mision, tormentaDeOutpost(semilla));
  return capitulo === 1 || capitulo === 2
    ? misionConTormenta(mision, tormentaDeCapitulo(capitulo === 1 ? "c1" : "c2", semilla))
    : mision;
}

/** Región de Jezero que el satélite resalta (id de uno de los 4 sitios que el niño puede elegir). */
export function regionSugerida(semilla: string): string {
  const ofrecidos = new Set(MISION_JEZERO.sitiosCandidatos.map((s) => s.id));
  return regionPorSemilla(semilla, terrenoJezero.sitios.filter((s) => ofrecidos.has(s.id))).id;
}

/** Destino polar de la expedición de C5 para la semilla dorada (el mismo cráter que la carga de provisiones de la misión). */
export const DESTINO_POLAR_DORADO = "crater-escorial";

/**
 * Destino del hielo en C5 (id de uno de los 3 sitios de marte-polo-norte, datos MOLA de data/terreno/marte-norte).
 * Cada semilla elige uno; la dorada siempre va al mismo (DESTINO_POLAR_DORADO). Olympia Undae queda fuera,
 * igual que en la misión: ella no tiene costo para un cuarto sitio.
 */
export function destinoPolar(semilla: string): string {
  if (semilla === SEMILLA_DORADA) return DESTINO_POLAR_DORADO;
  const ofrecidos = new Set(MISION_MARTE_POLO_NORTE.sitiosCandidatos.map((s) => s.id));
  return elegir(hashSeed(`${semilla}#polo`), terrenoMarteNorte.sitios.filter((s) => ofrecidos.has(s.id)).map((s) => s.id)).elegido;
}

/** Ficha de fuente de la tormenta (pieza 18 "Resultado del capítulo"). */
export const fichaDeTormenta = (id: string): TarjetaFuente | null => tarjetaTormentaPorEvento(id);

export interface DatosDeTormenta {
  id: string;
  /** AAAA-MM-DD de la primera fase. */
  fecha: string;
  /** Clase de la fulguración (GOES), si el evento tiene una. */
  claseGoes?: string;
  /** Velocidad de la nube (CME), km/s. */
  velocidadKmS?: number;
  /** Kp máximo en la Tierra (fase GST), si existe. */
  kpMax?: number;
  /** Marte: medido por RAD (con factor), modelado (WSA-ENLIL), o solo un escenario. */
  marte: { tipo: "medido"; factor: number; aumento: boolean } | { tipo: "modelado" | "escenario" };
}

/** Lo que la tripulación necesita para contar la tormenta, leído del evento curado. */
export function datosDeTormenta(id: string): DatosDeTormenta {
  const t = tormentasCuradas.find((x) => x.id === id);
  if (!t) throw new Error(`datosDeTormenta: "${id}" no está en el catálogo curado`);
  const fase = (tipo: string) => t.fases.find((f) => f.tipo === tipo);
  const flr = fase("FLR"), cme = fase("CME"), gst = fase("GST");
  return {
    id,
    fecha: t.fases[0]!.hora.slice(0, 10),
    ...(flr?.claseGoes && { claseGoes: flr.claseGoes }),
    ...(cme?.velocidadKmS && { velocidadKmS: cme.velocidadKmS }),
    ...(gst?.kpMax !== undefined && { kpMax: gst.kpMax }),
    marte: t.medicionMarte
      ? { tipo: "medido", factor: t.medicionMarte.factor, aumento: t.medicionMarte.factor >= UMBRAL_OBSERVADO }
      : { tipo: t.marcoMarte === "modelado" ? "modelado" : "escenario" },
  };
}

/**
 * Línea de aviso de Vera para una tormenta que NO es la dorada (la dorada conserva su línea grabada: null).
 * La vista traduce `clave` con `vars` (textos en data/story/i18n/variedad-*.json).
 */
export function lineaDeAviso(capitulo: CapituloVariable, semilla: string, idioma: Idioma): { clave: string; vars: Vars } | null {
  const id = tormentaDeCapitulo(capitulo, semilla);
  if (id === DORADA[capitulo]) return null;
  const d = datosDeTormenta(id);
  const fecha = new Intl.DateTimeFormat(idioma, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${d.fecha}T00:00:00Z`));
  if (capitulo === "c1") return { clave: "c1.aviso.otra", vars: { fecha, clase: d.claseGoes ?? "" } };
  if (d.marte.tipo !== "medido" || !d.marte.aumento) return { clave: "c2.aviso.sinAumento", vars: { fecha } };
  return { clave: "c2.aviso.otra", vars: { fecha, factor: new Intl.NumberFormat(idioma, { maximumFractionDigits: 1 }).format(d.marte.factor) } };
}
