/**
 * Moving with no weight. Nothing stops a body that was pushed: it keeps its speed until it meets a wall (Newton's first law), and it can
 * only turn by moving its own limbs, faster when it folds (angular momentum). At rest it takes the neutral posture measured on Skylab
 * (NASA-STD-3000): hips and knees half bent, arms raised ahead of the chest.
 */
import { Quaternion, Vector3 } from "three";
import { resorte, type Resorte } from "../llegada/fisica";
import { Mirada } from "./mirada";
import { moverBrazo, type Caminante, type Mano } from "./andar";
import type { Lado } from "./esqueleto";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const _q = new Quaternion(), _u = new Vector3(), _f = new Vector3(), _b = new Vector3(), _p = new Vector3(), _v = new Vector3(), _inv = new Quaternion();
const tope = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), entre = (a: number, b: number, t: number) => a + (b - a) * t;
/** Centre of mass of the child, from the soles. */
const CENTRO = new Vector3(0, .62, 0);
const EMPUJE = 1.7, MAXIMA = 1.15, AIRE = .16;
/** Nobody flies through a ship without touching it: with nothing asked, her hands on the rails stop her; asked for a way, they take off what goes to a side of it. Each second. */
const FRENA = 2.6, ENDEREZA = 2.4;

export interface Cabina { x: number; y: readonly [number, number]; z: readonly [number, number] }
/** Keeps the body out of what is solid: moves it, stops its speed there, and tells how hard and against what. */
export type Choque = (f: Flotador) => { golpe: number; n: Vector3 } | null;

export class Flotador {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  readonly giro = new Quaternion();
  readonly manos: Record<Lado, Mano | null> = { I: null, D: null };
  /** What the eyes look at, in the world; null looks where the body goes. */
  mira: Vector3 | null = null;
  rumbo = 0;
  private readonly cabeceo: Resorte = { x: 0, v: 0 };
  private readonly alabeo: Resorte = { x: 0, v: 0 };
  private readonly piernas: [Resorte, Resorte] = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  /** Loose arms: swing ahead and back, and open sideways, always later than the trunk. */
  private readonly brazos: [Resorte, Resorte] = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  private readonly cabeza = new Mirada();
  private giroV = 0;
  /** Heading she is turning to; null once she is there. */
  encara: number | null = null;
  /** From 0 to 1: something big in both arms. She flies more upright, to keep it ahead and out of the way of her knees. */
  abraza = 0;
  /** Extra lean of the whole body, in radians: ahead to reach the floor, back to reach the ceiling. */
  inclina = 0;
  /** From 0 to 1: how much of her arms she uses to go up or down to a place. */
  prisa = 0;
  /** From 0 to 1: her legs run on a belt. */
  corre = 0;
  /** Lean of the shoulders to one side while her arms work, from -1 to 1. */
  balance = 0;
  /** What the head does while she talks: a nod and a lean, from -1 to 1. */
  readonly charla: { asiente: number; ladea: number };
  /** From 0 to 1: she gets ready to stand, upright and with her legs down and her soles flat. */
  planta = 0;
  /** She stands on something that holds her feet. */
  pisando = false;
  /** The pose she had when she changed from one way of moving to the other: it is left little by little. */
  private foto: { giro: Quaternion[]; base: Vector3; raiz: Quaternion; t: number } | null = null;
  private readonly gesto = { asiente: 0, ladea: 0 };
  private zancada = 0;
  private pliegue = 0;
  private vuelta = -1;
  private tiempo = 0;
  private apoyo = 0;
  ocurre: (s: "toca" | "vuelta") => void = () => {};

  constructor(readonly c: Caminante, private readonly cabina: Cabina | Choque) { this.charla = c.charla; }

