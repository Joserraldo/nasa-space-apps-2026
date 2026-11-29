/**
 * El flujo del juego: intro → tarjeta de capítulo → escenas → resultado → siguiente capítulo.
 * Funciones puras sobre un estado que se puede guardar. El motor hace todos los cálculos.
 * El tiempo avanza por turnos: cada acción que cuesta algo pasa un turno.
 */
import type { Efecto } from "../audio/efectos";
import type { CrewDialogueState } from "../ui/organisms/crew-dialogue";
import type { SettingsState } from "../ui/state/settings";
import type { EstadoJuego } from "./adaptador";
import { misionPara } from "./dificultad";
import { CAPITULOS, costoDe, type Escena, type Hecho, type Respuesta } from "./historia";
import { traducir, type Idioma } from "./i18n";
import {
  aplicarAccion, aterrizar, avanzarTick, elegirDilema, elegirPlan, novedades, partidaDeMision,
  type GameState, type Mision, type Resource,
} from "./motor";
import { NIVEL_BAJO } from "./adaptador";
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
  /** El niño corrigió a Iris en C1 (opcional: los guardados viejos no lo tienen). */
  corrigioIris?: boolean;
  /** Cada reintento cambia la semilla. */
  intento: number;
  partida: GameState;
}

export interface Paso {
  juego: Juego;
  sonidos: Efecto[];
  /** El motor no permitió la acción: el juego no cambia. */
  rechazada: boolean;
}

/** Tope de turnos al esperar: ninguna misión dura tanto. */
const MAXIMO_ESPERA = 60;

export function misionDe(juego: Juego): Mision {
  return { ...CAPITULOS[juego.capitulo]!.mision, dificultad: juego.partida.dificultad };
}

function partidaNueva(capitulo: number, intento: number, ajustes: SettingsState): GameState {
  const { mision, capitulo: numero } = CAPITULOS[capitulo]!;
  return partidaDeMision(misionPara(mision, ajustes), `colonia-c${numero}-${intento}`);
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
  const omitida = (si: Escena["si"]) => (si === "sin-plan" && juego.plan !== null) || (si === "sin-corregir" && juego.corrigioIris === true);
  while (i < escenas.length && omitida(escenas[i]!.si)) i++;
  const escena = escenas[i];
  const partida = !escena ? esperar(juego.partida, mision, () => false)
    : escena.antes === "tormenta" ? esperar(juego.partida, mision, (s) => s.tick >= mision.tickTormenta)
    : juego.partida;
  if (partida.resultado !== "en_curso") return { ...juego, partida, fase: "resultado", escena: Math.min(i, escenas.length - 1) };
  return { ...juego, partida, fase: "escena", escena: i };
}

export function empezarCapitulo(juego: Juego): Juego {
  return entrar(juego, 0);
}

/** Aplica lo que dice una respuesta. Devuelve la misma partida si el motor no lo permite. */
function aplicar(juego: Juego, hace: Hecho): { partida: GameState; plan: Plan | null; rechazada: boolean } {
  const mision = misionDe(juego);
  const antes = juego.partida;
  const turno = (s: GameState) => (s === antes ? s : avanzarTick(s, mision));
  const hecho = (partida: GameState, rechazada = partida === antes) => ({ partida, plan: juego.plan, rechazada });
  switch (hace.tipo) {
    case "seguir": return hecho(antes, false);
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
    // No cuesta nada ni avanza el tiempo: la lógica de a dónde sigue está en responder().
    case "corregir-iris": return hecho(antes, false);
  }
}

/** La escena en pantalla, solo con las respuestas que hoy se pueden cumplir. */
export function escenaActual(juego: Juego): Escena {
  const escena = CAPITULOS[juego.capitulo]!.escenas[juego.escena]!;
  const posibles = escena.respuestas.filter((r) => !aplicar(juego, r.hace).rechazada);
  // Si no alcanza para nada, la historia sigue: el niño nunca se queda sin salida.
  const salida: Respuesta = { id: "sin-recursos", texto: "juego.sinRecursos", icono: "next", hace: { tipo: "seguir" } };
  return { ...escena, respuestas: posibles.length ? posibles : [salida] };
}

function sonidos(antes: GameState, despues: GameState, hace: Hecho, mision: Mision): Efecto[] {
  const lista: Efecto[] = [];
  const propios: Partial<Record<Hecho["tipo"], Efecto>> = {
    aterrizar: "aceptada", modulo: "moduloInstalado", reparar: "moduloOperativo", dilema: "aceptada",
    telemetria: "telemetriaEnviada", "elegir-plan": "confirmar", "aplicar-plan": "confirmar", "corregir-iris": "aceptada",
  };
  lista.push(hace.tipo === "corregir-iris" && !hace.correcta ? "boton" : propios[hace.tipo] ?? "boton");
  if (antes === despues) return lista;
  const n = novedades(antes, despues, mision);
  if (n.termino === "exito") lista.push("telemetriaRecibida");
  if (n.tormentaLlego) lista.push("alerta");
  const bajos = (s: GameState) => Object.values(s.recursos).filter((v) => v <= NIVEL_BAJO).length;
  if (bajos(despues) > bajos(antes)) lista.push("recursoBajo");
  else if (n.malaSuerte.some((c) => c.descripcionKey !== "causa.tormenta")) lista.push("dano");
  else if (n.efectosLlegaron.length) lista.push("beneficio");
  return lista;
}

