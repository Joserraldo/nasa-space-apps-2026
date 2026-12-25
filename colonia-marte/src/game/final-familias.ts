/**
 * Final «Llegan las familias»: lógica pura (docs/HISTORIA-C3-C5.md, sección «Final · The families arrive»).
 * Igual que C3, C4 (polvo-c4.ts) y C5 (silencio-c5.ts) es una misión reducida con reglas propias que vive en src/game/.
 *
 * TODOS LOS NÚMEROS DE ESTE ARCHIVO SON VALORES DE JUEGO (balance), NO DATOS NASA. El único dato real del final
 * (Artemis / Moon to Mars) y la tarjeta de la Luna (CRaTER) viven en data/ y con su fuente; no entran en ninguna cuenta.
 *
 * Mecánica «Recorrer y unir causas»: los cinco recuerdos salen SOLO de lo que el guardado sí tiene (ver `recuerdosDelFinal`).
 * Si una decisión no consta, el recuerdo usa el hecho compartido y solo muestra la huella confirmada: no se inventa.
 */
import { aplicarEfecto, crearPartida, MISION_CULTIVO, type GameState, type MisionCultivo, type Resource } from "./motor";
import type { Colonia } from "./colonia";
import { fichaDeTormenta, tormentaDeCapitulo } from "./variedad";
import { tarjetaDelMomento, type TarjetaDato } from "./tarjetas";
import type { TarjetaFuente } from "./puente-datos";

/** Pasos del Final (docs/HISTORIA-C3-C5.md, tabla del Final). */
export const MISION_FINAL: MisionCultivo = {
  ...MISION_CULTIVO,
  pasos: ["historia", "mesa", "luces", "pista", "familias"].map((meta, i) =>
    ({ n: i + 1, tituloKey: `final.objetivo.${meta}`, meta })),
};

/** ¿Es la misión del Final? (comparte forma con C3 a C5: se distingue por sus pasos). */
export function esMisionFinal(mision: { pasos: readonly { tituloKey: string }[] }): boolean {
  return mision.pasos[0]?.tituloKey === MISION_FINAL.pasos[0]!.tituloKey;
}

/** Reservas si el Final se crea sin venir de C5 (en una partida real se heredan las de C5). */
export const RESERVAS_INICIALES = { energia: 40, soporte_vital: 40, blindaje: 55 } as const;

/** Lo que se recupera al aplazar el descenso (la colonia carga mientras espera). Valor de juego. */
export const RECARGA_AL_APLAZAR = 8;

/** Las tres misiones extra que se desbloquean al ganar el Final (aprobado por Paula, prioridad 5). */
export const MISIONES_EXTRA = ["luna-polo-sur", "luna-lado-visible", "outpost-sorpresa"] as const;

export type Luces = "baterias" | "lamparas";

/** Lo que el niño ya hizo en el Final (se guarda en `colonia.final`). */
export interface Final {
  /** Terminó el recorrido de los cinco recuerdos. */
  recorrido: boolean;
  cosecha: boolean;
  mesa: boolean;
  luces: Luces | null;
  /** La última prueba de luces se aplazó por falta de este medidor (sin castigo). */
  aplazo: "energia" | "soporte_vital" | null;
  /** Cuántas veces se aplazó. */
  aplazos: number;
  autorizado: boolean;
  /** Presión igualada y puerta interior abierta. */
  puerta: boolean;
  /** Final completo: las familias están dentro y recibió las insignias. Desbloquea las misiones extra. */
  completo: boolean;
}

export function finalVacio(): Final {
  return { recorrido: false, cosecha: false, mesa: false, luces: null, aplazo: null, aplazos: 0, autorizado: false, puerta: false, completo: false };
}

type Costo = Partial<Record<Resource, number>>;
interface Regla {
  costo: Costo;
  si: (f: Final) => boolean;
  aplica: (f: Final) => Final;
  gana?: true;
}

/**
 * Costos (valores de juego, ver cabecera). La decisión del paso 3 (prueba de las luces):
 *  - baterías = E -18, V -4 (queda menos E, se conserva V);  - pausar lámparas = E -4, V -18 (se conserva E, queda menos V).
 * Con las reservas con que se sale de C5 (E 26 / V 38 con cargar, E 12 / V 52 con baterías) siempre hay al menos un plan viable.
 * Si la opción elegida no alcanza (dejaría E o V en cero), NO se gasta nada: el descenso se aplaza con una explicación y la
 * colonia recarga RECARGA_AL_APLAZAR. No hay derrota.
 */
