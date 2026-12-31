/**
 * Moving on Mars. A foot on the ground stays where it landed; the pelvis rides on it as a mass on a leg, and between steps the body
 * really falls at 3.71 m/s2. Speed of steps follows leg length and gravity (Froude number v2/gL), as measured in reduced-gravity studies:
 * a child of this height leaves walking for a slow, floating lope near 1 m/s.
 */
import { Quaternion, Vector3 } from "three";
import { cenir, cerrarDedos, enLaMano, Esqueleto, orientar, palmaDe, type Cenido, type Lado, type Palma } from "./esqueleto";
import { Mirada } from "./mirada";
import { gesto, vaiven, type Modo } from "./marcha";
import { Piernas, type Pie } from "./piernas";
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
  const fr = (v * v) / (g * cadera), flota = 1 - .49 * suave((fr - .5) / 1.7), pasos = Math.sqrt(g / cadera) * (.54 + .50 * Math.sqrt(fr)) * flota, periodo = 2 / pasos;
  // A foot can only stay down while the leg reaches it: longer strides must fly.
  const apoyo = Math.min(.62 - .10 * Math.min(1, fr), (.86 * pierna) / Math.max(.05, v * periodo));
  const vuelo = Math.max(0, .5 - apoyo) * periodo, despegue = (g * vuelo) / 2;
  return { periodo, apoyo, vuelo, despegue, hundida: (despegue * Math.min(apoyo, .5) * periodo) / Math.PI };
}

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
export function moverBrazo(e: Esqueleto, lado: Lado, r: Palma, u: Vector3, f: Vector3, bisagra: Vector3, pulgar: Vector3, quiereMano: Mano | null, suelto: ((hueso: "hombro" | "brazo" | "ante" | "mano", q: Quaternion) => void) | null = null, puno = 0): void {
  const s = lado === "D" ? 1 : -1, u0 = e.R(`ante${lado}`).clone().sub(e.R(`brazo${lado}`)).normalize(), f0 = e.R(`mano${lado}`).clone().sub(e.R(`ante${lado}`)).normalize(), h0 = new Vector3().crossVectors(u0, ATRAS).normalize();
  orientar(u0, h0, u, bisagra, e.Q(`brazo${lado}`));
  e.colocar(e.i(`ante${lado}`));
  orientar(f0, h0, f, bisagra, e.Q(`ante${lado}`));
  e.colocar(e.i(`mano${lado}`));
  orientar(r.dedos, r.pulgar, _h.copy(f).addScaledVector(u, .25), pulgar, e.Q(`mano${lado}`));
  // Going somewhere, the free arm does what the arm of a person does.
  if (suelto) { for (const h of ["hombro", "brazo", "ante", "mano"] as const) { suelto(h, e.Q(`${h}${lado}`)); if (h !== "mano") e.colocar(e.i(`${h === "hombro" ? "brazo" : h === "brazo" ? "ante" : "mano"}${lado}`)); } }
  const d0 = [.17, .21, .25, .29].map((x) => entre(x, .55, puno)) as [number, number, number, number], op = entre(.16, .5, puno); cerrarDedos(e, lado, r, d0, op);
  // An arm leaves and arrives softly: nobody starts or stops a hand at once.
  const w0 = quiereMano ? tope(quiereMano.peso ?? 1, 0, 1) : 0, w = w0 * w0 * (3 - 2 * w0);
  if (!quiereMano || w === 0) return;
  const cadena = [`hombro${lado}`, `brazo${lado}`, `ante${lado}`, `mano${lado}`], antes = cadena.map((n) => e.Q(n).clone());
  // The shoulder helps a far reach before the arm runs out.
  const S = e.P(`brazo${lado}`), lejos = tope((_h.copy(quiereMano.meta).sub(S).length() - .82 * (e.largo(`brazo${lado}`, `ante${lado}`) + e.largo(`ante${lado}`, `mano${lado}`))) / .10, 0, 1);
  // And for something over her it goes up with the arm, as the shoulder blade does: about a third of the way is its own.
  const sube = tope((_h.y / Math.max(.05, _h.length()) - .25) / .55, 0, 1);
  e.Q(`hombro${lado}`).multiply(_q.setFromAxisAngle(Y, s * .42 * lejos)).multiply(_q.setFromAxisAngle(Z, s * (.12 * lejos + .42 * sube * sube * (3 - 2 * sube))));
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
  const c = (i: number) => entre(d0[i]!, quiereMano.cierre, w);
  cerrarDedos(e, lado, r, [c(0), c(1), c(2), c(3)], entre(op, quiereMano.oponer, w), quiereMano.cenido ?? null, w);
}

