/**
 * C5 «Silencio con la Tierra»: lógica pura (docs/HISTORIA-C3-C5.md, sección C5).
 * Igual que C3 (cultivo) y C4 (polvo-c4.ts), es una misión reducida con reglas propias que vive en src/game/.
 * Dos reservas: E (energía de trabajo) y V (provisiones de la expedición: aire, agua y comida).
 *
 * TODOS LOS NÚMEROS DE ESTE ARCHIVO SON VALORES DE JUEGO (balance), NO DATOS NASA. Los datos reales de C5
 * (conjunción, demora de señal, casquete polar, tamaño y latitud de los destinos) viven en data/story/c5.json
 * y en data/terreno/marte-norte, con su fuente, y no entran en ninguna cuenta.
 */
import { aplicarEfecto, crearPartida, MISION_CULTIVO, type GameState, type MisionCultivo, type Resource } from "./motor";

/** Pasos del capítulo (docs/HISTORIA-C3-C5.md, tabla de C5; 4a y 4b son dos escenas del paso 4). */
export const MISION_SILENCIO: MisionCultivo = {
  ...MISION_CULTIVO,
  pasos: ["enviar", "plan", "polo", "hielo", "regreso", "agua", "radio", "iris"].map((meta, i) =>
    ({ n: i + 1, tituloKey: `c5.objetivo.${meta}`, meta })),
};

/** ¿Es la misión de C5? (comparte forma con C3 y C4: se distingue por sus pasos). */
export function esMisionSilencio(mision: { pasos: readonly { tituloKey: string }[] }): boolean {
  return mision.pasos[0]?.tituloKey === MISION_SILENCIO.pasos[0]!.tituloKey;
}

/** Reservas al empezar C5 (valores de juego; no se copian los números del HUD de C4). */
export const RESERVAS_INICIALES = { energia: 50, soporte_vital: 50, blindaje: 55 } as const;

export type Equipo = "cargar" | "baterias";
export type RutaHielo = "cerca" | "lejos";

/** Lo que el niño ya hizo en C5 (se guarda en `colonia.silencio`). */
export interface Silencio {
  /** Informe enviado antes del silencio. */
  enviado: boolean;
  /** Plan local guardado en la base. */
  plan: boolean;
  traje: boolean;
  /** Ya voló al polo norte. */
  volo: boolean;
  equipo: Equipo | null;
  ruta: RutaHielo | null;
  hielo: boolean;
  /** Ya volvió a Jezero con el hielo. */
  vuelta: boolean;
  muestra: boolean;
  /** Tanque lleno: ya se acreditó el agua tratada. */
  tanque: boolean;
  /** Abrió la respuesta de la Tierra. */
  radio: boolean;
  /** Conectó la pieza nueva de Iris. */
  iris: boolean;
}

export function silencioVacio(): Silencio {
  return { enviado: false, plan: false, traje: false, volo: false, equipo: null, ruta: null, hielo: false, vuelta: false, muestra: false, tanque: false, radio: false, iris: false };
}

type Costo = Partial<Record<Resource, number>>;
interface Regla {
  costo: Costo;
  si: (s: Silencio) => boolean;
  aplica: (s: Silencio) => Silencio;
  gana?: true;
}

/**
 * Costos (valores de juego, ver cabecera). Las dos decisiones:
 *  - Equipo: cargar en la estación = E -4, V -18 (esperar gasta provisiones); usar baterías = E -18, V -4.
 *  - Ruta (ida y vuelta, ya incluye el regreso): hielo cercano = E -14, V -8; hielo lejano = E -28, V -30.
 * El agua tratada se acredita solo al llenar el tanque: cercano +16 V, lejano +34 V.
 * Presupuesto 50/50; el envío cuesta E -4 y el vuelo E -2, V -2. Resultado por combinación (comprobado en tests):
 *  cargar+cerca: E 26, V 38 gana · baterías+cerca: E 12, V 52 gana ·
 *  cargar+lejos: V 0 pierde por V · baterías+lejos: E -2 pierde por E.
 * Con una reserva más amplia (campaña, aún no conectada) el hielo lejano gana y trae más V para el Final.
 */
