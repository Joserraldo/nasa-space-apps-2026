/** Aiming the dish: she takes the bar behind it with both hands and walks round with it, listening. */
import { Vector3 } from "three";
import type { Acciones, Pide } from "./acciones";
import type { Antena } from "./antena";
import { EL_MAX, EL_MIN } from "./antena";
import { corto, type Circulo, type Punto } from "./fisica";
import { ANTENA } from "./medidas";
import type { Oficio } from "./oficio";
import { ENLAZA, oye, pulso } from "./oido";

const _p = new Vector3();
export class Apuntar implements Oficio {
  enlazada = false;
  recibe;
  private vx = 0; private vy = 0; private avisa = 0; private quieta = 0; private dentro = false;
  constructor(private a: Acciones, readonly antena: Antena) { this.recibe = oye(antena.az, antena.el); }
  /** Behind the dish, `d` metres from its foot, facing where it looks. */
  private detras(d: number): { x: number; z: number; rumbo: number } { const n = this.antena; return { x: this.antena.en.x - Math.sin(n.az) * d, z: this.antena.en.z - Math.cos(n.az) * d, rumbo: n.az + Math.PI }; }
  private get cerca(): number { return Math.max(.70, this.antena.lejosBarra + .25); }
  sitio(mira: (x: number, z: number, hasta: number, pesa?: number) => void, _p: Punto): void { const s = this.detras(this.cerca); mira(s.x, s.z, 1.15); mira(this.antena.en.x, this.antena.en.z, 1.25, .3); }
  empieza(): void { this.vx = this.vy = this.avisa = this.quieta = 0; this.dentro = false; }
  antes(dt: number, p: Pide, pide: Vector3, cuerpo: { inclina: number; baja: number }): number {
    const a = this.a, n = this.antena, q = a.q, dx = q.pos.x - this.antena.en.x, dz = q.pos.z - this.antena.en.z;
    // Round the bar first, and in from behind.
    if (!this.dentro && Math.abs(corto(Math.atan2(-dx, -dz) - n.az)) < .30 && Math.hypot(dx, dz) < 1.35) this.dentro = true;
    const sin = (c: Circulo) => Math.hypot(c.x - this.antena.en.x, c.z - this.antena.en.z) > .1, s = this.detras(this.dentro ? this.cerca : 1.22);
    const r = a.va(s, dt, .85, pide, this.dentro ? a.cosas().filter(sin) : a.cosas());
    if (a.fase === "va") {
      a.toma(dt, this.dentro && r.listo && !a.suelta);
      if (a.llega >= 1) { a.fase = "hace"; a.ocurre("toma", { i: 0 }); } else if (a.suelta && a.llega <= 0) a.fin();
    } else if (a.fase === "hace") {
      // It only turns while she keeps up with it.
      const atras = Math.hypot(s.x - q.pos.x, s.z - q.pos.z), v = pulso(this.recibe.guia) * Math.min(1, Math.max(0, (.24 - atras) / .10)), k = Math.min(1, dt * 7);
      const x = Math.abs(p.x) > .25 ? p.x : 0, y = Math.abs(p.y) > .25 ? p.y : 0; this.vx += (x * v - this.vx) * k; this.vy += (y * v - this.vy) * k;
      n.az -= this.vx * dt; n.el = Math.min(EL_MAX, Math.max(EL_MIN, n.el + this.vy * dt)); this.recibe = oye(n.az, n.el);
      this.avisa -= dt; if (this.avisa <= 0) { this.avisa = .1; a.ocurre("senal", { claridad: this.recibe.claridad, guia: this.recibe.guia, grados: this.recibe.errorGrados }); }
      // Held on it a moment, the link is made and she can let go.
      this.quieta = this.recibe.claridad > ENLAZA.claridad && !x && !y ? this.quieta + dt : 0;
      if (this.quieta > ENLAZA.segundos && !this.enlazada) { this.enlazada = true; a.ocurre("enlace"); a.fase = "acaba"; }
      if (a.suelta) a.fase = "acaba";
    } else { a.toma(dt, false); if (a.llega <= 0) a.fin(); }
    let baja = 0, inclina = 0;
    if (a.uso) {
      n.poner(this.recibe, this.enlazada); n.alza.updateWorldMatrix(true, false);
      const y = n.asa(0, _p).y - q.pos.y; baja = Math.max(0, .66 - y) * .45 * a.llega; inclina = (.05 + Math.max(0, .80 - y) * .5) * a.llega;
      for (const [mano, l] of [["D", 1], ["I", -1]] as const) q.manos[mano] = q.empunar(mano, q.alCuerpo(n.asa(l, new Vector3())), new Vector3(0, -.35, -1).normalize(), new Vector3(-l, 0, 0), .014, a.llega);
      q.mira.lerp(a.alOjo(_p.set(this.antena.en.x, n.raiz.position.y + ANTENA.eje + .1, this.antena.en.z)), .7 * a.llega).normalize();
    }
    const k = Math.min(1, dt * 7); cuerpo.inclina += (inclina - cuerpo.inclina) * k; cuerpo.baja += (baja - cuerpo.baja) * k;
    return r.encara;
  }
}