export const REGLAS = {
  recorrer: { costo: {}, si: f => !f.recorrido, aplica: f => ({ ...f, recorrido: true }) },
  cosecha: { costo: {}, si: f => f.recorrido && !f.cosecha, aplica: f => ({ ...f, cosecha: true }) },
  mesa: { costo: {}, si: f => f.cosecha && !f.mesa, aplica: f => ({ ...f, mesa: true }) },
  baterias: { costo: { energia: -18, soporte_vital: -4 }, si: f => f.mesa && f.luces === null, aplica: f => ({ ...f, luces: "baterias", aplazo: null }) },
  lamparas: { costo: { energia: -4, soporte_vital: -18 }, si: f => f.mesa && f.luces === null, aplica: f => ({ ...f, luces: "lamparas", aplazo: null }) },
  /** Volver a la prueba tras un aplazo. */
  reintentar: { costo: {}, si: f => f.aplazo !== null, aplica: f => ({ ...f, aplazo: null }) },
  autorizar: { costo: {}, si: f => f.luces !== null && !f.autorizado, aplica: f => ({ ...f, autorizado: true }) },
  /** Se iguala la presión y se abre la puerta interior (nunca las dos puertas a la vez). */
  puerta: { costo: {}, si: f => f.autorizado && !f.puerta, aplica: f => ({ ...f, puerta: true }) },
  insignias: { costo: {}, si: f => f.puerta, aplica: f => ({ ...f, completo: true }), gana: true },
} as const satisfies Record<string, Regla>;

export type AccionFinal = keyof typeof REGLAS;

export function esAccionFinal(accion: string): accion is AccionFinal {
  return Object.hasOwn(REGLAS, accion);
}

/** La partida del Final: Iris reparada (nivel de pistas), Teo disponible, reservas heredadas si se pasan. */
export function partidaDeFinal(mision: MisionCultivo, semilla: string, reservas?: { energia: number; soporte_vital: number }): GameState {
  const partida = crearPartida(semilla, {
    sitio: mision.sitio, dificultad: mision.dificultad, iaInicial: "pistas", averiaInicial: "ia_base",
  });
  return {
    ...partida,
    objetivo: mision.objetivo,
    recursos: { ...RESERVAS_INICIALES, ...reservas },
    iaBase: "pistas",
    equipos: { ...partida.equipos, ia_base: "ok" },
    tripulacion: partida.tripulacion.map(m => m.id === "matematico" ? { ...m, disponible: true } : m),
  };
}

/** El medidor que esta acción dejaría en cero, si lo hay (solo las dos opciones de las luces gastan). */
export function avisoFinal(partida: GameState, accion: AccionFinal): "energia" | "soporte_vital" | undefined {
  const costo: Costo = REGLAS[accion].costo;
  return (["energia", "soporte_vital"] as const).find(r => partida.recursos[r] + (costo[r] ?? 0) <= 0);
}

/**
 * Hace una acción. null si todavía no toca o si el capítulo ya terminó.
 * Una prueba de luces sin reserva suficiente no gasta nada y no falla: aplaza el descenso (`aplazo`) y recarga.
 */
export function actuarFinal(partida: GameState, final: Final, accion: AccionFinal): { partida: GameState; final: Final } | null {
  const regla: Regla = REGLAS[accion];
  if (partida.resultado !== "en_curso" || !regla.si(final)) return null;
  const falta = avisoFinal(partida, accion);
  if (falta) {
    const tope = (v: number) => Math.min(100, v);
    const recargada = {
      ...partida,
      recursos: { ...partida.recursos, energia: tope(partida.recursos.energia + RECARGA_AL_APLAZAR), soporte_vital: tope(partida.recursos.soporte_vital + RECARGA_AL_APLAZAR) },
    };
    return { partida: recargada, final: { ...final, aplazo: falta, aplazos: final.aplazos + 1 } };
  }
  const gastaTurno = Object.values(regla.costo).some(delta => delta < 0);
  const estado = gastaTurno ? { ...partida, tick: partida.tick + 1 } : partida;
  const conCosto = aplicarEfecto(estado, { inmediato: regla.costo, retrasado: {} }, `causa.final.${accion}`, accion);
  return {
    partida: { ...conCosto, resultado: regla.gana ? "exito" : "en_curso" },
    final: regla.aplica(final),
  };
}

