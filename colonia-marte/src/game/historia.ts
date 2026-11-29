/** Guion de los capítulos (data/story/cN.json): tipos, validación estricta y carga. */
import c1 from "../../data/story/c1.json";
import c2 from "../../data/story/c2.json";
import c3 from "../../data/story/c3.json";
import c4 from "../../data/story/c4.json";
import c5 from "../../data/story/c5.json";
import final from "../../data/story/final.json";
import extraLunaSur from "../../data/story/extra-luna-sur.json";
import extraLunaVisible from "../../data/story/extra-luna-visible.json";
import extraOutpost from "../../data/story/extra-outpost.json";
import type { LineaGuion, RespuestaGuion } from "./adaptador";
import { HABLANTES } from "./hablantes";
import {
  costoDe as costoDeAccion, esAccionCultivo, esMisionCultivo, modulosColocados, MISION_CULTIVO, MISION_JEZERO, MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA, MISION_VIAJE_MARTE,
  type AccionCultivo, type Equipment, type GameState, type Mision, type MisionCultivo, type Resource,
} from "./motor";
import { esAccionPolvo, esMisionPolvo, MISION_POLVO, type AccionPolvo } from "./polvo-c4";
import { esAccionFinal, esMisionFinal, MISION_FINAL, type AccionFinal } from "./final-familias";
import { costoDeExtra, esAccionExtra, type AccionExtra } from "./extras-reglas";
import { esAccionSilencio, esMisionSilencio, MISION_SILENCIO, type AccionSilencio } from "./silencio-c5";
import { SALAS, type SalaId } from "./salas";

/** Qué hace el juego cuando el niño toca una respuesta. */
export type Hecho =
  | { tipo: "seguir" }
  | { tipo: "elegir-plan"; opcion: string }
  | { tipo: "aplicar-plan" }
  | { tipo: "aterrizar"; sitio: string }
  | { tipo: "modulo"; modulo: Equipment }
  | { tipo: "reparar"; equipo: Equipment }
  | { tipo: "dilema"; opcion: string }
  | { tipo: "telemetria" }
  | { tipo: "esperar-final" }
  /** Iris se equivocó y el niño la corrige. Si falla, vuelve a la escena `vuelve` sin costo ni castigo. */
  | { tipo: "corregir-iris"; correcta: boolean; vuelve?: string }
  | { tipo: "cultivo"; accion: AccionCultivo }
  /** C4: una acción de la tormenta de polvo (polvo-c4.ts). */
  | { tipo: "polvo"; accion: AccionPolvo }
  /** C5: una acción del silencio con la Tierra (silencio-c5.ts). */
  | { tipo: "silencio"; accion: AccionSilencio }
  /** Final: una acción de «Llegan las familias» (final-familias.ts). */
  | { tipo: "final"; accion: AccionFinal }
  /** Misión extra: una acción propia del juego que el motor no modela (extras.ts). */
  | { tipo: "extra"; accion: AccionExtra };

export interface Respuesta extends RespuestaGuion { hace: Hecho; irA?: string }

export interface Escena extends LineaGuion {
  id: string;
  /** Paso de la misión en el que ocurre. */
  paso: number;
  sala: SalaId;
  respuestas: Respuesta[];
  /** El tiempo avanza hasta la tormenta antes de mostrarla. */
  antes?: "tormenta" | "micrometeorito" | "antena";
  /** «sin-corregir»: solo si aún no corrigió a Iris en C1; el resto lo explica el flujo. */
  si?: "sin-plan" | "sin-corregir" | "con-reciclador" | "sin-reciclador" | "sin-invernadero" | "reactivar-invernadero" | "iris-reparada" | "iris-estable"
    /** C4: qué decidió en el paso 2 (cuántos estantes de cultivo dejó encendidos). */
    | "un-estante" | "ambos-estantes"
    /** C5: la antena de C2 (módulo instalado o no) y el destino polar que sale de la semilla. */
    | "con-antena" | "sin-antena" | "destino-louth" | "destino-escorial" | "destino-chasma"
    /** Final: la prueba de luces aplazada (por qué medidor) y la tarjeta de la Luna (solo si CRaTER tiene datos de la tormenta). */
    | "aplazo-energia" | "aplazo-reservas" | "con-luna"
    /** Extra Luna: si el panel solar ya está colocado cuando cae el micrometeorito. */
    | "con-panel" | "sin-panel"
    /** Extra Luna lado visible: si la antena ya está colocada cuando se avería. */
    | "con-antena-luna";
  /** Fuente del dato real que menciona la línea; se muestra como «dato real, no en vivo». */
  fuente?: string;
  urlFuente?: string;
}

export type MisionHistoria = Mision | MisionCultivo;
export interface Capitulo { capitulo: number; mision: MisionHistoria; escenas: Escena[] }

