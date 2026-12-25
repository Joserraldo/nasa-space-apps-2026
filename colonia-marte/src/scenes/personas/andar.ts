/**
 * Moving on Mars. A foot on the ground stays where it landed; the pelvis rides on it as a mass on a leg, and between steps the body
 * really falls at 3.71 m/s2. Speed of steps follows leg length and gravity (Froude number v2/gL), as measured in reduced-gravity studies:
 * a child of this height leaves walking for a slow, floating lope near 1 m/s.
 */
import { Quaternion, Vector3 } from "three";
import { cenir, cerrarDedos, enLaMano, Esqueleto, orientar, palmaDe, type Cenido, type Lado, type Palma } from "./esqueleto";
import { Mirada } from "./mirada";
import { resorte, type Resorte } from "../llegada/fisica";

export const G_MARTE = 3.71;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), DELANTE = new Vector3(0, 0, -1), ATRAS = new Vector3(0, 0, 1);
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (6 * u - 15) + 10); };
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const tope = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface Zancada { periodo: number; apoyo: number; vuelo: number; despegue: number; hundida: number }
/** Rhythm of a stride at speed `v`: period, share of it each foot is down, time in the air, and how far the legs give. */
export function zancada(v: number, pierna: number, cadera: number, g = G_MARTE): Zancada {
  // Past a walk nobody runs on Mars as on Earth: with little weight the step is held back and turns into a long, low flight.
  const fr = (v * v) / (g * cadera), flota = 1 - .36 * suave((fr - .5) / 1.7), pasos = Math.sqrt(g / cadera) * (.50 + .50 * Math.sqrt(fr)) * flota, periodo = 2 / pasos;
  // A foot can only stay down while the leg reaches it: longer strides must fly.
  const apoyo = Math.min(.62 - .10 * Math.min(1, fr), (.86 * pierna) / Math.max(.05, v * periodo));
  const vuelo = Math.max(0, .5 - apoyo) * periodo, despegue = (g * vuelo) / 2;
  return { periodo, apoyo, vuelo, despegue, hundida: (despegue * Math.min(apoyo, .5) * periodo) / Math.PI };
}

interface Pie { lado: Lado; s: 1 | -1; ancla: Vector3; rumbo: number; vuela: boolean; u: number; dura: number; de: Vector3; aire: Vector3; cabeceo: number; tobillo: Vector3; cede: number }
export interface Mano { meta: Vector3; dedos: Vector3; pulgar: Vector3; cierre: number; oponer: number; /** Exact closing round something of a known size. */ cenido?: Cenido; /** What the hand must reach, and where that is in the hand at rest: with both, the wrist can give in without losing it. */ punto?: Vector3; hueco?: Vector3; polo?: Vector3; /** 1 obeys, 0 swings free; between them the arm passes from one to the other. */ peso?: number }
export type Suceso = "paso" | "salto" | "cae";

/** How far a wrist goes without effort: towards the palm and the back of the hand, towards the thumb and the little finger; and how far the forearm turns. */
const MUNECA = { palma: .60, dorso: -.70, pulgar: .30, menique: -.44, giro: 1.30 } as const;
const _t = new Quaternion(), _w = new Quaternion(), _f0 = new Vector3(), _dm = new Vector3();
/** Angles of a wrist, in radians, measured from the straight hand. */
export function anguloMuneca(e: Esqueleto, l: Lado, r: Palma): { flexion: number; desvio: number; giro: number } {
  _f0.copy(e.R(`mano${l}`)).sub(e.R(`ante${l}`)).normalize();
  _w.copy(e.Q(`ante${l}`)).invert().multiply(e.Q(`mano${l}`));
  const p = _w.x * _f0.x + _w.y * _f0.y + _w.z * _f0.z, g = 2 * Math.atan2(p, _w.w);
  _t.set(_f0.x * p, _f0.y * p, _f0.z * p, _w.w).normalize();
  _dm.copy(_f0).applyQuaternion(_w.multiply(_t.invert()));           // the swing alone: where the hand points, once the turn is taken away
  return { flexion: Math.atan2(_dm.dot(r.palma), _dm.dot(_f0)), desvio: Math.atan2(_dm.dot(r.pulgar), _dm.dot(_f0)), giro: Math.atan2(Math.sin(g), Math.cos(g)) };
}
/** Brings a hand back inside what a wrist can do. True if it had to. */
function muneca(e: Esqueleto, l: Lado, r: Palma): boolean {
  const { flexion, desvio, giro } = anguloMuneca(e, l, r), a = tope(flexion, MUNECA.dorso, MUNECA.palma), b = tope(desvio, MUNECA.menique, MUNECA.pulgar), c = tope(giro, -MUNECA.giro, MUNECA.giro);
  if (Math.abs(a - flexion) + Math.abs(b - desvio) + Math.abs(c - giro) < 1e-3) return false;
  const queda = _dm.copy(_f0).addScaledVector(r.palma, Math.tan(a)).addScaledVector(r.pulgar, Math.tan(b)).normalize();
  _w.setFromUnitVectors(_f0, queda).multiply(_t.setFromAxisAngle(_f0, c));
  e.Q(`mano${l}`).copy(e.Q(`ante${l}`)).multiply(_w);
  return true;
}

