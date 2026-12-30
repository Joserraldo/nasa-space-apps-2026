/**
 * The trip as the child makes it: what was found, where the sprout lives, how the storm shelter was built. Pure rules, apart from the drawing.
 * Nothing here says in which order: the ship is open, and a decision changes the result, never forces to start again.
 */
export const HALLAZGOS = ["ventana", "rumbo", "dibujos", "escotilla", "camas", "huerta", "canilla", "cinta", "rejilla", "refugio"] as const;
export type Hallazgo = (typeof HALLAZGOS)[number];
/** Which side of the hatch each one is on. */
export const EN_PUENTE: readonly Hallazgo[] = ["ventana", "rumbo", "dibujos", "escotilla"];
/** On the pack: while both hands carry a bag of water. */
export type LugarBrote = "mano" | "mochila" | "suelto" | "ventana" | "huerta" | "cama";
export type Clima = "calma" | "aviso" | "tormenta" | "paso";
export const MARCOS = 6;

export interface Viaje {
  hallazgos: Hallazgo[];
  brote: LugarBrote;
  /** Which frames of the shelter hold a bag of water. */
  bolsas: boolean[];
  clima: Clima;
  /** Seconds left of the present weather. */
  falta: number;
  /** Seconds since the hatch opened. */
  abierta: number;
  /** What the meter of the wrist has counted, from 0 to 1. */
  dosis: number;
  mensaje: boolean;
}
export const nuevoViaje = (): Viaje => ({ hallazgos: [], brote: "mano", bolsas: Array.from({ length: MARCOS }, () => false), clima: "calma", falta: 0, abierta: 0, dosis: 0, mensaje: false });

/** From the warning of the satellites to the first particles, and how long they rain. In the real Sun: 15 to 60 minutes, and days. */
export const AVISO = 80, TORMENTA = 26;
/** Finds needed before the Sun wakes up, or the time it waits for whoever goes slowly. */
const SUFICIENTES = 5, PACIENCIA = 150;

export const puestas = (v: Viaje): number => v.bolsas.filter(Boolean).length;
export const abrio = (v: Viaje): boolean => v.hallazgos.includes("escotilla");
/** Share of the radiation that still gets in: the hull stops some, and each bag of water some more. */
export const pasa = (v: Viaje, enRefugio: boolean): number => (enRefugio ? .62 - .085 * puestas(v) : 1);

export function descubrir(v: Viaje, h: Hallazgo): boolean {
  if (v.hallazgos.includes(h)) return false;
  v.hallazgos.push(h);
  return true;
}
export type Suceso = "aviso" | "tormenta" | "paso";
/** Time goes by. Returns what has just begun, if anything. */
export function transcurrir(v: Viaje, dt: number, enRefugio: boolean): Suceso | null {
  if (v.clima === "calma") {
    if (!abrio(v)) return null;
    v.abierta += dt;
    if (v.abierta < 20 || (v.hallazgos.length < SUFICIENTES && v.abierta < PACIENCIA)) return null;
    v.clima = "aviso"; v.falta = AVISO;
    return "aviso";
  }
  if (v.clima === "paso") return null;
  v.falta = Math.max(0, v.falta - dt);
  if (v.clima === "tormenta") v.dosis = Math.min(1, v.dosis + (dt / TORMENTA) * pasa(v, enRefugio));
  if (v.falta > 0) return null;
  if (v.clima === "aviso") { v.clima = "tormenta"; v.falta = TORMENTA; return "tormenta"; }
  v.clima = "paso";
  return "paso";
}
/** She is ready before time: the storm does not make anybody wait. */
export function adelantar(v: Viaje): void { if (v.clima === "aviso") v.falta = Math.min(v.falta, 4); }

export const CLAVE_VIAJE = "colonia.progress.viaje";
export function guardarViaje(a: Pick<Storage, "setItem">, v: Viaje): void { try { a.setItem(CLAVE_VIAJE, JSON.stringify(v)); } catch { /* No space or blocked: the game goes on. */ } }
export function leerViaje(a: Pick<Storage, "getItem">): Viaje | null {
  try {
    const v = JSON.parse(a.getItem(CLAVE_VIAJE) ?? "null") as Partial<Viaje> | null, base = nuevoViaje();
    if (!v || !Array.isArray(v.hallazgos) || !Array.isArray(v.bolsas) || v.bolsas.length !== MARCOS) return null;
    const clima: Clima = v.clima === "paso" ? "paso" : "calma";      // a storm half way begins again, with its warning
    return { ...base, hallazgos: HALLAZGOS.filter((h) => v.hallazgos!.includes(h)), brote: v.brote === "ventana" || v.brote === "huerta" || v.brote === "cama" ? v.brote : "mano", bolsas: v.bolsas.map(Boolean), clima, dosis: clima === "paso" ? Math.min(1, Math.max(0, Number(v.dosis) || 0)) : 0, mensaje: v.mensaje === true };
  } catch { return null; }
}
