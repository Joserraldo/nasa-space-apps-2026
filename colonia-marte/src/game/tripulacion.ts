/**
 * La tripulación de agents/ dentro del juego. ÚNICO punto de entrada de src/game hacia `agents/`
 * (igual que motor.ts lo es hacia engine/missions). Todo son funciones puras: reciben estado y memoria,
 * devuelven claves i18n y una memoria nueva. Nada de red: este archivo NO importa ni usa
 * `clasificarConModelo` ni `conversarConRed`. agents nunca aplica acciones: si un diálogo trae `accion`,
 * aquí sale como `propuesta` y el juego decide si la ofrece.
 */
import {
  avisoControlLuna, dialogosDelPaso, compararOpciones, escenaAntena, escenaMicrometeorito, escenaTormenta, escenaTormentaLunaSur, escenaTormentaLunaVisible, tresLugares, consejosZonasNave, escenaTormentaOutpost, sorpresaOutpost, irisDanada, lineaDeRecuerdo, preguntaIris, responder,
  responderPreguntaIris, verificarIris, vistaVisible,
  type Dialogo, type Falla, type Linea, type PreguntaIris, type TemaPregunta,
} from "../../../agents/src/index";
import { aplicarAccion, MISION_JEZERO, MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA, tormentaActiva, type Action, type BaseAiLevel, type Equipment, type Expert, type GameState, type Mision } from "./motor";
import type { HablanteId } from "./hablantes";
import { artemis, fuenteCrater, luna, medicionLuna } from "./puente-ciencia";

export type { Dialogo, Falla, Linea, PreguntaIris, TemaPregunta };

/** Quién habla en el juego para cada experto de agents. */
const HABLANTE_DE: Record<Expert | "ia_base", HablanteId> = {
  ingeniera: "tess",
  doctora: "nia",
  meteorologa: "vera",
  matematico: "teo",
  // Control de Misión ya tiene su propio hablante (retrato y nombre en juego.nombre.control): se usa tal cual.
  control_mision: "control",
  ia_base: "iris",
};

export function hablanteDe(experto: Expert | "ia_base"): HablanteId {
  return HABLANTE_DE[experto];
}

/** Hablante del juego -> quien comenta recuerdos en agents (solo tres comentan). */
const COMENTARISTAS: ReadonlyArray<{ hablante: HablanteId; quien: "ingeniera" | "doctora" | "meteorologa" }> = [
  { hablante: "tess", quien: "ingeniera" },
  { hablante: "nia", quien: "doctora" },
  { hablante: "vera", quien: "meteorologa" },
];

export interface Voz {
  hablante: HablanteId;
  experto: Expert | "ia_base";
  prioridad: Dialogo["prioridad"];
  /** Claves i18n (con sus vars). Nada de texto quemado. */
  lineas: Linea[];
  fuente?: Dialogo["fuente"];
  /** Acción que el experto sugiere. NUNCA se aplica aquí: la ofrece la pantalla y el niño decide. */
  propuesta?: Action;
}

function aVoz(d: Dialogo, lineas: Linea[] = d.lineas): Voz {
  return { hablante: HABLANTE_DE[d.experto], experto: d.experto, prioridad: d.prioridad, lineas, ...(d.fuente ? { fuente: d.fuente } : {}), ...(d.accion ? { propuesta: d.accion } : {}) };
}

// ---------------------------------------------------------------------------------------------
// Memoria (JSON plano, inmutable; la pantalla la guarda junto a la partida si quiere)
// ---------------------------------------------------------------------------------------------

/** Decisión del niño que la tripulación puede recordar. El sitio no es una `Action`, por eso su propio caso. */
export type Decision = Action | { tipo: "sitio"; sitio: string };

export interface MemoriaTripulacion {
  /** Cuándo habló la tripulación por última vez sin que se le preguntara (ms del reloj de pared). */
  ultimaMs: number | null;
  /** Identificadores de lo ya dicho en la sesión: clave i18n (+ `#equipo`). Nunca se repiten. */
  dichas: string[];
  /** Últimas decisiones del niño, la más reciente al final (máx. `MAX_DECISIONES`). */
  decisiones: Decision[];
  /** Cuántas veces ha fallado Iris (alimenta `fallaDeIris` y el director). */
  vecesFallaIris: number;
}

