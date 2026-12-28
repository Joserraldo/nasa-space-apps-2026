import type { Muestras } from "../../src/audio/muestras";

export interface Sonada { archivo: string; volumen: number; corteHz?: number; ritmo?: number; retrasoS?: number }
export interface LazoFalso { archivo: string; volumen: number; corteHz?: number; ajustes: { volumen: number; corteHz?: number }[]; parado: boolean }

/** Muestras falsas: anotan qué suena y cómo. `estado.cargadas = false` simula que las grabaciones aún no llegaron. */
export function muestrasFalsas(cargadas = true, duraciones: Record<string, number> = {}) {
  const estado = { cargadas };
  const sonadas: Sonada[] = [];
  const lazos: LazoFalso[] = [];
  const m: Muestras = {
    lista: () => estado.cargadas,
    duracion: (a) => (estado.cargadas ? duraciones[a] ?? 1 : null),
    una: (archivo, o) => { if (!estado.cargadas) return false; sonadas.push({ archivo, ...o }); return true; },
    lazo: (archivo, o) => {
      if (!estado.cargadas) return null;
      const l: LazoFalso = { archivo, ...o, ajustes: [], parado: false };
      lazos.push(l);
      return { ajustar: (volumen, corteHz) => { l.ajustes.push({ volumen, corteHz }); }, parar: () => { l.parado = true; } };
    },
  };
  const lazoDe = (archivo: string) => lazos.filter((l) => l.archivo === archivo).at(-1);
  const ultimoVolumen = (archivo: string) => { const l = lazoDe(archivo); return l?.ajustes.at(-1)?.volumen ?? l?.volumen; };
  return { m, estado, sonadas, lazos, lazoDe, ultimoVolumen };
}
