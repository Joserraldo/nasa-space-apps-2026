/**
 * El flujo del juego: intro → tarjeta de capítulo → escenas → resultado → siguiente capítulo.
 * Funciones puras sobre un estado que se puede guardar. El motor hace todos los cálculos.
 * El tiempo avanza por turnos: cada acción que cuesta algo pasa un turno.
 */
import type { Efecto } from "../audio/efectos";
import type { CrewDialogueState } from "../ui/organisms/crew-dialogue";
import type { SettingsState } from "../ui/state/settings";
import type { EstadoJuego } from "./adaptador";
import { coloniaVacia, estadoIris, type Colonia } from "./colonia";
import { misionPara } from "./dificultad";
import { destinoPolar, misionDeSemilla } from "./variedad";
import { capituloEn, CAPITULOS, costoDe as costoDeHecho, esIndiceExtra, type Escena, type Hecho, type MisionHistoria, type Respuesta } from "./historia";
import { traducir, type Idioma } from "./i18n";
import {
  actuarCultivo, aplicarAccion, aterrizar, avanzarTick, avisoCultivo, costoDe, cultivoVacio,
  elegirDilema, elegirPlan, esMisionCultivo, modulosColocados, novedades, partidaDeCultivo, partidaDeMision, puedeAplicar, SEMILLA_DORADA,
  type GameState, type Mision, type Resource,
} from "./motor";
import { actuarFinal, costoRelativoFinal, esMisionFinal, finalVacio, partidaDeFinal, recuerdosDelFinal, tarjetaLunaDelFinal, type Viaje } from "./final-familias";
import { actuarPolvo, avisoPolvo, costoRelativoPolvo, esMisionPolvo, partidaDePolvo, polvoVacio } from "./polvo-c4";
import { actuarSilencio, avisoSilencio, costoRelativoSilencio, esMisionSilencio, partidaDeSilencio, silencioVacio } from "./silencio-c5";
import type { HechoSala } from "./hechos-sala";
import { antenaBloquea, aplicarExtra, fuenteDeEscenaOutpost, lineaPorSemilla } from "./extras-reglas";
import type { SalaId } from "./salas";
import type { Viaje as ViajeNave } from "../scenes/nave/viaje";
import { abrirCapitulo, reaccionDeDecision } from "./orquesta";
import { decisionDePlan, MEMORIA_TRIPULACION_INICIAL, recordarDecision, type MemoriaTripulacion, type Voz } from "./tripulacion";

export type Fase = "intro" | "tarjeta" | "escena" | "resultado" | "terminado";
export type Plan = "refugio" | "escudo";
export type Reservas = Pick<GameState["recursos"], "energia" | "soporte_vital">;

export interface Juego {
  version: 1;
  fase: Fase;
  /** Índice en CAPITULOS; a partir de CAPITULOS.length, una misión extra (CAPITULOS_EXTRA, extras.ts). */
  capitulo: number;
  /** Índice de la escena dentro del capítulo. */
  escena: number;
  plan: Plan | null;
  /** El niño corrigió a Iris en C1 (opcional: los guardados viejos no lo tienen). */
  corrigioIris?: boolean;
  /** Cada reintento cambia la semilla. */
  intento: number;
  /** Semilla de la partida: decide la tormenta de C1 y C2 (variedad.ts). Sin ella, la dorada. */
  semilla?: string;
  /** Lo que C1 dejó (plan elegido y aplicado), para los recuerdos del Final. Se fija al pasar de C1 a C2. */
  viaje?: Viaje;
  /** Reservas con que se llegó al Final (las de la salida de C5), para poder reiniciarlo igual. */
  reservas?: Reservas;
  partida: GameState;
  /** Memoria de la tripulación (tripulacion.ts): decisiones y líneas ya dichas. Los guardados viejos no la tienen (guardado.ts la rellena). */
  tripulacion: MemoriaTripulacion;
  /** Recuerdo con el que abrió el capítulo (C2 y C3); se borra al primer `responder`. */
  apertura?: Voz;
  colonia?: Colonia;
  confirmacion?: string;
  lecturaEscudo?: true;
  entregaEnMesa?: true;
  /** Lo que las salas avisaron antes de que la historia llegara ahí (hechos-sala.ts). Se borra al cambiar de capítulo. */
  hechos?: HechoSala[];
}

