/** Pure rules of the arrival, kept apart from the drawing so they can be tested. */
type Punto = readonly [number, number, number];

/** Where the child starts and stops on the balcony (metres, toward the viewer). */
export const INICIO = 6.35;
export const BARANDA = 3.15;

/** Machines of the hangar that answer to a touch: the glowing point, and the close view (eye, target, share of the field). */
export const COSAS = {
  rover: { senal: [-5.6, -4.5, -19.4], ojo: [-1.9, 1.75, 2.6], mira: [-5.9, -5.7, -20.6], campo: .50 },
  robot: { senal: [5.4, -6.1, -17.6], ojo: [2.2, 1.75, 2.6], mira: [5.4, -7.0, -17.6], campo: .42 },
  grua: { senal: [4.5, -3.6, -32.5], ojo: [1.4, 1.9, 3.4], mira: [4.2, -4.3, -32.5], campo: .55 },
} as const satisfies Record<string, { senal: Punto; ojo: Punto; mira: Punto; campo: number }>;
export type CosaId = keyof typeof COSAS;
export const COSA_IDS = Object.keys(COSAS) as CosaId[];
/** The round hatch that leads from the hangar to the greenhouse. */
export const COMPUERTA: Punto = [12.1, -5.1, -30];

/** The greenhouse is its own module: axis of its aisle, and where she enters. */
export const EJE = -.45;
export const ENTRADA = 5.2;
export interface Lugar {
  /** Surface of the free cup where the sprout goes. */
  cama: Punto;
}
export const LUGARES = {
  agua: { cama: [.48, .558, 3.60] },
  puerta: { cama: [-1.38, .558, 1.70] },
  luz: { cama: [.48, .558, -.70] },
} as const satisfies Record<string, Lugar>;
export type LugarId = keyof typeof LUGARES;
export const LUGAR_IDS = Object.keys(LUGARES) as LugarId[];
/** Side of the aisle: 1 on the right, -1 on the left. */
export const ladoDe = (l: Lugar): 1 | -1 => (l.cama[0] > EJE ? 1 : -1);

export function mezcla(a: number, b: number, t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return a + (b - a) * u * u * (3 - 2 * u);
}

/** One full stride covers 0.62 m, so the boots do not slide. */
export function pasoDeCaminata(fase: number, velocidad: number, dt: number): number {
  return velocidad > 0 ? fase + velocidad * dt * 2 * Math.PI / .62 : 0;
}

export type Paso = "andar" | "asombro" | "hangar" | "cosa" | "dentro" | "elegir" | "ver" | "sala" | "plantar" | "regar" | "gotas" | "plantado";
export type Accion = "llegar" | "seguir" | "cosa" | "entrar" | "lugar" | "volver" | "ir" | "plantar" | "regar";
const PASOS: Record<Paso, Partial<Record<Accion, Paso>>> = {
  andar: { llegar: "asombro" },
  asombro: { seguir: "hangar" },
  hangar: { cosa: "cosa", entrar: "dentro" },
  cosa: { volver: "hangar" },
  dentro: { seguir: "elegir" },
  elegir: { lugar: "ver" },
  ver: { volver: "elegir", ir: "sala" },
  sala: { llegar: "plantar" },
  plantar: { plantar: "regar" },
  regar: { regar: "gotas" },
  gotas: { seguir: "plantado" },
  plantado: {},
};
export const avanzarLlegada = (paso: Paso, accion: Accion): Paso => PASOS[paso][accion] ?? paso;

/** The choice comes back in the final chapter. */
export const CLAVE_BROTE = "colonia.progress.brote";
export function guardarBrote(almacen: Pick<Storage, "setItem">, lugar: LugarId): void {
  try { almacen.setItem(CLAVE_BROTE, lugar); } catch { /* No space or blocked: the game goes on. */ }
}
export function leerBrote(almacen: Pick<Storage, "getItem">): LugarId | null {
  try {
    const v = almacen.getItem(CLAVE_BROTE);
    return LUGAR_IDS.find((id) => id === v) ?? null;
  } catch { return null; }
}
