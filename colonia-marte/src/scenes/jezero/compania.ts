/** Iris keeps her company outside: goes after her at her own pace, stays a few steps away, goes round what it cannot climb, and looks at her or at what she is doing. */
import type { Iris } from "./rover";
export interface Obstaculo { x: number; z: number; r: number }
/** Her place is at the child's left and a little ahead: seen, and never between her and the camera. */
const LADO = 2.1, DELANTE = 1.5, CERCA = .55, LEJOS = 1.9, PRONTO = 1.35;
export class Compania {
  private va = false;
  /** `duros` may grow as things are built. */
  constructor(private iris: Iris, readonly duros: Obstaculo[]) {}
  /** She stays where she is, working. */
  quieta = false;
  /** `vista` is where the camera looks. */
  paso(dt: number, el: { x: number; z: number }, vista: number): void {
    const i = this.iris, s = Math.sin(vista), c = Math.cos(vista), dx = el.x - LADO * c - DELANTE * s - i.pos.x, dz = el.z + LADO * s - DELANTE * c - i.pos.z, d = Math.hypot(dx, dz), ex = el.x - i.pos.x, ez = el.z - i.pos.z;
    if (this.quieta) { i.pide.v = i.pide.w = 0; const r0 = Math.atan2(-ex, -ez) - i.rumbo; i.pide.mira = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(r0), Math.cos(r0)))); return; }
    if (d > LEJOS) this.va = true; else if (d < CERCA) this.va = false;
    // It heads for her; rocks and she herself push that wish aside.
    let hx = dx / Math.max(d, .01), hz = dz / Math.max(d, .01);
    for (const o of [...this.duros, { x: el.x, z: el.z, r: .5 }]) { const ox = i.pos.x - o.x, oz = i.pos.z - o.z, l = Math.hypot(ox, oz), falta = o.r + 1.25 - l; if (falta <= 0 || ox * hx + oz * hz > .6) continue; const k = 1.6 * falta / 1.25, lado = Math.sign(-ox * hz + oz * hx) || 1; hx += ox / l * k * .8 + -oz / l * lado * k * .9 * -1; hz += oz / l * k * .8 + ox / l * lado * k * .9 * -1; }
    const quiere = Math.atan2(-hx, -hz), g = Math.atan2(Math.sin(quiere - i.rumbo), Math.cos(quiere - i.rumbo));
    i.pide.w = this.va ? Math.max(-1.1, Math.min(1.1, g * 1.8)) : 0;
    i.pide.v = this.va ? Math.max(0, Math.cos(g)) ** 2 * Math.min(PRONTO, .35 + (d - CERCA) * .5) : 0;
    const r = Math.atan2(-ex, -ez) - i.rumbo, aElla = Math.atan2(Math.sin(r), Math.cos(r)); if (!this.va && Math.abs(aElla) > 1.3) i.pide.w = Math.sign(aElla) * .5; i.pide.mira = Math.max(-1.1, Math.min(1.1, aElla));
    i.pide.brazoD = this.va ? .10 : -.14; i.pide.brazoT = this.va ? .10 : -.10;
  }
}
