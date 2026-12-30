/** Walking to a place where something is used: the same way as in the entrance, where what it guards against is told. */
import { Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import type { Sitio } from "./medidas";

export class Andada {
  private readonly ultima = new Vector3(); private readonly iba = new Vector3(); private readonly alzado = [0, 0];
  private esta = false; private parada = 0; private sinAvance = 0; private cerca = 0; private junta = 0;
  constructor(private q: Caminante) {}
  reiniciar(): void { this.esta = false; this.junta = this.parada = this.sinAvance = 0; this.cerca = 99; }
  /** Writes in `pide` the way she goes to `s`; says whether she is there, and the heading she keeps. */
  hacia(s: Sitio, dt: number, vel: number, pide: Vector3): { listo: boolean; encara: number | undefined } {
    const q = this.q, dx = s.x - q.pos.x, dz = s.z - q.pos.z, d = Math.hypot(dx, dz);
    if (d < .06 || Math.hypot(q.pos.x - this.ultima.x, q.pos.z - this.ultima.z) > .04) { this.ultima.copy(q.pos); this.parada = 0; } else this.parada += dt;
    q.pies.forEach((p, i) => { this.alzado[i] = p.vuela ? this.alzado[i]! + dt : 0; }); const colgado = d > .06 && Math.max(...this.alzado) > 1.3;
    if (d < .06 || d < this.cerca - .04 || Math.hypot(s.x - this.iba.x, s.z - this.iba.z) > .04) { this.cerca = d; this.iba.set(s.x, 0, s.z); this.sinAvance = 0; } else this.sinAvance += dt;
    if ((this.parada > .55 || colgado || this.sinAvance > 1.2) && this.junta <= 0) { this.alzado.fill(0); this.parada = this.sinAvance = 0; this.cerca = d; this.junta = 1.6; } this.junta = Math.max(0, this.junta - dt);
    if (this.junta > 1.15) { pide.set(0, 0, 0); this.parada = 0; return { listo: false, encara: undefined }; }
    if (d > .03) pide.set(dx, 0, dz).multiplyScalar(Math.min(vel, d * (vel > .9 ? 9 : 3)) / d); else pide.set(0, 0, 0);
    this.esta = d < (this.esta ? .12 : .06);
    return { listo: this.esta && Math.abs(vuelta(s.rumbo, q.rumbo)) < .14, encara: d > .06 && this.junta > 0 ? undefined : d < .70 || vel > .6 ? s.rumbo : undefined };
  }
}
