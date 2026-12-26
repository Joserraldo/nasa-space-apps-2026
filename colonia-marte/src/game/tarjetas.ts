/**
 * Tarjetas de ciencia ("Dato aprendido", pieza 11 de la UI v2): qué tarjeta real corresponde a cada momento del
 * juego, sin repetirse en la partida y con la colección para mostrarlas todas. Lógica pura: no toca UI ni DOM.
 *
 * Todo valor sale de `data/ciencia/*.json` (vía puente-ciencia.ts); aquí solo se eligen y se ordenan.
 * Los textos de los estudios OSDR y CSA ya viven en data/i18n (`datos.ciencia.*`); los de Artemis, la comparación
 * de dosis y la Luna llevan números y son nuevos (data/story/i18n/tarjetas-*.json).
 *
 * Criterio de la tarjeta de enfermería (C2, tras la tormenta): `dosis / limiteDosis` con el mismo corte del
 * dosímetro del HUD (>= 0,5 = zona "cuidado"). Con ese nivel o más sale OSD-360 (radiación y cuerpo); con menos,
 * sale huesos (OSD-546) o músculo (OSD-326) según un hash de `semilla` + `tormentaId`. Sin dosis, se sortea entre las tres.
 */
import textosEn from "../../data/story/i18n/tarjetas-en.json";
import textosEs from "../../data/story/i18n/tarjetas-es.json";
import { traducir, type Idioma, type Vars } from "./i18n";
import { tormentasCuradas } from "./puente-datos";
import { artemis, luna, radiacion, referenciaDosis, tarjetasCsa, tarjetasOsdr, type MedicionLuna } from "./puente-ciencia";

export type MomentoTarjeta =
  | "c1-refugio" | "c1-cierre" | "c2-enfermeria" | "c3-despensa" | "c3-invernadero" | "c3-cultivo" | "final-luna";

export const MOMENTOS: readonly MomentoTarjeta[] = [
  "c1-refugio", "c1-cierre", "c2-enfermeria", "c3-despensa", "c3-invernadero", "c3-cultivo", "final-luna",
];

/** Un número (o texto ya listo) del dataset, con su unidad. Un texto "AAAA-MM-DD" se formatea como fecha. */
export interface ValorDato { nombre: string; valor: number | string; unidad?: string }

export interface FuenteDato { nombreKey: string; url: string; dueno: string; consultadoEl: string }

export interface TarjetaDato {
  id: string;
  tema: "radiacion" | "cuerpo" | "comida" | "luna";
  tituloKey: string;
  textoKey: string;
  valores: ValorDato[];
  fuente: FuenteDato;
  /** Segunda fuente, si el dato viene de dos instrumentos (la tarjeta Luna y Marte). */
  fuenteAparte?: FuenteDato;
  /** Solo CSA ("datos.credito.csa" = "© Canadian Space Agency"): es obligatorio mostrarlo junto a la tarjeta. */
  creditoKey?: string;
}

/** Tarjetas ya mostradas en la partida. Es JSON simple: se guarda tal cual junto al resto del guardado. */
export interface Coleccion { vistas: string[] }
export const COLECCION_VACIA: Coleccion = { vistas: [] };

export interface ContextoTarjeta {
  semilla?: string;
  /** Id de la tormenta jugada (data/curated), p. ej. "2024-05-10-gannon". */
  tormentaId?: string;
  /** Dosis máxima de la tripulación (mSv) y el límite de la misión, para elegir la tarjeta de enfermería. */
  dosis?: number;
  limiteDosis?: number;
  coleccion?: Coleccion;
}

/** Textos nuevos de este archivo. `i18n.ts` no los carga (lo toca otro PR): se resuelven con `textosDeTarjeta`. */
export const TEXTOS_TARJETAS: Record<Idioma, Record<string, string>> = { en: textosEn, es: textosEs };

const FUENTE_OSDR_KEY = "fuente.osdr";
const FUENTE_CSA_KEY = "fuente.csa";

function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