  private retener(): void { const { e } = this.c; this.foto = { giro: e.giro.map((g) => g.clone()), base: e.base.clone(), raiz: this.giro.clone(), t: 0 }; }
  private fundir(dt: number): void {
    const f = this.foto, { e } = this.c;
    if (!f) return;
    f.t += dt / .32;
    if (f.t >= 1) { this.foto = null; return; }
    const k = f.t * f.t * (3 - 2 * f.t);
    e.giro.forEach((g, i) => g.copy(_q.copy(f.giro[i]!).slerp(g, k)));
    e.base.lerpVectors(f.base, e.base, k);
    this.giro.copy(_q.copy(f.raiz).slerp(this.giro, k));
    e.todo();
  }
  /** The soles have caught: from now on she walks. `suelo` is the height under her. */
  posarse(suelo: number): void {
    this.retener();
    this.pisando = true;
    this.c.pos.set(this.pos.x, suelo, this.pos.z);
    this.c.plantar(this.pos.x, this.pos.z, this.rumbo);
    this.vel.set(0, 0, 0);
    this.giroV = 0;
    this.encara = null;
  }
  /** The soles let go, with a small push up. */
  despegar(): void {
    if (!this.pisando) return;
    this.retener();
    this.pisando = false;
    this.vel.copy(this.c.vel).setY(.34);
    this.cabeceo.x = this.cabeceo.v = this.alabeo.x = this.alabeo.v = 0;
  }
  /** One step of walking: `vx` and `vz` are the wished speed in the place. `empuja` keeps her out of what is solid, along the floor. */
  pisar(dt: number, vx: number, vz: number, empuja: (pos: Vector3, vel: Vector3) => void): void {
    const c = this.c;
    c.manos.I = this.manos.I;
    c.manos.D = this.manos.D;
    if (this.mira) c.mira.copy(this.mira).sub(_v.copy(this.pos).setY(this.pos.y + .34)).applyAxisAngle(Y, -c.rumbo).normalize(); else c.mira.set(0, 0, -1);
    c.inclina = this.inclina;
    const quieto = Math.hypot(vx, vz) < .05;
    this.tiempo += dt;
    c.avanzar(dt, _u.set(vx, 0, vz), this.encara ?? (quieto ? c.rumbo : undefined));
    if (this.encara !== null && Math.abs(Math.atan2(Math.sin(this.encara - c.rumbo), Math.cos(this.encara - c.rumbo))) < .02) this.encara = null;
    empuja(c.pos, c.vel);
    this.rumbo = c.rumbo;
    this.pos.copy(c.pos).add(CENTRO);
    this.vel.copy(c.vel);
    this.giro.setFromAxisAngle(Y, c.rumbo);
    this.fundir(dt);
  }

  /** Folds and turns once, head over heels. */
  voltear(): void { if (this.vuelta < 0) { this.vuelta = 0; this.ocurre("vuelta"); } }
  /** Something hit the body from `n` (it points away from the body): trunk and hips give. */
  golpear(n: Vector3, fuerza: number): void {
    if (this.apoyo > 0) return;
    this.apoyo = .25;
    _b.copy(n).applyAxisAngle(Y, -this.rumbo);
    this.cabeceo.v += _b.z * fuerza * 1.6;
    this.alabeo.v -= _b.x * fuerza * 1.4;
  }
  /** How fast she is turning round, in radians for each second. */
  get gira(): number { return this.giroV; }
  get girando(): boolean { return this.vuelta >= 0; }
  alCuerpo(v: Vector3): Vector3 { return v.sub(this.pos).applyQuaternion(_inv.copy(this.giro).invert()).add(CENTRO); }
  alMundo(v: Vector3): Vector3 { return v.sub(CENTRO).applyQuaternion(this.giro).add(this.pos); }