export interface Paso {
  juego: Juego;
  sonidos: Efecto[];
  /** El motor no permitió la acción: el juego no cambia. */
  rechazada: boolean;
  /** Un miembro de la tripulación comenta la decisión recién tomada (propone, nunca aplica). Ninguna clave se repite en la partida. */
  reaccion?: Voz;
}

/** Tope de turnos al esperar: ninguna misión dura tanto. */
const MAXIMO_ESPERA = 60;

export function misionDe(juego: Juego): MisionHistoria {
  return { ...capituloEn(juego.capitulo)!.mision, dificultad: juego.partida.dificultad };
}

export function partidaNueva(capitulo: number, intento: number, ajustes: SettingsState, semillaBase: string, reservas?: Reservas): GameState {
  const { mision, capitulo: numero } = capituloEn(capitulo)!;
  const semilla = `colonia-c${numero}-${intento}`;
  // El Final empieza con las reservas reales con que se salió de C5.
  if (esMisionFinal(mision) && esMisionCultivo(mision)) return partidaDeFinal(misionPara(mision, ajustes), semilla, reservas);
  return esMisionCultivo(mision) ? (esMisionSilencio(mision) ? partidaDeSilencio : esMisionPolvo(mision) ? partidaDePolvo : partidaDeCultivo)(misionPara(mision, ajustes), semilla)
    : irisAntesDeTormenta(partidaDeMision(misionPara(misionDeSemilla(mision, numero, semillaBase), ajustes), semilla), mision, numero);
}

/** Las misiones compartidas empiezan con avería; en la historia sucede durante la tormenta. */
export function irisAntesDeTormenta(partida: GameState, mision: Mision, capitulo: number): GameState {
  if (partida.tick >= mision.tickTormenta) return partida;
  return { ...partida, iaBase: capitulo === 1 ? "tutorial" : "pistas", equipos: { ...partida.equipos, ia_base: "ok" } };
}

/** `semilla` (opcional) cambia la tormenta de C1 y C2; sin ella es la dorada, como siempre. */
export function nuevoJuego(ajustes: SettingsState, semilla: string = SEMILLA_DORADA): Juego {
  return { version: 1, fase: "intro", capitulo: 0, escena: 0, plan: null, intento: 0, semilla, tripulacion: MEMORIA_TRIPULACION_INICIAL, partida: partidaNueva(0, 0, ajustes, semilla) };
}

export function decidirEnIntro(juego: Juego, plan: Plan): Juego {
  return { ...juego, plan, fase: "tarjeta", tripulacion: recordarDecision(juego.tripulacion, decisionDePlan(plan)) };
}

function esperar(partida: GameState, mision: Mision, hasta: (s: GameState) => boolean): GameState {
  let s = partida;
  for (let i = 0; i < MAXIMO_ESPERA && s.resultado === "en_curso" && !hasta(s); i++) s = avanzarTick(s, mision);
  return s;
}

/** Coloca el juego en la primera escena que corresponde desde `indice`. */
function entrar(juego: Juego, indice: number): Juego {
  const { escenas } = capituloEn(juego.capitulo)!;
  const mision = misionDe(juego);
  let i = indice;
  while (i < escenas.length && !corresponde(juego, escenas[i]!.si)) i++;
  const escena = escenas[i];
  let partida = juego.partida;
  if (!esMisionCultivo(mision)) {
    if (!escena) partida = esperar(partida, mision, () => false);
    else if (escena.antes === "tormenta") {
      partida = esperar(partida, mision, (s) => s.tick >= mision.tickTormenta);
      if (partida.tick >= mision.tickTormenta) {
        partida = { ...partida, iaBase: "danada", equipos: { ...partida.equipos, ia_base: "averiado" } };
      }
    } else if (escena.antes === "micrometeorito" && modulosColocados(partida).includes("panel_solar")) {
      // Extra Luna: la mala suerte del micrometeorito avería el panel, si ya está colocado (extras-reglas.ts).
      partida = { ...partida, equipos: { ...partida.equipos, panel_solar: "averiado" } };
    } else if (escena.antes === "antena" && modulosColocados(partida).includes("antena")) {
      // Extra Luna lado visible: la mala suerte avería la antena, si ya está colocada (AVERIA_ANTENA_LUNA_VISIBLE).
      partida = { ...partida, equipos: { ...partida.equipos, antena: "averiado" } };
    }
  }
  if (partida.resultado !== "en_curso") return { ...juego, partida, fase: "resultado", escena: Math.min(i, escenas.length - 1) };
  if (!escena) throw new Error("El capítulo terminó sin un resultado");
  return { ...juego, partida, fase: "escena", escena: i };
}

