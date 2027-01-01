/**
 * Que la colonia se acuerde: guarda y recupera lo que la niña hizo con las manos.
 * Funciones puras (el almacén se recibe de afuera) y sin Three.js. Conectarlo a las escenas es otra tarea.
 *
 * - Un solo texto JSON con número de versión. Una partida vieja se abre igual y lo que falta vuelve a su valor inicial.
 * - Un guardado roto, a medias o con valores imposibles no rompe el juego: `leer` siempre devuelve una colonia usable.
 * - La clave cuelga de `colonia.progress.`, así «Reset progress» (Ajustes) también la borra, y `guardado.borrar` la quita.
 *
 * Lo que se guarda y de dónde sale cada forma:
 *   paneles   → `Panel` de `energia-solar.ts` (abierto, giro, inclinación y polvo)
 *   casa      → cuánto está inflada (0 plegada, 1 inflada)
 *   antena    → hacia dónde apunta (`Rumbo` de `antena.ts`)
 *   soporte   → niveles y llaves del soporte vital (`Vital` de `soporte-vital.ts`, PR #494); se guarda por nombre de campo
 *   refugio   → las columnas de bolsas de agua (`Columna` de la escena del refugio)
 *   cultivo   → el `Estado` de `cultivo-hidroponico.ts`
 *   piedras   → las piedras que se movieron, por nombre y posición
 */
import { crearPanel, POLVO_MAXIMO, type Panel } from "./energia-solar";
import type { Rumbo } from "./antena";
import type { Estado as Cultivo } from "./cultivo-hidroponico";

/** Cambia el número cuando la forma del guardado deja de poder leerse con `limpiar`. */
export const VERSION_COLONIA = 1;
export const CLAVE_COLONIA = "colonia.progress.colonia";
/** Un guardado más grande que esto se ignora: no es nuestro o está corrupto. */
export const MAX_BYTES = 200_000;
const MAX_PANELES = 12, MAX_COLUMNAS = 24, MAX_PIEDRAS = 200;

export interface ColumnaGuardada { baja: number; enganchada: boolean; llave: number; agua: number }
export interface PiedraMovida { id: string; x: number; z: number }
/** Campos sueltos del soporte vital: números y sí/no, por nombre. */
export type CamposVital = Record<string, number | boolean>;

export interface ColoniaGuardada {
  version: typeof VERSION_COLONIA;
  paneles: Panel[];
  casa: { inflada: number };
  antena: Rumbo;
  soporteVital: CamposVital;
  refugio: { columnas: ColumnaGuardada[] };
  /** `null` si todavía no se sembró nada: la escena arma el suyo. */
  cultivo: Cultivo | null;
  piedras: PiedraMovida[];
}

/** Campos del soporte vital que se guardan, con su tipo y su rango. Lo que no esté aquí se descarta. */
export const CAMPOS_VITAL = {
  personas: ["n", 0, 20], limpiaL: ["n", 0, 1e5], limpiaMaxL: ["n", 0, 1e5], usadaL: ["n", 0, 1e5], usadaMaxL: ["n", 0, 1e5],
  orinaL: ["n", 0, 1e5], salmueraL: ["n", 0, 1e5], solidosL: ["n", 0, 1e5], sinProcesarL: ["n", 0, 1e5], alAireL: ["n", 0, 1e6],
  electrolizadoL: ["n", 0, 1e6], bolsaSalmuera: ["n", 0, 1], tubosConectados: ["b"], llaveAbierta: ["b"], salmueraEncendido: ["b"],
  generadorEncendido: ["b"], limpiezaEncendida: ["b"], filtroAire: ["n", 0, 1], potenciaW: ["n", 0, 1e6], oxigenoGeneradoGH: ["n", 0, 1e5],
  reactorEncendido: ["b"], co2ReactorG: ["n", 0, 1e9], h2ReactorG: ["n", 0, 1e9], metanoG: ["n", 0, 1e9], aguaReactorL: ["n", 0, 1e6],
} as const satisfies Record<string, readonly ["n", number, number] | readonly ["b"]>;

