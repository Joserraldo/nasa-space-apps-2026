/**
 * El puente entre las salas 3D y la historia: la sala avisa lo que la niña hizo con las manos y aquí se
 * responde la tarjeta que corresponde, con las mismas reglas y consecuencias que si la tocara (flujo.ts).
 * La sala no necesita conocer el motor. Funciones puras. Cómo se usa: docs/colonia-real/AVISOS-SALAS.md.
 */
import type { Efecto } from "../audio/efectos";
import { avisoDeHecho, empezarCapitulo, escenaActual, responder, type Juego } from "./flujo";
import { capituloEn, type Escena, type Respuesta } from "./historia";
import type { Resource } from "./motor";
import type { Voz } from "./tripulacion";

/** Lo que una sala puede contar. Son cosas del mundo, no tarjetas. */
export type HechoSala =
  | { tipo: "sitio-elegido"; sitio: string }
  | { tipo: "panel-abierto" }
  | { tipo: "agua-conectada" }
  | { tipo: "escudo-puesto" }
  | { tipo: "invernadero-armado" }
  | { tipo: "antena-apuntada" }
  | { tipo: "iris-revisada" }
  | { tipo: "iris-reparada" }
  | { tipo: "refugio-cerrado" }
  | { tipo: "escudo-reforzado" }
  | { tipo: "tormenta-aguantada" }
  | { tipo: "informe-enviado" }
  | { tipo: "sello-revisado"; donde: "puerta" | "tubos" }
  | { tipo: "respuesta-leida" }
  | { tipo: "semillas-sembradas" }
  | { tipo: "plantas-regadas" }
  | { tipo: "luz-encendida"; intensidad: "intensa" | "suave" }
  | { tipo: "plantas-cuidadas" }
  | { tipo: "otro-ciclo-de-luz" }
  | { tipo: "cosecha-recogida" }
  | { tipo: "cosecha-guardada" };

type Tipo = HechoSala["tipo"];

/** ¿Esta respuesta de la tarjeta es lo que la niña acaba de hacer? */
const CUMPLE: { [T in Tipo]: (r: Respuesta, escena: Escena, hecho: Extract<HechoSala, { tipo: T }>) => boolean } = {
  "sitio-elegido": (r, _, h) => r.hace.tipo === "aterrizar" && r.hace.sitio === h.sitio,
  "panel-abierto": (r) => r.hace.tipo === "modulo" && r.hace.modulo === "panel_solar",
  "agua-conectada": (r) => (r.hace.tipo === "modulo" && r.hace.modulo === "reciclador_agua")
    || (r.hace.tipo === "cultivo" && (r.hace.accion === "conectar" || r.hace.accion === "reciclar")),
  "escudo-puesto": (r) => r.hace.tipo === "modulo" && r.hace.modulo === "escudo",
  "invernadero-armado": (r) => r.hace.tipo === "modulo" && r.hace.modulo === "invernadero",
  "antena-apuntada": (r) => r.hace.tipo === "modulo" && r.hace.modulo === "antena",
  "iris-revisada": (r, e) => e.id === "c2-iris" && r.id === "revisar",
  "iris-reparada": (r) => r.hace.tipo === "reparar" && r.hace.equipo === "ia_base",
  "refugio-cerrado": (r) => r.hace.tipo === "dilema" && r.hace.opcion === "refugio_y_apagar_invernadero",
  "escudo-reforzado": (r) => r.hace.tipo === "dilema" && r.hace.opcion === "subir_escudo",
  "tormenta-aguantada": (r) => r.hace.tipo === "dilema" && r.hace.opcion === "aguantar",
  // Sin energía o sin aire para enviar, la tarjeta solo ofrece esperar un turno: avisar el informe lo espera.
  "informe-enviado": (r) => r.hace.tipo === "telemetria" || r.id === "otro-turno",
  "sello-revisado": (r, e, h) => e.id === "c2-tarea" && r.id === h.donde,
  "respuesta-leida": (r, e) => e.id === "c2-respuesta" && r.id === "leer",
  "semillas-sembradas": (r) => r.hace.tipo === "cultivo" && r.hace.accion === "sembrar",
  "plantas-regadas": (r) => r.hace.tipo === "cultivo" && (r.hace.accion === "regar" || r.hace.accion === "regar-otra-vez"),
  "luz-encendida": (r, _, h) => r.hace.tipo === "cultivo" && r.hace.accion === h.intensidad,
  "plantas-cuidadas": (r) => r.hace.tipo === "cultivo" && r.hace.accion === "mantenimiento",
  "otro-ciclo-de-luz": (r) => r.hace.tipo === "cultivo" && r.hace.accion === "otro-ciclo",
  "cosecha-recogida": (r) => r.hace.tipo === "cultivo" && r.hace.accion === "cosechar",
  "cosecha-guardada": (r) => r.hace.tipo === "cultivo" && r.hace.accion === "guardar",
};

const cumple = (hecho: HechoSala, escena: Escena) => (r: Respuesta) =>
  (CUMPLE[hecho.tipo] as (r: Respuesta, e: Escena, h: HechoSala) => boolean)(r, escena, hecho);

