/**
 * Where the head turns. A person looks at what is ahead, never at what is behind the back: a target leaves the field of view and the
 * head comes home. The turn has weight: it starts and stops softly, and never flips from one shoulder to the other.
 */
import type { Vector3 } from "three";

/** Field in which something can call the eyes: it enters at 60 degrees and is let go at 75. */
const ENTRA = 60 * Math.PI / 180, SALE = 75 * Math.PI / 180, MAX_Y = 52 * Math.PI / 180, MAX_X = 30 * Math.PI / 180, RAPIDEZ = 3.4;
/** Down, the eyes do most of it: a head that drops hides the face. Only for what is at her feet does it drop more. */
const ABAJO = 7 * Math.PI / 180, MAX_ABAJO = 18 * Math.PI / 180, bajo = (x: number) => ABAJO + (MAX_ABAJO - ABAJO) * Math.min(1, Math.max(0, (-x - .40) / .40));
const tope = (v: number, m: number) => Math.min(m, Math.max(-m, v));

export class Mirada {
  /** Turn of the whole neck and head: left is positive, up is positive. */
  y = 0;
  x = 0;
  private vy = 0;
  private vx = 0;
  private ve = false;
  /** `d` is a direction in the frame of the body (ahead is -z). True while the eyes are on it. */
  seguir(dt: number, d: Vector3 | null, reposoX = 0): boolean {
    let y = 0, x = reposoX;
    if (d) {
      const a = Math.atan2(-d.x, -d.z);
      this.ve = Math.abs(a) < (this.ve ? SALE : ENTRA);
      if (this.ve) { y = tope(a, MAX_Y); const v = Math.atan2(d.y, Math.hypot(d.x, d.z)); x = Math.max(-bajo(v), tope(v, MAX_X)); }
    } else this.ve = false;
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vy = tope(this.vy + (52 * (y - this.y) - 14.4 * this.vy) * h, RAPIDEZ);
      this.vx = tope(this.vx + (52 * (x - this.x) - 14.4 * this.vx) * h, RAPIDEZ);
      this.y += this.vy * h;
      this.x += this.vx * h;
    }
    return this.ve;
  }
}
