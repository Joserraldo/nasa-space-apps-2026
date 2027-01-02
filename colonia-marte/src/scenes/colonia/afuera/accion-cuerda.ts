/** Following the guide rope with a hand on it. */
import { Vector3 } from "three";
import type { Acciones, Pide } from "./acciones";
import { enRuta, largoRuta, puntoEnRuta, tramoDe, type Punto } from "./fisica";
import { CUERDA, CUERDA_ALTO, CUERDA_HUECO } from "./medidas";
import type { Oficio } from "./oficio";
import { Senda } from "./senda";
import { vuelta } from "../../personas/seguir";

/** Metres each second along it, and how far from it she walks. */
const ANDA = .65, APARTE = .28;

export class SeguirCuerda implements Oficio {
  /** Metres along the rope. */
  s = 0;
  private lado = 1; private sentido = 1; private quiere = 1; private gira = 0; private cruza = 0; private pega = 0; private mano: "D" | "I" = "D";
  constructor(private a: Acciones, private suelo: (x: number, z: number) => number, private ruta: readonly Punto[] = CUERDA) { const senda = new Senda(ruta, CUERDA_HUECO); a.paso = (p, meta) => senda.hacia(p, meta); }
  sitio(mira: (x: number, z: number, hasta: number, pesa?: number) => void, p: Punto): void { const r = enRuta(this.ruta, p); if (r.lejos < .75) mira(r.x, r.z, .75, .45); }
  empieza(): void {
    const q = this.a.q, r = enRuta(this.ruta, q.pos); this.cruza = this.pega = 0; this.s = Math.min(largoRuta(this.ruta) - .15, Math.max(.15, r.s));
    this.lado = Math.sign((q.pos.x - r.x) * -r.dz + (q.pos.z - r.z) * r.dx) || 1; this.sentido = -Math.sin(q.rumbo) * r.dx - Math.cos(q.rumbo) * r.dz < 0 ? -1 : 1; this.quiere = this.sentido; this.gira = 0;
  }
  antes(dt: number, p: Pide, pide: Vector3, cuerpo: { inclina: number; baja: number }): number {
    const a = this.a, q = a.q, largo = largoRuta(this.ruta), aqui = puntoEnRuta(this.ruta, this.s);
    const empuja = Math.hypot(p.va.x, p.va.z), a_lo_largo = p.va.x * aqui.dx + p.va.z * aqui.dz;
    this.cruza = empuja > .5 && Math.abs(a_lo_largo) < .3 * empuja ? this.cruza + dt : 0; if (this.cruza > .5) a.suelta = true;
    let avanza = 0;
    if (a.fase === "hace" && Math.abs(a_lo_largo) > .25) { this.quiere = Math.sign(a_lo_largo); if (this.quiere === this.sentido) avanza = this.sentido; }
    // To go back the way she came she lets go, turns round and takes it again: a hand that stayed on it would have to turn over in one picture. The camera turns with her, so she holds to it a moment before changing again.
    this.gira = Math.max(0, this.gira - dt); if (this.quiere !== this.sentido && this.pega <= 0 && this.gira <= 0) { this.sentido = this.quiere; this.gira = .8; }
    // Round a corner she turns little by little, as the rope will: the way of it is taken from a bit behind to a bit ahead.
    const donde = (s: number) => { const r = puntoEnRuta(this.ruta, s), a0 = puntoEnRuta(this.ruta, s - .30), b0 = puntoEnRuta(this.ruta, s + .30), l = Math.hypot(b0.x - a0.x, b0.z - a0.z) || 1; r.dx = (b0.x - a0.x) / l; r.dz = (b0.z - a0.z) / l; return { x: r.x - r.dz * APARTE * this.lado, z: r.z + r.dx * APARTE * this.lado, r }; };
    const d0 = donde(this.s);
    if (avanza && Math.hypot(d0.x - q.pos.x, d0.z - q.pos.z) < .18) this.s = Math.min(largo - .15, Math.max(.15, this.s + avanza * ANDA * dt));
    const d = donde(this.s), rumbo = Math.atan2(-d.r.dx * this.sentido, -d.r.dz * this.sentido), deFrente = Math.abs(vuelta(rumbo, q.rumbo)) < .5, r = a.va({ x: d.x, z: d.z, rumbo }, dt, .9, pide, []);
    if (a.fase === "va") { a.toma(dt, r.listo && !a.suelta); if (a.llega >= 1) { a.fase = "hace"; a.ocurre("cuerda"); } else if (a.suelta && a.llega <= 0) a.fin(); }
    else if (a.fase === "hace") { if (a.suelta) a.fase = "acaba"; }
    else { a.toma(dt, false); if (a.llega <= 0) a.fin(); }
    if (a.uso) {
      const agarra = enRuta(this.ruta, q.pos).s + this.sentido * .05, g = puntoEnRuta(this.ruta, agarra), punto = new Vector3(g.x, this.suelo(g.x, g.z) + CUERDA_ALTO - .02, g.z), mano = (punto.x - q.pos.x) * Math.cos(q.rumbo) - (punto.z - q.pos.z) * Math.sin(q.rumbo) > 0 ? "D" : "I";
      const barra = a.dir(new Vector3(g.dx * this.sentido, 0, g.dz * this.sentido)), dedos = new Vector3(this.mano === "D" ? .2 : -.2, -1, 0).normalize();
      // Off it at the opening and when it is too far for her arm, and back on it as she reaches it. Never from one hand to the other at once.
      const hay = this.quiere === this.sentido && deFrente && tramoDe(this.ruta, agarra) !== CUERDA_HUECO && Math.hypot(punto.x - q.pos.x, punto.z - q.pos.z) < .36 && mano === this.mano;
      this.pega = Math.min(1, Math.max(0, this.pega + dt / .22 * (hay ? 1 : -1))); if (this.pega <= 0) this.mano = mano;
      const peso = Math.min(a.llega, this.pega); if (peso > 0) q.manos[this.mano] = q.empunar(this.mano, q.alCuerpo(punto.clone()), dedos, barra.clone(), .0115, peso);
    }
    cuerpo.inclina *= Math.max(0, 1 - dt * 6); cuerpo.baja *= Math.max(0, 1 - dt * 6);
    return r.encara;
  }
}