  /** `x` right and `y` ahead, -1 to 1; `altura` is where the hands are guiding the body to. `gira`: the push also says where to turn. */
  avanzar(dt: number, x: number, y: number, altura: number, gira = true): void {
    dt = Math.max(0, dt);
    this.tiempo += dt;
    const v = this.vel, antes = _p.copy(v), pide = Math.min(1, Math.hypot(x, y));
    v.x += x * EMPUJE * dt;
    v.z -= y * EMPUJE * dt;
    const sube = .3 + .4 * this.prisa;
    v.y += (tope((altura - this.pos.y) * (.9 + 1.6 * this.prisa), -sube, sube) - v.y) * Math.min(1, dt * (1.4 + 3 * this.prisa));
    // Cabin air hardly slows a body; the hands on the rails keep the speed safe.
    v.multiplyScalar(Math.exp(-AIRE * dt));
    if (gira) {
      if (pide < .12) { const k = Math.exp(-FRENA * dt); v.x *= k; v.z *= k; }
      else { const ux = x / pide, uz = -y / pide, va = v.x * ux + v.z * uz, k = Math.exp(-ENDEREZA * dt), queda = va < 0 ? va * k : va; v.x = ux * queda + (v.x - ux * va) * k; v.z = uz * queda + (v.z - uz * va) * k; }
    }
    const rapida = Math.hypot(v.x, v.z);
    if (rapida > MAXIMA) { v.x *= MAXIMA / rapida; v.z *= MAXIMA / rapida; }
    this.pos.addScaledVector(v, dt);
    this.apoyo = Math.max(0, this.apoyo - dt);
    const choca = (eje: "x" | "y" | "z", a: number, b: number) => {
      const p = this.pos[eje], n = p < a ? 1 : p > b ? -1 : 0;
      if (!n) return;
      this.pos[eje] = n > 0 ? a : b;
      if (v[eje] * n >= 0) return;
      const golpe = -v[eje] * n;
      v[eje] *= -.32;                                             // arms and legs take most of it
      if (golpe > .12 && this.apoyo === 0) {
        this.apoyo = .4;
        this.cabeceo.v += eje === "z" ? -golpe * 1.6 * n : 0;
        this.alabeo.v += eje === "x" ? golpe * 1.4 * n : 0;
        this.ocurre("toca");
      }
    };
    if (typeof this.cabina === "function") {
      const t = this.cabina(this);
      if (t && t.golpe > .12 && this.apoyo === 0) {
        this.apoyo = .4;
        _b.copy(t.n).applyAxisAngle(Y, -this.rumbo);
        this.cabeceo.v -= _b.z * t.golpe * 1.6;
        this.alabeo.v += _b.x * t.golpe * 1.4;
        this.ocurre("toca");
      }
    } else {
      choca("x", -this.cabina.x, this.cabina.x);
      choca("y", ...this.cabina.y);
      choca("z", ...this.cabina.z);
    }

    const a = _v.copy(v).sub(antes).divideScalar(Math.max(dt, .001)).applyAxisAngle(Y, -this.rumbo);
    // She turns toward where she is pushing, before the body has gathered speed, and ends the turn she began even if the push was short.
    if (gira && pide > .15) this.encara = Math.atan2(-(v.x * .5 + x), -(v.z * .5 - y));
    if (this.encara !== null) {
      const d = Math.atan2(Math.sin(this.encara - this.rumbo), Math.cos(this.encara - this.rumbo));
      this.giroV += (tope(d * 5.2, -3.6, 3.6) - this.giroV) * Math.min(1, dt * 7);
      if (pide <= .15 && Math.abs(d) < .01 && Math.abs(this.giroV) < .02) this.encara = null;
    } else this.giroV *= Math.exp(-dt * 4);
    this.rumbo += this.giroV * dt;
    const adelante = -(v.x * -Math.sin(this.rumbo) * -1 + v.z * Math.cos(this.rumbo)), s = tope(adelante / .9, -.4, 1);
    const suelta = 1 - this.planta;
    resorte(this.cabeceo, (9 + 30 * this.planta) * (s * (.80 - .42 * this.abraza) + this.inclina + Math.sin(this.tiempo * .47) * .05) * suelta, 9 + 30 * this.planta, 4.6 + 6 * this.planta, dt);
    resorte(this.alabeo, 9 * (tope(-a.x * .22, -.4, .4) + Math.sin(this.tiempo * .61 + 1) * .06) * suelta, 9 + 30 * this.planta, 4.2 + 6 * this.planta, dt);
    if (this.vuelta >= 0) {
      this.pliegue += (Math.sin(Math.PI * tope(this.vuelta * 1.1, 0, 1)) - this.pliegue) * Math.min(1, dt * 9);
      this.vuelta += dt * (.34 + .62 * this.pliegue);            // folded, the same spin goes faster
      if (this.vuelta >= 1) this.vuelta = -1;
    } else this.pliegue *= Math.exp(-dt * 5);
    const u = this.vuelta < 0 ? 0 : this.vuelta, vuelta = -(u * u * (3 - 2 * u)) * Math.PI * 2;
    this.giro.setFromAxisAngle(Y, this.rumbo).multiply(_q.setFromAxisAngle(X, -this.cabeceo.x + vuelta)).multiply(_q.setFromAxisAngle(Z, this.alabeo.x));
    this.posar(dt, Math.max(0, s) * suelta, a);
    this.fundir(dt);
  }