export function responder(juego: Juego, respuestaId: string): Paso {
  const nada: Paso = { juego, sonidos: ["rechazada"], rechazada: true };
  if (juego.fase !== "escena") return nada;
  const respuesta = escenaActual(juego).respuestas.find((r) => r.id === respuestaId);
  if (!respuesta) return nada;
  const { partida, plan, rechazada } = aplicar(juego, respuesta.hace);
  if (rechazada) return nada;
  const hace = respuesta.hace;
  const siguiente: Juego = { ...juego, partida, plan, ...(hace.tipo === "corregir-iris" && hace.correcta ? { corrigioIris: true } : {}) };
  // Una corrección fallida vuelve a la escena indicada, sin castigo; todo lo demás sigue con la escena siguiente.
  const vuelve = hace.tipo === "corregir-iris" && !hace.correcta
    ? CAPITULOS[juego.capitulo]!.escenas.findIndex((e) => e.id === hace.vuelve) : -1;
  const llego = partida.resultado !== "en_curso" ? { ...siguiente, fase: "resultado" as const } : entrar(siguiente, vuelve >= 0 ? vuelve : juego.escena + 1);
  return { juego: llego, sonidos: sonidos(juego.partida, llego.partida, respuesta.hace, misionDe(juego)), rechazada: false };
}

/** Desde el resultado: al capítulo siguiente si se logró; si no, se repite con otra semilla. */
export function continuar(juego: Juego, ajustes: SettingsState): Juego {
  if (juego.fase !== "resultado") return juego;
  const logrado = juego.partida.resultado === "exito";
  const capitulo = logrado ? juego.capitulo + 1 : juego.capitulo;
  if (capitulo >= CAPITULOS.length) return { ...juego, fase: "terminado" };
  const intento = logrado ? 0 : juego.intento + 1;
  return { version: 1, fase: "tarjeta", capitulo, escena: 0, plan: null, intento, partida: partidaNueva(capitulo, intento, ajustes) };
}

/** Lo que el adaptador necesita para pintar el HUD, la pausa y las tarjetas. */
export function vistaDe(juego: Juego): EstadoJuego {
  const { escenas, capitulo } = CAPITULOS[juego.capitulo]!;
  const escena = escenas[juego.escena] ?? escenas.at(-1)!;
  const mision = misionDe(juego);
  const sala: SalaId = escena.sala;
  return { capitulo, mision, partida: juego.partida, paso: juego.fase === "resultado" ? mision.pasos.at(-1)!.n : escena.paso, sala };
}

const CLAVE_RECURSO: Record<Resource, string> = { energia: "energia", soporte_vital: "aire", blindaje: "escudo" };

/** Lo que cuesta y da una respuesta, un medidor por parte («Baja la energía», «Sube el escudo»), sin números. [] si no cambia nada. */
export function partesDeCosto(juego: Juego, hace: Hecho, idioma: Idioma): string[] {
  const costo = costoDe(hace, misionDe(juego), juego.partida, juego.plan);
  if (!costo) return [];
  const orden: Resource[] = ["energia", "soporte_vital", "blindaje"];
  return orden
    .filter((r) => costo.sube.includes(r) || costo.baja.includes(r))
    .map((r) => traducir(idioma, `juego.costo.${costo.sube.includes(r) ? "sube" : "baja"}.${CLAVE_RECURSO[r]}`));
}

/** Texto de una respuesta con su costo: en pantalla «Texto — A · B» y en voz «Texto. A, B.». */
export function conCosto(texto: string, partes: string[]): { label: string; voiceLine: string } {
  return partes.length ? { label: `${texto} — ${partes.join(" · ")}`, voiceLine: `${texto}. ${partes.join(", ")}.` } : { label: texto, voiceLine: texto };
}

/** Añade el costo a cada respuesta del diálogo ya traducido (las de `escena`, mismas ids). */
export function dialogoConCosto(juego: Juego, escena: Escena, dialogo: CrewDialogueState, idioma: Idioma): CrewDialogueState {
  return {
    ...dialogo,
    replies: dialogo.replies.map((r) => {
      const hace = escena.respuestas.find((x) => x.id === r.id)?.hace;
      return hace ? { ...r, ...conCosto(r.label, partesDeCosto(juego, hace, idioma)) } : r;
    }),
  };
}