function corresponde(juego: Juego, si: Escena["si"]): boolean {
  const colonia = juego.colonia;
  switch (si) {
    case "sin-plan": return !juego.plan;
    case "sin-corregir": return juego.corrigioIris !== true;
    case "con-reciclador": return colonia?.modulos.includes("reciclador_agua") ?? false;
    case "sin-reciclador": return !colonia?.modulos.includes("reciclador_agua");
    case "sin-invernadero": return !colonia?.modulos.includes("invernadero");
    case "reactivar-invernadero": return Boolean(colonia?.modulos.includes("invernadero") && colonia.tormenta === "refugio_y_apagar_invernadero");
    case "iris-reparada": return colonia?.decisionIris === "reparar";
    case "iris-estable": return colonia?.decisionIris !== "reparar";
    case "un-estante": return juego.colonia?.polvo?.estantes === "uno";
    case "ambos-estantes": return juego.colonia?.polvo?.estantes === "ambos";
    case "con-antena": return colonia?.modulos.includes("antena") ?? false;
    case "sin-antena": return !colonia?.modulos.includes("antena");
    case "destino-louth": return destinoPolar(juego.semilla ?? SEMILLA_DORADA) === "crater-louth";
    case "destino-escorial": return destinoPolar(juego.semilla ?? SEMILLA_DORADA) === "crater-escorial";
    case "destino-chasma": return destinoPolar(juego.semilla ?? SEMILLA_DORADA) === "canon-chasma-boreale";
    case "aplazo-energia": return colonia?.final?.aplazo === "energia";
    case "aplazo-reservas": return colonia?.final?.aplazo === "soporte_vital";
    case "con-luna": return tarjetaLunaDelFinal(juego.semilla ?? SEMILLA_DORADA) !== null;
    case "con-panel": return modulosColocados(juego.partida).includes("panel_solar");
    case "sin-panel": return !modulosColocados(juego.partida).includes("panel_solar");
    case "con-antena-luna": return modulosColocados(juego.partida).includes("antena");
    default: return true;
  }
}

/** The first chapter is played free in the ship (viaje.ts): the saved game only says that it is going on. */
export function enViaje(juego: Juego): Juego {
  return juego.capitulo === 0 && juego.fase !== "escena" ? empezarCapitulo({ ...juego, plan: "refugio" }) : juego;
}
/** The trip ends when she tells the Earth about it, and it is always a trip well done: what she decided changes how it was, not whether it goes on. */
export function cerrarViaje(juego: Juego, viaje: Pick<ViajeNave, "bolsas">, ajustes: SettingsState): Juego {
  const partida = { ...juego.partida, resultado: "exito" as const };
  const refugio = viaje.bolsas.some(Boolean);
  // What the last chapter will remember: only the shelter she really built.
  const hecho = refugio ? "refugio" as const : null;
  // The crew talks about it when the next chapter opens.
  const tripulacion = refugio ? recordarDecision(juego.tripulacion, decisionDePlan("refugio")) : juego.tripulacion;
  return continuar({ ...juego, capitulo: 0, fase: "resultado", plan: refugio ? "refugio" : "escudo", viaje: { plan: hecho, aplicado: hecho }, tripulacion, partida }, ajustes);
}
/** The same chapter from its beginning, with what came from the ones before. */
export function reiniciar(juego: Juego, ajustes: SettingsState): Juego {
  // Same storm as before: it belongs to the whole game, not to one try.
  const base = nuevoJuego(ajustes, juego.semilla);
  if (juego.capitulo === 0) return base;
  // An extra mission does not come after another chapter: it begins again by itself.
  if (esIndiceExtra(juego.capitulo)) {
    const partida = { ...juego.partida, resultado: "fallo" as const };
    return { ...continuar({ ...juego, fase: "resultado", partida }, ajustes), intento: 0, partida: partidaNueva(juego.capitulo, 0, ajustes, juego.semilla ?? SEMILLA_DORADA) };
  }
  const partida = { ...base.partida, resultado: "exito" as const, recursos: { ...base.partida.recursos, ...juego.reservas } };
  // The second chapter is the one that founds the colony, so it starts without one, and the crew cannot remember what was built in it.
  const refugio = juego.viaje?.aplicado === "refugio" ? [decisionDePlan("refugio")] : [];
  const tripulacion = juego.capitulo === 1 ? { ...juego.tripulacion, decisiones: refugio } : juego.tripulacion;
  return continuar({ ...base, capitulo: juego.capitulo - 1, fase: "resultado", partida, tripulacion, ...(juego.viaje && { viaje: juego.viaje }), ...(juego.capitulo > 1 && juego.colonia && { colonia: juego.colonia }) }, ajustes);
}

