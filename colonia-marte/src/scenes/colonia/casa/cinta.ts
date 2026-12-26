/** A ribbon of cloth tied to the grille: beads on a thread that fall at 3.71 m/s2 and are dragged by the air that comes out. With the louvres shut it hangs. No scene. */
import { G } from "../entrada/medidas";

export const N = 12;
/** Metres per second of the air just at the grille, and how fast the ribbon takes it (1/s). [S] */
export const CHORRO = 1.6, ARRASTRE = 6;
export class Cinta {
  readonly p = new Float32Array((N + 1) * 3);
  private a = new Float32Array((N + 1) * 3);
  private t = 0;
  constructor(readonly x: number, readonly y: number, readonly z: number, readonly largo = .34, private fase = 0) {
    for (let i = 0; i <= N; i++) this.p.set([x, y - largo * i / N, z], i * 3);
    this.a.set(this.p);
  }
  /** `flujo` from 0 (shut) to 1. */
  paso(dt: number, flujo: number): void {
    const { p, a } = this, n = 3, h = Math.min(dt, 1 / 30) / n, l = this.largo / N;
    for (let s = 0; s < n; s++) {
      this.t += h;
      for (let i = 1; i <= N; i++) {
        const o = i * 3, d = i / N, vx = (p[o]! - a[o]!) / h, vy = (p[o + 1]! - a[o + 1]!) / h, vz = (p[o + 2]! - a[o + 2]!) / h;
        // The jet slows down and breaks up as it goes: that is what makes the tip flutter.
        const aire = CHORRO * flujo / (1 + Math.max(0, p[o + 2]! - this.z) * 1.4), rizo = aire * d, f = this.t + this.fase;
        const ax = ARRASTRE * (rizo * .55 * Math.sin(f * 17 - i * .9) - vx), ay = -G + ARRASTRE * (rizo * .8 * Math.sin(f * 23 - i * 1.3) + aire * .48 - vy), az = ARRASTRE * (aire - vz);
        a[o] = p[o]!; a[o + 1] = p[o + 1]!; a[o + 2] = p[o + 2]!;
        p[o] = p[o]! + vx * h + ax * h * h; p[o + 1] = p[o + 1]! + vy * h + ay * h * h; p[o + 2] = p[o + 2]! + vz * h + az * h * h;
      }
      for (let k = 0; k < 3; k++) for (let i = 1; i <= N; i++) {
        const o = i * 3, q = o - 3, dx = p[o]! - p[q]!, dy = p[o + 1]! - p[q + 1]!, dz = p[o + 2]! - p[q + 2]!, d = Math.hypot(dx, dy, dz) || 1e-6, c = l / d;
        p[o] = p[q]! + dx * c; p[o + 1] = p[q + 1]! + dy * c; p[o + 2] = p[q + 2]! + dz * c;
        // It does not go back through the grille.
        if (p[o + 2]! < this.z) p[o + 2] = this.z;
      }
    }
  }
  /** Angle of the tip below the horizontal, degrees: 90 hangs, 0 streams out level. */
  caida(): number { const o = N * 3, dy = this.y - this.p[o + 1]!, h = Math.hypot(this.p[o]! - this.x, this.p[o + 2]! - this.z); return Math.atan2(dy, h) * 180 / Math.PI; }
}
