export interface Credito { titulo: string | { en: string; es: string }; autor: string; licencia: string; enlace: string; modificado: boolean }
export const IDIOMAS: ("en" | "es")[];
export function pideCredito(e: { licencia: string }): boolean;
export function creditos(entradas: unknown[]): { obligados: Credito[]; otros: Credito[]; porConfirmar: string[] };
export function textoCreditos(entradas: unknown[], idioma: "en" | "es"): string;