export const REGLAS = {
  enviar: { costo: { energia: -4 }, si: s => !s.enviado, aplica: s => ({ ...s, enviado: true }) },
  plan: { costo: {}, si: s => s.enviado && !s.plan, aplica: s => ({ ...s, plan: true }) },
  traje: { costo: {}, si: s => s.plan && !s.traje, aplica: s => ({ ...s, traje: true }) },
  volar: { costo: { energia: -2, soporte_vital: -2 }, si: s => s.traje && !s.volo, aplica: s => ({ ...s, volo: true }) },
  cargar: { costo: { energia: -4, soporte_vital: -18 }, si: s => s.volo && s.equipo === null, aplica: s => ({ ...s, equipo: "cargar" }) },
  baterias: { costo: { energia: -18, soporte_vital: -4 }, si: s => s.volo && s.equipo === null, aplica: s => ({ ...s, equipo: "baterias" }) },
  cerca: { costo: { energia: -14, soporte_vital: -8 }, si: s => s.equipo !== null && s.ruta === null, aplica: s => ({ ...s, ruta: "cerca" }) },
  lejos: { costo: { energia: -28, soporte_vital: -30 }, si: s => s.equipo !== null && s.ruta === null, aplica: s => ({ ...s, ruta: "lejos" }) },
  /** Retirada antes de recoger hielo: se devuelve lo del equipo y se vuelve a prepararlo. Su costo se calcula aparte. */
  retirada: { costo: {}, si: s => s.equipo !== null && s.ruta === null, aplica: s => ({ ...s, equipo: null }) },
  "cargar-hielo": { costo: {}, si: s => s.ruta !== null && !s.hielo, aplica: s => ({ ...s, hielo: true }) },
  volver: { costo: {}, si: s => s.hielo && !s.vuelta, aplica: s => ({ ...s, vuelta: true }) },
  muestra: { costo: {}, si: s => s.vuelta && !s.muestra, aplica: s => ({ ...s, muestra: true }) },
  /** El valor del agua depende de la ruta: ver `aguaDelTanque`. */
  tanque: { costo: {}, si: s => s.muestra && !s.tanque, aplica: s => ({ ...s, tanque: true }) },
  radio: { costo: {}, si: s => s.tanque && !s.radio, aplica: s => ({ ...s, radio: true }) },
  iris: { costo: {}, si: s => s.radio && !s.iris, aplica: s => ({ ...s, iris: true }) },
  cierre: { costo: {}, si: s => s.iris, aplica: s => s, gana: true },
} as const satisfies Record<string, Regla>;

export type AccionSilencio = keyof typeof REGLAS;

export function esAccionSilencio(accion: string): accion is AccionSilencio {
  return Object.hasOwn(REGLAS, accion);
}

const AGUA = { cerca: 16, lejos: 34 } as const;

/** Costo real de una acción en este momento (la retirada devuelve lo gastado en el equipo; el tanque acredita agua). */
function costoActual(accion: AccionSilencio, s: Silencio): Costo {
  if (accion === "retirada" && s.equipo) {
    const c: Costo = REGLAS[s.equipo].costo;
    return { energia: -(c.energia ?? 0), soporte_vital: -(c.soporte_vital ?? 0) };
  }
  if (accion === "tanque" && s.ruta) return { soporte_vital: AGUA[s.ruta] };
  return REGLAS[accion].costo;
}

/** La partida de C5: Iris en nivel 4 (desconectada), Teo disponible, reservas de C5. */
export function partidaDeSilencio(mision: MisionCultivo, semilla: string): GameState {
  const partida = crearPartida(semilla, {
    sitio: mision.sitio, dificultad: mision.dificultad, iaInicial: "offline", averiaInicial: "ia_base",
  });
  return {
    ...partida,
    objetivo: mision.objetivo,
    recursos: { ...RESERVAS_INICIALES },
    iaBase: "offline",
    equipos: { ...partida.equipos, ia_base: "averiado" },
    tripulacion: partida.tripulacion.map(m => m.id === "matematico" ? { ...m, disponible: true } : m),
  };
}

/** El recurso que esta acción dejaría en cero (para avisar antes de confirmarla), si lo hay. */
export function avisoSilencio(partida: GameState, silencio: Silencio, accion: AccionSilencio): Resource | undefined {
  const costo = costoActual(accion, silencio);
  return (["energia", "soporte_vital"] as const).find(r => partida.recursos[r] + (costo[r] ?? 0) <= 0);
}

/** Hace una acción. null si todavía no toca (el niño no se salta pasos) o si el capítulo ya terminó. */
export function actuarSilencio(partida: GameState, silencio: Silencio, accion: AccionSilencio): { partida: GameState; silencio: Silencio } | null {
  const regla: Regla = REGLAS[accion];
  if (partida.resultado !== "en_curso" || !regla.si(silencio)) return null;
  const agota = avisoSilencio(partida, silencio, accion);
  const costo = costoActual(accion, silencio);
  const gastaTurno = Object.values(costo).some(delta => delta < 0);
  const estado = gastaTurno ? { ...partida, tick: partida.tick + 1 } : partida;
  const conCosto = aplicarEfecto(estado, { inmediato: costo, retrasado: {} }, `causa.silencio.${accion}`, accion);
  // Al conectar la pieza nueva, Iris vuelve (nivel de pistas) y su equipo queda reparado.
  const iris = accion === "iris" && !agota
    ? { iaBase: "pistas" as const, equipos: { ...conCosto.equipos, ia_base: "ok" as const } } : {};
  return {
    partida: { ...conCosto, ...iris, resultado: agota ? "fallo" : regla.gana ? "exito" : "en_curso" },
    silencio: agota ? silencio : regla.aplica(silencio),
  };
}

/** Pares de decisión: cada opción se compara con la otra del mismo punto. */
const HERMANA: Partial<Record<AccionSilencio, AccionSilencio>> = { cargar: "baterias", baterias: "cargar", cerca: "lejos", lejos: "cerca" };

/** Qué medidores suben y bajan frente a la otra opción del mismo punto (las flechas de la decisión). */
export function costoRelativoSilencio(accion: AccionSilencio): { sube: Resource[]; baja: Resource[] } | null {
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