const HERMANA: Partial<Record<AccionFinal, AccionFinal>> = { baterias: "lamparas", lamparas: "baterias" };

/** Qué medidores suben y bajan frente a la otra opción de las luces (las flechas de la decisión). */
export function costoRelativoFinal(accion: AccionFinal): { sube: Resource[]; baja: Resource[] } | null {
  const otra = HERMANA[accion];
  if (!otra) return null;
  const mia: Costo = REGLAS[accion].costo;
  const suya: Costo = REGLAS[otra].costo;
  const sube: Resource[] = [];
  const baja: Resource[] = [];
  for (const r of ["energia", "soporte_vital"] as const) {
    const d = (mia[r] ?? 0) - (suya[r] ?? 0);
    if (d > 0) sube.push(r);
    if (d < 0) baja.push(r);
  }
  return { sube, baja };
}

/* ───────────────────────── Los cinco recuerdos ───────────────────────── */

/** Lo que C1 dejó (se guarda en `Juego.viaje` al pasar de C1 a C2). `aplicado` sale de las causas reales de la partida. */
export interface Viaje {
  /** Plan que eligió. */
  plan: "refugio" | "escudo" | null;
  /** Plan que de verdad se aplicó (consta en las causas de la partida); null si solo consta la elección. */
  aplicado: "refugio" | "escudo" | null;
}

/** Una marca del mapa de la historia: qué icono o rótulo se ve junto al recuerdo. `claveKey` es una clave i18n. */
export interface Huella {
  tipo: "plan" | "sitio" | "modulo" | "lampara" | "cosecha" | "bandeja" | "ruta" | "rover" | "estantes" | "informe" | "agua" | "equipo";
  claveKey: string;
}

export interface Recuerdo {
  capitulo: 1 | 2 | 3 | 4 | 5;
  /** Clave i18n de la línea (la de la rama registrada, o el hecho compartido si no consta). */
  lineaKey: string;
  /** true si la decisión no consta en el guardado y se usó el hecho compartido. */
  neutro: boolean;
  huellas: Huella[];
}

/** Lo mínimo del juego guardado que necesitan los recuerdos (así no se importa flujo.ts). */
export interface EntradaRecuerdos { viaje?: Viaje | undefined; colonia?: Colonia | undefined }

const NEUTRO = "final.recuerdo.neutro";

/** C1: el plan realmente aplicado; si solo consta la elección, la tercera línea; si no consta, el hecho compartido. */
function recuerdoC1(viaje: Viaje | undefined): Recuerdo {
  if (viaje?.aplicado) return { capitulo: 1, neutro: false, lineaKey: `final.recuerdo.c1.${viaje.aplicado}`, huellas: [{ tipo: "plan", claveKey: `final.huella.${viaje.aplicado}` }] };
  if (viaje?.plan) return { capitulo: 1, neutro: false, lineaKey: "final.recuerdo.c1.eleccion", huellas: [{ tipo: "plan", claveKey: `final.huella.${viaje.plan}` }] };
  return { capitulo: 1, neutro: true, lineaKey: NEUTRO, huellas: [] };
}

function recuerdoC2(colonia: Colonia | undefined): Recuerdo {
  if (!colonia?.sitio) return { capitulo: 2, neutro: true, lineaKey: NEUTRO, huellas: [] };
  const modulos = [...new Set(colonia.modulos)];
  return {
    capitulo: 2, neutro: false, lineaKey: "final.recuerdo.c2",
    huellas: [{ tipo: "sitio", claveKey: `historia.sitio.${colonia.sitio}` }, ...modulos.map((m): Huella => ({ tipo: "modulo", claveKey: `historia.modulo.${m}` }))],
  };
}

function recuerdoC3(colonia: Colonia | undefined): Recuerdo {
  const cosechas = colonia?.cultivo?.cosechas ?? 0;
  const huellas: Huella[] = [
    ...(colonia?.luz ? [{ tipo: "lampara" as const, claveKey: `final.huella.${colonia.luz}` }] : []),
    ...(cosechas > 0 ? [{ tipo: "cosecha" as const, claveKey: "final.huella.cosecha" }, { tipo: "bandeja" as const, claveKey: `final.huella.bandeja.${colonia?.cultivo?.siguiente ?? "vacia"}` }] : []),
  ];
  return colonia?.luz
    ? { capitulo: 3, neutro: false, lineaKey: `final.recuerdo.c3.${colonia.luz}`, huellas }
    : { capitulo: 3, neutro: true, lineaKey: NEUTRO, huellas };
}

