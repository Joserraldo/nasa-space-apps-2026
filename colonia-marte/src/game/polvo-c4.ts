/**
 * C4 «La gran tormenta de polvo»: lógica pura (docs/HISTORIA-C3-C5.md, sección C4).
 * Igual que C3 con engine/src/cultivo.ts, es una misión reducida con reglas propias; vive en src/game/
 * y no toca engine/ ni missions/. Dos reservas: E (energía) y V (soporte vital: aire, agua y comida).
 *
 * TODOS LOS NÚMEROS DE ESTE ARCHIVO SON VALORES DE JUEGO (balance), NO DATOS NASA. El único dato real de
 * C4 es el de Opportunity (data/story/c4.json, fuente con URL) y no entra en ninguna cuenta.
 */
import { aplicarEfecto, crearPartida, MISION_CULTIVO, type GameState, type MisionCultivo, type Resource } from "./motor";

/** Pasos del capítulo, en orden (docs/HISTORIA-C3-C5.md, tabla de C4). */
export const MISION_POLVO: MisionCultivo = {
  ...MISION_CULTIVO,
  // Mismo molde que C3: así el HUD y la tarjeta tratan a C4 como misión reducida (sin plazo ni dosímetro).
  pasos: ["tormenta", "bateria", "medidor", "traje", "ruta", "refugio", "cultivo"].map((meta, i) =>
    ({ n: i + 1, tituloKey: `c4.objetivo.${meta}`, meta })),
};

/** ¿Es la misión de C4? (comparten forma con C3: se distingue por sus pasos). */
export function esMisionPolvo(mision: { pasos: readonly { tituloKey: string }[] }): boolean {
  return mision.pasos[0]?.tituloKey === MISION_POLVO.pasos[0]!.tituloKey;
}

/** Reservas al empezar C4 (valores de juego). El escudo no se usa: la tormenta de polvo no es radiación. */
export const RESERVAS_INICIALES = { energia: 50, soporte_vital: 50, blindaje: 55 } as const;

export type Estantes = "uno" | "ambos";
export type RutaPolvo = "atajo" | "balizas";

/** Lo que el niño ya decidió y vio en C4 (se guarda en `colonia.polvo`). */
export interface Polvo {
  estantes: Estantes | null;
  /** Vio la carga real (mirando el medidor o preguntando a Tess: es la misma comprobación). */
  medidor: boolean;
  ruta: RutaPolvo | null;
  /** Garaje cerrado con el rover adentro. */
  garaje: boolean;
  /** Entró al refugio. */
  refugio: boolean;
}

export function polvoVacio(): Polvo {
  return { estantes: null, medidor: false, ruta: null, garaje: false, refugio: false };
}

type Costo = Partial<Record<Resource, number>>;
interface Regla {
  costo: Costo;
  /** Condición para poder hacerla (que el niño no se salte un paso). */
  si: (p: Polvo) => boolean;
  aplica: (p: Polvo) => Polvo;
  /** Termina el capítulo con victoria si no se agotó nada. */
  gana?: true;
}

/**
 * Costos (valores de juego, ver cabecera). Las dos decisiones:
 *  - Estantes: uno = E -10, V -18; ambos = E -22, V -4.   (uno deja más E; ambos deja más V)
 *  - Ruta: atajo = E -30, V -6; balizas = E -8, V -34.    (atajo gasta E y ahorra V; balizas, al revés)
 * Presupuesto 50/50 y refugio V -3. Resultado por combinación (comprobado en tests):
 *  uno+atajo: E 10, V 23 gana · ambos+balizas: E 20, V 9 gana ·
 *  ambos+atajo: E -2 pierde por E · uno+balizas: V -2 pierde por V.
 */