/** One arm: hangs along `u` (upper) and `f` (forearm), and passes to a wished place of the hand as that wish gains weight. */
export function moverBrazo(e: Esqueleto, lado: Lado, r: Palma, u: Vector3, f: Vector3, bisagra: Vector3, pulgar: Vector3, quiereMano: Mano | null): void {
  const s = lado === "D" ? 1 : -1, u0 = e.R(`ante${lado}`).clone().sub(e.R(`brazo${lado}`)).normalize(), f0 = e.R(`mano${lado}`).clone().sub(e.R(`ante${lado}`)).normalize(), h0 = new Vector3().crossVectors(u0, ATRAS).normalize();
  orientar(u0, h0, u, bisagra, e.Q(`brazo${lado}`));
  e.colocar(e.i(`ante${lado}`));
  orientar(f0, h0, f, bisagra, e.Q(`ante${lado}`));
  e.colocar(e.i(`mano${lado}`));
  orientar(r.dedos, r.pulgar, _h.copy(f).addScaledVector(u, .25), pulgar, e.Q(`mano${lado}`));
  cerrarDedos(e, lado, r, [.17, .21, .25, .29], .16);
  // An arm leaves and arrives softly: nobody starts or stops a hand at once.
  const w0 = quiereMano ? tope(quiereMano.peso ?? 1, 0, 1) : 0, w = w0 * w0 * (3 - 2 * w0);
  if (!quiereMano || w === 0) return;
  const cadena = [`hombro${lado}`, `brazo${lado}`, `ante${lado}`, `mano${lado}`], antes = cadena.map((n) => e.Q(n).clone());
  // The shoulder helps a far reach before the arm runs out.
  const S = e.P(`brazo${lado}`), lejos = tope((_h.copy(quiereMano.meta).sub(S).length() - .82 * (e.largo(`brazo${lado}`, `ante${lado}`) + e.largo(`ante${lado}`, `mano${lado}`))) / .10, 0, 1);
  e.Q(`hombro${lado}`).multiply(_q.setFromAxisAngle(Y, s * .42 * lejos)).multiply(_q.setFromAxisAngle(Z, s * .12 * lejos));
  e.colocar(e.i(`brazo${lado}`));
  // Reaching far, the elbow never locks: the last bit is left to the body.
  _j.copy(quiereMano.meta).sub(S);
  const entero = .965 * (e.largo(`brazo${lado}`, `ante${lado}`) + e.largo(`ante${lado}`, `mano${lado}`));
  if (_j.length() > entero) _j.setLength(entero);
  // The elbow hangs: it goes out only as far as the reach asks for.
  const polo = quiereMano.polo ?? new Vector3(s * .32, -.86, .40), mano = e.Q(`mano${lado}`), meta = _j.add(S).clone();
  for (let i = 0; i < 4; i++) {
    e.alcanzar(`brazo${lado}`, `ante${lado}`, `mano${lado}`, meta, polo, ATRAS);
    orientar(r.dedos, r.pulgar, quiereMano.dedos, quiereMano.pulgar, mano);
    if (!muneca(e, lado, r) || !quiereMano.punto || !quiereMano.hueco || i === 3) break;
    meta.copy(quiereMano.hueco).applyQuaternion(mano).negate().add(quiereMano.punto).sub(S);
    if (meta.length() > entero) meta.setLength(entero);
    meta.add(S);
  }
  cadena.forEach((n, k) => e.Q(n).slerp(_q.copy(antes[k]!), 1 - w));
  const c = (suelto: number) => entre(suelto, quiereMano.cierre, w);
  cerrarDedos(e, lado, r, [c(.17), c(.21), c(.25), c(.29)], entre(.16, quiereMano.oponer, w), quiereMano.cenido ?? null, w);
}

