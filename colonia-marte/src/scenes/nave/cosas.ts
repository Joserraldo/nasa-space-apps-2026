/** Water with no weight: drops that join and tremble. Pure rules, testable without drawing. */
import type { Gota } from "./solido";

/** Two drops that touch become one: water and movement are kept. */
export function juntar(gotas: Gota[]): boolean {
  for (let i = 0; i < gotas.length; i++) for (let j = i + 1; j < gotas.length; j++) {
    const a = gotas[i]!, b = gotas[j]!;
    if (a.pos.distanceTo(b.pos) > (a.radio + b.radio) * .96) continue;
    const ma = a.radio ** 3, mb = b.radio ** 3, m = ma + mb;
    a.pos.multiplyScalar(ma).addScaledVector(b.pos, mb).divideScalar(m);
    a.vel.multiplyScalar(ma).addScaledVector(b.vel, mb).divideScalar(m);
    a.radio = Math.cbrt(m);
    a.onda.v += 5 * Math.min(1, mb / ma);
    gotas.splice(j, 1);
    return true;
  }
  return false;
}
/** Surface tension: small drops tremble faster than big ones (Rayleigh, frequency goes with radius to the -3/2). */
export function temblar(g: Gota, dt: number): void {
  const w = Math.min(26, 7 * (.03 / g.radio) ** 1.5), n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
  for (let i = 0; i < n; i++) { g.onda.v += (-w * w * g.onda.x - .9 * g.onda.v) * h; g.onda.x += g.onda.v * h; }
}