export const MEMORIA_TRIPULACION_INICIAL: MemoriaTripulacion = { ultimaMs: null, dichas: [], decisiones: [], vecesFallaIris: 0 };
export const MAX_DECISIONES = 3;
/** Entre dos líneas espontáneas de consejo o charla pasa como mínimo este tiempo. */
export const LIMITE_ESPONTANEA_MS = 60_000;
/** Bajo este porcentaje un recurso se considera bajo (el mismo umbral de presentación que usa agents). */
export const UMBRAL_BAJO = 30;

export function recordarDecision(memoria: MemoriaTripulacion, decision: Decision): MemoriaTripulacion {
  return { ...memoria, decisiones: [...memoria.decisiones, decision].slice(-MAX_DECISIONES) };
}

/** El plan de la intro como acción que agents entiende (refugio = refugiarse, escudo = subir_escudo 2). */
export function decisionDePlan(plan: "refugio" | "escudo"): Action {
  return plan === "refugio" ? { tipo: "refugiarse" } : { tipo: "subir_escudo", nivel: 2 };
}

/**
 * Una línea que recuerda lo que el niño decidió, dicha por quien tiene algo propio que decir (Tess, Nia
 * o Vera según `lineaDeRecuerdo`). Va de la decisión más reciente a la más antigua y no repite. La
 * memoria devuelta ya la marca como dicha. `null` si nada encaja (p. ej. solo hay un sitio guardado).
 * No cuenta contra el límite de 60 s: la pantalla la usa cuando abre una conversación.
 */