export class Caminante {
  readonly pos = new Vector3();
  rumbo = 0;
  readonly vel = new Vector3();
  /** Height of the body over the ground while jumping. */
  alto = 0;
  private vy = 0;
  aire = false;
  private agacha = -1;
  private fase = 0;
  private marcha = false;
  readonly pies: [Pie, Pie];
  private readonly pierna: number;
  private readonly cadera: number;
  private readonly tobillo: number;
  private readonly amortigua: Resorte = { x: 0, v: 0 };
  private readonly torso: Resorte = { x: 0, v: 0 };
  private readonly lateral: Resorte = { x: 0, v: 0 };
  private readonly brazos: Resorte = { x: 0, v: 0 };
  /** Which leg carries the body at rest: -1 left, 1 right. */
  private readonly apoyo: Resorte = { x: 0, v: 0 };
  private readonly carga: [Resorte, Resorte, Resorte] = [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }];
  private readonly melena: [Resorte, Resorte] = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  private readonly previa = new Vector3();
  private yPrevia = 0;
  private vyCuerpo = 0;
  private tiempo = 0;
  readonly mira = new Vector3(0, 0, -1);
  private readonly cabeza = new Mirada();
  /** Where each hand should be, in the frame of the person; null lets the arm swing. */
  readonly manos: Record<Lado, Mano | null> = { I: null, D: null };
  readonly palmas: Record<Lado, Palma>;
  /** Extra crouch or lean asked from outside (metres, radians). */
  inclina = 0;
  /** 1 with a helmet on: the neck goes with the chest, so that the head stays in the middle of the bubble. */
  casco = 0;
  baja = 0;
  /** Height of the ground at a place of the world; without it the ground is flat and at zero. */
  suelo: ((x: number, z: number) => number) | null = null;
  /** What the head does while she talks: a nod and a lean, from -1 to 1. */
  readonly charla = { asiente: 0, ladea: 0 };
  private readonly gesto = { asiente: 0, ladea: 0 };
  ocurre: (s: Suceso) => void = () => {};

  constructor(readonly e: Esqueleto, readonly g = G_MARTE) {
    this.pierna = e.largo("musloD", "piernaD") + e.largo("piernaD", "pieD");
    this.cadera = e.R("cadera").y;
    this.tobillo = e.R("pieD").y;
    this.palmas = { I: palmaDe(e, "I"), D: palmaDe(e, "D") };
    const pie = (lado: Lado, s: 1 | -1): Pie => ({ lado, s, ancla: new Vector3(), rumbo: 0, vuela: false, u: 1, dura: .4, de: new Vector3(), aire: new Vector3(), cabeceo: 0, tobillo: new Vector3(), cede: 0 });
    this.pies = [pie("I", -1), pie("D", 1)];
    this.plantar();
  }
  /** Both feet under the body, standing still. */
  plantar(x = this.pos.x, z = this.pos.z, rumbo = this.rumbo): void {
    this.pos.set(x, this.pos.y, z);
    this.rumbo = rumbo;
    this.vel.set(0, 0, 0);
    this.previa.set(0, 0, 0);
    this.marcha = this.aire = false;
    this.alto = this.vy = 0;
    for (const p of this.pies) { this.casa(p, p.ancla); p.rumbo = rumbo; p.vuela = false; p.cabeceo = 0; }
  }
  /** From the frame of the person to the world, and back. */
  alMundo(v: Vector3): Vector3 { return v.applyAxisAngle(Y, this.rumbo).add(this.pos); }
  alCuerpo(v: Vector3): Vector3 { return v.sub(this.pos).applyAxisAngle(Y, -this.rumbo); }
  private casa(p: Pie, salida: Vector3, ancho = 1): Vector3 {
    return this.apoyar(salida.set(this.e.R(`pie${p.lado}`).x * ancho, 0, this.e.R(`pie${p.lado}`).z).applyAxisAngle(Y, this.rumbo).add(this.pos));
  }
  private piso(x: number, z: number): number { return this.suelo ? this.suelo(x, z) : 0; }
  private apoyar(v: Vector3): Vector3 { return v.setY(this.suelo ? this.suelo(v.x, v.z) : 0); }
  get rapidez(): number { return Math.hypot(this.vel.x, this.vel.z); }
  get apoyada(): boolean { return !this.aire; }
  saltar(): void { if (!this.aire && this.agacha < 0) this.agacha = 0; }

  /** Ankle over a foot that rolls: first on the heel, then flat, then on the ball with the toes still down. */
  private rodar(p: Pie, u: number, v: number): void {
    const talon = -.36 * Math.min(1, v / .5) * (1 - suave(u / .18)), punta = .92 * Math.min(1, v / .45) * suave((u - .52) / .48);
    p.cabeceo = talon + punta;
    const r = this.e.R(`pie${p.lado}`), piv = talon < 0 ? _p.set(0, 0, .055) : _p.set(0, .022, this.e.R(`punta${p.lado}`).z - r.z);
    p.tobillo.set(0, this.tobillo, 0).sub(piv).applyAxisAngle(X, -p.cabeceo).add(piv).applyAxisAngle(Y, p.rumbo).add(p.ancla);
  }

  /** `quiere` is the wished velocity on the ground (world, metres per second). */
  avanzar(dt: number, quiere: Vector3, rumbo = Math.hypot(quiere.x, quiere.z) > .05 ? Math.atan2(-quiere.x, -quiere.z) : this.rumbo): void {
    // The first frame of a browser can come with a time slightly before the start: time never runs back here.
    dt = Math.max(0, dt);
    this.tiempo += dt;
    // Traction and balance limit how fast speed can change where weight is small.
    const cambio = _v.copy(quiere).setY(0).sub(this.vel), limite = (this.aire ? .15 : .42 * this.g) * dt;
    if (cambio.length() > limite) cambio.setLength(limite);
    this.vel.add(cambio);
    const giro = Math.atan2(Math.sin(rumbo - this.rumbo), Math.cos(rumbo - this.rumbo));
    this.rumbo += tope(giro, -2.6 * dt, 2.6 * dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    if (this.suelo && !this.aire) this.pos.y += ((this.pies[0].ancla.y + this.pies[1].ancla.y) / 2 - this.pos.y) * Math.min(1, dt * 7);
    const v = this.rapidez, z = zancada(Math.max(v, .12), this.pierna, this.cadera, this.g);

    if (this.agacha >= 0) {
      this.agacha += dt;
      if (this.agacha > .22) { this.agacha = -1; this.aire = true; this.vy = 1.75; this.alto = .001; this.ocurre("salto"); for (const p of this.pies) { p.vuela = true; p.u = 0; p.de.copy(p.tobillo); } }
    }
    if (this.aire) {
      this.vy -= this.g * dt;
      this.alto += this.vy * dt;
      const piso = this.piso(this.pos.x, this.pos.z);
      if (this.pos.y + this.alto <= piso && this.vy < 0) {
        this.aire = false;
        this.pos.y = piso;
        this.amortigua.v += Math.max(-1.5, this.vy);
        this.alto = this.vy = 0;
        this.fase = this.marcha ? 0 : this.fase;
        for (const p of this.pies) { p.vuela = false; p.rumbo = this.rumbo; this.apoyar(p.ancla.copy(p.aire)); p.cede = 1; }
        this.fase = z.apoyo - .5 + 1;
        this.ocurre("cae");
      }
    }

    let y = 0;
    if (!this.aire) {
      const quieta = v < .06 && Math.hypot(quiere.x, quiere.z) < .05;
      if (!quieta && !this.marcha && this.pies.every((p) => !p.vuela)) { this.marcha = true; this.fase = z.apoyo; }
      if (quieta && this.marcha && this.pies.some((p) => !p.vuela)) this.marcha = false;
      if (this.marcha) {
        this.fase = (this.fase + dt / z.periodo) % 1;
        for (const p of this.pies) {
          const f = (this.fase + (p.lado === "D" ? 0 : .5)) % 1;
          if (f < z.apoyo) {
            if (p.vuela) { p.vuela = false; this.apoyar(p.ancla.copy(p.aire)); p.rumbo = this.rumbo; p.cede = 1; this.ocurre("paso"); }
            this.rodar(p, f / z.apoyo, v);
          } else {
            if (!p.vuela) { p.vuela = true; p.de.copy(p.tobillo); p.dura = p.cabeceo; }
            const u = (f - z.apoyo) / (1 - z.apoyo), falta = (1 - u) * (1 - z.apoyo) * z.periodo;
            // The next place of the foot: as far ahead of the hip as it will end behind it.
            this.apoyar(this.casa(p, p.aire, .72).addScaledVector(this.vel, falta + (z.apoyo * z.periodo) / 2));
            this.volar(p, u, v);
          }
        }
        const w = ((this.fase * 2) % 1), suelo = Math.min(1, z.apoyo * 2);
        if (z.vuelo > 0) y = w < suelo ? -z.hundida * Math.sin((Math.PI * w) / suelo) : (() => { const t = (w - suelo) * z.periodo / 2; return z.despegue * t - (this.g * t * t) / 2; })();
        else y = -.012 * Math.cos(2 * Math.PI * w);
        y -= .010 + .006 * Math.min(1, v);
      } else {
        // Standing: a foot left far from its place takes a short step of its own.
        for (const p of this.pies) {
          this.casa(p, _h);
          const otro = this.pies[p.lado === "I" ? 1 : 0];
          if (!p.vuela && !otro.vuela && (Math.hypot(_h.x - p.ancla.x, _h.z - p.ancla.z) > .045 || Math.abs(Math.sin(p.rumbo - this.rumbo)) > .30)) { p.vuela = true; p.u = 0; p.de.copy(p.tobillo); p.dura = p.cabeceo; }
          if (p.vuela) {
            p.u = Math.min(1, p.u + dt / .46);
            p.aire.copy(_h);
            this.volar(p, p.u, .25);
            if (p.u >= 1) { p.vuela = false; p.ancla.copy(p.aire); p.rumbo = this.rumbo; p.cede = .4; this.ocurre("paso"); }
          } else { p.cabeceo *= Math.exp(-dt * 9); this.rodarQuieto(p); }
        }
        // Straight legs carry the weight: a few millimetres less of height already bend both knees by twenty degrees.
        y = 0;
      }
    } else {
      // In the air: one knee leads, the other trails, and both look for the ground before landing.
      const cae = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * this.g * (this.pos.y + this.alto - this.piso(this.pos.x, this.pos.z))))) / this.g;
      for (const p of this.pies) {
        const guia = p.lado === "D" ? 1 : -1, cerca = suave(1 - cae / .42);
        this.casa(p, p.aire, .85).addScaledVector(this.vel, cae).add(_h.set(0, 0, -(guia > 0 ? .13 : -.07)).applyAxisAngle(Y, this.rumbo));
        _h.set(this.e.R(`pie${p.lado}`).x, this.tobillo + (guia > 0 ? .20 : .10), guia > 0 ? -.17 : .20).applyAxisAngle(Y, this.rumbo).add(this.pos).setY(0);
        const libre = _k.set(_h.x, this.pos.y + this.alto + this.tobillo + (guia > 0 ? .17 : .09), _h.z), abajo = _j.copy(p.aire); abajo.y += this.tobillo;
        p.u = Math.min(1, p.u + dt / .30);
        p.tobillo.lerpVectors(p.de, libre, suave(p.u)).lerp(abajo, cerca);
        p.cabeceo = entre(entre(.7, guia > 0 ? .15 : .85, suave(p.u)), -.12, cerca);
      }
    }
    this.posar(dt, y, v, z);
  }
  private rodarQuieto(p: Pie): void {
    const piv = _p.set(0, .022, this.e.R(`punta${p.lado}`).z - this.e.R(`pie${p.lado}`).z);
    p.tobillo.set(0, this.tobillo, 0).sub(piv).applyAxisAngle(X, -Math.max(0, p.cabeceo)).add(piv).applyAxisAngle(Y, p.rumbo).add(p.ancla);
  }
  private volar(p: Pie, u: number, v: number): void {
    const llega = -.36 * Math.min(1, v / .5), piv = _p.set(0, 0, .055), fin = _k.set(0, this.tobillo, 0).sub(piv).applyAxisAngle(X, -llega).add(piv).applyAxisAngle(Y, this.rumbo).add(p.aire);
    const h = suave(u);
    p.tobillo.lerpVectors(p.de, fin, h);
    p.tobillo.y = entre(p.de.y, fin.y, suave(u * 1.15)) + (.035 + .055 * Math.min(1.4, v)) * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** 1.3;
    p.cabeceo = u < .55 ? entre(p.dura, .12, suave(u / .55)) : entre(.12, llega, suave((u - .55) / .45));
  }

  private posar(dt: number, y: number, v: number, z: Zancada): void {
    const e = this.e, [izq, der] = this.pies, h = Math.max(dt, .001);
    // Accelerations seen by the body, for everything that lags behind.
    const a = _v.copy(this.vel).sub(this.previa).divideScalar(h).applyAxisAngle(Y, -this.rumbo);
    this.previa.copy(this.vel);
    const adelante = -a.z;
    resorte(this.amortigua, 0, 95, 11, dt);
    // To speed up where weight is small, the whole body must lean: tan(lean) = a / g.
    resorte(this.torso, (Math.atan2(adelante, this.g) * .55 + .045 * v + this.inclina) * 70, 70, 13, dt);
    const li = this.alCuerpo(_h.copy(izq.tobillo)).clone(), ld = this.alCuerpo(_h.copy(der.tobillo)).clone();
    const abre = tope((li.z - ld.z) / .42, -1, 1);                                         // +1: right foot fully ahead
    const cargaD = der.vuela && !izq.vuela ? 0 : izq.vuela && !der.vuela ? 1 : .5;
    // Standing, the weight passes slowly from one leg to the other. The whole trunk goes with the hips and stays upright: a tilted hip with the chest turned against it reads as a crooked spine.
    const quieta = !this.marcha && !this.aire && v < .06, descansa = quieta ? Math.max(-1, Math.min(1, Math.sin(this.tiempo * .42 + .9) * 2.2)) : 0;
    resorte(this.apoyo, descansa * 9, 9, 6, dt);
    const marchaLado = (cargaD - .5) * .046;
    resorte(this.lateral, (marchaLado + this.apoyo.x * .010) * 60 * (this.aire ? 0 : 1), 60, 12, dt);
    resorte(this.brazos, abre * 75, 75, 9, dt);
    const agachada = this.agacha >= 0 ? .105 * suave(this.agacha / .17) : 0;

    e.base.set(this.lateral.x, this.alto + y + this.amortigua.x - agachada - this.baja, this.torso.x * .10);
    // The pelvis never rises above what the standing leg can reach.
    for (const [p, l] of [[izq, li], [der, ld]] as const) if (!p.vuela && !this.aire) {
      const m = e.R(`muslo${p.lado}`), dx = l.x - (m.x + e.base.x), dz = l.z - (m.z + e.base.z), sobra = l.y + Math.sqrt(Math.max(.01, (this.pierna * (quieta ? .9988 : .992)) ** 2 - dx * dx - dz * dz)) - m.y;
      e.base.y = Math.min(e.base.y, sobra);
    }
    const yaw = abre * .12, caida = (cargaD - .5) * .05 * Math.min(1, v * 1.6);
    const eu = (nombre: string, px: number, py: number, pz: number) => e.Q(nombre).setFromAxisAngle(Y, py).multiply(_q.setFromAxisAngle(X, px)).multiply(_q.setFromAxisAngle(Z, pz));
    const t = this.torso.x, respira = Math.sin(this.tiempo * 1.7) * .012;
    eu("cadera", -t * .45, yaw, caida);
    eu("cintura", -t * .75, yaw * .25, -caida * .2);
    eu("pecho", -t + respira - Math.max(0, -this.amortigua.x) * .9, -yaw * .85, -caida * .5);
    // The head stays level and looks where the eyes want.
    this.cabeza.seguir(dt, this.mira);
    const { x: gx, y: gy } = this.cabeza;
    // Neck and head share the turn; the head keeps level while the trunk leans.
    eu("cuello", -t * (.5 + .42 * this.casco) + gx * .40 * (1 - .8 * this.casco), gy * .45 * (1 - .6 * this.casco), 0);
    const kg = 1 - Math.exp(-dt * 7);
    this.gesto.asiente += (this.charla.asiente - this.gesto.asiente) * kg;
    this.gesto.ladea += (this.charla.ladea - this.gesto.ladea) * kg * .5;
    eu("cabeza", gx - t * (.12 + .27 * this.casco) - this.gesto.asiente * .13, gy, this.gesto.ladea * .13);
    for (const n of ["cadera", "cintura", "pecho", "cuello", "cabeza", "pelo", "parpadoI", "parpadoD"]) e.colocar(e.i(n));
    // Curls keep going when the head stops.
    const vyAhora = (e.base.y - this.yPrevia) / h, ay = tope((vyAhora - this.vyCuerpo) / h, -14, 14);
    this.yPrevia = e.base.y;
    this.vyCuerpo = vyAhora;
    resorte(this.melena[0], tope(adelante, -5, 5) * 1.5 + ay * .35, 130, 7, dt);
    resorte(this.melena[1], tope(a.x, -4, 4) * 1.5 + this.lateral.v * 6, 130, 7, dt);
    e.Q("pelo").copy(e.Q("cabeza")).multiply(_q.setFromAxisAngle(X, tope(this.melena[0].x * .9, -.16, .16))).multiply(_q.setFromAxisAngle(Z, tope(this.melena[1].x * .9, -.12, .12)));
    e.Q("parpadoI").copy(e.Q("cabeza"));
    e.Q("parpadoD").copy(e.Q("cabeza"));

    for (const [p, l] of [[izq, li], [der, ld]] as const) {
      const giro = p.vuela ? 0 : p.rumbo - this.rumbo, polo = _k.set(Math.sin(-giro) + p.s * .06, 0, -Math.cos(giro)).normalize();
      e.alcanzar(`muslo${p.lado}`, `pierna${p.lado}`, `pie${p.lado}`, l, polo, DELANTE);
      e.Q(`pie${p.lado}`).setFromAxisAngle(Y, giro - p.s * .07).multiply(_q.setFromAxisAngle(X, -p.cabeceo));
      e.colocar(e.i(`punta${p.lado}`));
      // On the ball of the foot the toes stay flat on the ground.
      e.Q(`punta${p.lado}`).copy(e.Q(`pie${p.lado}`)).multiply(_q.setFromAxisAngle(X, p.vuela ? Math.max(0, p.cabeceo) * .35 : Math.max(0, p.cabeceo)));
    }

    for (const lado of ["I", "D"] as const) {
      const s = lado === "D" ? 1 : -1, r = this.palmas[lado], quiereMano = this.manos[lado];
      e.Q(`hombro${lado}`).copy(e.Q("pecho"));
      e.colocar(e.i(`hombro${lado}`));
      e.colocar(e.i(`brazo${lado}`));
      // Free arm: a pendulum driven by the shoulders, against the legs; the elbow folds as it comes ahead.
      const o = -s * this.brazos.x * tope(.14 + v * .36, 0, .62) - t * .5, vuela = this.aire ? .55 : 0, codo = .24 + Math.max(0, o) * .55 + Math.min(.45, v * .16) + vuela * .5;
      const u = _k.set(s * (.36 + vuela * .7), -1, .02).normalize().applyAxisAngle(X, o * .95), f = _j.copy(u).setX(u.x * .35).normalize().applyAxisAngle(X, codo);
      u.applyQuaternion(e.Q("pecho"));
      f.applyQuaternion(e.Q("pecho"));
      moverBrazo(e, lado, r, u, f, _p.set(-1, 0, -s * .15).applyQuaternion(e.Q("pecho")), _a.set(-s * .35, .1, -1).applyQuaternion(e.Q("pecho")), quiereMano);
    }
    e.todo();
    // What she carries: the hand follows the body with a soft wrist, so a cup rides smoother than the hips.
    resorte(this.carga[0], -ay * .55, 85, 10, dt);
    resorte(this.carga[1], -tope(adelante, -4, 4) * .8, 70, 10, dt);
    resorte(this.carga[2], -this.lateral.v * 2, 70, 10, dt);
    void z;
  }
  private palmaEn(giro: Quaternion, r: Palma, salida: Vector3): Vector3 { return salida.copy(r.dedos).multiplyScalar(.074).addScaledVector(r.palma, .040).applyQuaternion(giro); }
  /** Centre of the palm now, in the frame of the person. */
  palma(lado: Lado, salida = new Vector3()): Vector3 { return this.palmaEn(this.e.Q(`mano${lado}`), this.palmas[lado], salida).add(this.e.P(`mano${lado}`)); }
  /** Wish for a hand whose palm must reach `palma`. */
  agarrar(lado: Lado, palma: Vector3, dedos: Vector3, pulgar: Vector3, cierre: number, peso = 1): Mano {
    const r = this.palmas[lado], q = orientar(r.dedos, r.pulgar, dedos, pulgar);
    return { meta: palma.clone().sub(this.palmaEn(q, r, _h)), punto: palma.clone(), hueco: r.dedos.clone().multiplyScalar(.074).addScaledVector(r.palma, .040), dedos: dedos.clone(), pulgar: pulgar.clone(), cierre, oponer: cierre, peso };
  }
  private readonly tomas = new Map<string, Cenido>();
  /** Wish for a hand that holds a cylinder of this radius, with its axis through `eje` and along the thumb. */
  empunar(lado: Lado, eje: Vector3, dedos: Vector3, pulgar: Vector3, radio: number, peso = 1): Mano {
    const r = this.palmas[lado], q = orientar(r.dedos, r.pulgar, dedos, pulgar), k = `${lado}${radio}`;
    if (!this.tomas.has(k)) this.tomas.set(k, cenir(this.e, lado, r, radio));
    return { meta: eje.clone().sub(enLaMano(r, radio, _h).applyQuaternion(q)), punto: eje.clone(), hueco: enLaMano(r, radio), dedos: dedos.clone(), pulgar: pulgar.clone(), cierre: .4, oponer: .6, cenido: this.tomas.get(k)!, peso };
  }
  /** An arm said by its joints: where the upper arm and the forearm point, and the hand after them. Nothing is reached: what it holds goes where the hand goes. */
  acomodar(lado: Lado, brazo: Vector3, ante: Vector3, dedos: Vector3, pulgar: Vector3, cierre: number, peso = 1, radio = 0): Mano {
    const e = this.e, S = e.P(`brazo${lado}`), u = _k.copy(brazo).normalize(), f = _p.copy(ante).normalize(), k = `${lado}${radio}`;
    if (radio && !this.tomas.has(k)) this.tomas.set(k, cenir(e, lado, this.palmas[lado], radio));
    return { meta: S.clone().addScaledVector(u, e.largo(`brazo${lado}`, `ante${lado}`)).addScaledVector(f, e.largo(`ante${lado}`, `mano${lado}`)), polo: u.clone(), dedos: dedos.clone().normalize(), pulgar: pulgar.clone().normalize(), cierre, oponer: cierre, cenido: radio ? this.tomas.get(k)! : undefined, peso };
  }
  /** Axis of what `empunar` holds, now, in the frame of the person. */
  empunado(lado: Lado, radio: number, salida = new Vector3()): Vector3 { return enLaMano(this.palmas[lado], radio, salida).applyQuaternion(this.e.Q(`mano${lado}`)).add(this.e.P(`mano${lado}`)); }
  /** Hand that carries a cup upright in front of the body, on the right. */
  llevar(): Mano {
    const e = this.e, w = e.R("brazoD").x, sy = e.R("brazoD").y, L = e.largo("brazoD", "anteD") + e.largo("anteD", "manoD");
    return {
      meta: new Vector3(w + L * .16 + this.carga[2].x * .3, sy - L * .42 + e.base.y * .55 + tope(this.carga[0].x, -.03, .03), -L * .56 + tope(this.carga[1].x, -.04, .04) - this.torso.x * .10),
      dedos: new Vector3(-.45, .05, -.89).normalize(), pulgar: new Vector3(0, 1, .05).normalize(), cierre: .50, oponer: .75,
    };
  }
}
const _v = new Vector3(), _h = new Vector3(), _k = new Vector3(), _j = new Vector3(), _p = new Vector3(), _a = new Vector3(), _q = new Quaternion();