/** El medidor que esta respuesta dejaría en cero, para avisar antes (C3: cultivo; C4: polvo; C5: silencio). */
export function avisoDeHecho(partida: GameState, hace: Hecho, silencio?: Colonia["silencio"]): Resource | undefined {
  return hace.tipo === "cultivo" ? avisoCultivo(partida, hace.accion) : hace.tipo === "polvo" ? avisoPolvo(partida, hace.accion)
    : hace.tipo === "silencio" ? avisoSilencio(partida, silencio ?? silencioVacio(), hace.accion) : undefined;
}

/** Entra al capítulo. En C2 y C3 un comentarista recuerda una decisión anterior (`apertura`, ya anotada en la memoria). */
export function empezarCapitulo(juego: Juego): Juego {
  const { memoria, apertura } = abrirCapitulo({ tripulacion: juego.tripulacion, ...(juego.semilla !== undefined && { semilla: juego.semilla }), capitulo: juego.capitulo, intento: juego.intento });
  return entrar({ ...juego, tripulacion: memoria, ...(apertura && { apertura }) }, 0);
}

/** Aplica lo que dice una respuesta. Devuelve la misma partida si el motor no lo permite. */
function aplicar(juego: Juego, hace: Hecho): { partida: GameState; plan: Plan | null; rechazada: boolean; colonia?: Colonia } {
  const mision = misionDe(juego);
  const antes = juego.partida;
  const hecho = (partida: GameState, rechazada = partida === antes) => ({ partida, plan: juego.plan, rechazada });
  if (hace.tipo === "seguir") return hecho(antes, false);
  if (esMisionCultivo(mision)) {
    const colonia = juego.colonia;
    if (hace.tipo === "polvo") {
      const resultado = colonia?.polvo && actuarPolvo(antes, colonia.polvo, hace.accion);
      return resultado ? { ...hecho(resultado.partida, false), colonia: { ...colonia, polvo: resultado.polvo } } : hecho(antes);
    }
    if (hace.tipo === "silencio") {
      const resultado = colonia?.silencio && actuarSilencio(antes, colonia.silencio, hace.accion);
      return resultado ? { ...hecho(resultado.partida, false), colonia: { ...colonia, silencio: resultado.silencio } } : hecho(antes);
    }
    if (hace.tipo === "final") {
      const resultado = colonia?.final && actuarFinal(antes, colonia.final, hace.accion);
      return resultado ? { ...hecho(resultado.partida, false), colonia: { ...colonia, final: resultado.final } } : hecho(antes);
    }
    if (hace.tipo !== "cultivo" || !colonia?.cultivo) return hecho(antes);
    const resultado = actuarCultivo(antes, colonia.cultivo, hace.accion);
    if (!resultado) return hecho(antes);
    const ampliaciones = [...(colonia.ampliaciones ?? [])];
    if (resultado.partida.resultado !== "fallo") {
      if (hace.accion === "conectar") ampliaciones.push("reciclador_agua");
      if (hace.accion === "sembrar" && !colonia.modulos.includes("invernadero")) ampliaciones.push("invernadero");
    }
    // El motor de cultivo no guarda la luz elegida: se anota aquí para el recuerdo de C3 en el Final.
    const luz = resultado.partida.resultado !== "fallo" && (hace.accion === "intensa" || hace.accion === "suave") ? hace.accion : colonia.luz;
    return { ...hecho(resultado.partida, false), colonia: { ...colonia, cultivo: resultado.cultivo, ampliaciones, ...(luz && { luz }) } };
  }
  const turno = (s: GameState) => (s === antes ? s : avanzarTick(s, mision));
  // Extra Luna lado visible: con la antena averiada no se puede llamar a la Tierra (extras-reglas.ts).
  if ((hace.tipo === "telemetria" || (hace.tipo === "dilema" && hace.opcion === "preguntar_tierra")) && antenaBloquea(antes, mision)) return hecho(antes);
  switch (hace.tipo) {
    case "cultivo":
    case "polvo":
    case "silencio":
    case "final": return hecho(antes);
    case "extra": return hecho(turno(aplicarExtra(antes, hace.accion, mision)));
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
    case "esperar-final": return hecho(avanzarTick(antes, mision), false);
    // No cuesta nada ni avanza el tiempo: la lógica de a dónde sigue está en responder().
    case "corregir-iris": return hecho(antes, false);
  }
}

