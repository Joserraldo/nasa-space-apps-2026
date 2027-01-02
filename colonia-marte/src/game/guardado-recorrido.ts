/**
 * Where she was on the walk of chapter 2, to go on from there after closing the game. What the colony keeps for later chapters (panels, dish, water bags) goes in
 * `guardado-colonia.ts`; here is only what this walk needs: the stretch, the place she stood, the airlock and what had already been told.
 * It hangs from `colonia.progress.`, so «Reset progress» clears it too. Anything broken or impossible reads as nothing saved, and the stretch begins again.
 */
import { cargarColonia, guardarColonia, type ColumnaGuardada } from "./guardado-colonia";
import { POLVO_MAXIMO } from "./energia-solar";

export const CLAVE_RECORRIDO = "colonia.progress.recorrido";
const TRAMOS = ["llega", "campo", "esclusa", "refugio", "informe", "sello"] as const;
export interface PanelDejado { abre: number; az: number; polvo: number }
export interface Recorrido {
  tramo: (typeof TRAMOS)[number];
  /** Metres of the place she is in, and radians. */
  ella: { x: number; z: number; rumbo: number };
  entrada?: { presion: number; afuera: boolean; adentro: boolean; conCasco: boolean; limpio: number; dentro: boolean; sale: boolean };
  /** `az` as the scenes turn; dust from 0 to 1. */
  campo?: { luz: boolean; vuelve: boolean; enlazada: boolean; paneles: PanelDejado[]; antena: { az: number; el: number } };
  /** How the panels stay outside while she is in another place, once she has been out to them. */
  paneles?: PanelDejado[];
  refugio?: { puerta: boolean; bajo: boolean; pasada: boolean; columnas: ColumnaGuardada[] };
}
/** What it belongs to: with the story anywhere else it is out of date. */
export interface De { escena: string; sitio: string }

const G = 180 / Math.PI, grados = (az: number) => (((180 - az * G) % 360) + 360) % 360, radianes = (a: number) => (180 - a) / G;
const obj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const n = (x: unknown, a: number, b: number): x is number => typeof x === "number" && x >= a && x <= b;
const si = (o: Record<string, unknown>, ...k: string[]) => k.every((c) => typeof o[c] === "boolean");

export function guardarRecorrido(almacen: Pick<Storage, "getItem" | "setItem">, de: De, r: Recorrido): void {
  try {
    const { campo, refugio } = r, colonia = cargarColonia(almacen);
    if (campo) { colonia.paneles = campo.paneles.map((p, i) => ({ ...(colonia.paneles[i] ?? colonia.paneles[0]!), azimutGrados: grados(p.az), desplegado: p.abre, polvo: p.polvo * POLVO_MAXIMO })); colonia.antena = { azimutGrados: grados(campo.antena.az), elevacionGrados: campo.antena.el * G }; colonia.casa = { inflada: 1 }; }
    if (refugio) colonia.refugio = { columnas: refugio.columnas.map(({ baja, enganchada, llave, agua }) => ({ baja, enganchada, llave, agua })) };
    if (campo || refugio) guardarColonia(almacen, colonia);
    almacen.setItem(CLAVE_RECORRIDO, JSON.stringify({ v: 1, ...de, tramo: r.tramo, ella: r.ella, ...(r.entrada && { entrada: r.entrada }),
      // The panels are kept on the way from the field to the next time she goes out.
      ...(r.paneles && { salio: true }), ...(campo && { campo: { luz: campo.luz, vuelve: campo.vuelve, enlazada: campo.enlazada } }), ...(refugio && { refugio: { puerta: refugio.puerta, bajo: refugio.bajo, pasada: refugio.pasada } }) }));
  } catch { /* No room, or blocked: the game goes on. */ }
}

export function cargarRecorrido(almacen: Pick<Storage, "getItem">, de: De): Recorrido | null {
  try {
    const x: unknown = JSON.parse(almacen.getItem(CLAVE_RECORRIDO) ?? "null");
    if (!obj(x) || x.v !== 1 || x.escena !== de.escena || x.sitio !== de.sitio || !TRAMOS.includes(x.tramo as Recorrido["tramo"]) || !obj(x.ella)) return null;
    const { x: ex, z, rumbo } = x.ella; if (!n(ex, -200, 200) || !n(z, -200, 200) || !n(rumbo, -1e4, 1e4)) return null;
    const r: Recorrido = { tramo: x.tramo as Recorrido["tramo"], ella: { x: ex, z, rumbo } }, colonia = cargarColonia(almacen), e = x.entrada, c = x.campo, f = x.refugio;
    const paneles = colonia.paneles.map((p) => ({ abre: p.desplegado, az: radianes(p.azimutGrados), polvo: p.polvo / POLVO_MAXIMO })); // Those of a new colony, or of another time through the chapter, are not hers.
    if (x.salio === true && paneles.every((p) => p.abre >= 1)) r.paneles = paneles;
    if (r.tramo === "refugio") { if (!obj(f) || !si(f, "puerta", "bajo", "pasada") || !colonia.refugio.columnas.length) return null; r.refugio = { puerta: f.puerta === true, bajo: f.bajo === true, pasada: f.pasada === true, columnas: colonia.refugio.columnas }; }
    else if (r.tramo === "campo" || r.tramo === "informe") {
      if (!obj(c) || !si(c, "luz", "vuelve", "enlazada")) return null;
      r.campo = { luz: c.luz === true, vuelve: c.vuelve === true, enlazada: c.enlazada === true, paneles, antena: { az: radianes(colonia.antena.azimutGrados), el: colonia.antena.elevacionGrados / G } };
    } else { if (!obj(e) || !n(e.presion, 0, 110) || !n(e.limpio, 0, 1) || !si(e, "afuera", "adentro", "conCasco", "dentro", "sale") || (e.afuera && e.adentro)) return null; r.entrada = { presion: e.presion, limpio: e.limpio, afuera: e.afuera === true, adentro: e.adentro === true, conCasco: e.conCasco === true, dentro: e.dentro === true, sale: e.sale === true }; }
    return r;
  } catch { return null; }
}
export function borrarRecorrido(almacen: Pick<Storage, "removeItem">): void { try { almacen.removeItem(CLAVE_RECORRIDO); } catch { /* Nothing to do. */ } }
