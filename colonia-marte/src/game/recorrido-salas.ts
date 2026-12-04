import { ocupa, type ZonaExplorable } from "./exploracion";
import { zonaDeSala } from "./zonas-explorables";
import type { SalaId } from "./salas";

type Punto = readonly [number, number, number];
export type SalidaSala = ZonaExplorable["accion"];

const salidas: Partial<Record<SalaId, SalidaSala>> = {
  "nave-puente": { ancla: [6.85, 1.35, 7.76], alcance: 1.05 },
  "nave-comun": { ancla: [7, 1.34, 11.78], alcance: 1.1 },
  "nave-refugio": { ancla: [3, 1.28, 7.78], alcance: 1.05 },
  "colonia-exterior": { ancla: [4.15, 1.3, 4.6], alcance: 1.65 },
  "colonia-refugio": { ancla: [3, 1.3, 5.8], alcance: 1.18 },
  "colonia-mapa": { ancla: [9, 1.36, 0.2], alcance: 1.15 },
  "colonia-reciclador": { ancla: [9, 1.34, .2], alcance: 1.19 },
  "colonia-invernadero": { ancla: [11.8, 1.4, 5], alcance: 1.15 },
  "colonia-despensa": { ancla: [15.8, 1.34, 5], alcance: 1.15 },
};

export function salidaDeSala(sala: SalaId): SalidaSala | undefined {
  return salidas[sala] ?? zonaDeSala(sala)?.accion;
}

export interface TrasladoSala {
  origen: SalaId;
  destino: SalaId;
  escena: string;
  sello: string;
}

export function nuevoTraslado(origen: SalaId, destino: SalaId, escena: string, sello: string): TrasladoSala | undefined {
  return origen !== destino && zonaDeSala(origen) && zonaDeSala(destino) && salidaDeSala(origen)
    ? { origen, destino, escena, sello } : undefined;
}

export const CLAVE_TRASLADO = "colonia.progress.traslado";
export function cargarTraslado(storage: Pick<Storage, "getItem">, destino: SalaId, escena: string, sello: string) {
  try {
    const dato = JSON.parse(storage.getItem(CLAVE_TRASLADO) ?? "null") as TrasladoSala | null;
    if (!dato || dato.destino !== destino || dato.escena !== escena || dato.sello !== sello) return undefined;
    return nuevoTraslado(dato.origen, destino, escena, sello);
  } catch { return undefined; }
}

export function guardarTraslado(storage: Pick<Storage, "setItem" | "removeItem">, traslado?: TrasladoSala) {
  try {
    if (traslado) storage.setItem(CLAVE_TRASLADO, JSON.stringify(traslado));
    else storage.removeItem(CLAVE_TRASLADO);
  } catch { /* Explorar funciona sin almacenamiento. */ }
}

/** Busca un punto accesible antes de señalar la puerta. Sin mutar la simulación ni mover por el niño. */
export function siguienteMarca(zona: ZonaExplorable, desde: Punto, salida: SalidaSala): Punto {
  const [x, y, z] = salida.ancla;
  const [sx, , sz] = desde;
  const recto = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .045);
    for (let i = 1; i <= n; i++) if (!ocupa(zona, ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  };
  if (Math.hypot(sx - x, sz - z) <= salida.alcance || recto(sx, sz, x, z)) return salida.ancla;
  const nodos: Array<[number, number, number]> = [[sx, sz, -1]];
  const vistos = new Set<string>(["0:0"]);
  let destino = -1;
  for (let i = 0; i < nodos.length; i++) {
    const [a, b] = nodos[i]!;
    if (Math.hypot(a - x, b - z) <= salida.alcance - .13) { destino = i; break; }
    for (const [dx, dz] of [[.24, 0], [-.24, 0], [0, .24], [0, -.24]] as const) {
      const m = a + dx, n = b + dz, clave = `${Math.round((m - sx) / .24)}:${Math.round((n - sz) / .24)}`;
      if (!vistos.has(clave) && recto(a, b, m, n)) { vistos.add(clave); nodos.push([m, n, i]); }
    }
  }
  if (destino < 0) return salida.ancla;
  const camino: Array<[number, number, number]> = [];
  for (let i = destino; i > 0; i = nodos[i]![2]) camino.push(nodos[i]!);
  for (const [a, b] of camino) if (recto(sx, sz, a, b) && Math.hypot(a - sx, b - sz) >= .12) return [a, y, b];
  return salida.ancla;
}