const ENVIO = "causa.enviar_telemetria";
const otroTurno: Respuesta = { id: "otro-turno", texto: "juego.envio.otroTurno", icono: "next", hace: { tipo: "esperar-final" } };

function escenaEnvio(juego: Juego, escena: Escena, mision: Mision): Escena {
  const enviado = juego.partida.causas.some(causa => causa.accion?.tipo === "enviar_telemetria");
  if (escena.id.endsWith("-espera") && enviado) return escena;
  const base = capituloEn(juego.capitulo)!.escenas.find(e => e.id.endsWith("-telemetria"))!;
  if (antenaBloquea(juego.partida, mision)) {
    // La antena averiada bloquea el informe: se arregla (y se vuelve a esta escena) o se espera un turno.
    const arreglo: Respuesta = { id: "reparar-antena", texto: "extra.visible.antena.reparar", icono: "wrench", hace: { tipo: "reparar", equipo: "antena" }, irA: base.id };
    const sePuede = puedeAplicar(juego.partida, { tipo: "reparar", equipo: "antena" }, mision).ok;
    return { ...base, sala: escena.sala, linea: "extra.visible.antena.bloqueo", respuestas: [sePuede ? arreglo : otroTurno] };
  }
  const permiso = puedeAplicar(juego.partida, { tipo: "enviar_telemetria" }, mision);
  if (!permiso.ok && permiso.motivo === "recursos_insuficientes") {
    const linea = permiso.recurso === "soporte_vital" ? "juego.envio.aire" : "juego.envio.energia";
    return { ...base, sala: escena.sala, linea, respuestas: [otroTurno] };
  }
  const candidata = aplicar(juego, { tipo: "telemetria" }).partida;
  const pendiente = candidata.efectosPendientes.find(e => e.descripcionKey === ENVIO);
  const tarde = pendiente && pendiente.aplicaEnTick > mision.fin.tickLimite;
  const aviso = mision.fin.tickLimite - juego.partida.tick <= 4 ? "juego.envio.urgente" : base.linea;
  const linea = tarde || !pendiente ? "juego.envio.tarde" : aviso;
  return { ...base, sala: escena.sala, linea, respuestas: pendiente && !tarde ? base.respuestas : [otroTurno] };
}

function conComparacion(respuesta: Respuesta, mision: Mision, partida: GameState): Respuesta {
  const { hace } = respuesta;
  if (hace.tipo === "aterrizar") {
    const sitio = mision.sitiosCandidatos.find(s => s.id === hace.sitio);
    return sitio ? { ...respuesta, efectos: [sitio.aterrizaje] } : respuesta;
  }
  if (hace.tipo === "modulo") return { ...respuesta, efectos: [costoDe({ tipo: "colocar_modulo", modulo: hace.modulo }, mision)] };
  const opciones = hace.tipo === "dilema" ? mision.dilemaPaso6.opciones
    : hace.tipo === "elegir-plan" ? mision.decisionInicial?.opciones : undefined;
  if (!("opcion" in hace)) return respuesta;
  const opcion = opciones?.find(o => o.id === hace.opcion);
  if (!opcion) return respuesta;
  const aplicaExtra = !opcion.extraSiTiene || modulosColocados(partida).includes(opcion.extraSiTiene);
  const extra = aplicaExtra ? opcion.extra : undefined;
  return { ...respuesta, efectos: [costoDe(opcion.accion, mision), ...(extra ? [extra] : [])] };
}