function osdr(id: string): TarjetaDato {
  const c = tarjetasOsdr.tarjetas.find((t) => t.id === id);
  if (!c) throw new Error(`tarjeta OSDR desconocida: ${id}`);
  return {
    id: c.id,
    tema: c.tema === "comida" ? "comida" : c.tema === "radiacion" ? "radiacion" : "cuerpo",
    tituloKey: c.tituloKey, textoKey: c.textoKey, valores: [],
    fuente: { nombreKey: FUENTE_OSDR_KEY, url: c.url, dueno: c.dueno, consultadoEl: c.consultadoEl ?? tarjetasOsdr.consultadoEl },
  };
}

function csa(id: string): TarjetaDato {
  const c = tarjetasCsa.tarjetas.find((t) => t.id === id);
  if (!c) throw new Error(`tarjeta CSA desconocida: ${id}`);
  return {
    id: c.id, tema: "comida", tituloKey: c.tituloKey, textoKey: c.textoKey, valores: [],
    fuente: { nombreKey: FUENTE_CSA_KEY, url: c.url, dueno: tarjetasCsa.dueno, consultadoEl: tarjetasCsa.consultadoEl },
    creditoKey: "datos.credito.csa",
  };
}

function tarjetaArtemis(): TarjetaDato {
  const a = artemis;
  return {
    id: "artemis-i", tema: "radiacion", tituloKey: "tarjetas.artemis.titulo", textoKey: "tarjetas.artemis.texto",
    valores: [
      { nombre: "desde", valor: a.desde.slice(0, 10) }, { nombre: "hasta", valor: a.hasta.slice(0, 10) },
      { nombre: "instrumento", valor: "HERA" },
      { nombre: "mediana", valor: a.medianaCrucero, unidad: a.unidad }, { nombre: "pico", valor: a.pico.valor, unidad: a.unidad },
      { nombre: "veces", valor: a.vecesPicoSobreCrucero },
    ],
    fuente: { nombreKey: a.fuente.nombreKey, url: a.fuente.url, dueno: a.fuente.dueno, consultadoEl: a.fuente.consultadoEl },
  };
}

function tarjetaDosis(): TarjetaDato {
  const crucero = radiacion.referencias.find((r) => r.id === "marte-crucero")!;
  const superficie = radiacion.referencias.find((r) => r.id === "marte-superficie")!;
  const f = referenciaDosis("marte-superficie").fuente;
  return {
    id: "radiacion-crucero-superficie", tema: "radiacion", tituloKey: "tarjetas.radiacion.titulo", textoKey: "tarjetas.radiacion.texto",
    valores: [
      { nombre: "crucero", valor: crucero.valor, unidad: crucero.unidad }, { nombre: "cruceroInc", valor: crucero.incertidumbre ?? 0, unidad: crucero.unidad },
      { nombre: "superficie", valor: superficie.valor, unidad: superficie.unidad }, { nombre: "superficieInc", valor: superficie.incertidumbre ?? 0, unidad: superficie.unidad },
    ],
    fuente: { nombreKey: f.nombreKey, url: superficie.url, dueno: superficie.dueno, consultadoEl: radiacion.consultadoEl },
  };
}

function tarjetaLuna(m: MedicionLuna): TarjetaDato {
  return {
    id: `luna-${m.id}`, tema: "luna", tituloKey: "tarjetas.luna.titulo",
    textoKey: m.fondoTranquilo ? "tarjetas.luna.texto" : "tarjetas.luna.textoRevuelto",
    valores: [
      { nombre: "fondo", valor: m.fondo, unidad: m.unidad }, { nombre: "pico", valor: m.pico, unidad: m.unidad },
      { nombre: "dia", valor: m.diaPico }, { nombre: "factor", valor: m.factor },
    ],
    fuente: { nombreKey: "fuente.crater", url: m.url, dueno: "NASA (LRO/CRaTER) vía OSDR RadLab", consultadoEl: luna.consultadoEl },
  };
}

