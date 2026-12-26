/**
 * A curtain that slides on its rail and folds like a bellows. The cloth does not stretch: what is drawn in along the rail goes out in depth.
 * u is the place along the cloth, 0 at the gathered end and 1 at the leading edge. No scene.
 */
export const PLIEGUES = 11, HOLGURA = 1.10, RECOGIDA = .17;
/** Width the cloth takes on a rail of `largo` metres, open `a` (0 shut, 1 gathered). */
export const ancho = (a: number, largo: number): number => largo * (1 - a * (1 - RECOGIDA));
/** Half the depth of the folds: each half fold is a straight piece of cloth of fixed length, over a shorter run. */
export function hondo(a: number, largo: number): number {
  const s = largo * HOLGURA / (2 * PLIEGUES), p = ancho(a, largo) / (2 * PLIEGUES);
  return Math.sqrt(Math.max(0, s * s - p * p)) / 2;
}
/** Out-of-rail offset of the cloth at u: a zigzag with worked corners, -hondo to hondo. */
export function pliegue(u: number, a: number, largo: number): number {
  const k = .985, t = Math.sin(u * PLIEGUES * 2 * Math.PI);
  return hondo(a, largo) * Math.asin(k * t) / Math.asin(k);
}
/** The hem follows the rail late: a damped spring for each column. */
export class Vuelo {
  readonly x: Float32Array; private v: Float32Array;
  constructor(n: number) { this.x = new Float32Array(n); this.v = new Float32Array(n); }
  /** `empuje`: speed of each column along the rail. Returns whether something still moves. */
  paso(dt: number, empuje: (i: number) => number): boolean {
    let vivo = 0; const h = Math.min(dt, 1 / 30);
    for (let i = 0; i < this.x.length; i++) {
      this.v[i] = this.v[i]! + (-28 * this.x[i]! - 3.2 * this.v[i]! - empuje(i) * 9) * h; this.x[i] = this.x[i]! + this.v[i]! * h;
      vivo += Math.abs(this.x[i]!) + Math.abs(this.v[i]!);
    }
    return vivo > 1e-3 * this.x.length;
  }
}
