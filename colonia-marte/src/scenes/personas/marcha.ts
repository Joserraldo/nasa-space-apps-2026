/**
 * How the joints of a person go through a step: the thigh from the vertical, the bend of the knee and the sole from the ground, every twentieth of a cycle that begins
 * when the foot touches. They are the mean curves of healthy gait that clinics compare against, for level walking, jogging, and going up and down a stair; the ranges were
 * checked against people recorded walking and jogging. Nothing here knows of ground, size or gravity: piernas.ts fits them to those.
 */
export interface Ciclo { /** Share of the cycle the foot is down. */ apoyo: number; /** Degrees, ahead of the hip. */ muslo: readonly number[]; rodilla: readonly number[]; /** Heel up. */ pie: readonly number[] }
export const ANDAR: Ciclo = {
  apoyo: .62,
  muslo: [24, 23, 20, 14, 9, 3, -2, -7, -11, -15, -17, -15, -6, 5, 14, 21, 26, 28, 28, 26],
  rodilla: [5, 12, 17, 18, 16, 12, 9, 6, 6, 8, 14, 25, 40, 54, 61, 59, 47, 29, 12, 4],
  pie: [-20, -6, 0, 0, 0, 0, 0, 2, 6, 12, 22, 36, 54, 58, 48, 30, 12, -4, -16, -21],
};
export const TROTAR: Ciclo = {
  apoyo: .36,
  muslo: [28, 26, 20, 11, 1, -9, -17, -22, -22, -15, -4, 8, 19, 28, 34, 37, 37, 35, 32, 30],
  rodilla: [16, 28, 37, 39, 35, 28, 22, 20, 28, 46, 66, 82, 90, 90, 82, 66, 46, 28, 16, 13],
  pie: [-8, 0, 0, 2, 8, 18, 34, 52, 70, 80, 84, 80, 70, 54, 36, 20, 6, -4, -10, -10],
};
/** Going up, the leg that has landed bent straightens, and that is what lifts the body. */
export const SUBIR: Ciclo = {
  apoyo: .63,
  muslo: [52, 51, 47, 41, 34, 26, 19, 12, 6, 1, -3, -5, 0, 13, 30, 46, 57, 62, 60, 55],
  rodilla: [65, 66, 62, 56, 48, 40, 31, 23, 17, 13, 12, 16, 28, 50, 74, 91, 95, 89, 78, 69],
  pie: [0, 0, 0, 0, 0, 0, 0, 0, 2, 6, 14, 27, 42, 44, 34, 22, 12, 6, 4, 2],
};
/** Going down, it is the leg behind that lowers her, bending, and the ball of the foot that arrives first. */
export const BAJAR: Ciclo = {
  apoyo: .62,
  muslo: [20, 18, 16, 15, 15, 15, 16, 18, 21, 25, 30, 36, 42, 46, 46, 42, 36, 30, 25, 22],
  rodilla: [12, 18, 24, 26, 25, 25, 27, 32, 39, 48, 58, 69, 80, 88, 90, 80, 60, 36, 18, 11],
  pie: [18, 6, 0, 0, 0, 0, 0, 2, 6, 12, 20, 28, 34, 30, 16, 6, 4, 10, 16, 19],
};
/** Value of a curve at any moment of the cycle, smooth through its samples. */
export function en(c: readonly number[], f: number): number {
  const n = c.length, x = ((f % 1) + 1) % 1 * n, i = Math.floor(x), t = x - i, a = c[(i + n - 1) % n]!, b = c[i % n]!, d = c[(i + 1) % n]!, e = c[(i + 2) % n]!;
  return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
}
/** How much of each way of going there is in a step. They add up to one. */
export interface Modo { andar: number; trotar: number; subir: number; bajar: number }
export interface Pierna { muslo: number; rodilla: number; pie: number }
/** The leg at a moment told as `u`, share of the time down or of the time in the air: each way of going keeps its own proportion between both. */
export function pierna(m: Modo, abajo: boolean, u: number, atras = false): Pierna {
  const r = { muslo: 0, rodilla: 0, pie: 0 };
  for (const [w, c] of [[m.andar, ANDAR], [m.trotar, TROTAR], [m.subir, SUBIR], [m.bajar, BAJAR]] as const) {
    if (w <= 0) continue; const v = Math.min(.9999, Math.max(0, u)), q = atras ? 1 - v : v, f = abajo ? q * c.apoyo : c.apoyo + q * (1 - c.apoyo);
    r.muslo += w * en(c.muslo, f); r.rodilla += w * en(c.rodilla, f); r.pie += w * en(c.pie, f);
  }
  const g = Math.PI / 180; return { muslo: r.muslo * g, rodilla: r.rodilla * g, pie: r.pie * g };
}