export function lineaDeMemoria(memoria: MemoriaTripulacion, solo?: HablanteId): { voz: Voz; memoria: MemoriaTripulacion } | null {
  for (let i = memoria.decisiones.length - 1; i >= 0; i--) {
    const d = memoria.decisiones[i]!;
    if (d.tipo === "sitio") continue;
    for (const { hablante, quien } of COMENTARISTAS) {
      if (solo && solo !== hablante) continue;
      const linea = lineaDeRecuerdo(quien, d);
      if (!linea) continue;
      const id = `${linea.clave}#${i}`;
      if (memoria.dichas.includes(id)) continue;
      return { voz: { hablante, experto: quien, prioridad: "charla", lineas: [linea] }, memoria: { ...memoria, dichas: [...memoria.dichas, id] } };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Reacciones espontáneas
// ---------------------------------------------------------------------------------------------

export interface Reaccion { voz: Voz; /** Identificador que quedó anotado en la memoria. */ id: string }

const consulta = (experto: Expert, accion: Parameters<typeof responder>[0]["accion"], parametros: Record<string, string> = {}) =>
  ({ version: "0" as const, experto, accion, parametros, confianza: 1, fuente: "boton" as const });

interface Candidato { id: string; voz: Voz }

/** Lo que podría decir la tripulación ahora, de más a menos urgente. Sin mirar el reloj ni la memoria. */
function candidatos(antes: GameState, despues: GameState, memoria: MemoriaTripulacion, mision: Mision): Candidato[] {
  const lista: Candidato[] = [];
  // 1. La tormenta llega: Vera avisa (el director decide si toca; aquí solo se toma UNA línea, la del aviso).
  const aviso = dialogosDelPaso(despues, { tormentaAntes: tormentaActiva(antes, mision), tormentaAhora: tormentaActiva(despues, mision), vecesFallaIris: memoria.vecesFallaIris })
    .find((d) => d.experto === "meteorologa");
  if (aviso?.lineas[0]) lista.push({ id: aviso.lineas[0].clave, voz: aVoz(aviso, [aviso.lineas[0]]) });
  // 2. Un equipo se averió: Tess propone repararlo (sin aplicarlo). Iris tiene su propio camino (reparacionDeIris).
  const v = vistaVisible(despues, tormentaActiva(despues, mision));
  for (const equipo of Object.keys(v.equipos) as Equipment[]) {
    if (equipo === "ia_base" || v.equipos[equipo] !== "averiado") continue;
    const d = responder(consulta("ingeniera", "reparar", { equipo }), v);
    const linea = d.lineas[0];
    if (linea && d.accion) lista.push({ id: `${linea.clave}#${equipo}`, voz: aVoz(d, [linea]) });
  }
  // 3. Energía baja: Tess lo dice con las cifras del estado.
  if (v.recursos.energia < UMBRAL_BAJO) {
    const d = responder(consulta("ingeniera", "estado_energia"), v);
    const linea = d.lineas[0];
    if (linea) lista.push({ id: linea.clave, voz: aVoz(d, [linea]) });
  }
  return lista;
}

/**
 * Una línea espontánea de la tripulación tras un paso, o `null`.
 * Reglas: UNA línea; sin repetir (`memoria.dichas`); como máximo una cada 60 s salvo las de prioridad
 * `alerta` que sean nuevas (la tormenta que llega no puede esperar un minuto); nunca presiona: solo
 * informa y, si hay `propuesta`, es una sugerencia que no se aplica. Lo de menor urgencia que no se
 * dijo por el límite queda pendiente y se dice en un paso posterior.
 * `mision`: para saber en qué paso aparece la tormenta (por defecto, la de Jezero).
 */
export function reaccionDeTripulacion(
  antes: GameState,
  despues: GameState,
  memoria: MemoriaTripulacion,
  ahoraMs: number,
  mision: Mision = MISION_JEZERO,
): { reaccion: Reaccion | null; memoria: MemoriaTripulacion } {
  const libre = memoria.ultimaMs === null || ahoraMs - memoria.ultimaMs >= LIMITE_ESPONTANEA_MS;
  const elegido = candidatos(antes, despues, memoria, mision).find((c) => !memoria.dichas.includes(c.id) && (libre || c.voz.prioridad === "alerta"));
  if (!elegido) return { reaccion: null, memoria };
  return { reaccion: elegido, memoria: { ...memoria, ultimaMs: ahoraMs, dichas: [...memoria.dichas, elegido.id] } };
}

// ---------------------------------------------------------------------------------------------
// «Pregúntale a la tripulación»
// ---------------------------------------------------------------------------------------------

export interface OpcionDilemaVista { accion: Action; defiende: Expert | null }

/**
 * Una opinión por experto sobre la decisión de la tormenta (refugio o escudo). Nia defiende una opción
 * (`propuesta`), Tess otra, Vera da el dato de la tormenta sin elegir y Teo compara las opciones con el
 * motor sobre copias del estado. El juego no cambia. Sin tormenta visible no hay escena: lista vacía.
 */
export function opinionesTripulacion(estado: GameState, dilema?: readonly OpcionDilemaVista[], mision: Mision = MISION_JEZERO): Voz[] {
  const v = vistaVisible(estado, tormentaActiva(estado, mision));
  const escena = escenaTormenta(v, dilema);
  if (!escena) return [];
  const voces = escena.dialogos.filter((d) => d.experto !== "ia_base").map((d) => aVoz(d));
  const comparacion = compararOpciones(
    estado,
    escena.opciones.map((accion) => ({ accion, despues: aplicarAccion(estado, accion, mision) })),
  );
  return [...voces, aVoz(comparacion)];
}

// ---------------------------------------------------------------------------------------------
// Iris (nivel 2 pistas, nivel 3 dañada)
// ---------------------------------------------------------------------------------------------

export interface FallaDeIris { voz: Voz; falla: Falla; }

/**
 * Iris dañada dice algo equivocado (número falso, experto equivocado, silencio o acción peligrosa).
 * `null` si Iris no está dañada. La 1.ª vez (`vez` 0) siempre es el número falso.
 */
export function fallaDeIris(estado: GameState, vez: number, mision: Mision = MISION_JEZERO): FallaDeIris | null {
  if (estado.iaBase !== "danada") return null;
  const d = irisDanada(vistaVisible(estado, tormentaActiva(estado, mision)), vez, mision.averiaIris);
  return { voz: aVoz(d), falla: d.falla };
}

/** Tess (la que repara en la misión) compara con el medidor real y propone reparar a Iris. No lo aplica. */
export function reparacionDeIris(falla: Falla, estado: GameState, mision: Mision = MISION_JEZERO): Voz {
  return aVoz(verificarIris(falla, vistaVisible(estado, tormentaActiva(estado, mision)), mision.averiaIris));
}

export interface PreguntaDeIris { voz: Voz; opcionesKeys: PreguntaIris["opcionesKeys"]; saltable: true; pregunta: PreguntaIris }

/** Pregunta de Iris (solo nivel 2, «pistas»). Siempre saltable. `null` si el nivel no es 2 o falta la fuente de un tema con cifra. */
export function preguntaDeIris(tema: TemaPregunta, nivel: BaseAiLevel, fuente?: Dialogo["fuente"]): PreguntaDeIris | null {
  const p = preguntaIris(tema, nivel, fuente);
  return p ? { voz: aVoz(p.dialogo), opcionesKeys: p.opcionesKeys, saltable: true, pregunta: p } : null;
}

/** Respuesta de Iris a lo elegido (`null` = saltó la pregunta). Nunca regaña ni quita nada. */
export function respuestaDeIris(p: PreguntaIris, elegida: 0 | 1 | 2 | null): Voz {
  return aVoz(responderPreguntaIris(p, elegida));
}

// ---------------------------------------------------------------------------------------------
// Misión extra «Polo sur de la Luna» (voces de agents/src/voces-luna-polo-sur.ts)
// ---------------------------------------------------------------------------------------------

/**
 * Opiniones de la tripulación en el dilema del hielo de la Luna: las voces de `escenaTormentaLunaSur`
 * (Vera avisa de la nube y de lo medido en Marte, Nia cita lo medido por CRaTER EN ÓRBITA, Tess defiende el agua)
 * más la comparación de Teo. El juego no cambia. Vacío si la tormenta aún no es visible.
 */
export function opinionesLunaSur(estado: GameState, dilema?: readonly OpcionDilemaVista[], mision: Mision = MISION_LUNA_POLO_SUR): Voz[] {
  const v = vistaVisible(estado, tormentaActiva(estado, mision));
  const medida = medicionLuna(mision.tormentaId);
  const crater = medida ? { factor: medida.factor, lugar: "orbita_luna" as const, fuente: fuenteCrater(medida, luna.consultadoEl), fondoTranquilo: medida.fondoTranquilo } : undefined;
  const escena = escenaTormentaLunaSur(v, dilema, crater);
  if (!escena) return [];
  const voces = escena.dialogos.filter((d) => d.experto !== "ia_base").map((d) => aVoz(d));
  const comparacion = compararOpciones(estado, escena.opciones.map((accion) => ({ accion, despues: aplicarAccion(estado, accion, mision) })));
  return [...voces, aVoz(comparacion)];
}

/** Micrometeorito de la Luna: Tess ofrece reparar el panel y Nia propone aguantar (sin aplicar nada). Vacío si el panel no está averiado. */
export function vocesMicrometeorito(estado: GameState, mision: Mision = MISION_LUNA_POLO_SUR): Voz[] {
  const escena = escenaMicrometeorito(vistaVisible(estado, tormentaActiva(estado, mision)));
  return escena ? escena.dialogos.map((d) => aVoz(d)) : [];
}

/** Control de Misión en la Luna: contesta casi al instante, pero preguntar cuesta energía (fuente NSSDC dentro). */
export function vozControlLuna(): Voz {
  return aVoz(avisoControlLuna());
}

// ---------------------------------------------------------------------------------------------
// Misión extra «Base lunar: la noche larga» (voces de agents/src/voces-luna-visible.ts)
// ---------------------------------------------------------------------------------------------

/** CRaTER de la tormenta de la partida, citado como en órbita lunar (la Doctora no da cifra si el fondo no era tranquilo). */
function craterDe(estado: GameState, mision: Mision) {
  const medida = medicionLuna(estado.tormenta?.id ?? mision.tormentaId);
  return medida ? { factor: medida.factor, lugar: "orbita_luna" as const, fuente: fuenteCrater(medida, luna.consultadoEl), fondoTranquilo: medida.fondoTranquilo } : undefined;
}

/**
 * Opiniones de la tripulación en el dilema de la noche larga: las voces de `escenaTormentaLunaVisible` (Nia cita CRaTER EN ÓRBITA,
 * Tess pide cuidar la batería que no se recarga de noche) más la comparación de Teo. El juego no cambia. Vacío si la tormenta aún no es visible.
 */
export function opinionesLunaVisible(estado: GameState, dilema?: readonly OpcionDilemaVista[], mision: Mision = MISION_LUNA_VISIBLE): Voz[] {
  const v = vistaVisible(estado, tormentaActiva(estado, mision));
  const escena = escenaTormentaLunaVisible(v, dilema, craterDe(estado, mision));
  if (!escena) return [];
  const voces = escena.dialogos.filter((d) => d.experto !== "ia_base").map((d) => aVoz(d));
  const comparacion = compararOpciones(estado, escena.opciones.map((accion) => ({ accion, despues: aplicarAccion(estado, accion, mision) })));
  return [...voces, aVoz(comparacion)];
}

/** Antena averiada: Tess ofrece repararla y Control avisa que están solos (sin aplicar nada). Vacío si la antena está bien. */
export function vocesAntena(estado: GameState, mision: Mision = MISION_LUNA_VISIBLE): Voz[] {
  const escena = escenaAntena(vistaVisible(estado, tormentaActiva(estado, mision)));
  return escena ? escena.dialogos.map((d) => aVoz(d)) : [];
}

/** «Una tormenta, tres lugares»: Vera cita la Tierra (Kp) y Marte (RAD), Nia la órbita lunar (CRaTER). Lo que no tenga dato, no se dice. */
export function vocesTresLugares(estado: GameState, mision: Mision = MISION_LUNA_VISIBLE): Voz[] {
  return tresLugares(vistaVisible(estado, tormentaActiva(estado, mision)), craterDe(estado, mision)).map((d) => aVoz(d));
}

// ---------------------------------------------------------------------------------------------
// Misión extra «Puesto sorpresa» (voces de agents/src/voces-outpost.ts)
// ---------------------------------------------------------------------------------------------

/** Paso 1: Iris cuenta la sorpresa (no hay suelo, es una nave) y que Orion llevó un medidor en 2022 (HERA, Artemis I, con su fuente). */
export function vocesSorpresaOutpost(): Voz[] {
  return sorpresaOutpost({ ...artemis.fuente, idFuente: artemis.instrumento }).map((d) => aVoz(d));
}

/** Paso 3: cada experto defiende una zona de la nave; ninguna gana en todo (valores de juego, sin cifras). */
export function consejosDeZonasNave(): Voz[] {
  return consejosZonasNave().map((d) => aVoz(d));
}

/**
 * Opiniones del dilema del refugio en la nave: las voces de `escenaTormentaOutpost` (Nia propone armar el refugio con las provisiones,
 * Tess pide vigilar los paneles; la cifra de CRaTER solo sale si la tormenta de la partida la tiene con fondo tranquilo y siempre
 * dice que se midió en órbita lunar, no en la nave) más la comparación de Teo. El juego no cambia. Vacío si la tormenta aún no es visible.
 */
export function opinionesOutpost(estado: GameState, dilema?: readonly OpcionDilemaVista[], mision: Mision = MISION_OUTPOST_SORPRESA): Voz[] {
  const v = vistaVisible(estado, tormentaActiva(estado, mision));
  const escena = escenaTormentaOutpost(v, dilema, craterDe(estado, mision));
  if (!escena) return [];
  const voces = escena.dialogos.filter((d) => d.experto !== "ia_base").map((d) => aVoz(d));
  const comparacion = compararOpciones(estado, escena.opciones.map((accion) => ({ accion, despues: aplicarAccion(estado, accion, mision) })));
  return [...voces, aVoz(comparacion)];
}