/** La escena en pantalla, solo con las respuestas que hoy se pueden cumplir. */
export function escenaActual(juego: Juego): Escena {
  const base = capituloEn(juego.capitulo)!.escenas[juego.escena]!;
  const sala = salaActual(juego, base);
  const mision = misionDe(juego);
  // Final: la línea de cada recuerdo sale de lo que de verdad está guardado (final-familias.ts).
  const recuerdo = esMisionFinal(mision) ? /^final-recuerdo-(\d)$/.exec(base.id)?.[1] : undefined;
  // Extras: el satélite resalta un sitio distinto según la semilla (extras-reglas.ts, lineaPorSemilla).
  const lineaSemilla = esIndiceExtra(juego.capitulo) ? lineaPorSemilla(base.id, juego.semilla ?? SEMILLA_DORADA) : undefined;
  // «Puesto sorpresa»: la fuente de las escenas de la tormenta es la de la tormenta de esta partida (extras-reglas.ts).
  const fuenteTormenta = esIndiceExtra(juego.capitulo) ? fuenteDeEscenaOutpost(base.id, juego.partida.tormenta?.id) : undefined;
  const escena = { ...base, sala, ...(recuerdo && { linea: recuerdosDelFinal(juego)[Number(recuerdo) - 1]!.lineaKey }), ...(lineaSemilla && { linea: lineaSemilla }), ...fuenteTormenta };
  // La espera de la Tierra de C2 (c2-viaje, c2-tarea, c2-respuesta) es historia propia: solo el envío y su espera final se recalculan.
  if (!esMisionCultivo(mision) && escena.paso === 7 && /-(telemetria|espera)$/.test(escena.id)) return escenaEnvio(juego, escena, mision);
  const pendiente = escena.respuestas.find(r => r.id === juego.confirmacion)?.hace;
  const recurso = pendiente ? avisoDeHecho(juego.partida, pendiente, juego.colonia?.silencio) : undefined;
  if (pendiente && recurso) {
    return {
      ...escena, hablante: "tess", linea: `${pendiente.tipo === "silencio" ? "c5" : pendiente.tipo === "polvo" ? "c4" : "c3"}.aviso.${recurso}`,
      respuestas: [
        { id: "volver", texto: "c3.accion.volver", icono: "back", hace: { tipo: "seguir" } },
        { id: "confirmar", texto: "c3.accion.confirmar", icono: "next", hace: pendiente },
      ],
    };
  }
  const posibles = escena.respuestas.filter((r) => !aplicar(juego, r.hace).rechazada)
    .map(r => esMisionCultivo(mision) ? r : conComparacion(r, mision, juego.partida));
  // Si no alcanza para nada, la historia sigue: el niño nunca se queda sin salida.
  const salida: Respuesta = { id: "sin-recursos", texto: "juego.sinRecursos", icono: "next", hace: { tipo: "seguir" } };
  const respuestas = posibles.length ? posibles : [salida];
  if (escena.id !== "c2-dilema") return { ...escena, respuestas };
  const hayInvernadero = modulosColocados(juego.partida).includes("invernadero");
  return { ...escena, respuestas: respuestas.map(r => r.id !== "refugio_y_apagar_invernadero" ? r : {
    ...r, texto: hayInvernadero ? "c2.refugio.apagar" : "c2.refugio.central",
  }) };
}

function salaActual(juego: Juego, escena: Escena): SalaId {
  return escena.id.startsWith("c2-") && escena.paso === 7 && juego.colonia?.tormenta === "refugio_y_apagar_invernadero"
    ? "colonia-refugio"
    : escena.sala;
}

function sonidoAlAvanzar(antes: Juego, despues: Juego, sinRecursos: boolean): Efecto {
  const mision = misionDe(antes);
  if (!esMisionCultivo(mision) && novedades(antes.partida, despues.partida, mision).tormentaLlego) return "alerta";
  const nuevoObjetivo = despues.fase === "escena" && vistaDe(despues).paso > vistaDe(antes).paso;
  if (despues.partida.resultado === "exito" || (nuevoObjetivo && !sinRecursos)) return "confirmar";
  return "clic";
}

