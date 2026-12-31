/**
 * What there is to do now, in each of the first three chapters: one short line that is always in sight, and the place it speaks of. Pure rules, apart from the drawing.
 * The world stays open: whatever she does first counts, and the line goes on to the next thing that is still to be done.
 */
import type { Hallazgo, Viaje } from "../scenes/nave/viaje";

/** `clave` is the text (`objetivo.<clave>`); `en`, the place to point at; `van` of `de`, how much of it is done. */
export interface Objetivo<Lugar extends string = string> { clave: string; en: Lugar | null; van?: number; de?: number; /** It comes before the one that was there is done: nothing is crossed out. */ urge?: boolean }
export type LugarNave = "ventana" | "rumbo" | "escotilla" | "huerta" | "bolsa" | "marco" | "refugio" | "mensaje" | "algo";
/** Finds that make the ship known: the Sun wakes up after them (viaje.ts). */
export const CONOCER = 5;

/** `lleva`: she has a bag of water in her arms. */
export function objetivoNave(v: Pick<Viaje, "hallazgos" | "brote" | "bolsas" | "clima">, lleva: boolean): Objetivo<LugarNave> {
  const ve = (h: Hallazgo) => v.hallazgos.includes(h), puestas = v.bolsas.filter(Boolean).length, de = v.bolsas.length;
  if (v.clima === "aviso" && puestas < de) return lleva ? { clave: "nave.marco", en: "marco", van: puestas, de, urge: true } : { clave: "nave.bolsas", en: "bolsa", van: puestas, de, urge: true };
  if (v.clima === "aviso" || v.clima === "tormenta") return { clave: "nave.refugio", en: "refugio", urge: true };
  if (v.clima === "paso") return { clave: "nave.mensaje", en: "mensaje" };
  if (!ve("ventana")) return { clave: "nave.ventana", en: "ventana" };
  if (!ve("rumbo")) return { clave: "nave.rumbo", en: "rumbo" };
  if (!ve("escotilla")) return { clave: "nave.escotilla", en: "escotilla" };
  if (v.brote === "mano" || v.brote === "suelto" || v.brote === "mochila") return { clave: "nave.hogar", en: "huerta" };
  return { clave: "nave.descubre", en: "algo", van: Math.min(CONOCER, v.hallazgos.length), de: CONOCER };
}

export type EtapaExterior = "suelo" | "viene" | "casa" | "puerta";
/** `probados`: places where the ball has already told how level the ground is. */
export function objetivoExterior(etapa: EtapaExterior, probados: number, elegido: boolean): Objetivo<"sitio" | "valvula" | "puerta"> | null {
  if (etapa === "viene") return null;
  if (etapa === "casa") return { clave: "exterior.casa", en: "valvula" };
  if (etapa === "puerta") return { clave: "exterior.puerta", en: "puerta" };
  if (elegido) return null;
  return probados < 3 ? { clave: "exterior.suelo", en: "sitio", van: probados, de: 3 } : { clave: "exterior.elige", en: null };
}

const LLEGADA: Record<string, string> = { hangar: "hangar", elegir: "elegir", ver: "elegir", plantar: "plantar", regar: "regar" };
/** While she walks, the line under the picture already says where to. */
export const objetivoLlegada = (paso: string): Objetivo | null => (LLEGADA[paso] ? { clave: `llegada.${LLEGADA[paso]}`, en: null } : null);