/** La tarjeta lunar de una tormenta, o null si CRaTER no tiene datos de ella (`sinDatos`) o no existe. */
export function tarjetaLunaDe(tormentaId: string | undefined): TarjetaDato | null {
  if (!tormentaId || luna.sinDatos.includes(tormentaId)) return null;
  const m = luna.mediciones.find((x) => x.id === tormentaId);
  return m ? tarjetaLuna(m) : null;
}

/** Tormenta de la misión extra «Polo sur de la Luna» (MISION_LUNA_POLO_SUR.tormentaId): la de CRaTER más alta de luna.json. */
export const TORMENTA_EXTRA_LUNA = "2017-09-10-x82";

/**
 * Pieza 11, tarjeta de la misión extra «Polo sur de la Luna»: la misma tormenta medida por CRaTER en órbita lunar
 * (data/ciencia/luna.json) y por el RAD de Curiosity en Marte (data/curated/<id>.json, `medicionMarte`).
 * null si la tormenta no tiene las dos medidas. No entra en `catalogoTarjetas` ni en `MOMENTOS`: la dispara la escena
 * `luna-nia` (ver `tarjetaDeEscenaExtra` en extras.ts).
 */
export function tarjetaLunaMarte(tormentaId: string = TORMENTA_EXTRA_LUNA): TarjetaDato | null {
  const m = luna.mediciones.find((x) => x.id === tormentaId);
  const tormenta = tormentasCuradas.find((t) => t.id === tormentaId);
  const marte = tormenta?.medicionMarte;
  if (!m || !tormenta || !marte) return null;
  return {
    id: `luna-marte-${tormentaId}`, tema: "luna", tituloKey: "tarjetas.lunaMarte.titulo", textoKey: "tarjetas.lunaMarte.texto",
    valores: [
      { nombre: "lunaFondo", valor: m.fondo, unidad: m.unidad }, { nombre: "lunaPico", valor: m.pico, unidad: m.unidad },
      { nombre: "lunaFactor", valor: m.factor }, { nombre: "marteFactor", valor: marte.factor },
    ],
    fuente: { nombreKey: "fuente.crater", url: m.url, dueno: "NASA (LRO/CRaTER) vía OSDR RadLab", consultadoEl: luna.consultadoEl },
    fuenteAparte: { nombreKey: "fuente.radlab", url: marte.url, dueno: "NASA (MSL Curiosity/RAD) vía OSDR RadLab", consultadoEl: tormenta.fuente.consultadoEl },
  };
}

/** Tormenta de la misión extra «Base lunar: la noche larga» (MISION_LUNA_VISIBLE.tormentaId): Gannon, la única con CRaTER sobre un fondo tranquilo. */
export const TORMENTA_EXTRA_VISIBLE = "2024-05-10-gannon";

/**
 * Pieza 11, tarjeta de la misión extra «Base lunar: la noche larga»: una tormenta, tres lugares. CRaTER en órbita lunar
 * (data/ciencia/luna.json, con el fondo tranquilo, así que el factor es real), el Kp máximo en la Tierra (fase GST de
 * data/curated) y Curiosity en Marte (`medicionMarte`). null si falta cualquiera de las tres o si el fondo no era tranquilo.
 * No entra en `catalogoTarjetas` ni en `MOMENTOS`: la dispara la escena `vis-respuesta` (ver `tarjetaDeEscenaExtra`).
 */