// ---------------------------------------------------------------- valores iniciales

export function coloniaInicial(): ColoniaGuardada {
  return {
    version: VERSION_COLONIA,
    // Plegados: en una colonia nueva la niña todavía no abrió ninguno.
    paneles: [crearPanel({ desplegado: 0 }), crearPanel({ desplegado: 0 })],
    casa: { inflada: 0 },
    antena: { azimutGrados: 0, elevacionGrados: 0 },   // mira al horizonte hasta que la niña la apunte
    soporteVital: {},
    refugio: { columnas: [] },
    cultivo: null,
    piedras: [],
  };
}

// ---------------------------------------------------------------- limpiar

const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const num = (x: unknown, a: number, b: number, defecto: number): number =>
  typeof x === "number" && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : defecto;
const azimut = (x: unknown, defecto: number): number =>
  typeof x === "number" && Number.isFinite(x) ? ((x % 360) + 360) % 360 : defecto;

function limpiarPanel(x: unknown): Panel {
  const base = crearPanel({ desplegado: 0 });
  if (!esObjeto(x)) return base;
  return {
    areaM2: num(x.areaM2, 0.1, 1000, base.areaM2),
    eficiencia: num(x.eficiencia, 0.01, 0.6, base.eficiencia),
    inclinacionGrados: num(x.inclinacionGrados, 0, 90, base.inclinacionGrados),
    azimutGrados: azimut(x.azimutGrados, base.azimutGrados),
    desplegado: num(x.desplegado, 0, 1, base.desplegado),
    polvo: num(x.polvo, 0, POLVO_MAXIMO, base.polvo),
  };
}

function limpiarColumna(x: unknown): ColumnaGuardada {
  const c = esObjeto(x) ? x : {};
  return { baja: num(c.baja, 0, 1, 0), enganchada: c.enganchada === true, llave: num(c.llave, 0, 1, 0), agua: num(c.agua, 0, 3, 0) };
}

function limpiarPiedra(x: unknown): PiedraMovida | null {
  if (!esObjeto(x) || typeof x.id !== "string" || x.id === "" || x.id.length > 64) return null;
  if (typeof x.x !== "number" || typeof x.z !== "number" || !Number.isFinite(x.x) || !Number.isFinite(x.z)) return null;
  return { id: x.id, x: Math.max(-1e4, Math.min(1e4, x.x)), z: Math.max(-1e4, Math.min(1e4, x.z)) };
}

function limpiarVital(x: unknown): CamposVital {
  const salida: CamposVital = {};
  if (!esObjeto(x)) return salida;
  for (const [campo, regla] of Object.entries(CAMPOS_VITAL) as [string, readonly ["n", number, number] | readonly ["b"]][]) {
    const v = x[campo];
    if (regla[0] === "b") { if (typeof v === "boolean") salida[campo] = v; }
    else if (typeof v === "number" && Number.isFinite(v)) salida[campo] = Math.min(regla[2], Math.max(regla[1], v));
  }
  return salida;
}

/**
 * Un cultivo guardado se acepta solo si tiene la forma mínima del `Estado` y todos sus números son finitos;
 * si no, se descarta (vuelve a `null`) y la escena arma uno nuevo.
 */