/** Radians her face is held over what she looks at: at rest the curls fall over the brow and the chin sits on the ring, and level she seemed to look at the floor. The eyes give it back. */
const ERGUIDA = .12;
/** Metres each second, at most, going sideways, and backwards. */
const DE_COSTADO = .42, HACIA_ATRAS = .55;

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
  /** When a foot is lifted before its time the legs skip a part of the step: how much of it the trunk and the arms still have to go through. */
  private atraso = 0;
  /** How far the hips are below where they would like to be, because a leg does not reach. */
  private hunde = 0;
  /** How much sooner than its time the next step comes; and how much of the walk there is in the body, from 0 to 1. */
  private prisa = 1; private andando = 0; private vaiven = 0;
  private marcha = false;
  /** The foot that went up last. */
  private ultimo: Pie | null = null;
  private readonly piernas: Piernas;
  get pies(): readonly [Pie, Pie] { return this.piernas.pies; }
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
  /** Radians she bows her head, over whatever she looks at. */
  cabecea = 0;
  /** Height of the ground at a place of the world; without it the ground is flat and at zero. */
  get suelo(): ((x: number, z: number) => number) | null { return this.piernas.suelo; }
  set suelo(f: ((x: number, z: number) => number) | null) { this.piernas.suelo = f; }
  /** Whether something solid stands at a place of the world. */
  set estorbo(f: ((x: number, z: number) => boolean) | null) { this.piernas.estorbo = f; }
  /** Where in the step she is, 0 as a foot lands, and how long a step takes; and how much of a run there is in it. */
  private ritmo = 0; private dura = .5; private corre = 0; private estira = 0;
  private readonly cae: Resorte = { x: 0, v: 0 }; private readonly hombros: Resorte = { x: 0, v: 0 }; private readonly cuesta = { sube: 0, baja: 0 };
  private readonly modo: Modo = { andar: 1, trotar: 0, atras: 0, subir: 0, bajar: 0 };
  /** How much of her body goes as the recorded people. */ private sigue = 0;
  private suelta = 0; private caderaY = 0; private empalma: number | null = null;
  /** What the head does while she talks: a nod and a lean, from -1 to 1. */
  readonly charla = { asiente: 0, ladea: 0 };
  private readonly gesto = { asiente: 0, ladea: 0 };
  ocurre: (s: Suceso) => void = () => {};

  constructor(readonly e: Esqueleto, readonly g = G_MARTE) {
    this.piernas = new Piernas(e);
    this.pierna = this.piernas.largo;
    this.cadera = e.R("cadera").y;
    this.tobillo = this.piernas.tobillo;
    this.palmas = { I: palmaDe(e, "I"), D: palmaDe(e, "D") };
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
    this.agacha = -1; this.hunde = 0; this.empalma = null; this.amortigua.x = this.amortigua.v = 0;
    for (const p of this.pies) { p.rumbo = p.metaRumbo = rumbo; p.empina = p.pende = 0; p.dobla = -1; p.lleva = .5; p.vuela = false; p.cabeceo = 0; p.u = 1; this.piernas.pisada(this.casa(p, p.ancla), rumbo); this.piernas.sobre(p, p.ancla, rumbo, 0, p.tobillo); this.alMundo(p.cadera.copy(this.e.R(`muslo${p.lado}`))); }
  }
  /** From the frame of the person to the world, and back. */
  alMundo(v: Vector3): Vector3 { return v.applyAxisAngle(Y, this.rumbo).add(this.pos); }
  alCuerpo(v: Vector3): Vector3 { return v.sub(this.pos).applyAxisAngle(Y, -this.rumbo); }
  private casa(p: Pie, salida: Vector3, ancho = 1): Vector3 {
    return this.apoyar(salida.set(this.e.R(`pie${p.lado}`).x * ancho, 0, this.e.R(`pie${p.lado}`).z).applyAxisAngle(Y, this.rumbo).add(this.pos));
  }
  private piso(x: number, z: number): number { return this.piernas.piso(x, z); }
  private apoyar(v: Vector3): Vector3 { return v.setY(this.piso(v.x, v.z)); }
  get rapidez(): number { return Math.hypot(this.vel.x, this.vel.z); }
  get apoyada(): boolean { return !this.aire; }
  /** Seconds at this speed that take her as far as she will really get in `aire` seconds, and `apoya` more once she lands: before a stair she is slowing down, and a foot thrown as if she were not lands out of reach. */
  private recorre(aire: number, apoya: number, elegida: boolean): number {
    const v = this.rapidez; if (!this.suelo || elegida || v < 1) return aire + apoya;
    const dx = this.vel.x / v, dz = this.vel.z / v; let w = v, x = 0; for (let t = aire; t > 0; t -= .08) { const h = Math.min(.08, t); w = Math.min(w, Math.max(w - .62 * this.g * h, this.piernas.prudente(this.pos.x + dx * x, this.pos.z + dz * x, dx, dz, .336 * this.g))); x += w * h; }
    return (x + w * apoya) / v;
  }
  /** Something has stopped her: she goes on only as fast as she really moved, or her feet would run against a wall. `x`, `z`: where she was a moment ago. */
  frenada(x: number, z: number, dt: number): void { if (dt <= 0) return; const vx = (this.pos.x - x) / dt, vz = (this.pos.z - z) / dt, v = Math.hypot(this.vel.x, this.vel.z), r = Math.hypot(vx, vz), k = r > v && r > 1e-6 ? v / r : 1; this.vel.x = vx * k; this.vel.z = vz * k; }
  saltar(): void { if (!this.aire && this.agacha < 0) this.agacha = 0; }

  /** `quiere` is the wished velocity on the ground (world, metres per second). */
  avanzar(dt: number, pide: Vector3, encara?: number): void {
    // The first frame of a browser can come with a time slightly before the start: time never runs back here.
    dt = Math.max(0, dt);
    this.tiempo += dt;
    // What is asked is where to; how to get there, and whether one can, is hers.
    const quiere = _w0.copy(pide).setY(0), cuanto = quiere.length(); if (cuanto > .05 && encara === undefined && !this.aire) { const va = this.piernas.camino(this.pos.x, this.pos.z, quiere.x / cuanto, quiere.z / cuanto, _w1); if (va) quiere.copy(va).multiplyScalar(cuanto); else { quiere.set(0, 0, 0); encara = Math.atan2(-pide.x, -pide.z); } }
    // Facing one way and going another, a step can only be as wide as the hips give: nobody goes fast sideways or backwards.
    if (encara !== undefined && cuanto > .05) { const l = quiere.length(), c = Math.cos(this.rumbo), n = Math.sin(this.rumbo), lado = l > .05 ? Math.abs(quiere.x * c - quiere.z * n) / l : 0, atras = l > .05 ? Math.max(0, (quiere.x * n + quiere.z * c) / l) : 0, cabe = atras > .05 ? entre(DE_COSTADO, HACIA_ATRAS, atras) : DE_COSTADO + (1 - lado) * 2; if (l > cabe) quiere.multiplyScalar(cabe / l); }
    const rumbo = encara ?? (cuanto > .05 && quiere.lengthSq() > 0 ? Math.atan2(-quiere.x, -quiere.z) : this.rumbo);
    // Traction and balance limit how fast speed can change where weight is small. She slows down before a stair, and to turn round.
    const giro = Math.atan2(Math.sin(rumbo - this.rumbo), Math.cos(rumbo - this.rumbo)), querida = Math.hypot(quiere.x, quiere.z), agarra = .62 * this.g;
    const cambio = _v.copy(quiere).setY(0); if (querida > .05) cambio.multiplyScalar(Math.min(1, this.piernas.prudente(this.pos.x, this.pos.z, quiere.x / querida, quiere.z / querida, .336 * this.g) / querida) * (1 + tope(Math.max(-.15, Math.min(.15, this.pies.reduce((k, p) => k + (p.vuela ? p.corrige : 0), 0))) * 2.2, -.3, .3)) * tope(1.25 - Math.abs(giro) * .62, .15, 1));
    cambio.sub(this.vel); const limite = (this.aire ? .15 : agarra) * dt;
    if (cambio.length() > limite) cambio.setLength(limite);
    this.vel.add(cambio);
    // She goes where she looks: no faster round than her boots can hold, and what is left of the old way is braked by them.
    const rapida = Math.hypot(this.vel.x, this.vel.z), vira = Math.min(2.6, 2.2 * agarra / Math.max(.1, rapida));
    this.rumbo += tope(giro, -vira * dt, vira * dt);
    if (!this.aire && Math.abs(giro) < 1.2) { const c = Math.cos(this.rumbo), s = Math.sin(this.rumbo), l = this.vel.x * c - this.vel.z * s, quita = tope(l, -2.4 * agarra * dt, 2.4 * agarra * dt) * (querida > .05 ? Math.abs(Math.cos(Math.atan2(-quiere.x, -quiere.z) - rumbo)) : 1); this.vel.x -= c * quita; this.vel.z += s * quita; }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // Nobody leaves a foot behind: the body goes as far as the leg that carries it.
    // It is felt before it comes: the last bit of reach takes her speed away little by little, and she never stops dead.
    if (!this.aire) for (const p of this.pies) if (!p.vuela) {
      const dx = this.pos.x - p.ancla.x, dz = this.pos.z - p.ancla.z, d = Math.hypot(dx, dz), hasta = (.74 + .40 * suave((this.rapidez - .95) / .55)) * this.pierna, fuera = (this.vel.x * dx + this.vel.z * dz) / Math.max(d, 1e-6), quita = Math.min(FRENO * dt, fuera - Math.sqrt(2 * FRENO * Math.max(0, hasta - d)));
      if (quita > 0) { this.vel.x -= dx / d * quita; this.vel.z -= dz / d * quita; } const pasa = Math.min(d - .92 * this.pierna, .8 * dt); if (pasa > 0 && this.rapidez < .95) { this.pos.x -= dx / d * pasa; this.pos.z -= dz / d * pasa; }
    }
    if (this.suelo && !this.aire) this.pos.y += (this.marcha ? (this.piernas.media(this.pos.x, this.pos.z, this.rumbo) - this.pos.y) * (1 - Math.exp(-dt * 14)) : ((this.pies[0].ancla.y + this.pies[1].ancla.y) / 2 - this.pos.y) * (1 - Math.exp(-dt * 6)));
    const v = this.rapidez, z = zancada(Math.max(v, .12), this.pierna, this.cadera, this.g), P = this.piernas;

    // A jump is a push: down, and then up from there, faster and faster, until the legs are straight and she leaves the ground at that speed.
    let encoge = 0;
    if (this.agacha >= 0) {
      this.agacha += dt; const t = this.agacha - BAJA_EN, sube = SALTO * SALTO / (2 * HONDO);
      encoge = t < 0 ? HONDO * suave(this.agacha / BAJA_EN) : HONDO - sube * t * t / 2;
      if (encoge <= 0) { encoge = 0; this.agacha = -1; this.aire = true; this.vy = SALTO; this.alto = .001; this.empalma = SALTO * dt; this.ocurre("salto"); for (const p of this.pies) { P.soltar(p, this.pos); p.de.y -= this.pos.y; } }
    }
    if (this.aire) {
      this.vy -= this.g * dt;
      this.alto += this.vy * dt;
      // Her height is told from the ground she is over, not from the one she left.
      const piso = P.media(this.pos.x, this.pos.z, this.rumbo), sube = (piso - this.pos.y) * (1 - Math.exp(-dt * 12)); this.pos.y += sube; this.alto -= sube;
      if (this.pos.y + this.alto <= piso - CEDE && this.vy < 0) {
        this.aire = false;
        this.empalma = this.vy * dt; this.pos.y = piso;
        this.amortigua.v += Math.max(-1.5, this.vy);
        this.alto = this.vy = 0;
        for (const p of this.pies) P.posar(p);
        // Running she comes down on the foot that goes ahead, and the other one is already on its way.
        this.fase = .01; this.atraso = 0; this.andando = 0; if (this.marcha && z.apoyo < .5) P.soltar(this.pies[0], this.pos);
        this.ocurre("cae");
      }
    }

    let y = 0;
    if (!this.aire) {
      const quieta = v < .06 && querida < .05;
      if (!quieta && !this.marcha && this.pies.every((p) => !p.vuela)) { this.marcha = true; this.fase = z.apoyo; }
      if (quieta && this.marcha) this.marcha = false;
      if (this.marcha) {
        // A foot that is left too far behind is not waited for: the next step comes sooner.
        // Running, a foot is always further behind than that when it leaves: hurried by it, she never had time to float, whatever rhythm was asked of her.
        const cuanta = z.vuelo > 0 ? .25 + .33 * suave((v - 1.7) / .4) : .25; let pide = 1; for (const p of this.pies) if (!p.vuela) pide = Math.max(pide, 1 + tope((Math.hypot(p.ancla.x - this.pos.x, p.ancla.z - this.pos.z) - cuanta) / .06, 0, 1.6));
        this.prisa += (pide - this.prisa) * (1 - Math.exp(-dt * (pide > this.prisa ? 14 : 5))); const prisa = this.prisa;
        // And one that the leg would lose is lifted now, if the other one holds her.
        // One at a time, and the one that is furthest from its own place under her. The furthest from her body can be the wrong one: with both on one side of her it may
        // not cross the other, so it went up for ever and came down where it was, the other stayed nailed behind, and her hips sank to it.
        let tarde: Pie | null = null, falta = -1; const hasta = z.vuelo > 0 ? .35 : .30;
        if (this.pies.some((p) => !p.vuela && Math.hypot(p.ancla.x - this.pos.x, p.ancla.z - this.pos.z) > hasta) && (z.vuelo > 0 || this.pies.every((p) => !p.vuela))) for (const p of this.pies) { if (p.vuela) continue; const c = this.casa(p, _h), d = Math.hypot(p.ancla.x - c.x, p.ancla.z - c.z) - (p === this.ultimo ? .03 : 0); if (d > falta) { tarde = p; falta = d; } }
        if (tarde) { const f = (this.fase + (tarde.lado === "D" ? 0 : .5)) % 1; if (f < z.apoyo) { this.fase = (this.fase + z.apoyo - f) % 1; this.atraso += z.apoyo - f; /* The other one, still flying, will land sooner than it thought: it chooses its place again. */ for (const o of this.pies) if (o.vuela && o.u < .80) o.elegida = false; } }
        const antes = this.fase; this.fase = (this.fase + dt * prisa / z.periodo) % 1;
        for (const p of this.pies) {
          const de = p.lado === "D" ? 0 : .5, f = (this.fase + de) % 1, vuelta = f < (antes + de) % 1;
          if (p.vuela && vuelta) { P.posar(p); this.ocurre("paso"); } else if (!p.vuela && f >= z.apoyo) { P.soltar(p, this.pos); this.ultimo = p; }
         
          if (!p.vuela) { P.girar(p, dt, this.rumbo, .60); P.rodar(p, dt, f / z.apoyo, v); continue; }
          // The next place of the foot: less ahead of the hip than it will end behind it, for it is behind that a leg pushes.
          const falta = (1 - f) * z.periodo; p.u += (1 - p.u) * Math.min(1, dt * prisa / Math.max(dt, falta + dt * prisa));
          P.volar(p, dt, this.pos, this.vel, this.rumbo, (1 - z.apoyo) * z.periodo / prisa, falta / prisa, this.casa(p, _h, .80).addScaledVector(this.vel, this.recorre(falta / prisa, z.apoyo * z.periodo * (p.atras ? .55 : .48 * p.modo.andar + .33 * p.modo.trotar + .49 * (p.modo.subir + p.modo.bajar)), p.elegida)), v);
        }
        const w = ((this.fase * 2) % 1), suelo = Math.min(1, z.apoyo * 2);
        // Running she falls and rises between steps; walking, the height of the body is that of the leg that carries it (see `posar`).
        const vuela = z.vuelo > 0 ? (w < suelo ? -.6 * z.hundida * Math.sin((Math.PI * w) / suelo) : (() => { const t = (w - suelo) * z.periodo / 2; return z.despegue * t - (this.g * t * t) / 2; })()) - .002 : 0;
        this.ritmo = w; this.dura = z.periodo / 2; this.andando += (1 - this.andando) * (1 - Math.exp(-dt * 9)); this.corre += (suave((v - 1.0) / .7) - this.corre) * (1 - Math.exp(-dt * 8)); y = this.vaiven = vuela * this.corre * this.andando;
      } else {
        // Standing: a foot left far from its place takes a short step of its own.
        for (const p of this.pies) {
          const otro = this.pies[p.lado === "I" ? 1 : 0], sitio = this.casa(p, _h), tuerce = Math.abs(Math.sin((p.rumbo - this.rumbo) / 2));
          if (!p.vuela && !otro.vuela && Math.abs(this.amortigua.v) < .12) { P.pisada(_k.copy(sitio), this.rumbo); if (Math.hypot(_k.x - p.ancla.x, _k.z - p.ancla.z) > .045 || tuerce > .15) P.soltar(p, this.pos); }
          if (p.vuela) {
            const dura = tuerce > .3 || Math.abs(giro) > .5 ? .34 : .44, falta = (1 - p.u) * dura; p.u = Math.min(1, p.u + dt / dura);
            P.volar(p, dt, this.pos, this.vel, this.rumbo, dura, Math.max(0, falta - dt), sitio.addScaledVector(this.vel, falta), .25);
            if (p.u >= 1) { P.posar(p); this.ocurre("paso"); }
          } else { P.girar(p, dt, this.rumbo, .60); P.quieto(p, dt); }
        }
        // Straight legs carry the weight: a few millimetres less of height already bend both knees by twenty degrees.
        this.andando *= Math.exp(-dt * 7); y = this.vaiven * this.andando;
      }
    } else {
      // In the air: one knee leads, the other trails, and both look for the ground before landing. All of it goes with the body.
      const cae = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * this.g * (this.pos.y + this.alto - this.piso(this.pos.x, this.pos.z))))) / this.g, cuerpo = this.pos.y + this.alto;
      for (const p of this.pies) {
        const guia = p.lado === "D", cerca = suave(1 - cae / .40); p.rumbo = p.metaRumbo = this.rumbo;
        if (cerca < .6 || p.nueva) p.pende *= Math.exp(-dt * 8), P.pisada(this.casa(p, p.meta, .9).addScaledVector(this.vel, cae).add(_h.set(0, 0, guia ? -.10 - Math.min(.10, v * .06) : .05).applyAxisAngle(Y, this.rumbo)), this.rumbo);
        if (p.nueva) { p.va.copy(p.meta); p.nueva = false; } else p.va.lerp(p.meta, 1 - Math.exp(-dt * Math.max(18, 5 / Math.max(.02, cae))));
        p.u = Math.min(1, p.u + dt / .34); const k = suave(p.u);
        _h.set(this.e.R(`pie${p.lado}`).x, 0, guia ? -.13 : .16).applyAxisAngle(Y, this.rumbo);
        p.tobillo.set(this.pos.x + entre(p.de.x, _h.x, k), cuerpo + entre(p.de.y, this.tobillo + (guia ? .14 : .08), k), this.pos.z + entre(p.de.z, _h.z, k));
        p.cabeceo = entre(entre(p.deCabeceo, guia ? .15 : .62, k), .42, cerca);
        // The legs wait for the ground already bent, and on the ball of the foot.
        P.sobre(p, p.va, this.rumbo, p.cabeceo, _j); _j.y += Math.max(0, cuerpo - p.va.y + CEDE); p.tobillo.lerp(_j, cerca);
      }
    }
    this.posar(dt, y - encoge, v);
  }

  private posar(dt: number, y: number, v: number): void {
    const e = this.e, [izq, der] = this.pies, h = Math.max(dt, .001);
    // Accelerations seen by the body, for everything that lags behind.
    const a = _v.copy(this.vel).sub(this.previa).divideScalar(h).applyAxisAngle(Y, -this.rumbo);
    this.previa.copy(this.vel);
    const adelante = -a.z;
    resorte(this.amortigua, 0, 95, 11, dt);
    // Up a stair the trunk goes ahead of the feet, the more the shorter one is, and nods over each foot that takes the weight; down it, it hardly leans.
    const paseo = this.andando * (this.aire ? 0 : 1), kc = 1 - Math.exp(-dt * 6);
    this.cuesta.sube += (Math.max(izq.modo.subir, der.modo.subir) * (this.marcha ? 1 : 0) - this.cuesta.sube) * kc; this.cuesta.baja += (Math.max(izq.modo.bajar, der.modo.bajar) * (this.marcha ? 1 : 0) - this.cuesta.baja) * kc;
    // To speed up she leans a little and comes back at once: at an even speed she goes upright.
    resorte(this.torso, (tope(Math.atan2(adelante, this.g) * .22, -.10, .10) + .16 * this.cuesta.sube + this.inclina) * 70, 70, 13, dt);
    const li = this.alCuerpo(izq.tobillo.clone()), ld = this.alCuerpo(der.tobillo.clone());
    const abre = tope((li.z - ld.z) / .42, -1, 1);                                         // +1: right foot fully ahead
    const cargaD = der.vuela && !izq.vuela ? 0 : izq.vuela && !der.vuela ? 1 : .5;
    // Standing, the weight passes slowly from one leg to the other. The whole trunk goes with the hips and stays upright: a tilted hip with the chest turned against it reads as a crooked spine.
    const quieta = !this.marcha && !this.aire && v < .06, descansa = quieta ? Math.max(-1, Math.min(1, Math.sin(this.tiempo * .42 + .9) * 2.2)) : 0;
    resorte(this.apoyo, descansa * 9, 9, 6, dt);
    const marchaLado = 0;
    resorte(this.lateral, (marchaLado + this.apoyo.x * .010) * 60 * (this.aire ? 0 : 1), 60, 12, dt);
    resorte(this.brazos, abre * 75, 75, 9, dt);

    // Leaving the ground or coming to it, the hips go on from where they were: not a millimetre is skipped, the legs give it back.
    if (this.empalma !== null) { this.amortigua.x = this.caderaY + this.empalma - this.pos.y - (this.alto + y - this.baja); this.hunde = 0; this.empalma = null; }
    e.base.set(this.lateral.x, this.alto + y + this.amortigua.x - this.baja, this.torso.x * .10);
    // What kind of step the whole body is in, and how much of it: the wider the faster she goes.
    const m0 = this.modo; for (const k of ["andar", "trotar", "atras", "subir", "bajar"] as const) m0[k] += (Math.max(izq.modo[k], der.modo[k]) * (this.marcha ? 1 : .0) + (this.marcha ? 0 : m0[k]) - m0[k]) * kc;
    { let t = 0; for (const k in m0) t += m0[k as keyof Modo]; if (t > 1e-3) for (const k in m0) m0[k as keyof Modo] /= t; }
    // It comes and goes little by little, also when she jumps.
    this.sigue += (paseo * Math.min(1, v / .30) - this.sigue) * (1 - Math.exp(-dt * 10));
    this.atraso -= Math.sign(this.atraso) * Math.min(Math.abs(this.atraso) * (1 - Math.exp(-dt * 9)), .8 * dt); const van = this.fase - this.atraso;
    const cuerpo = this.sigue, hecho = m0.andar + m0.trotar, brio = 1.15 + .35 * (m0.subir + m0.bajar) - .15 * hecho, va = vaiven(m0, van, _vv).multiplyScalar(this.pierna * cuerpo);
    // Nobody goes forward at one speed: each foot that lands holds the body back, and each one that leaves sends it on.
    e.base.z += va.z * 1.2; e.base.x += va.x * .9;
    // The hip of the free leg drops a little; the shoulders answer the hips, and a moment later.
    resorte(this.cae, (cargaD - .5) * .076 * Math.min(1, v * 1.8) * 190, 190, 19, dt); resorte(this.hombros, -abre * (.17 + .05 * this.corre) * 120, 120, 14, dt);
    const yaw = abre * .14, caida = this.cae.x;
    const eu = (nombre: string, px: number, py: number, pz: number) => e.Q(nombre).setFromAxisAngle(Y, py).multiply(_q.setFromAxisAngle(X, px)).multiply(_q.setFromAxisAngle(Z, pz));
    const t = this.torso.x, respira = Math.sin(this.tiempo * 1.7) * .012;
    eu("cadera", -t * .45, yaw, caida);
    // The trunk of those people, on top of how much she leans of her own.
    const lleva = (h: "cadera" | "cintura" | "pecho", inclina: number) => { if (cuerpo > .001) e.Q(h).slerp(gesto(m0, h, "", van, 1.1 - .13 * hecho, .5 + .5 * hecho, _g1).premultiply(_g2.setFromAxisAngle(X, -t * inclina)), cuerpo); };
    lleva("cadera", .45);
    // The hips go where both legs reach: the one that carries raises its heel first, and the one that is about to land is waited for.
    {
      const P = this.piernas, hip = (p: Pie) => _a.copy(e.R(`muslo${p.lado}`)).sub(e.R("cadera")).applyQuaternion(e.Q("cadera")).add(e.R("cadera")).add(e.base).clone();
      // Walking, the body is as high as the leg that carries it is long at that moment. The weight goes from one leg to the other while both are down.
      if (!this.aire && this.andando > .02) {
        let suma = 0, peso = 0; for (const [p, l] of [[izq, li], [der, ld]] as const) if (!p.vuela) { const m = hip(p), w = .02 + suave(p.lleva / .20) * (1 - suave((p.lleva - .80) / .20)); peso += w; suma += w * (l.y + P.sosten(p, Math.hypot(l.x - m.x, l.z - m.z), v) - m.y); }
        this.estira += ((peso > 0 ? suma / peso : 0) - this.estira) * (1 - Math.exp(-dt * 20));
      }
      e.base.y += this.estira * this.andando * (1 - this.corre) * (this.aire ? 0 : 1);
      const quiso = e.base.y; let cabe = quiso, firme = quiso;
      if (!this.aire) for (const [p, l] of [[izq, li], [der, ld]] as const) {
        const m = hip(p), sobra = (w: Vector3) => m.y - P.techo(w, m, .9985 - .0125 * this.corre * this.andando);
        if (!p.vuela) { if (l.z > m.z) P.empinar(p, dt, (w) => sobra(this.alCuerpo(_b.copy(w))) + Math.min(0, this.hunde) * .5); l.copy(this.alCuerpo(_b.copy(p.tobillo))); firme = Math.min(firme, quiso - sobra(l)); }
        else { const baja = p.modo.bajar, falta = 1 - suave((p.u - .15) / entre(.85, .55, baja)); P.sobre(p, p.va, p.rumbo, p.llega, _b); this.alCuerpo(_b.addScaledVector(this.vel, -p.falta)); cabe = Math.min(cabe, quiso - sobra(_b) + entre(.22, .16, baja) * falta); }
      }
      const pide = Math.min(cabe, firme) - quiso; this.hunde = Math.min(firme - quiso, this.hunde + 1.2 * dt, pide + (this.hunde - pide) * Math.exp(-dt * (pide < this.hunde ? 24 : entre(22, 9, this.corre))));   // a leg lifts her, it does not throw her up
      if (!this.aire && this.andando > .02 && dt > 0) this.hunde = Math.min(this.hunde, Math.max(-.30 * this.pierna, this.caderaY + SUBE * dt - this.pos.y - quiso));
      e.base.y = quiso + this.hunde; this.caderaY = this.pos.y + e.base.y;
      for (const [p, l] of [[izq, li], [der, ld]] as const) { const m = hip(p); P.alcance(p, dt, l, m); p.cadera.copy(this.alMundo(m)); p.tobillo.copy(this.alMundo(_b.copy(l))); }
    }
    const cintura = () => lleva("cintura", .75), pecho = () => lleva("pecho", 1);
    eu("cintura", -t * .75, yaw * .35 + this.hombros.x * .4, caida * .3);
    eu("pecho", -t + respira - Math.max(0, -this.amortigua.x) * .9, this.hombros.x, -caida * .45);
    cintura(); pecho();
    // The head stays level and looks where the eyes want.
    this.cabeza.seguir(dt, this.mira);
    const gx = this.cabeza.x + ERGUIDA - this.cabecea, gy = this.cabeza.y;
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
      const giro = p.rumbo - this.rumbo, polo = _k.set(Math.sin(-giro) + p.s * .06, 0, -Math.cos(giro)).normalize();
      e.alcanzar(`muslo${p.lado}`, `pierna${p.lado}`, `pie${p.lado}`, l, polo, DELANTE);
      e.Q(`pie${p.lado}`).setFromAxisAngle(Y, giro - p.s * .07).multiply(_q.setFromAxisAngle(X, -p.cabeceo - p.pende));
      { const c = _a.copy(e.P(`pie${p.lado}`)).sub(e.P(`pierna${p.lado}`)); p.canilla = Math.atan2(c.z, -c.y); }
      e.colocar(e.i(`punta${p.lado}`));
      // On the ball of the foot the toes stay flat on the ground.
      e.Q(`punta${p.lado}`).copy(e.Q(`pie${p.lado}`)).multiply(_q.setFromAxisAngle(X, Math.max(0, p.cabeceo) * (p.vuela ? 1 - .65 * suave(p.u / .35) * (1 - suave((p.u - .70) / .25)) : 1)));
    }

    this.suelta += ((this.aire ? .55 : 0) - this.suelta) * (1 - Math.exp(-dt * 9));
    for (const lado of ["I", "D"] as const) {
      const s = lado === "D" ? 1 : -1, r = this.palmas[lado], quiereMano = this.manos[lado];
      e.Q(`hombro${lado}`).copy(e.Q("pecho"));
      e.colocar(e.i(`hombro${lado}`));
      e.colocar(e.i(`brazo${lado}`));
      // Free arm: a pendulum driven by the shoulders, against the legs; the elbow folds as it comes ahead.
      const o = -s * this.brazos.x * tope(.14 + v * .36, 0, .62) - t * .5, vuela = this.suelta, codo = .26 + Math.max(0, o + .25) * .75 * paseo + Math.min(.45, v * .14) + .35 * this.cuesta.sube + vuela * .5;
      const u = _k.set(s * (.36 + vuela * .7), -1, .02).normalize().applyAxisAngle(X, o * .95), f = _j.copy(u).setX(u.x * .35).normalize().applyAxisAngle(X, codo);
      u.applyQuaternion(e.Q("pecho"));
      f.applyQuaternion(e.Q("pecho"));
      moverBrazo(e, lado, r, u, f, _p.set(-1, 0, -s * .15).applyQuaternion(e.Q("pecho")), _a.set(-s * .35, .1, -1).applyQuaternion(e.Q("pecho")), quiereMano, cuerpo > .001 ? (h, q) => { gesto(m0, h, lado, van, brio, .8 + .2 * hecho, _g1).premultiply(_g2.setFromAxisAngle(Z, s * (h === "hombro" ? 0 : .20 - .12 * hecho))).premultiply(_g2.setFromAxisAngle(X, -t * .5)); q.slerp(_g1, cuerpo); } : null, (.35 + .65 * this.corre) * cuerpo);
    }
    e.todo();
    // What she carries: the hand follows the body with a soft wrist, so a cup rides smoother than the hips.
    resorte(this.carga[0], -ay * .55, 85, 10, dt);
    resorte(this.carga[1], -tope(adelante, -4, 4) * .8, 70, 10, dt);
    resorte(this.carga[2], -this.lateral.v * 2, 70, 10, dt);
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
/** Metres each second: the fastest a leg pushes the hips up without a jump. */
const SUBE = 1.3;
/** Metres each second, each second: how a leg that is left behind holds her back. */
const FRENO = 9;
/** A jump: how deep and how long she crouches, and the speed she leaves with. */
const CEDE = .045, HONDO = .105, BAJA_EN = .17, SALTO = 1.75;
const _g1 = new Quaternion(), _g2 = new Quaternion(), _vv = new Vector3();
const _w0 = new Vector3(), _w1 = new Vector3(), _b = new Vector3(), _v = new Vector3(), _h = new Vector3(), _k = new Vector3(), _j = new Vector3(), _p = new Vector3(), _a = new Vector3(), _q = new Quaternion();