export const REGLAS = {
  "estante-uno": { costo: { energia: -10, soporte_vital: -18 }, si: p => p.estantes === null, aplica: p => ({ ...p, estantes: "uno" }) },
  "estante-ambos": { costo: { energia: -22, soporte_vital: -4 }, si: p => p.estantes === null, aplica: p => ({ ...p, estantes: "ambos" }) },
  medidor: { costo: {}, si: p => p.estantes !== null, aplica: p => ({ ...p, medidor: true }) },
  atajo: { costo: { energia: -30, soporte_vital: -6 }, si: p => p.medidor && p.ruta === null, aplica: p => ({ ...p, ruta: "atajo" }) },
  balizas: { costo: { energia: -8, soporte_vital: -34 }, si: p => p.medidor && p.ruta === null, aplica: p => ({ ...p, ruta: "balizas" }) },
  garaje: { costo: {}, si: p => p.ruta !== null && !p.garaje, aplica: p => ({ ...p, garaje: true }) },
  refugio: { costo: { soporte_vital: -3 }, si: p => p.garaje && !p.refugio, aplica: p => ({ ...p, refugio: true }) },
  "revisar-cultivo": { costo: {}, si: p => p.refugio, aplica: p => p, gana: true },
} as const satisfies Record<string, Regla>;

export type AccionPolvo = keyof typeof REGLAS;

export function esAccionPolvo(accion: string): accion is AccionPolvo {
  return Object.hasOwn(REGLAS, accion);
}

/** La partida de C4: Iris en nivel 3 (dañada), Teo disponible, reservas de C4. */
export function partidaDePolvo(mision: MisionCultivo, semilla: string): GameState {
  const partida = crearPartida(semilla, {
    sitio: mision.sitio, dificultad: mision.dificultad, iaInicial: "danada", averiaInicial: "ia_base",
  });
  return {
    ...partida,
    objetivo: mision.objetivo,
    recursos: { ...RESERVAS_INICIALES },
    iaBase: "danada",
    equipos: { ...partida.equipos, ia_base: "averiado" },
    tripulacion: partida.tripulacion.map(m => m.id === "matematico" ? { ...m, disponible: true } : m),
  };
}

/** El recurso que esta acción dejaría en cero (para avisar antes de confirmarla), si lo hay. */
export function avisoPolvo(partida: GameState, accion: AccionPolvo): Resource | undefined {
  const costo: Costo = REGLAS[accion].costo;
  return (["energia", "soporte_vital"] as const).find(r => partida.recursos[r] + (costo[r] ?? 0) <= 0);
}

/** Hace una acción. null si todavía no toca (el niño no se salta pasos) o si el capítulo ya terminó. */
export function actuarPolvo(partida: GameState, polvo: Polvo, accion: AccionPolvo): { partida: GameState; polvo: Polvo } | null {
  const regla: Regla = REGLAS[accion];
  if (partida.resultado !== "en_curso" || !regla.si(polvo)) return null;
  const agota = avisoPolvo(partida, accion);
  const gastaTurno = Object.values(regla.costo).some(delta => delta < 0);
  const estado = gastaTurno ? { ...partida, tick: partida.tick + 1 } : partida;
  const conCosto = aplicarEfecto(estado, { inmediato: regla.costo, retrasado: {} }, `causa.polvo.${accion}`, accion);
  return {
    partida: { ...conCosto, resultado: agota ? "fallo" : regla.gana ? "exito" : "en_curso" },
    polvo: agota ? polvo : regla.aplica(polvo),
  };
}

/** Pares de decisión: cada opción se compara con la otra del mismo punto. */
const HERMANA: Partial<Record<AccionPolvo, AccionPolvo>> = {
  "estante-uno": "estante-ambos", "estante-ambos": "estante-uno", atajo: "balizas", balizas: "atajo",
};

/** Qué medidores suben y bajan frente a la otra opción del mismo punto (las flechas de la decisión). */
export function costoRelativoPolvo(accion: AccionPolvo): { sube: Resource[]; baja: Resource[] } | null {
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
