/** The way through chapter 2 once the house is up: which place comes after which, and what is still to be done in each. No scene: it only reads what the places tell. */
import type { Cosa as CosaEntrada } from "../../scenes/colonia/entrada/acciones";
import { haciaDonde } from "../../scenes/colonia/entrada/esclusa";
import type { Cual } from "../../scenes/colonia/entrada/medidas";

/**
 * `llega` she comes in with dust and looks round; `campo` panels and antenna; `esclusa` the storm is coming; `refugio`; `informe` the report leaves; `sello` the hatch holds the air.
 */
export type Tramo = "llega" | "campo" | "esclusa" | "refugio" | "informe" | "sello";
/** Where the story is when a game is taken up again. */
const TRAMOS: Record<string, Tramo> = {
  "c2-modulo1": "llega", "c2-modulo2": "campo", "c2-aviso": "esclusa", "c2-nia": "esclusa", "c2-tess": "esclusa", "c2-iris": "esclusa",
  "c2-dilema": "refugio", "c2-telemetria": "informe", "c2-viaje": "sello", "c2-tarea": "sello", "c2-respuesta": "sello",
};
export const tramoDe = (escena: string): Tramo | null => TRAMOS[escena] ?? null;

/** What to do now, `n` of it if it is counted, and where. */
export interface Paso<L> { clave: string; n?: number; en: L | null }

type Hoja = { abre: number; seguros: number };
export interface VeEntrada { presion: number; aguja: number; silba: boolean; /** 1 letting air in, -1 letting it out, 0 shut. */ valvula: number; /** She is on her way out. */ saliendo: boolean; afuera: Hoja; adentro: Hoja; limpio: number; conCasco: boolean; z: number }
/** Kilopascals from which the airlock is full, and under which it is empty. */
const LLENA = 63, VACIA = 2;
export const cerrada = (h: Hoja): boolean => h.abre === 0 && h.seguros === 1;
/** Open, or being opened: the air no longer counts. */
const cruzada = (h: Hoja): boolean => h.abre > 0;
const paso = <L>(clave: string, en: L | null, n?: number): Paso<L> => (n === undefined ? { clave, en } : { clave, en, n });

/** The things of the entrance, and the places she goes through. */
export type EnEntrada = CosaEntrada | "salida" | "esclusa" | "taller";
/** In from Mars, up to the room behind. `limpia`: the first time, the dust stays in the airlock. */
export function pasoDentro(e: VeEntrada, limpia: boolean): Paso<EnEntrada> | null {
  if (!cerrada(e.afuera)) return paso("cerrar", "afuera");
  if (limpia && e.limpio < .85 && e.presion < LLENA) return paso("limpiar", "cepillo");
  if (e.presion < LLENA) return e.silba && e.valvula > 0 ? { clave: "sube", en: null } : paso("aire", "valvula");
  // Shut a little before the end, the air left still holds the hatch.
  if (!e.silba && !cruzada(e.adentro) && haciaDonde(e.presion, false) > 0) return paso("aire", "valvula");
  return null;
}
/** Through the inner hatch, once it is wide open. */
const cruza = (e: VeEntrada): Paso<EnEntrada> => (e.adentro.abre < 1 ? paso("adentro", "adentro") : paso("cruza", "taller"));
export function pasoLlega(e: VeEntrada, dentro: boolean): Paso<EnEntrada> | null {
  const p = pasoDentro(e, true); if (p) return p;
  if (!dentro) return cruza(e);
  return e.conCasco ? paso("casco", "casco") : null;
}
/** And out again: helmet, inner hatch, air, outer hatch. */
export function pasoSale(e: VeEntrada, enEsclusa: boolean): Paso<EnEntrada> {
  if (e.afuera.abre === 1) return paso("salir", "salida");
  if (!e.conCasco) return paso("ponCasco", "casco");
  if (!enEsclusa && e.adentro.abre === 0) return paso("adentro", "adentro");
  if (!cerrada(e.adentro)) return paso("cierraAdentro", "adentro");
  return e.presion <= VACIA && (e.silba || haciaDonde(e.presion, true) > 0) ? paso("abrir", "afuera") : e.silba && e.valvula < 0 ? { clave: "baja", en: null } : paso("vaciar", "valvula");
}
export function pasoEsclusa(e: VeEntrada, dentro: boolean): Paso<EnEntrada> {
  return pasoDentro(e, false) ?? (dentro ? paso("tunel", "tunel") : cruza(e));
}
/** The needle has settled up there with both hatches shut: the seal holds. */
export const selloFirme = (e: VeEntrada): boolean => cerrada(e.afuera) && cerrada(e.adentro) && e.presion >= LLENA && !e.silba && Math.abs(e.aguja - e.presion) < 1;

/** The hatches shut, the air in, and then the needle is watched. With the inner hatch open there would be nothing to see. */
export function pasoSello(e: VeEntrada): Paso<EnEntrada> { return pasoDentro(e, false) ?? (cerrada(e.adentro) ? paso("sello", "valvula") : paso("cierraAdentro", "adentro")); }

export interface VeCampo { paneles: readonly { abre: number; polvo: number; deFrente: number }[]; parte: number; enlazada: boolean }
/** Part of the light that could be had from which the house has enough. */
export const BASTA = .5;
export function pasoCampo(c: VeCampo, luz: boolean): Paso<number | "antena"> | null {
  if (!luz) {
    const cerrado = c.paneles.findIndex((p) => p.abre < 1); if (cerrado >= 0) return paso("paneles", cerrado, c.paneles.filter((p) => p.abre >= 1).length);
    // The one that is turned farthest away, and then the dustiest.
    let peor = 0; c.paneles.forEach((p, i) => { if (p.deFrente < c.paneles[peor]!.deFrente) peor = i; }); if (c.paneles[peor]!.deFrente < .85) return paso("girar", peor);
    c.paneles.forEach((p, i) => { if (p.polvo > c.paneles[peor]!.polvo) peor = i; }); return paso("barrer", peor);
  }
  return c.enlazada ? null : paso("antena", "antena");
}

export interface VeRefugio { columnas: readonly { agua: number; llave: number }[]; puerta: number }
export function pasoRefugio(r: VeRefugio, celdas: number): Paso<number | "puerta"> | null {
  const faltan = r.columnas.flatMap((c, i) => (c.llave < .5 ? [i] : [])); if (faltan.length) return paso("bolsas", faltan[0]!, faltan.length);
  if (r.columnas.some((c) => c.agua < celdas)) return { clave: "llenando", en: null };
  return r.puerta < 1 ? paso("puerta", "puerta") : null;
}

/** Milliseconds to wait. With less motion nothing waits for a movement, but reading takes as long as ever: `leer` keeps the whole time. */
export const tarda = (ms: number, reducir: boolean, leer: boolean): number => (reducir && !leer ? Math.min(ms, 250) : ms);

/** What the key says over a thing of the entrance, as that thing is now. */
export function teclaEntrada(c: CosaEntrada, e: VeEntrada): string {
  const hoja = (h: Hoja, cual: Cual) => (h.abre > 0 ? "cerrar." : "abrir.") + cual;
  if (c === "afuera" || c === "adentro") return hoja(e[c], c);
  return c === "valvula" ? (e.silba ? "valvula" : haciaDonde(e.presion, e.saliendo) > 0 ? "aire" : "vaciar") : c === "casco" ? (e.conCasco ? "quitaCasco" : "ponCasco") : c;
}