  private posar(dt: number, s: number, a: Vector3): void {
    const { e } = this.c, k = this.pliegue, t = this.tiempo;
    this.zancada += dt * 9.5 * this.corre;
    resorte(this.piernas[0], tope(a.z, -3, 3) * .9, 26, 4.4, dt);  // legs trail what the trunk does
    resorte(this.piernas[1], tope(-a.x, -3, 3) * .6, 26, 4.4, dt);
    resorte(this.brazos[0], 22 * tope(-a.z * .13, -.35, .35), 22, 4.0, dt);
    resorte(this.brazos[1], 22 * tope(Math.abs(this.giroV) * .11 + Math.abs(a.x) * .05, 0, .34), 22, 4.6, dt);
    const giro = (n: string, px: number, py = 0, pz = 0) => e.Q(n).setFromAxisAngle(Y, py).multiply(_q.setFromAxisAngle(X, px)).multiply(_q.setFromAxisAngle(Z, pz));
    e.base.set(0, 0, 0);
    giro("cadera", 0);
    // A turn starts at the eyes, goes on in the shoulders and ends in the hips and legs.
    const tuerce = tope(this.giroV * .085, -.20, .20);
    giro("cintura", -.04 - k * .35 + s * .06, tuerce * .5);
    giro("pecho", -.05 - k * .75 + s * .05 + Math.sin(t * 1.5) * .012, tuerce + this.balance * .10, -this.balance * .16);
    // Eyes lead, neck follows; lying ahead, the head bends up to keep seeing the way.
    if (this.mira) _u.copy(this.mira).sub(this.pos).applyQuaternion(_inv.copy(this.giro).invert()).normalize();
    else _u.set(0, .15, -1).applyAxisAngle(Y, this.rumbo + (this.encara === null ? 0 : tope(Math.atan2(Math.sin(this.encara - this.rumbo), Math.cos(this.encara - this.rumbo)) * .55, -.7, .7))).applyQuaternion(_inv.copy(this.giro).invert()).normalize();
    if (k > .15) _u.set(0, -.5, -1).normalize();
    // Lying ahead, the way is above the brow: the head goes back to see it.
    const ve = this.cabeza.seguir(dt, _u, tope(this.cabeceo.x, -.2, .5)), { x: gx, y: gy } = this.cabeza;
    if (ve) this.c.mira.copy(_u); else this.c.mira.set(-Math.sin(gy), Math.sin(gx), -Math.cos(gy)).normalize();
    giro("cuello", -.05 + gx * .45, gy * .45);
    const kg = 1 - Math.exp(-dt * 7);
    this.gesto.asiente += (this.charla.asiente - this.gesto.asiente) * kg;
    this.gesto.ladea += (this.charla.ladea - this.gesto.ladea) * kg * .5;
    giro("cabeza", gx - this.gesto.asiente * .13, gy, this.gesto.ladea * .13);
    for (const n of ["cadera", "cintura", "pecho", "cuello", "cabeza", "pelo", "parpadoI", "parpadoD"]) e.colocar(e.i(n));
    // With no weight curls stand out and sway late.
    e.Q("pelo").copy(e.Q("cabeza")).multiply(_q.setFromAxisAngle(X, this.piernas[0].x * .5)).multiply(_q.setFromAxisAngle(Z, this.piernas[1].x * .5));
    e.Q("parpadoI").copy(e.Q("cabeza"));
    e.Q("parpadoD").copy(e.Q("cabeza"));
    for (const lado of ["I", "D"] as const) {
      const l = lado === "D" ? 1 : -1, patea = Math.sin(t * 1.1 + (l > 0 ? 0 : 2.1)) * .07;
      let muslo = entre(entre(.70 - .35 * this.abraza + l * .11, .10 + l * .10, s), 1.95, k) + patea + this.piernas[0].x;
      let rodilla = entre(entre(.92 - l * .10, .30 - l * .16, s), 2.15, k) - patea * .6;
      if (this.corre > 0) {
        const f = this.zancada + (l > 0 ? 0 : Math.PI), c = this.corre;
        muslo = entre(muslo, .35 + .62 * Math.sin(f), c);
        rodilla = entre(rodilla, .55 + .65 * Math.max(0, Math.sin(f - 1.9)) + .25, c);
      }
      const firme = this.planta * this.planta * (3 - 2 * this.planta);
      muslo = entre(muslo, .03, firme);
      rodilla = entre(rodilla, .05, firme);
      e.Q(`muslo${lado}`).setFromAxisAngle(Z, l * .10 * (1 - firme) + this.piernas[1].x).multiply(_q.setFromAxisAngle(X, muslo));
      e.Q(`pierna${lado}`).copy(e.Q(`muslo${lado}`)).multiply(_q.setFromAxisAngle(X, -rodilla));
      e.Q(`pie${lado}`).copy(e.Q(`pierna${lado}`)).multiply(_q.setFromAxisAngle(X, entre(-.42 - s * .35, rodilla - muslo, firme)));
      e.Q(`punta${lado}`).copy(e.Q(`pie${lado}`)).multiply(_q.setFromAxisAngle(X, -.08));
      e.Q(`hombro${lado}`).copy(e.Q("pecho"));
      e.colocar(e.i(`hombro${lado}`));
      e.colocar(e.i(`brazo${lado}`));
      // Taken from a person filmed while carrying, reaching and turning: a free arm hangs loose beside the ribs with the elbow soft and air under the armpit (the elbow opens about thirty degrees: her shoulders are no wider than her jacket), and in flight it trails.
      // Folded, both hold the shins.
      const vaiven = Math.sin(t * .9 + l) * .05;
      _u.set(l * .50, -.85, -.16 + vaiven).lerp(_b.set(l * .56, -.86, .10 + vaiven), s * .9).lerp(_b.set(l * .35, -.70, -.62), k).normalize();
      _f.set(l * .16, -.74, -.60 + vaiven).lerp(_b.set(l * .26, -.88, -.34 + vaiven), s * .9).lerp(_b.set(-l * .45, -.75, -.40), k).normalize();
      if (this.corre > 0) {
        const f = Math.sin(this.zancada + (l > 0 ? Math.PI : 0));
        _u.lerp(_b.set(l * .22, -.92, -.40 * f), this.corre).normalize();
        _f.lerp(_b.set(-l * .12, .10 + .25 * f, -1), this.corre).normalize();
      }
      if (this.corre === 0 && k < .5) for (const [d, f] of [[_u, 1], [_f, 1.5]] as const) d.applyAxisAngle(Z, l * this.brazos[1].x * f).applyAxisAngle(X, this.brazos[0].x * f);
      const pecho = e.Q("pecho");
      moverBrazo(e, lado, this.c.palmas[lado], _u.applyQuaternion(pecho), _f.applyQuaternion(pecho), _p.set(-1, 0, -l * .30).applyQuaternion(pecho).clone(), _v.set(-l * (.42 + .33 * k), .30, -.85 + .75 * k).applyQuaternion(pecho).clone(), this.manos[lado]);
    }
    e.todo();
  }
  /** Puts the drawn body where the physics says. */
  colocar(raiz: { position: Vector3; quaternion: Quaternion }): void {
    raiz.quaternion.copy(this.giro);
    raiz.position.copy(_p.copy(CENTRO).applyQuaternion(this.giro).negate().add(this.pos));
  }
}