export function tarjetaTresLugares(tormentaId: string = TORMENTA_EXTRA_VISIBLE): TarjetaDato | null {
  const m = luna.mediciones.find((x) => x.id === tormentaId);
  const tormenta = tormentasCuradas.find((t) => t.id === tormentaId);
  const marte = tormenta?.medicionMarte;
  const kp = tormenta?.fases.find((f) => f.tipo === "GST")?.kpMax;
  if (!m || !m.fondoTranquilo || !tormenta || !marte || kp === undefined) return null;
  return {
    id: `tres-lugares-${tormentaId}`, tema: "luna", tituloKey: "tarjetas.tresLugares.titulo", textoKey: "tarjetas.tresLugares.texto",
    valores: [
      { nombre: "lunaFondo", valor: m.fondo, unidad: m.unidad }, { nombre: "lunaPico", valor: m.pico, unidad: m.unidad },
      { nombre: "lunaFactor", valor: m.factor }, { nombre: "kp", valor: kp }, { nombre: "marteFactor", valor: marte.factor },
    ],
    fuente: { nombreKey: "fuente.crater", url: m.url, dueno: "NASA (LRO/CRaTER) vía OSDR RadLab", consultadoEl: luna.consultadoEl },
    fuenteAparte: { nombreKey: "fuente.radlab", url: marte.url, dueno: "NASA (MSL Curiosity/RAD) vía OSDR RadLab", consultadoEl: tormenta.fuente.consultadoEl },
  };
}

/** Tarjetas lunares de las tormentas jugadas, en el orden jugado y sin repetir; omite las `sinDatos`. */
export function tarjetasLunaDe(tormentasJugadas: readonly string[]): TarjetaDato[] {
  return [...new Set(tormentasJugadas)].map(tarjetaLunaDe).filter((t): t is TarjetaDato => t !== null);
}

/** Todas las tarjetas posibles, en el orden de la colección (para mostrar "vistas" y "por descubrir"). */
export function catalogoTarjetas(): TarjetaDato[] {
  return [
    tarjetaArtemis(), tarjetaDosis(), osdr("OSD-360"), osdr("OSD-546"), osdr("OSD-326"),
    csa("csa-comer-en-la-estacion"), csa("csa-granja-espacial"), osdr("OSD-269"),
    ...luna.mediciones.map(tarjetaLuna),
  ];
}

/** Orden en que se prueban las tarjetas de enfermería: la primera sin ver. Ver el criterio en la cabecera. */
function ordenEnfermeria(ctx: ContextoTarjeta): string[] {
  const cuerpo = ["OSD-546", "OSD-326"];
  const giro = hash(`${ctx.semilla ?? ""}|${ctx.tormentaId ?? ""}`);
  const rotado = giro % 2 === 0 ? cuerpo : [...cuerpo].reverse();
  const alta = ctx.dosis !== undefined && ctx.limiteDosis !== undefined && ctx.limiteDosis > 0 && ctx.dosis / ctx.limiteDosis >= 0.5;
  if (alta) return ["OSD-360", ...rotado];
  if (ctx.dosis !== undefined && ctx.limiteDosis !== undefined) return [...rotado, "OSD-360"];
  const todas = ["OSD-360", ...cuerpo];
  const i = giro % 3;
  return [...todas.slice(i), ...todas.slice(0, i)];
}

/**
 * La tarjeta de un momento, o null si ya se mostró en la partida (`ctx.coleccion`) o no hay dato
 * (p. ej. la Luna sin datos de CRaTER). No modifica la colección: usa `mostrarTarjeta` para registrarla.
 */
export function tarjetaDelMomento(momento: MomentoTarjeta, ctx: ContextoTarjeta = {}): TarjetaDato | null {
  const vistas = ctx.coleccion?.vistas ?? [];
  const nueva = (t: TarjetaDato | null) => (t && !vistas.includes(t.id) ? t : null);
  switch (momento) {
    case "c1-refugio": return nueva(tarjetaArtemis());
    case "c1-cierre": return nueva(tarjetaDosis());
    case "c2-enfermeria": {
      for (const id of ordenEnfermeria(ctx)) if (!vistas.includes(id)) return osdr(id);
      return null;
    }
    case "c3-despensa": return nueva(csa("csa-comer-en-la-estacion"));
    case "c3-invernadero": return nueva(csa("csa-granja-espacial"));
    case "c3-cultivo": return nueva(osdr("OSD-269"));
    case "final-luna": return nueva(tarjetaLunaDe(ctx.tormentaId));
  }
}

export function registrarVista(coleccion: Coleccion, id: string): Coleccion {
  return coleccion.vistas.includes(id) ? coleccion : { vistas: [...coleccion.vistas, id] };
}

