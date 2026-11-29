/**
 * Voces con SU dato: cada agente habla con la cifra real que solo él conoce. Lógica pura, sin red, sin UI.
 * Las cifras salen del dataset curado (data/curated/*.json vía data/src) y del motor; aquí solo se eligen y se
 * redactan. Los textos viven en data/story/i18n/voces-datos-{en,es}.json y se resuelven con `textosDeVoz`
 * (igual que `textosDeTarjeta`: `i18n.ts` no los carga).
 *
 *  - Vera (meteoróloga): fecha, clase GOES, velocidad de la nube y si en Marte fue medido o modelado. Fuente: DONKI.
 *  - Nia (doctora): su consejo depende del factor RAD medido en Marte (umbral UMBRAL_OBSERVADO = 1,5, el mismo
 *    de data/src/tarjeta.ts). Fuente: RAD de Curiosity vía OSDR RadLab.
 *  - Control (Tierra): Kp máximo (fase GST, si existe) y el retraso de la señal "unos 4 a 20 minutos", la misma cifra y
 *    fuente que c2.viaje (clave fuente.nasa.retrasoSenal, NASA Deep Space Atomic Clock). Sin GST no dice Kp.
 *    Ojo: data/src/comunicaciones.ts calcula 3,0 a 22,3 min con NSSDC; unificar el dataset es un pedido aparte.
 *  - Teo (matemático, desde C3): envuelve `compararOpciones` con usos limitados por capítulo. Los usos y los costos
 *    de las acciones son valores de juego, no datos NASA, y Teo lo dice.
 */
import { avisoUsos, conAvisoUsos, compararOpciones, sinUsosMatematico } from "../../../agents/src/index";
import type { Linea } from "../../../agents/src/index";
import { UMBRAL_OBSERVADO, tormentasCuradas } from "../../../data/src/index";
import type { Tormenta } from "../../../data/src/index";
import textosEn from "../../data/story/i18n/voces-datos-en.json";
import textosEs from "../../data/story/i18n/voces-datos-es.json";
import { traducir, type Idioma, type Vars } from "./i18n";
import { aplicarAccion, dosisMaximaTripulacion, MISION_JEZERO, type Action, type GameState, type Mision } from "./motor";
import { hablanteDe, type Voz } from "./tripulacion";

type Fuente = NonNullable<Voz["fuente"]>;

/** Una voz con todas las fuentes que cita (`fuente` es la principal, para el tipo `Voz`). */
export interface VozDato extends Voz {
  fuentes: Fuente[];
}

/** Textos nuevos de este archivo. `i18n.ts` no los carga: se resuelven con `textosDeVoz`. */
export const TEXTOS_VOCES: Record<Idioma, Record<string, string>> = { en: textosEn, es: textosEs };

/** Retraso de la señal Marte-Tierra, un sentido, en minutos: el mismo "4 a 20" de c2.viaje y de EQUIPO.md §6 (fuente NASA citada, fuera del dataset). */
export const RETRASO_SENAL_NASA_MIN = { min: 4, max: 20 } as const;
export const FUENTE_RETRASO_SENAL = "https://www.nasa.gov/missions/tech-demonstration/deep-space-atomic-clock/";

/** Valor de juego (no es un dato NASA): cuántas veces por capítulo puede preguntar el niño "¿y si...?". */
export const USOS_TEO_POR_CAPITULO = 2;
/** Teo entra en el capítulo 3 (el motor lo trae `disponible:false` hasta que el flujo lo active). */
export const TEO_DESDE_CAPITULO = 3;
export const teoDisponible = (capitulo: number): boolean => capitulo >= TEO_DESDE_CAPITULO;

function tormenta(id: string): Tormenta {
  const t = tormentasCuradas.find((x) => x.id === id);
  if (!t) throw new Error(`voces-datos: "${id}" no está en el catálogo curado`);
  return t;
}

