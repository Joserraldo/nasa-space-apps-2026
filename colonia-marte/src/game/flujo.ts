/**
 * El flujo del juego: intro → tarjeta de capítulo → escenas → resultado → siguiente capítulo.
 * Funciones puras sobre un estado que se puede guardar. El motor hace todos los cálculos.
 * El tiempo avanza por turnos: cada acción que cuesta algo pasa un turno.
 */
import type { Efecto } from "../audio/efectos";
import type { SettingsState } from "../ui/state/settings";
import type { EstadoJuego } from "./adaptador";
import { coloniaVacia, estadoIris, type Colonia } from "./colonia";
import { misionPara } from "./dificultad";
import { CAPITULOS, type Escena, type Hecho, type MisionHistoria, type Respuesta } from "./historia";
import {
  actuarCultivo, aplicarAccion, aterrizar, avanzarTick, avisoCultivo, cultivoVacio,
  elegirDilema, elegirPlan, esMisionCultivo, novedades, partidaDeCultivo, partidaDeMision,
  type GameState, type Mision,
} from "./motor";
import type { SalaId } from "./salas";

export type Fase = "intro" | "tarjeta" | "escena" | "resultado" | "terminado";
export type Plan = "refugio" | "escudo";

export interface Juego {
  version: 1;
  fase: Fase;
  /** Índice en CAPITULOS. */
  capitulo: number;
  /** Índice de la escena dentro del capítulo. */
  escena: number;
  plan: Plan | null;
  /** Cada reintento cambia la semilla. */
  intento: number;
  partida: GameState;
  colonia?: Colonia;
  confirmacion?: string;
}

export interface Paso {
  juego: Juego;
  sonidos: Efecto[];
  /** El motor no permitió la acción: el juego no cambia. */
  rechazada: boolean;
}

/** Tope de turnos al esperar: ninguna misión dura tanto. */
const MAXIMO_ESPERA = 60;

export function misionDe(juego: Juego): MisionHistoria {
  return { ...CAPITULOS[juego.capitulo]!.mision, dificultad: juego.partida.dificultad };
}

function partidaNueva(capitulo: number, intento: number, ajustes: SettingsState): GameState {
  const { mision, capitulo: numero } = CAPITULOS[capitulo]!;
  const semilla = `colonia-c${numero}-${intento}`;
  return esMisionCultivo(mision) ? partidaDeCultivo(misionPara(mision, ajustes), semilla)
    : partidaDeMision(misionPara(mision, ajustes), semilla);
}

export function nuevoJuego(ajustes: SettingsState): Juego {
  return { version: 1, fase: "intro", capitulo: 0, escena: 0, plan: null, intento: 0, partida: partidaNueva(0, 0, ajustes) };
}

export function decidirEnIntro(juego: Juego, plan: Plan): Juego {
  return { ...juego, plan, fase: "tarjeta" };
}

function esperar(partida: GameState, mision: Mision, hasta: (s: GameState) => boolean): GameState {
  let s = partida;
  for (let i = 0; i < MAXIMO_ESPERA && s.resultado === "en_curso" && !hasta(s); i++) s = avanzarTick(s, mision);
  return s;
}

/** Coloca el juego en la primera escena que corresponde desde `indice`. */
function entrar(juego: Juego, indice: number): Juego {
  const { escenas } = CAPITULOS[juego.capitulo]!;
  const mision = misionDe(juego);
  let i = indice;
  while (i < escenas.length && !corresponde(juego, escenas[i]!.si)) i++;
  const escena = escenas[i];
  let partida = juego.partida;
  if (!esMisionCultivo(mision)) {
    if (!escena) partida = esperar(partida, mision, () => false);
    else if (escena.antes === "tormenta") partida = esperar(partida, mision, (s) => s.tick >= mision.tickTormenta);
  }
  if (partida.resultado !== "en_curso") return { ...juego, partida, fase: "resultado", escena: Math.min(i, escenas.length - 1) };
  if (!escena) throw new Error("El capítulo terminó sin un resultado");
  return { ...juego, partida, fase: "escena", escena: i };
}

function corresponde(juego: Juego, si: Escena["si"]): boolean {
  const colonia = juego.colonia;
  switch (si) {
    case "sin-plan": return !juego.plan;
    case "con-reciclador": return colonia?.modulos.includes("reciclador_agua") ?? false;
    case "sin-reciclador": return !colonia?.modulos.includes("reciclador_agua");
    case "sin-invernadero": return !colonia?.modulos.includes("invernadero");
    case "reactivar-invernadero": return Boolean(colonia?.modulos.includes("invernadero") && colonia.tormenta === "refugio_y_apagar_invernadero");
    case "iris-reparada": return colonia?.decisionIris === "reparar";
    case "iris-estable": return colonia?.decisionIris !== "reparar";
    default: return true;
  }
}

