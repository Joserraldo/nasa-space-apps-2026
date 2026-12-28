/**
 * Los efectos de cada área, juntos en un solo archivo (`efectos/<área>.pak`) con su índice, en vez de decenas de archivos sueltos.
 * El empaquetado lo hace `tools/empaquetar-audio.ts` al construir (`npm run build`); aquí está el formato y el cargador del juego.
 *
 * Formato: 4 bytes con el largo del índice (little-endian), el índice en JSON (`{ "nombre.m4a": [desde, largo] }`, con `desde`
 * contado a partir de donde terminan el largo y el índice) y después los archivos uno detrás de otro.
 *
 * En desarrollo (`npm run dev`) no hay paquetes: el cargador los pide, ve que no existen y abre cada archivo suelto de `public/`.
 */
import type { Cargar } from "./grabados";

export type Indice = Record<string, [number, number]>;

const codificador = new TextEncoder(), decodificador = new TextDecoder();

export function codificarPaquete(archivos: readonly { nombre: string; datos: Uint8Array }[]): Uint8Array {
  const indice: Indice = {};
  let desde = 0;
  for (const a of archivos) { indice[a.nombre] = [desde, a.datos.length]; desde += a.datos.length; }
  const cabecera = codificador.encode(JSON.stringify(indice));
  const salida = new Uint8Array(4 + cabecera.length + desde);
  new DataView(salida.buffer).setUint32(0, cabecera.length, true);
  salida.set(cabecera, 4);
  let pos = 4 + cabecera.length;
  for (const a of archivos) { salida.set(a.datos, pos); pos += a.datos.length; }
  return salida;
}

export interface Paquete { indice: Indice; base: number; datos: ArrayBuffer }

/** Abre un paquete; devuelve null si no tiene la forma esperada. */
export function abrirPaquete(datos: ArrayBuffer): Paquete | null {
  try {
    if (datos.byteLength < 4) return null;
    const largo = new DataView(datos).getUint32(0, true);
    if (largo <= 0 || 4 + largo > datos.byteLength) return null;
    const indice = JSON.parse(decodificador.decode(new Uint8Array(datos, 4, largo))) as Indice;
    if (typeof indice !== "object" || indice === null) return null;
    return { indice, base: 4 + largo, datos };
  } catch { return null; }
}

/** Los bytes de un archivo del paquete, o null si no está o se sale del paquete. */
export function sacar(p: Paquete, nombre: string): ArrayBuffer | null {
  const lugar = Object.hasOwn(p.indice, nombre) ? p.indice[nombre] : undefined;
  if (!lugar) return null;
  const [desde, largo] = lugar;
  if (!Number.isInteger(desde) || !Number.isInteger(largo) || desde < 0 || largo <= 0 || p.base + desde + largo > p.datos.byteLength) return null;
  return p.datos.slice(p.base + desde, p.base + desde + largo);
}

const EFECTO = /^\/audio\/efectos\/([^/]+)\/([^/]+)$/;

/** `/audio/efectos/entrada/puerta.m4a` → paquete `/audio/efectos/entrada.pak` y archivo `puerta.m4a`; otra ruta no está en paquete. */
export function paqueteDe(ruta: string): { paquete: string; nombre: string } | null {
  const m = EFECTO.exec(ruta);
  return m ? { paquete: `/audio/efectos/${m[1]}.pak`, nombre: m[2]! } : null;
}

const traer: Cargar = (ruta) => fetch(ruta).then((r) => { if (!r.ok) throw new Error(`audio: ${r.status} ${ruta}`); return r.arrayBuffer(); });

/**
 * El cargador de audios del juego: los efectos salen de su paquete (una descarga por área) y todo lo demás
 * (voces, música) se pide suelto. Si el paquete no existe o no trae el archivo, se abre el archivo suelto.
 */
export function crearCargador(traerDe: Cargar = traer): Cargar {
  const abiertos = new Map<string, Promise<Paquete | null>>();
  return async (ruta) => {
    const dentro = paqueteDe(ruta);
    if (dentro) {
      let pedido = abiertos.get(dentro.paquete);
      if (!pedido) { pedido = traerDe(dentro.paquete).then(abrirPaquete, () => null); abiertos.set(dentro.paquete, pedido); }
      const paquete = await pedido;
      const datos = paquete ? sacar(paquete, dentro.nombre) : null;
      if (datos) return datos;
    }
    return traerDe(ruta);
  };
}
