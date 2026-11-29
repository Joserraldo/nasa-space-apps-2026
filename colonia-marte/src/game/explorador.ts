/**
 * Explorador: el niño que juega. Hoy solo guarda el color de su traje (Eva es el niño con el traje puesto).
 * Los colores salen de la maqueta `docs/diseno-ui-v2/perfil/index.html` («Color de tu traje», cinco botones).
 * La maqueta no pone nombre a los colores: los ids usan los de su paleta CSS (--ambar, --oxido, --bruma) y dos nuevos.
 * Teñir el traje de Eva es trabajo visual (Paula); aquí solo se decide y se guarda el color.
 * Se guarda aparte de `colonia.progress.*` para que «Reset progress» no borre el perfil.
 */

export const COLORES_TRAJE = [
  { id: "ambar", hex: "#f2b544" },
  { id: "celeste", hex: "#4cc4ff" },
  { id: "oxido", hex: "#c96a3c" },
  { id: "verde", hex: "#7fb069" },
  { id: "bruma", hex: "#8db0d0" },
] as const;

export type ColorElegible = (typeof COLORES_TRAJE)[number]["id"];
/** `blanco` = traje sin teñir: es como Eva se ve hoy y el valor de los perfiles sin color. No se ofrece en el perfil. */
export type ColorTraje = ColorElegible | "blanco";

export const COLOR_TRAJE_DEFECTO: ColorTraje = "blanco";
/** El que la maqueta deja marcado al crear un explorador nuevo. */
export const COLOR_TRAJE_INICIAL: ColorElegible = "celeste";
export const HEX_TRAJE_BLANCO = "#ffffff";

export interface Explorador { version: 1; colorTraje: ColorTraje }

export const CLAVE_EXPLORADOR = "colonia.explorador";

export function esColorTraje(valor: unknown): valor is ColorTraje {
  return valor === "blanco" || COLORES_TRAJE.some(c => c.id === valor);
}

export function exploradorNuevo(colorTraje: ColorTraje = COLOR_TRAJE_DEFECTO): Explorador {
  return { version: 1, colorTraje };
}

/** Lee datos guardados de cualquier forma: lo que no sirve (o falta) queda en el valor por defecto. Nunca lanza. */
export function leerExplorador(datos: unknown): Explorador {
  const color = typeof datos === "object" && datos !== null ? (datos as { colorTraje?: unknown }).colorTraje : undefined;
  return exploradorNuevo(esColorTraje(color) ? color : COLOR_TRAJE_DEFECTO);
}

/** Devuelve otro explorador con el color cambiado; un id desconocido lo deja igual. */
export function conColorTraje(explorador: Explorador, color: string): Explorador {
  return esColorTraje(color) ? { ...explorador, colorTraje: color } : explorador;
}

/** El color de traje que debe pintarse, en hexadecimal (para teñir a Eva). */
export function hexTraje(explorador: Explorador): string {
  return COLORES_TRAJE.find(c => c.id === explorador.colorTraje)?.hex ?? HEX_TRAJE_BLANCO;
}

/** Clave i18n del nombre del color, para mostrarlo en el perfil. */
export function claveNombreColor(color: ColorTraje): string {
  return `explorador.traje.${color}`;
}

export function cargarExplorador(almacen: Pick<Storage, "getItem">): Explorador {
  try { return leerExplorador(JSON.parse(almacen.getItem(CLAVE_EXPLORADOR) ?? "null")); } catch { return exploradorNuevo(); }
}

export function guardarExplorador(almacen: Pick<Storage, "setItem">, explorador: Explorador): void {
  try { almacen.setItem(CLAVE_EXPLORADOR, JSON.stringify(explorador)); } catch { /* Sin espacio o bloqueado: se sigue jugando. */ }
}