/** Elige la tarjeta del momento y la anota en la colección. Si no hay tarjeta, la colección no cambia. */
export function mostrarTarjeta(coleccion: Coleccion, momento: MomentoTarjeta, ctx: Omit<ContextoTarjeta, "coleccion"> = {}): { tarjeta: TarjetaDato | null; coleccion: Coleccion } {
  const tarjeta = tarjetaDelMomento(momento, { ...ctx, coleccion });
  return { tarjeta, coleccion: tarjeta ? registrarVista(coleccion, tarjeta.id) : coleccion };
}

/** Tarjetas ya vistas, en el orden del catálogo (la colección de la pieza 11) y cuántas hay por descubrir. */
export function listaColeccion(coleccion: Coleccion): { vistas: TarjetaDato[]; total: number } {
  const catalogo = catalogoTarjetas();
  return { vistas: catalogo.filter((t) => coleccion.vistas.includes(t.id)), total: catalogo.length };
}

/** Escena de la historia (data/story) -> momento en que se muestra una tarjeta. Jaime decide dónde la dispara. */
export function momentoDeEscena(escenaId: string): MomentoTarjeta | null {
  if (["c1-nia", "c1-iris", "c1-dilema"].includes(escenaId)) return "c1-refugio";
  if (escenaId === "c1-espera") return "c1-cierre";
  // c2-nia ocurre en colonia-refugio (la tormenta). Aún no hay escena de después de la tormenta en colonia-enfermeria.
  if (escenaId === "c2-nia") return "c2-enfermeria";
  if (escenaId === "c3-despensa") return "c3-despensa";
  if (escenaId.startsWith("c3-invernadero-")) return "c3-invernadero";
  if (escenaId === "c3-cosecha") return "c3-cultivo";
  // Final: la escena solo existe si CRaTER tiene datos de la tormenta jugada (`si: "con-luna"`).
  if (escenaId === "final-luna") return "final-luna";
  return null;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Variables para `traducir`: números y fechas con el formato del idioma. */
export function varsDeTarjeta(tarjeta: TarjetaDato, idioma: Idioma): Vars {
  const numero = new Intl.NumberFormat(idioma, { maximumFractionDigits: 2 });
  const fecha = new Intl.DateTimeFormat(idioma, { dateStyle: "long", timeZone: "UTC" });
  return Object.fromEntries(tarjeta.valores.map(({ nombre, valor }) => [
    nombre, typeof valor === "number" ? numero.format(valor) : FECHA.test(valor) ? fecha.format(new Date(`${valor}T00:00:00Z`)) : valor,
  ]));
}

function traducirPropio(idioma: Idioma, clave: string, vars?: Vars): string {
  const texto = TEXTOS_TARJETAS[idioma][clave] ?? TEXTOS_TARJETAS.en[clave];
  if (texto === undefined) return traducir(idioma, clave, vars);
  return Object.entries(vars ?? {}).reduce((salida, [nombre, valor]) => salida.split(`{${nombre}}`).join(String(valor)), texto);
}

/** Lo que la pieza 11 pinta: título, texto, fuente y, si es de la CSA, el crédito. Todo ya traducido. */
export function textosDeTarjeta(tarjeta: TarjetaDato, idioma: Idioma): { titulo: string; texto: string; fuente: string; url: string; credito?: string; fuenteAparte?: { fuente: string; url: string } } {
  return {
    titulo: traducirPropio(idioma, tarjeta.tituloKey),
    texto: traducirPropio(idioma, tarjeta.textoKey, varsDeTarjeta(tarjeta, idioma)),
    fuente: traducir(idioma, tarjeta.fuente.nombreKey),
    url: tarjeta.fuente.url,
    ...(tarjeta.creditoKey ? { credito: traducir(idioma, tarjeta.creditoKey) } : {}),
    ...(tarjeta.fuenteAparte ? { fuenteAparte: { fuente: traducir(idioma, tarjeta.fuenteAparte.nombreKey), url: tarjeta.fuenteAparte.url } } : {}),
  };
}