const num = (idioma: Idioma, n: number, dec = 2) => new Intl.NumberFormat(idioma, { maximumFractionDigits: dec }).format(n);
const fechaLarga = (idioma: Idioma, iso: string) =>
  new Intl.DateTimeFormat(idioma, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

function fuenteDe(t: Tormenta, url: string, idFuente: string, nombreKey = t.fuente.nombreKey, dueno = t.fuente.dueno): Fuente {
  return { nombreKey, url, idFuente, consultadoEl: t.fuente.consultadoEl, dueno, estadoDato: "curado" };
}

const voz = (experto: VozDato["experto"], prioridad: VozDato["prioridad"], lineas: Linea[], fuentes: Fuente[], propuesta?: Action): VozDato => ({
  hablante: hablanteDe(experto), experto, prioridad, lineas, ...(fuentes[0] ? { fuente: fuentes[0] } : {}), fuentes, ...(propuesta ? { propuesta } : {}),
});

// ---------------------------------------------------------------------------------------------
// Vera
// ---------------------------------------------------------------------------------------------

/**
 * Vera cuenta SU tormenta: fecha real, clase de la fulguración (si hay FLR), velocidad de la nube (CME) y qué
 * pasó en Marte. Si Marte solo tiene una predicción (WSA-ENLIL), añade `voces.vera.predice` con la hora
 * y la palabra "modelo". Fuente: DONKI (url de la fase que cita).
 */
export function veraCuentaLaTormenta(tormentaId: string, idioma: Idioma = "en"): VozDato {
  const t = tormenta(tormentaId);
  const flr = t.fases.find((f) => f.tipo === "FLR");
  const cme = t.fases.find((f) => f.tipo === "CME");
  const fecha = fechaLarga(idioma, t.fases[0]!.hora);
  const lineas: Linea[] = [];
  if (flr?.claseGoes && cme?.velocidadKmS) lineas.push({ clave: "voces.vera.cuenta.flrCme", vars: { fecha, clase: flr.claseGoes, velocidad: num(idioma, cme.velocidadKmS) } });
  else if (flr?.claseGoes) lineas.push({ clave: "voces.vera.cuenta.flr", vars: { fecha, clase: flr.claseGoes } });
  else if (cme?.velocidadKmS) lineas.push({ clave: "voces.vera.cuenta.cme", vars: { fecha, velocidad: num(idioma, cme.velocidadKmS) } });
  else lineas.push({ clave: "voces.vera.cuenta.simple", vars: { fecha } });
  const citada = flr ?? cme ?? t.fases[0]!;
  const fuentes = [fuenteDe(t, citada.url, citada.idFuente)];
  if (t.marcoMarte === "observado") lineas.push({ clave: "voces.vera.marte.observado" });
  else if (t.marcoMarte === "modelado" && t.llegadaMarte) {
    lineas.push({ clave: "voces.vera.marte.modelado" });
    lineas.push({ clave: "voces.vera.predice", vars: { fecha: fechaLarga(idioma, t.llegadaMarte.hora), hora: t.llegadaMarte.hora.slice(11, 16) } });
    fuentes.push(fuenteDe(t, t.llegadaMarte.url, t.llegadaMarte.idFuente));
  } else lineas.push({ clave: "voces.vera.marte.escenario" });
  return voz("meteorologa", "consejo", lineas, fuentes);
}

// ---------------------------------------------------------------------------------------------
// Nia
// ---------------------------------------------------------------------------------------------

/**
 * Nia aconseja según lo que midió el detector RAD de Curiosity en esa tormenta. Factor >= 1,5
 * (UMBRAL_OBSERVADO): cita fondo y pico en µGy/h y recomienda el refugio (`propuesta`, que nadie aplica
 * solo). Factor menor: el detector casi no subió y aguantar puede estar bien. Sin medición: ni cifra
 * ni número inventado; por prudencia, refugio. Siempre dice la dosis máxima de la tripulación (del estado).
 */
export function niaSegunFactor(tormentaId: string, estado: Pick<GameState, "tripulacion">, idioma: Idioma = "en"): VozDato {
  const t = tormenta(tormentaId);
  const m = t.medicionMarte;
  const dosis: Linea = { clave: "voces.nia.dosis", vars: { dosis: num(idioma, dosisMaximaTripulacion(estado)) } };
  if (!m) return voz("doctora", "consejo", [{ clave: "voces.nia.sinMedicion" }, dosis], [], { tipo: "refugiarse" });
  const fuentes = [fuenteDe(t, m.url, m.instrumento, "fuente.radlab", "NASA (Curiosity RAD) via OSDR RadLab")];
  const vars = { fondo: num(idioma, m.fondo, 1), pico: num(idioma, m.pico, 1), factor: num(idioma, m.factor, 1) };
  if (m.factor >= UMBRAL_OBSERVADO) return voz("doctora", "alerta", [{ clave: "voces.nia.alto", vars }, dosis], fuentes, { tipo: "refugiarse" });
  return voz("doctora", "consejo", [{ clave: "voces.nia.bajo", vars: { fondo: vars.fondo, pico: vars.pico } }, dosis], fuentes);
}

// ---------------------------------------------------------------------------------------------
// Control de Misión
// ---------------------------------------------------------------------------------------------

/**
 * Control cuenta lo que pasó en la Tierra: Kp máximo (fase GST, solo si el evento la tiene) y el retraso de
 * la señal. El retraso es RETRASO_SENAL_NASA_MIN (4 a 20 min) y cita fuente.nasa.retrasoSenal, igual que c2.viaje.
 */
export function controlDesdeLaTierra(tormentaId: string, idioma: Idioma = "en"): VozDato {
  const t = tormenta(tormentaId);
  const gst = t.fases.find((f) => f.tipo === "GST");
  const lineas: Linea[] = [];
  const fuentes: Fuente[] = [];
  if (gst?.kpMax !== undefined) {
    lineas.push({ clave: "voces.control.kp", vars: { kp: num(idioma, gst.kpMax) } });
    fuentes.push(fuenteDe(t, gst.url, gst.idFuente));
  } else lineas.push({ clave: "voces.control.sinKp" });
  lineas.push({ clave: "voces.control.retraso", vars: { min: num(idioma, RETRASO_SENAL_NASA_MIN.min, 0), max: num(idioma, RETRASO_SENAL_NASA_MIN.max, 0) } });
  fuentes.push({ nombreKey: "fuente.nasa.retrasoSenal", url: FUENTE_RETRASO_SENAL, idFuente: "dsac", consultadoEl: "2026-11-29", dueno: "NASA" });
  return voz("control_mision", "charla", lineas, fuentes);
}

// ---------------------------------------------------------------------------------------------
// Teo
// ---------------------------------------------------------------------------------------------

/**
 * Teo compara las acciones con el motor sobre copias del estado (no lo cambia) y dice los números antes y
 * después. `usosRestantes` son los usos que quedan en el capítulo (empieza en USOS_TEO_POR_CAPITULO; el contador
 * lo lleva quien integra). Con usos: calcula y devuelve los que quedan, con `avisoUsos` si son pocos. Sin usos
 * no calcula y dice `sinUsosMatematico`. Los costos son valores de juego y lo dice.
 */
export function teoQueSi(
  estado: GameState,
  acciones: readonly Action[],
  usosRestantes: number,
  mision: Mision = MISION_JEZERO,
): { voz: VozDato; usosRestantes: number } {
  if (usosRestantes <= 0) {
    const d = sinUsosMatematico();
    return { voz: voz("matematico", d.prioridad, d.lineas, []), usosRestantes: 0 };
  }
  const restantes = usosRestantes - 1;
  const d = conAvisoUsos(compararOpciones(estado, acciones.map((accion) => ({ accion, despues: aplicarAccion(estado, accion, mision) }))), restantes);
  const nota: Linea = { clave: "voces.teo.valoresDeJuego" };
  return { voz: voz("matematico", d.prioridad, [...d.lineas.slice(0, -1), nota, ...d.lineas.slice(-1)], []), usosRestantes: restantes };
}

/** La línea de aviso de usos de Teo, por si la pantalla la quiere sola. */
export const avisoDeUsosTeo = (restantes: number | null): Linea | null => avisoUsos(restantes);

// ---------------------------------------------------------------------------------------------
// Texto
// ---------------------------------------------------------------------------------------------

function traducirPropio(idioma: Idioma, clave: string, vars?: Vars): string {
  const texto = TEXTOS_VOCES[idioma][clave] ?? TEXTOS_VOCES.en[clave];
  if (texto === undefined) return traducir(idioma, clave, vars);
  return Object.entries(vars ?? {}).reduce((s, [n, v]) => s.split(`{${n}}`).join(String(v)), texto);
}

/** Una línea ya traducida: usa los textos de este archivo y, si no son suyos, los del juego. */
export const textoDeLinea = (linea: Linea, idioma: Idioma): string => traducirPropio(idioma, linea.clave, linea.vars);

/** Las líneas de una voz ya traducidas. */
export const textosDeVoz = (v: Pick<Voz, "lineas">, idioma: Idioma): string[] => v.lineas.map((l) => textoDeLinea(l, idioma));

/** Fuente de una voz con su nombre traducido (las claves `fuente.*` son del dataset). */
export const nombreDeFuente = (f: Fuente, idioma: Idioma): string => traducir(idioma, f.nombreKey);