export function empezarCapitulo(juego: Juego): Juego {
  return entrar(juego, 0);
}

/** Aplica lo que dice una respuesta. Devuelve la misma partida si el motor no lo permite. */
function aplicar(juego: Juego, hace: Hecho): { partida: GameState; plan: Plan | null; rechazada: boolean; colonia?: Colonia } {
  const mision = misionDe(juego);
  const antes = juego.partida;
  const hecho = (partida: GameState, rechazada = partida === antes) => ({ partida, plan: juego.plan, rechazada });
  if (hace.tipo === "seguir") return hecho(antes, false);
  if (esMisionCultivo(mision)) {
    const colonia = juego.colonia;
    if (hace.tipo !== "cultivo" || !colonia?.cultivo) return hecho(antes);
    const resultado = actuarCultivo(antes, colonia.cultivo, hace.accion);
    if (!resultado) return hecho(antes);
    const ampliaciones = [...(colonia.ampliaciones ?? [])];
    if (resultado.partida.resultado !== "fallo") {
      if (hace.accion === "conectar") ampliaciones.push("reciclador_agua");
      if (hace.accion === "sembrar" && !colonia.modulos.includes("invernadero")) ampliaciones.push("invernadero");
    }
    return { ...hecho(resultado.partida, false), colonia: { ...colonia, cultivo: resultado.cultivo, ampliaciones } };
  }
  const turno = (s: GameState) => (s === antes ? s : avanzarTick(s, mision));
  switch (hace.tipo) {
    case "cultivo": return hecho(antes);
    case "elegir-plan": return { partida: antes, plan: hace.opcion as Plan, rechazada: false };
    case "aplicar-plan": {
      // Sin energía para el plan, la tormenta llega igual.
      const con = juego.plan ? elegirPlan(antes, juego.plan, mision) : antes;
      return hecho(avanzarTick(con, mision), false);
    }
    case "aterrizar": return hecho(aterrizar(antes, hace.sitio, mision));
    case "modulo": return hecho(turno(aplicarAccion(antes, { tipo: "colocar_modulo", modulo: hace.modulo }, mision)));
    case "reparar": return hecho(turno(aplicarAccion(antes, { tipo: "reparar", equipo: hace.equipo }, mision)));
    case "dilema": return hecho(turno(elegirDilema(antes, hace.opcion, mision)));
    case "telemetria": return hecho(aplicarAccion(antes, { tipo: "enviar_telemetria" }, mision));
    case "esperar-final": return hecho(esperar(antes, mision, () => false), false);
  }
}

/** La escena en pantalla, solo con las respuestas que hoy se pueden cumplir. */
export function escenaActual(juego: Juego): Escena {
  const escena = CAPITULOS[juego.capitulo]!.escenas[juego.escena]!;
  const pendiente = escena.respuestas.find(r => r.id === juego.confirmacion)?.hace;
  if (pendiente?.tipo === "cultivo") {
    const recurso = avisoCultivo(juego.partida, pendiente.accion);
    if (recurso) return {
      ...escena, hablante: "tess", linea: `c3.aviso.${recurso}`,
      respuestas: [
        { id: "volver", texto: "c3.accion.volver", icono: "back", hace: { tipo: "seguir" } },
        { id: "confirmar", texto: "c3.accion.confirmar", icono: "next", hace: pendiente },
      ],
    };
  }
  const posibles = escena.respuestas.filter((r) => !aplicar(juego, r.hace).rechazada);
  // Si no alcanza para nada, la historia sigue: el niño nunca se queda sin salida.
  const salida: Respuesta = { id: "sin-recursos", texto: "juego.sinRecursos", icono: "next", hace: { tipo: "seguir" } };
  return { ...escena, respuestas: posibles.length ? posibles : [salida] };
}

function sonidoAlAvanzar(antes: Juego, despues: Juego, sinRecursos: boolean): Efecto {
  const mision = misionDe(antes);
  if (!esMisionCultivo(mision) && novedades(antes.partida, despues.partida, mision).tormentaLlego) return "alerta";
  const nuevoObjetivo = despues.fase === "escena" && vistaDe(despues).paso > vistaDe(antes).paso;
  if (despues.partida.resultado === "exito" || (nuevoObjetivo && !sinRecursos)) return "confirmar";
  return "clic";
}

