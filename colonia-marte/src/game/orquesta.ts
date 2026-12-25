/**
 * La orquesta de la tripulación: quién comenta cada decisión del niño y qué recuerda al abrir un capítulo.
 * Funciones puras sobre `Juego.tripulacion` (memoria JSON plana de tripulacion.ts). Sin reloj ni red.
 * Regla de oro (DATOS-Y-VARIEDAD §6): ninguna clave de línea de la tripulación se repite en la partida.
 * Si la línea de un comentarista ya salió se prueba con otro; si ninguno tiene una nueva, no se dice nada.
 */
import { lineaDeRecuerdo } from "../../../agents/src/index";
import type { Hecho, MisionHistoria } from "./historia";
import { hashSeed, type Action } from "./motor";
import type { HablanteId } from "./hablantes";
import { decisionDePlan, recordarDecision, type Decision, type MemoriaTripulacion, type Voz } from "./tripulacion";

type Quien = "ingeniera" | "doctora" | "meteorologa";
const COMENTARISTAS: ReadonlyArray<{ hablante: HablanteId; quien: Quien }> = [
  { hablante: "tess", quien: "ingeniera" },
  { hablante: "nia", quien: "doctora" },
  { hablante: "vera", quien: "meteorologa" },
];

/** Lo único del juego que esta orquesta mira (así no depende de flujo.ts y no hay ciclo de imports). */
export interface Jugada { tripulacion: MemoriaTripulacion; semilla?: string }

/** La decisión del niño que la tripulación puede recordar, o `null` si el hecho no es una decisión. */
export function decisionDeHecho(hace: Hecho, mision: MisionHistoria): Decision | null {
  switch (hace.tipo) {
    case "elegir-plan": return hace.opcion === "refugio" || hace.opcion === "escudo" ? decisionDePlan(hace.opcion) : null;
    case "aterrizar": return { tipo: "sitio", sitio: hace.sitio };
    case "modulo": return { tipo: "colocar_modulo", modulo: hace.modulo };
    case "reparar": return { tipo: "reparar", equipo: hace.equipo };
    case "telemetria": return { tipo: "enviar_telemetria" };
    case "dilema": return !("dilemaPaso6" in mision) ? null : mision.dilemaPaso6.opciones.find((o) => o.id === hace.opcion)?.accion ?? null;
    default: return null;
  }
}

/** Primera línea nueva de un comentarista (o de los tres, rotados por semilla) para una acción. */
function lineaNueva(memoria: MemoriaTripulacion, accion: Action, giro: number, reservar = false): Voz | null {
  const posibles = COMENTARISTAS.flatMap(({ hablante, quien }) => {
    const linea = lineaDeRecuerdo(quien, accion);
    return linea && !memoria.dichas.includes(linea.clave) 
      ? [{ voz: { hablante, experto: quien, prioridad: "charla", lineas: [linea] } as Voz }] : [];
  });
  // Al comentar sobre la marcha se deja siempre una línea libre para el recuerdo con el que abrirá el próximo capítulo.
  if (posibles.length < (reservar ? 2 : 1)) return null;
  return posibles[giro % posibles.length]!.voz;
}

const giroDe = (j: Jugada, extra: string | number) => hashSeed(`${j.semilla ?? "dorada"}#${extra}`);
const marcar = (m: MemoriaTripulacion, voz: Voz): MemoriaTripulacion => ({ ...m, dichas: [...m.dichas, ...voz.lineas.map((l) => l.clave)] });

/**
 * Anota la decisión y, si un miembro tiene algo propio que decir y no lo dijo ya, devuelve su comentario.
 * Quien habla depende de la especialidad (Tess: energía y reparaciones; Nia: refugio y soporte vital; Vera: antena y datos)
 * y, cuando varios pueden, de la semilla y de cuántas decisiones lleva el niño.
 */
export function reaccionDeDecision(j: Jugada, hace: Hecho, mision: MisionHistoria): { memoria: MemoriaTripulacion; reaccion?: Voz } {
  const decision = decisionDeHecho(hace, mision);
  if (!decision) return { memoria: j.tripulacion };
  const memoria = recordarDecision(j.tripulacion, decision);
  if (decision.tipo === "sitio") return { memoria };
  const voz = lineaNueva(memoria, decision, giroDe(j, memoria.decisiones.length + memoria.dichas.length), true);
  return voz ? { memoria: marcar(memoria, voz), reaccion: voz } : { memoria };
}

/**
 * Al abrir C2 y C3: un comentarista recuerda una decisión anterior del niño (la más reciente primero) con una
 * línea que no haya salido. `null` en C1 (no hay nada que recordar) o si nada encaja. No cambia la memoria:
 * `abrirCapitulo` la marca.
 */
export function recuerdoDeApertura(j: Jugada & { capitulo: number; intento?: number }): Voz | null {
  // En C1 no hay nada que recordar; al reintentar un capítulo ya se abrió con su recuerdo.
  if (j.capitulo === 0 || (j.intento ?? 0) > 0) return null;
  for (let i = j.tripulacion.decisiones.length - 1; i >= 0; i--) {
    const d = j.tripulacion.decisiones[i]!;
    if (d.tipo === "sitio") continue;
    const voz = lineaNueva(j.tripulacion, d, giroDe(j, `apertura${j.capitulo}`));
    if (voz) return voz;
  }
  return null;
}

/** Aplica `recuerdoDeApertura` y devuelve la memoria con la línea ya marcada como dicha. */
export function abrirCapitulo(j: Jugada & { capitulo: number; intento?: number }): { memoria: MemoriaTripulacion; apertura?: Voz } {
  const apertura = recuerdoDeApertura(j);
  return apertura ? { memoria: marcar(j.tripulacion, apertura), apertura } : { memoria: j.tripulacion };
}
