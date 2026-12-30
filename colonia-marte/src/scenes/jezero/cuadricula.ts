/**
 * A floor of squares that knows what lies on each: to ask what is at a place, only the things of that square are looked at, however many there are in all.
 * `r` is how far a thing reaches from its middle. What comes back keeps the order it was given in.
 */
export interface Sitio { x: number; z: number; r: number }
const NADA: readonly never[] = [];
export function cuadricula<T>(cosas: readonly T[], donde: (c: T) => Sitio, lado = 1): (x: number, z: number) => readonly T[] {
  const cuadros = new Map<number, T[]>(), clave = (i: number, j: number) => i * 65536 + j;
  for (const c of cosas) { const { x, z, r } = donde(c); for (let i = Math.floor((x - r) / lado); i <= Math.floor((x + r) / lado); i++) for (let j = Math.floor((z - r) / lado); j <= Math.floor((z + r) / lado); j++) { const k = clave(i, j), l = cuadros.get(k); if (l) l.push(c); else cuadros.set(k, [c]); } }
  return (x, z) => cuadros.get(clave(Math.floor(x / lado), Math.floor(z / lado))) ?? NADA;
}