/** Para leer un guardado: solo pasan los avisos que este juego entiende. */
export function esHechoSala(x: unknown): x is HechoSala {
  if (typeof x !== "object" || x === null) return false;
  const h = x as Record<string, unknown>;
  if (typeof h.tipo !== "string" || !Object.hasOwn(CUMPLE, h.tipo)) return false;
  if (h.tipo === "sitio-elegido") return typeof h.sitio === "string";
  if (h.tipo === "sello-revisado") return h.donde === "puerta" || h.donde === "tubos";
  if (h.tipo === "luz-encendida") return h.intensidad === "intensa" || h.intensidad === "suave";
  return true;
}

/** Cuántos avisos adelantados se recuerdan como máximo. */
export const MAXIMO_PENDIENTES = 20;
const MAXIMO_ESCENAS = 30;

/** Una escena que solo es diálogo: todas sus respuestas dicen «seguir». */
const soloHabla = (escena: Escena) => escena.respuestas.every((r) => r.hace.tipo === "seguir");
const enLaFuente = (juego: Juego): Escena => capituloEn(juego.capitulo)!.escenas[juego.escena]!;

interface Camino {
  juego: Juego;
  /** La respuesta que cumple el aviso, en la escena a la que se llegó. */
  respuesta: Respuesta;
  sonidos: Efecto[];
  reacciones: Voz[];
  dichas: Escena[];
}

/** Pasa las escenas de solo diálogo hasta una que pida lo que se avisa. No cambia `inicio`: devuelve otro juego, o null. */
function caminoHasta(inicio: Juego, hecho: HechoSala): Camino | null {
  const camino = { juego: inicio, sonidos: [] as Efecto[], reacciones: [] as Voz[], dichas: [] as Escena[] };
  const tocar = (id: string): boolean => {
    const paso = responder(camino.juego, id);
    if (paso.rechazada) return false;
    camino.juego = paso.juego;
    camino.sonidos.push(...paso.sonidos);
    if (paso.reaccion) camino.reacciones.push(paso.reaccion);
    return true;
  };
  // Una sala avisa después de hacerlo: si había un «¿seguro?» abierto, se cierra.
  if (camino.juego.confirmacion) tocar("volver");
  for (let i = 0; i < MAXIMO_ESCENAS && camino.juego.fase === "escena"; i++) {
    const escena = enLaFuente(camino.juego);
    // Primero lo que la tarjeta ofrece hoy (incluye «otro turno» del informe, que arma flujo.ts);
    // si no está ahí, lo del guion: así se sabe que era esto pero no alcanza.
    const respuesta = escenaActual(camino.juego).respuestas.find(cumple(hecho, escena))
      ?? escena.respuestas.find(cumple(hecho, escena));
    if (respuesta) return { ...camino, respuesta };
    // En la cosecha, regar otra vez o dar más luz se hace desde «revisar»; y desde ahí, «volver» lleva a cosechar.
    const atajo = escena.id === "c3-cosecha" && (hecho.tipo === "plantas-regadas" || hecho.tipo === "otro-ciclo-de-luz") ? "revisar"
      : escena.id === "c3-controles" && hecho.tipo === "cosecha-recogida" ? "volver" : null;
    const siguiente = atajo ?? (soloHabla(escena) ? escenaActual(camino.juego).respuestas[0]!.id : null);
    if (!siguiente) return null;
    if (!atajo) camino.dichas.push(escenaActual(camino.juego));
    if (!tocar(siguiente)) return null;
  }
  return null;
}

export interface ResultadoAviso {
  juego: Juego;
  /**
   * - `aplicado`: la historia se movió.
   * - `guardado`: la historia todavía no llegó ahí; se aplica sola cuando llegue.
   * - `no-alcanza`: faltan energía, aire o el paso previo; la sala puede dejarla intentar de nuevo.
   * - `tarde`: el capítulo ya terminó.
   */
  estado: "aplicado" | "guardado" | "no-alcanza" | "tarde";
  sonidos: Efecto[];
  /** Comentarios de la tripulación sobre lo que decidió. */
  reacciones: Voz[];
  /** Escenas de diálogo que se pasaron, en orden, para que la sala las pueda decir. */
  dichas: Escena[];
}

interface Intento extends Omit<ResultadoAviso, "estado"> { estado: "aplicado" | "no-alcanza" | "lejos" }