const MISIONES: Record<string, MisionHistoria> = {
  [MISION_VIAJE_MARTE.id]: MISION_VIAJE_MARTE, [MISION_JEZERO.id]: MISION_JEZERO, [MISION_CULTIVO.id]: MISION_CULTIVO, "jezero-polvo": MISION_POLVO, "jezero-silencio": MISION_SILENCIO, "jezero-final": MISION_FINAL,
  [MISION_LUNA_POLO_SUR.id]: MISION_LUNA_POLO_SUR,
  [MISION_LUNA_VISIBLE.id]: MISION_LUNA_VISIBLE, [MISION_OUTPOST_SORPRESA.id]: MISION_OUTPOST_SORPRESA,
};

function falla(donde: string, motivo: string): never {
  throw new Error(`guion ${donde}: ${motivo}`);
}

function comprobarHecho(hace: Hecho, mision: MisionHistoria, donde: string, idsDelCapitulo: ReadonlySet<string>): void {
  if (esMisionCultivo(mision)) {
    if (esMisionFinal(mision)) {
      if (hace.tipo !== "seguir" && !(hace.tipo === "final" && esAccionFinal(hace.accion))) falla(donde, "acción de final desconocida");
      return;
    }
    if (esMisionSilencio(mision)) {
      if (hace.tipo !== "seguir" && !(hace.tipo === "silencio" && esAccionSilencio(hace.accion))) falla(donde, "acción de silencio desconocida");
      return;
    }
    if (esMisionPolvo(mision)) {
      if (hace.tipo !== "seguir" && !(hace.tipo === "polvo" && esAccionPolvo(hace.accion))) falla(donde, "acción de polvo desconocida");
      return;
    }
    if (hace.tipo !== "seguir" && !(hace.tipo === "cultivo" && esAccionCultivo(hace.accion))) falla(donde, "acción de cultivo desconocida");
    return;
  }
  switch (hace.tipo) {
    case "elegir-plan":
      if (!mision.decisionInicial?.opciones.some((o) => o.id === hace.opcion)) falla(donde, `plan desconocido ${hace.opcion}`);
      return;
    case "dilema":
      if (!mision.dilemaPaso6.opciones.some((o) => o.id === hace.opcion)) falla(donde, `opción desconocida ${hace.opcion}`);
      return;
    case "aterrizar":
      if (!mision.sitiosCandidatos.some((s) => s.id === hace.sitio)) falla(donde, `sitio desconocido ${hace.sitio}`);
      return;
    case "modulo":
      if (!mision.modulosDisponibles.includes(hace.modulo)) falla(donde, `módulo no disponible ${hace.modulo}`);
      return;
    case "corregir-iris":
      if (!hace.correcta && !hace.vuelve) falla(donde, "una corrección fallida necesita una escena a la que volver");
      if (hace.vuelve && !idsDelCapitulo.has(hace.vuelve)) falla(donde, `escena desconocida ${hace.vuelve}`);
      return;
    case "extra":
      if (!esAccionExtra(hace.accion)) falla(donde, `acción extra desconocida ${hace.accion}`);
      return;
    case "reparar":
    case "seguir":
    case "aplicar-plan":
    case "telemetria":
    case "esperar-final":
      return;
    default:
      falla(donde, `acción desconocida ${JSON.stringify(hace)}`);
  }
}

export function validarCapitulo(entrada: { capitulo: number; mision: string; escenas: unknown[] }): Capitulo {
  const mision = MISIONES[entrada.mision] ?? falla(`c${entrada.capitulo}`, `misión desconocida ${entrada.mision}`);
  const escenas = entrada.escenas as Escena[];
  const ids = new Set<string>();
  const todos = new Set(escenas.map((e) => e.id));
  for (const e of escenas) {
    if (ids.has(e.id)) falla(e.id, "escena repetida");
    ids.add(e.id);
    if (!HABLANTES.includes(e.hablante)) falla(e.id, `hablante desconocido ${e.hablante}`);
    if (!(e.sala in SALAS)) falla(e.id, `sala desconocida ${e.sala}`);
    if (!mision.pasos.some((p) => p.n === e.paso)) falla(e.id, `paso desconocido ${e.paso}`);
    if (e.respuestas.length < 1 || e.respuestas.length > 3) falla(e.id, "de 1 a 3 respuestas");
    for (const r of e.respuestas) {
      comprobarHecho(r.hace, mision, e.id, todos);
      if (r.irA && !todos.has(r.irA)) falla(e.id, `destino desconocido ${r.irA}`);
    }
  }
  return { capitulo: entrada.capitulo, mision, escenas };
}

export const CAPITULOS: readonly Capitulo[] = [validarCapitulo(c1), validarCapitulo(c2), validarCapitulo(c3), validarCapitulo(c4), validarCapitulo(c5), validarCapitulo(final)];