/** Tras enviar el informe: la escena «-espera» si el capítulo la tiene; si no (C2), la siguiente. */
function despuesDelEnvio(escenas: readonly Escena[], actual: number): number {
  const espera = escenas.findIndex(e => e.id.endsWith("-espera"));
  return espera >= 0 ? espera : actual + 1;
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
  const escenas = capituloEn(juego.capitulo)!.escenas;
  const respuesta = juego.confirmacion
    ? escenas[juego.escena]!.respuestas.find(r => r.id === juego.confirmacion)
    : escena.respuestas.find(r => r.id === respuestaId);
  if (!respuesta) return nada;
  if (!juego.confirmacion && avisoDeHecho(juego.partida, respuesta.hace, juego.colonia?.silencio)) {
    return { juego: { ...juego, confirmacion: respuesta.id }, sonidos: ["alerta"], rechazada: false };
  }
  const { partida, plan, rechazada, colonia: cultivada } = aplicar(juego, respuesta.hace);
  if (rechazada) return nada;
  const { confirmacion, lecturaEscudo, apertura, ...sinAviso } = juego;
  const verificar = respuestaId === "revisar" && escena.id.endsWith("-iris");
  const hace = respuesta.hace;
  const corrige = hace.tipo === "corregir-iris";
  const { memoria, reaccion } = reaccionDeDecision(juego, hace, misionDe(juego));
  const siguiente: Juego = {
    ...sinAviso, partida, plan, tripulacion: memoria, ...(cultivada && { colonia: cultivada }), ...(verificar && { lecturaEscudo: true }),
    ...(corrige && hace.correcta ? { corrigioIris: true } : {}),
  };
  if (capituloEn(juego.capitulo)!.capitulo === 2) {
    const colonia = { ...(juego.colonia ?? coloniaVacia()), irisC2: estadoIris(partida) };
    if (hace.tipo === "aterrizar") colonia.sitio = hace.sitio;
    if (hace.tipo === "modulo") colonia.modulos = [...colonia.modulos, hace.modulo];
    if (hace.tipo === "dilema") colonia.tormenta = hace.opcion as Colonia["tormenta"];
    if (respuestaId === "revisar" && escena.id === "c2-iris") colonia.decisionIris = "revisar";
    if (hace.tipo === "reparar" && hace.equipo === "ia_base") colonia.decisionIris = "reparar";
    siguiente.colonia = colonia;
  }
  // Una corrección fallida vuelve a la escena indicada, sin castigo; todo lo demás sigue con la escena siguiente.
  const vuelve = corrige && !hace.correcta ? escenas.findIndex(e => e.id === hace.vuelve) : -1;
  const destino = vuelve >= 0 ? vuelve
    : hace.tipo === "esperar-final" ? juego.escena
      : hace.tipo === "telemetria" ? despuesDelEnvio(escenas, juego.escena)
        : respuesta.irA ? escenas.findIndex(e => e.id === respuesta.irA) : juego.escena + 1;
  const llego = partida.resultado !== "en_curso" ? { ...siguiente, fase: "resultado" as const } : entrar(siguiente, destino);
  if (capituloEn(juego.capitulo)!.capitulo === 2 && llego.colonia) {
    llego.colonia.irisC2 = estadoIris(llego.partida);
  }
  const sonido: Efecto = corrige ? (hace.correcta ? "confirmar" : "clic") : sonidoAlAvanzar(juego, llego, respuesta.id === "sin-recursos");
  return { juego: llego, sonidos: [sonido], rechazada: false, ...(reaccion && { reaccion }) };
}

/** Desde el resultado: al capítulo siguiente si se logró; si no, se repite con otra semilla. */
/** The child chose the place outside, with her own hands: the three opening scenes of chapter 2 are answered at once, by the same rules. */
export function plantarColonia(juego: Juego, sitio: string): Juego {
  for (let i = 0; i < 6 && juego.fase === "escena"; i++) {
    const e = escenaActual(juego), suya = e.respuestas.find(r => r.hace.tipo === "aterrizar" && r.hace.sitio === sitio);
    if (e.id !== "c2-satelite" && e.id !== "c2-ruta" && e.id !== "c2-sitio") break;
    const elegida = juego.confirmacion ? e.respuestas.find(r => r.id !== "volver") : suya ?? (e.id === "c2-sitio" ? undefined : e.respuestas[0]);
    if (!elegida) break;
    juego = responder(juego, elegida.id).juego;
  }
  return juego;
}