function intentar(juego: Juego, hecho: HechoSala): Intento {
  const sinCambios = { juego, sonidos: [], reacciones: [], dichas: [] };
  const camino = caminoHasta(juego, hecho);
  if (!camino) return { ...sinCambios, estado: "lejos" };
  const { respuesta, dichas, sonidos, reacciones } = camino;
  let actual = camino.juego;
  const ofrecidas = escenaActual(actual).respuestas;
  // Si no alcanza para ninguna, la historia sigue igual que en las tarjetas (flujo.ts, «sin-recursos»).
  const id = ofrecidas.find((r) => r.id === respuesta.id)?.id ?? ofrecidas.find((r) => r.id === "sin-recursos")?.id;
  if (!id) return { ...sinCambios, estado: "no-alcanza" };
  let paso = responder(actual, id);
  if (paso.rechazada) return { ...sinCambios, estado: "no-alcanza" };
  // La niña ya lo hizo: el «¿seguro?» se confirma solo. Para advertirla antes está `riesgoDe`.
  if (paso.juego.confirmacion) {
    actual = paso.juego;
    paso = responder(actual, "confirmar");
    if (paso.rechazada) return { ...sinCambios, estado: "no-alcanza" };
  }
  // La respuesta de la Tierra puede tardar más de un turno: desde la sala se espera con un solo aviso.
  for (let i = 0; hecho.tipo === "respuesta-leida" && i < MAXIMO_ESCENAS && paso.juego.fase === "escena"; i++) {
    const otra = responder(paso.juego, id);
    if (otra.rechazada) break;
    sonidos.push(...paso.sonidos);
    paso = otra;
  }
  return {
    juego: paso.juego,
    estado: id === "sin-recursos" ? "no-alcanza" : "aplicado",
    sonidos: [...sonidos, ...paso.sonidos],
    reacciones: paso.reaccion ? [...reacciones, paso.reaccion] : reacciones,
    dichas,
  };
}

const conPendientes = (juego: Juego, hechos: HechoSala[]): Juego => {
  const { hechos: _, ...resto } = juego;
  return hechos.length ? { ...resto, hechos } : resto;
};

/** Aplica los avisos que habían llegado antes de tiempo y ahora sí corresponden. */
function ponerAlDia(resultado: ResultadoAviso): ResultadoAviso {
  let r = resultado;
  for (let i = 0; r.juego.fase === "escena" && i < (r.juego.hechos?.length ?? 0); i++) {
    const pendientes = r.juego.hechos!;
    const intento = intentar(r.juego, pendientes[i]!);
    if (intento.estado === "lejos") continue;
    // Se quita aunque no alcance: repetirlo sola más tarde sería decidir por ella.
    r = {
      ...r,
      juego: conPendientes(intento.juego, pendientes.filter((_, j) => j !== i)),
      sonidos: [...r.sonidos, ...intento.sonidos],
      reacciones: [...r.reacciones, ...intento.reacciones],
      dichas: [...r.dichas, ...intento.dichas],
    };
    i = -1;
  }
  return r;
}

/** La sala cuenta algo que la niña hizo. */
export function avisar(juego: Juego, hecho: HechoSala): ResultadoAviso {
  const empezado = juego.fase === "tarjeta" ? empezarCapitulo(juego) : juego;
  if (empezado.fase !== "escena") return { juego, estado: "tarde", sonidos: [], reacciones: [], dichas: [] };
  const intento = intentar(empezado, hecho);
  if (intento.estado === "lejos") {
    const pendientes = empezado.hechos ?? [];
    // El informe no se guarda: enviarlo es una decisión del momento.
    const guardar = hecho.tipo !== "informe-enviado" && pendientes.length < MAXIMO_PENDIENTES;
    return { juego: guardar ? conPendientes(empezado, [...pendientes, hecho]) : empezado, estado: "guardado", sonidos: [], reacciones: [], dichas: [] };
  }
  return ponerAlDia({ ...intento, estado: intento.estado });
}

const TIPOS = Object.keys(CUMPLE) as Tipo[];
const EJEMPLOS = (tipo: Tipo, escena: Escena): HechoSala[] =>
  tipo === "sitio-elegido" ? escena.respuestas.flatMap((r) => (r.hace.tipo === "aterrizar" ? [{ tipo, sitio: r.hace.sitio }] : []))
    : tipo === "sello-revisado" ? [{ tipo, donde: "puerta" }, { tipo, donde: "tubos" }]
      : tipo === "luz-encendida" ? [{ tipo, intensidad: "intensa" }, { tipo, intensidad: "suave" }]
        : [{ tipo } as HechoSala];

/** Qué avisos moverían la historia ahora (saltando el diálogo). Sirve para saber qué encender o dar una pista. */
export function esperando(juego: Juego): Tipo[] {
  let actual = juego.fase === "tarjeta" ? empezarCapitulo(juego) : juego;
  for (let i = 0; i < MAXIMO_ESCENAS && actual.fase === "escena" && soloHabla(enLaFuente(actual)); i++) {
    const paso = responder(actual, escenaActual(actual).respuestas[0]!.id);
    if (paso.rechazada) break;
    actual = paso.juego;
  }
  if (actual.fase !== "escena") return [];
  const escena = enLaFuente(actual);
  const respuestas = escenaActual(actual).respuestas;
  return TIPOS.filter((tipo) => EJEMPLOS(tipo, escena).some((h) => respuestas.some(cumple(h, escena))));
}

/** El medidor que quedaría en cero si hace esto ahora, para advertirla antes de que lo haga. */
export function riesgoDe(juego: Juego, hecho: HechoSala): Resource | undefined {
  const camino = juego.fase === "escena" ? caminoHasta(juego, hecho) : null;
  return camino ? avisoDeHecho(camino.juego.partida, camino.respuesta.hace, camino.juego.colonia?.silencio) : undefined;
}