export function responder(juego: Juego, respuestaId: string): Paso {
  const nada: Paso = { juego, sonidos: [], rechazada: true };
  if (juego.fase !== "escena") return nada;
  const escena = escenaActual(juego);
  if (!escena.respuestas.some(r => r.id === respuestaId)) return nada;
  if (juego.confirmacion && respuestaId === "volver") {
    const { confirmacion, ...sinAviso } = juego;
    return { juego: sinAviso, sonidos: ["clic"], rechazada: false };
  }
  const escenas = CAPITULOS[juego.capitulo]!.escenas;
  const respuesta = juego.confirmacion
    ? escenas[juego.escena]!.respuestas.find(r => r.id === juego.confirmacion)
    : escena.respuestas.find(r => r.id === respuestaId);
  if (!respuesta) return nada;
  if (!juego.confirmacion && respuesta.hace.tipo === "cultivo" && avisoCultivo(juego.partida, respuesta.hace.accion)) {
    return { juego: { ...juego, confirmacion: respuesta.id }, sonidos: ["alerta"], rechazada: false };
  }
  const { partida, plan, rechazada, colonia: cultivada } = aplicar(juego, respuesta.hace);
  if (rechazada) return nada;
  const { confirmacion, ...sinAviso } = juego;
  const siguiente: Juego = { ...sinAviso, partida, plan, ...(cultivada && { colonia: cultivada }) };
  if (CAPITULOS[juego.capitulo]!.capitulo === 2) {
    const colonia = { ...(juego.colonia ?? coloniaVacia()), irisC2: estadoIris(partida) };
    const { hace } = respuesta;
    if (hace.tipo === "aterrizar") colonia.sitio = hace.sitio;
    if (hace.tipo === "modulo") colonia.modulos = [...colonia.modulos, hace.modulo];
    if (hace.tipo === "dilema") colonia.tormenta = hace.opcion as Colonia["tormenta"];
    if (respuestaId === "revisar" && escena.id === "c2-iris") colonia.decisionIris = "revisar";
    if (hace.tipo === "reparar" && hace.equipo === "ia_base") colonia.decisionIris = "reparar";
    siguiente.colonia = colonia;
  }
  const destino = respuesta.irA ? escenas.findIndex(e => e.id === respuesta.irA) : juego.escena + 1;
  const llego = partida.resultado !== "en_curso" ? { ...siguiente, fase: "resultado" as const } : entrar(siguiente, destino);
  if (CAPITULOS[juego.capitulo]!.capitulo === 2 && llego.colonia) {
    llego.colonia.irisC2 = estadoIris(llego.partida);
  }
  return { juego: llego, sonidos: [sonidoAlAvanzar(juego, llego, respuesta.id === "sin-recursos")], rechazada: false };
}

/** Desde el resultado: al capítulo siguiente si se logró; si no, se repite con otra semilla. */
export function continuar(juego: Juego, ajustes: SettingsState): Juego {
  if (juego.fase !== "resultado") return juego;
  const logrado = juego.partida.resultado === "exito";
  const capitulo = logrado ? juego.capitulo + 1 : juego.capitulo;
  if (capitulo >= CAPITULOS.length) return { ...juego, fase: "terminado" };
  const intento = logrado ? 0 : juego.intento + 1;
  const siguiente = CAPITULOS[capitulo]!;
  const colonia = esMisionCultivo(siguiente.mision) ? { ...(juego.colonia ?? coloniaVacia()), cultivo: cultivoVacio(), ampliaciones: [] }
    : !logrado && siguiente.capitulo === 2 ? undefined : juego.colonia;
  return { version: 1, fase: "tarjeta", capitulo, escena: 0, plan: null, intento, partida: partidaNueva(capitulo, intento, ajustes), ...(colonia && { colonia }) };
}

/** Lo que el adaptador necesita para pintar el HUD, la pausa y las tarjetas. */
export function vistaDe(juego: Juego): EstadoJuego {
  const { escenas, capitulo } = CAPITULOS[juego.capitulo]!;
  const escena = escenas[juego.escena] ?? escenas.at(-1)!;
  const mision = misionDe(juego);
  const sala: SalaId = escena.sala;
  return { capitulo, mision, partida: juego.partida, paso: juego.fase === "resultado" ? mision.pasos.at(-1)!.n : escena.paso, sala };
}
