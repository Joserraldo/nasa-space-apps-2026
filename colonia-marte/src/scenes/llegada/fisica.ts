/** Small physics for the arrival, all under Martian gravity (NASA Mars Fact Sheet: 3.71 m/s2; Earth 9.81). */
import { GRAVEDAD } from "../../game/fisica-marte";
export { GRAVEDAD };

/** Seconds a drop takes to fall a height, starting at rest. */
export const caida = (altura: number, g = GRAVEDAD) => Math.sqrt((2 * altura) / g);

export interface Resorte { x: number; v: number }

/** Damped spring; small fixed steps keep it stable when a frame is late. */
export function resorte(r: Resorte, empuje: number, rigidez: number, freno: number, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
  for (let i = 0; i < n; i++) {
    r.v += (empuje - rigidez * r.x - freno * r.v) * h;
    r.x += r.v * h;
  }
}

/** Hanging lamp: real pendulum of length `largo`; `x` is its angle. */
export function pendulo(r: Resorte, largo: number, dt: number, freno = .22): void {
  const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
  for (let i = 0; i < n; i++) {
    r.v += (-(GRAVEDAD / largo) * Math.sin(r.x) - freno * r.v) * h;
    r.x += r.v * h;
  }
}

export interface Grano { x: number; y: number; z: number; vx: number; vy: number; vz: number; vida: number; talla: number; agua: boolean }

/**
 * Moves one crumb or drop. A crumb bounces, slides and comes to rest; a drop ends on touching the ground.
 * Returns true on the step in which a drop lands.
 */
export function mover(g: Grano, suelo: number, dt: number): boolean {
  if (g.vida <= 0) return false;
  g.vida -= dt;
  if (!g.agua && g.vy === 0 && g.y <= suelo + g.talla) return false;
  g.vy -= GRAVEDAD * dt;
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  g.z += g.vz * dt;
  if (g.y > suelo + g.talla) return false;
  g.y = suelo + g.talla;
  if (g.agua) { g.vida = 0; return true; }
  g.vy = g.vy < -.25 ? -g.vy * .32 : 0;
  g.vx *= .55;
  g.vz *= .55;
  return false;
}