export function cultivoValido(x: unknown): x is Cultivo {
  if (!esObjeto(x) || !esObjeto(x.sala) || !Array.isArray(x.bandejas) || !Array.isArray(x.estantes)) return false;
  if (typeof x.horaDelDia !== "number" || typeof x.bebidoL !== "number") return false;
  if (x.bandejas.length > 200 || x.estantes.length > 50) return false;
  const finito = (v: unknown): boolean => {
    if (typeof v === "number") return Number.isFinite(v);
    if (Array.isArray(v)) return v.every(finito);
    if (esObjeto(v)) return Object.values(v).every(finito);
    return true;
  };
  const bandejaOk = (b: unknown) => esObjeto(b) && typeof b.cultivo === "string" && typeof b.estante === "number" && typeof b.masaG === "number";
  const estanteOk = (e: unknown) => esObjeto(e) && typeof e.litros === "number" && typeof e.bomba === "boolean";
  return x.bandejas.every(bandejaOk) && x.estantes.every(estanteOk) && typeof x.sala.co2ppm === "number" && finito(x);
}

/**
 * Convierte cualquier cosa en una colonia usable: lo válido se conserva (recortado a su rango) y lo demás
 * vuelve a su valor inicial. Nunca lanza.
 */
export function limpiar(entrada: unknown): ColoniaGuardada {
  const ini = coloniaInicial();
  if (!esObjeto(entrada)) return ini;
  const paneles = Array.isArray(entrada.paneles) && entrada.paneles.length > 0
    ? entrada.paneles.slice(0, MAX_PANELES).map(limpiarPanel) : ini.paneles;
  const casa = esObjeto(entrada.casa) ? { inflada: num(entrada.casa.inflada, 0, 1, 0) } : ini.casa;
  const antena = esObjeto(entrada.antena)
    ? { azimutGrados: azimut(entrada.antena.azimutGrados, 0), elevacionGrados: num(entrada.antena.elevacionGrados, 0, 90, 0) }
    : ini.antena;
  const columnas = esObjeto(entrada.refugio) && Array.isArray(entrada.refugio.columnas)
    ? entrada.refugio.columnas.slice(0, MAX_COLUMNAS).map(limpiarColumna) : [];
  const piedras = Array.isArray(entrada.piedras)
    ? entrada.piedras.slice(0, MAX_PIEDRAS).map(limpiarPiedra).filter((p): p is PiedraMovida => p !== null) : [];
  return {
    version: VERSION_COLONIA, paneles, casa, antena,
    soporteVital: limpiarVital(entrada.soporteVital),
    refugio: { columnas },
    cultivo: cultivoValido(entrada.cultivo) ? structuredClone(entrada.cultivo) : null,
    piedras,
  };
}

// ---------------------------------------------------------------- guardar y cargar

/** El texto que se guarda. Pasa por `limpiar` para no escribir nunca algo que después no se pueda leer. */
export function serializar(c: ColoniaGuardada): string { return JSON.stringify(limpiar(c)); }

/**
 * Lee un guardado. Un texto de otra versión más nueva, vacío, cortado o que no es JSON da la colonia inicial;
 * una versión vieja (o sin número) se abre con lo que tenga.
 */
export function leer(texto: string | null | undefined): ColoniaGuardada {
  if (!texto || texto.length > MAX_BYTES) return coloniaInicial();
  let valor: unknown;
  try { valor = JSON.parse(texto); } catch { return coloniaInicial(); }
  if (!esObjeto(valor)) return coloniaInicial();
  if (typeof valor.version === "number" && valor.version > VERSION_COLONIA) return coloniaInicial();
  return limpiar(valor);
}

export function guardarColonia(almacen: Pick<Storage, "setItem">, colonia: ColoniaGuardada): void {
  try { almacen.setItem(CLAVE_COLONIA, serializar(colonia)); } catch { /* Sin espacio o bloqueado: se sigue jugando. */ }
}

export function cargarColonia(almacen: Pick<Storage, "getItem">): ColoniaGuardada {
  try { return leer(almacen.getItem(CLAVE_COLONIA)); } catch { return coloniaInicial(); }
}

/** «Borrar el avance»: la colonia vuelve a empezar. */
export function borrarColonia(almacen: Pick<Storage, "removeItem">): void {
  try { almacen.removeItem(CLAVE_COLONIA); } catch { /* Nada que hacer. */ }
}