/**
 * Misiones extra (se desbloquean al ganar el Final). NO son capítulos: no están en CAPITULOS, así que el flujo
 * normal termina en el Final. Su índice en `Juego.capitulo` sigue al de los capítulos (CAPITULOS.length + posición)
 * y su número es 7, 8, 9... para que los textos de la tarjeta (`juego.capitulo.cN`) no choquen con los de C1 a C6.
 */
export const CAPITULOS_EXTRA: readonly Capitulo[] = [validarCapitulo(extraLunaSur), validarCapitulo(extraLunaVisible), validarCapitulo(extraOutpost)];

/** El capítulo o la misión extra que corresponde a un índice de `Juego.capitulo` (undefined si no existe). */
export function capituloEn(indice: number): Capitulo | undefined {
  return CAPITULOS[indice] ?? CAPITULOS_EXTRA[indice - CAPITULOS.length];
}

/** ¿Este índice es una misión extra? */
export const esIndiceExtra = (indice: number): boolean => indice >= CAPITULOS.length;

/** Los medidores, en el orden en que se nombran. */
const RECURSOS: readonly Resource[] = ["energia", "soporte_vital", "blindaje"];
type Deltas = Partial<Record<Resource, number>>;

function sumar(...partes: Deltas[]): Deltas {
  const total: Deltas = {};
  for (const p of partes) for (const r of RECURSOS) total[r] = (total[r] ?? 0) + (p[r] ?? 0);
  return total;
}

type Opcion = NonNullable<Mision["decisionInicial"]>["opciones"][number];

/** Efecto de una opción de plan o de dilema: la acción base más el extra que el motor aplicaría. */
function efectoDeOpcion(opcion: Opcion, mision: Mision, estado?: GameState): Deltas {
  const base = costoDeAccion(opcion.accion, mision);
  // Igual que engine/dilema.ts: el extra solo cuenta si no pide un módulo, o si ya se construyó.
  const extra = opcion.extra;
  const aplica = extra && (!opcion.extraSiTiene || (estado !== undefined && modulosColocados(estado).includes(opcion.extraSiTiene)));
  return sumar(base.inmediato, base.retrasado, aplica ? sumar(extra.inmediato, extra.retrasado) : {});
}

/**
 * Qué medidores suben y cuáles bajan al tocar una respuesta, antes de tocarla. Sale de los datos de la
 * misión y de design/ (los mismos que usa el motor), no de una simulación: el efecto neto es el costo
 * inmediato más el beneficio retrasado, así que no depende de la dificultad ni de cuándo llegue el retraso.
 * No cuenta el consumo normal de cada turno ni la tormenta. Devuelve null si la respuesta no cambia nada.
 * `plan` es el que el niño eligió (para «aplicar-plan»); `estado`, para los extras que piden un módulo.
 */
export function costoDe(hace: Hecho, mision: Mision, estado?: GameState, plan?: string | null): { sube: Resource[]; baja: Resource[] } | null {
  let neto: Deltas | null = null;
  const accion = (c: { inmediato: Deltas; retrasado: Deltas }) => sumar(c.inmediato, c.retrasado);
  switch (hace.tipo) {
    case "elegir-plan": {
      const o = mision.decisionInicial?.opciones.find((x) => x.id === hace.opcion);
      neto = o ? efectoDeOpcion(o, mision, estado) : null;
      break;
    }
    case "aplicar-plan": {
      const o = plan ? mision.decisionInicial?.opciones.find((x) => x.id === plan) : undefined;
      neto = o ? efectoDeOpcion(o, mision, estado) : null;
      break;
    }
    case "dilema": {
      const o = mision.dilemaPaso6.opciones.find((x) => x.id === hace.opcion);
      neto = o ? efectoDeOpcion(o, mision, estado) : null;
      break;
    }
    case "aterrizar": {
      const s = mision.sitiosCandidatos.find((x) => x.id === hace.sitio);
      neto = s ? accion(s.aterrizaje) : null;
      break;
    }
    case "modulo": neto = accion(costoDeAccion({ tipo: "colocar_modulo", modulo: hace.modulo }, mision)); break;
    case "reparar": neto = accion(costoDeAccion({ tipo: "reparar", equipo: hace.equipo }, mision)); break;
    case "telemetria": neto = accion(costoDeAccion({ tipo: "enviar_telemetria" }, mision)); break;
    case "seguir":
    case "esperar-final":
    case "corregir-iris":
    case "cultivo":
    case "polvo":
    case "silencio":
    case "final":
      return null;
    case "extra": neto = costoDeExtra(hace.accion, mision); break;
  }
  if (!neto) return null;
  const n = neto;
  const sube = RECURSOS.filter((r) => (n[r] ?? 0) > 0);
  const baja = RECURSOS.filter((r) => (n[r] ?? 0) < 0);
  return sube.length || baja.length ? { sube, baja } : null;
}