function recuerdoC4(colonia: Colonia | undefined): Recuerdo {
  const p = colonia?.polvo;
  if (!p?.ruta) return { capitulo: 4, neutro: true, lineaKey: NEUTRO, huellas: p?.estantes ? [{ tipo: "estantes", claveKey: `final.huella.estantes.${p.estantes}` }] : [] };
  return {
    capitulo: 4, neutro: false, lineaKey: `final.recuerdo.c4.${p.ruta}`,
    huellas: [
      { tipo: "ruta", claveKey: `final.huella.ruta.${p.ruta}` },
      ...(p.garaje ? [{ tipo: "rover" as const, claveKey: "final.huella.rover" }] : []),
      ...(p.estantes ? [{ tipo: "estantes" as const, claveKey: `final.huella.estantes.${p.estantes}` }] : []),
    ],
  };
}

function recuerdoC5(colonia: Colonia | undefined): Recuerdo {
  const s = colonia?.silencio;
  if (!s?.ruta || !s.tanque) return { capitulo: 5, neutro: true, lineaKey: NEUTRO, huellas: s?.enviado ? [{ tipo: "informe", claveKey: "final.huella.informe" }] : [] };
  return {
    capitulo: 5, neutro: false, lineaKey: `final.recuerdo.c5.${s.ruta}`,
    huellas: [
      { tipo: "informe", claveKey: "final.huella.informe" },
      ...(s.plan ? [{ tipo: "plan" as const, claveKey: "final.huella.planLocal" }] : []),
      ...(s.equipo ? [{ tipo: "equipo" as const, claveKey: `final.huella.equipo.${s.equipo}` }] : []),
      { tipo: "agua", claveKey: `final.huella.agua.${s.ruta}` },
    ],
  };
}

/** Los cinco recuerdos, en orden C1 a C5, a partir de lo que de verdad está guardado. */
export function recuerdosDelFinal(juego: EntradaRecuerdos): Recuerdo[] {
  return [recuerdoC1(juego.viaje), recuerdoC2(juego.colonia), recuerdoC3(juego.colonia), recuerdoC4(juego.colonia), recuerdoC5(juego.colonia)];
}

/* ───────────────────────── Datos reales: fichas y Luna ───────────────────────── */

/** Pieza 18 «Resultado del capítulo»: la ficha con fuente de la tormenta de C1 y C2 de esta partida (null en el resto de capítulos). */
export function fichaDelResultado(capitulo: number, semilla: string): TarjetaFuente | null {
  return capitulo === 1 || capitulo === 2 ? fichaDeTormenta(tormentaDeCapitulo(capitulo === 1 ? "c1" : "c2", semilla)) : null;
}

/** Las fichas de las dos tormentas vividas, para el resultado del Final. */
export function fichasDelFinal(semilla: string): { capitulo: 1 | 2; tormentaId: string; ficha: TarjetaFuente | null }[] {
  return ([1, 2] as const).map((capitulo) => {
    const tormentaId = tormentaDeCapitulo(capitulo === 1 ? "c1" : "c2", semilla);
    return { capitulo, tormentaId, ficha: fichaDeTormenta(tormentaId) };
  });
}

/**
 * Tarjeta final de la Luna («tu tormenta, vista desde la Luna»): la de la tormenta de C1 si CRaTER tiene datos de ella;
 * si no, la de C2; si ninguna tiene datos (`sinDatos`), null y la escena se omite.
 */
export function tarjetaLunaDelFinal(semilla: string): TarjetaDato | null {
  for (const c of ["c1", "c2"] as const) {
    const tarjeta = tarjetaDelMomento("final-luna", { semilla, tormentaId: tormentaDeCapitulo(c, semilla) });
    if (tarjeta) return tarjeta;
  }
  return null;
}

/* ───────────────────────── Misiones extra ───────────────────────── */

/** Misiones extra desbloqueadas: las tres, solo si el Final está completo en este guardado; si no, ninguna. */
export function misionesExtraDesbloqueadas(guardado: { colonia?: { final?: Pick<Final, "completo"> | undefined } | undefined } | null | undefined): readonly string[] {
  return guardado?.colonia?.final?.completo === true ? MISIONES_EXTRA : [];
}