export function continuar(juego: Juego, ajustes: SettingsState): Juego {
  if (juego.fase !== "resultado") return juego;
  const logrado = juego.partida.resultado === "exito";
  const capitulo = logrado ? juego.capitulo + 1 : juego.capitulo;
  // Tras el Final, y tras cualquier misión extra, el flujo termina (las extras no encadenan con otras).
  if (logrado && (esIndiceExtra(juego.capitulo) || capitulo >= CAPITULOS.length)) return { ...juego, fase: "terminado" };
  const intento = logrado ? 0 : juego.intento + 1;
  const siguiente = capituloEn(capitulo)!;
  // C4 hereda la bandeja de C3 (cultivo) y empieza con sus decisiones en blanco, también al reintentar.
  // Lo que C1 dejó se fija al ganar C1 (el plan aplicado consta en las causas) y se arrastra hasta el Final.
  const viaje: Viaje | undefined = logrado && juego.capitulo === 0 && !juego.viaje
    ? { plan: juego.plan, aplicado: juego.partida.causas.some(c => c.accion?.tipo === "refugiarse") ? "refugio"
      : juego.partida.causas.some(c => c.accion?.tipo === "subir_escudo") ? "escudo" : null }
    : juego.viaje;
  const colonia = esMisionFinal(siguiente.mision) ? { ...(juego.colonia ?? coloniaVacia()), cultivo: juego.colonia?.cultivo ?? cultivoVacio(), final: finalVacio() }
    : esMisionSilencio(siguiente.mision) ? { ...(juego.colonia ?? coloniaVacia()), cultivo: juego.colonia?.cultivo ?? cultivoVacio(), silencio: silencioVacio() }
    : esMisionPolvo(siguiente.mision) ? { ...(juego.colonia ?? coloniaVacia()), cultivo: juego.colonia?.cultivo ?? cultivoVacio(), polvo: polvoVacio() }
    : esMisionCultivo(siguiente.mision) ? { ...(juego.colonia ?? coloniaVacia()), cultivo: cultivoVacio(), ampliaciones: [] }
    : !logrado && siguiente.capitulo === 2 ? undefined : juego.colonia;
  const { energia, soporte_vital } = juego.partida.recursos;
  const reservas: Reservas | undefined = !esMisionFinal(siguiente.mision) ? undefined : logrado ? { energia, soporte_vital } : juego.reservas;
  return { version: 1, fase: "tarjeta", capitulo, escena: 0, plan: null, intento, semilla: juego.semilla ?? SEMILLA_DORADA, tripulacion: juego.tripulacion, partida: partidaNueva(capitulo, intento, ajustes, juego.semilla ?? SEMILLA_DORADA, reservas), ...(reservas && { reservas }), ...(viaje && { viaje }), ...(colonia && { colonia }) };
}

/** Lo que el adaptador necesita para pintar el HUD, la pausa y las tarjetas. */
export function vistaDe(juego: Juego): EstadoJuego {
  const { escenas, capitulo } = capituloEn(juego.capitulo)!;
  const escena = escenas[juego.escena] ?? escenas.at(-1)!;
  const mision = misionDe(juego);
  const sala = salaActual(juego, escena);
  return { capitulo, mision, partida: juego.partida, paso: juego.fase === "resultado" ? mision.pasos.at(-1)!.n : escena.paso, sala,
    ...(juego.lecturaEscudo === true && { lecturaEscudo: true }) };
}

const CLAVE_RECURSO: Record<Resource, string> = { energia: "energia", soporte_vital: "aire", blindaje: "escudo" };

/** Lo que cuesta y da una respuesta, un medidor por parte («Baja la energía», «Sube el escudo»), sin números. [] si no cambia nada. */
export function partesDeCosto(juego: Juego, hace: Hecho, idioma: Idioma): string[] {
  const mision = misionDe(juego);
  if (hace.tipo === "polvo" || hace.tipo === "silencio" || hace.tipo === "final") {
    const relativo = hace.tipo === "polvo" ? costoRelativoPolvo(hace.accion) : hace.tipo === "final" ? costoRelativoFinal(hace.accion) : costoRelativoSilencio(hace.accion);
    const cap = hace.tipo === "polvo" ? "c4" : hace.tipo === "final" ? "final" : "c5";
    const clave = (r: Resource) => (r === "energia" ? "energia" : "reservas");
    return relativo ? (["energia", "soporte_vital"] as const).filter(r => relativo.sube.includes(r) || relativo.baja.includes(r))
      .map(r => traducir(idioma, `${cap}.costo.${relativo.sube.includes(r) ? "sube" : "baja"}.${clave(r)}`)) : [];
  }
  if (esMisionCultivo(mision)) return [];
  const costo = costoDeHecho(hace, mision, juego.partida, juego.plan);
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

/** Añade el costo a cada respuesta del diálogo ya traducido (las de `escena`, mismas ids). Las que ya traen la comparación de la UI v2 (`comparison`) se dejan como están. */
export function dialogoConCosto(juego: Juego, escena: Escena, dialogo: CrewDialogueState, idioma: Idioma): CrewDialogueState {
  return {
    ...dialogo,
    replies: dialogo.replies.map((r) => {
      if (r.comparison?.length) return r;
      const hace = escena.respuestas.find((x) => x.id === r.id)?.hace;
      return hace ? { ...r, ...conCosto(r.label, partesDeCosto(juego, hace, idioma)) } : r;
    }),
  };
}
