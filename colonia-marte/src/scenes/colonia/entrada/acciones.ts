/** What she does here with her hands: goes to the thing by herself, takes hold of it, works it and lets go. The machine (`Esclusa`) and the dust (`Polvo`) decide what comes of it. */
import { Matrix4, Quaternion, Vector3, type Group } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import { GIRO_VALVULA, haciaDonde, type Esclusa } from "./esclusa";
import { muro } from "./forma";
import { deFrente, enHoja } from "./lugar";
import { ARO_CASCO, enPared, ESCOTILLA, HOJA, LIMPIEZA, MAMPARO, PASO, PRESION, REJILLA, TABLERO, type Cual } from "./medidas";
import { ALCANCE, BANDEJA, type Polvo, type Zona } from "./polvo";


export type Cosa = Cual | "valvula" | "cepillo" | "aspiradora" | "casco" | "tunel";
export type SucesoAccion = "toma" | "deja" | "cepilla" | "aspira" | "quitaCasco" | "poneCasco" | "tunel";
export interface Util { objeto: Group; lugar: Vector3; giro: Quaternion; radio: number }
type Sitio = { x: number; z: number; rumbo: number };
const Y = new Vector3(0, 1, 0), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }, mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _q = new Quaternion(), _m = new Matrix4();
/** Middle of the pressed rim of a leaf, where a hand closes round it: metres from the hinge, out of its face, and half its thickness. */
/** Seconds after which she gives up getting somewhere, and a leaf goes on by itself. Both take less than nine. */
const TARDA = 12;
const FILO = { s: 1.63, n: .062, radio: .033 } as const;
/** A place round the rim, `g` degrees from straight beyond it, an arm away. */
const ronda = (abre: number, g: number, r = .27) => [abre, FILO.s + r * Math.cos(g * Math.PI / 180), FILO.n + r * Math.sin(g * Math.PI / 180)] as const;
/** Where she stands as each leaf moves: [open, metres from the hinge, metres out of its face]. Always where her arms get to what they hold: before the wheel, between it and the rim, and round the rim. */
const SALE = [[0, .89, .39], [.05, 1.02, .39], [.10, 1.24, .29], [.15, 1.36, .29], [.20, 1.43, .29], [.25, 1.58, .33]] as const;
const CAMINO: Record<Cual, readonly (readonly [number, number, number])[]> = {
  afuera: [...SALE, ronda(.31, 60), ronda(.38, 25), ronda(.46, -10), ronda(1, -62, .28)],
  adentro: [...SALE, ronda(.30, 50), ronda(.34, 0), ronda(.42, -45), ronda(.56, -70), ronda(.72, -85), ronda(1, -92)],
};
/** Where a hand can be: on the wheel at its own side, on the wheel at the side of the free edge, or round the rim. */
type Asa = 0 | 1 | 2;
interface Agarre { asa: Asa; de: Asa; u: number; meta: Vector3; radio: number }
/** The two handles of the temporary door of the tunnel (`tuberia.ts`), by hand; she stands before the middle of them. */
const TUNEL = { D: -.22, I: -.02, alto: .01, fuera: .082, radio: .013 } as const;
const enTunel = (l: "D" | "I"): Vector3 => muro(Math.PI, PASO.centro)(TUNEL[l], TUNEL.alto, TUNEL.fuera).p;
const ANTE_TUNEL: Sitio = (() => { const p = enTunel("D").add(enTunel("I")).multiplyScalar(.5); return { x: p.x, z: p.z + .29, rumbo: 0 }; })();
/** Pushing, she goes behind the wheel as far as it goes. */
const ANTE = .40;
const deCara = (a: number, dentro: number): Sitio => ({ ...enPared(a, dentro), rumbo: a + Math.PI });
const VALVULA: Sitio = { x: TABLERO.x - .10, z: MAMPARO.z + .56, rumbo: 0 }, BARRE: Sitio = { x: REJILLA.x, z: REJILLA.z, rumbo: Math.PI * .80 };
/** The brush: zones she reaches, from above so that what falls is brushed again; and where on her body, right hand, metres in her own frame. The pack is out of reach. */
const ZONAS: readonly { zona: Zona; en: readonly [number, number, number]; lado: "D" | "I"; largo: number; inclina: number; baja: number }[] = [
  { zona: "brazos", en: [-.165, .62, -.115], lado: "D", largo: .09, inclina: .02, baja: 0 },
  { zona: "torso", en: [-.02, .62, -.135], lado: "D", largo: .085, inclina: .02, baja: 0 },
  { zona: "piernas", en: [.075, .40, -.115], lado: "D", largo: .12, inclina: .42, baja: .05 },
  { zona: "botas", en: [.08, .16, -.17], lado: "D", largo: .06, inclina: .80, baja: .17 },
];

export class Acciones {
  uso: Cosa | null = null;
  /** 0 hands free, 1 holding. */
  llega = 0;
  conCasco = true;
  /** On her way out: she shuts the inner leaf after her, drawing it by its wheel as she goes back into the airlock. */
  saliendo = false;
  /** Whether there is somewhere to go behind the door of the tunnel. */
  tunel = false;
  /** Which part of her is being brushed. */
  zona: Zona | null = null;
  private fase = "";
  private t = 0;
  private suelta = false;
  private n = 0;
  private lleva: Util | null = null;
  private sostiene = 0;
  private readonly foco = new Vector3();
  constructor(private q: Caminante, readonly esclusa: Esclusa, readonly polvo: Polvo, readonly utiles: { cepillo: Util; boquilla: Util; casco: Util }, private ocurre: (s: SucesoAccion) => void) {}

  get ocupada(): boolean { return this.uso !== null; }
  /** Leaf she is swinging with her own hands: it does not push her. */
  get mueve(): Cual | null { return (this.uso === "afuera" || this.uso === "adentro") && (this.fase !== "va" || this.cerca < .30) ? this.uso : null; }
  /** She and the leaf need the whole room: 0 no, else which one. */
  get baila(): Cual | null { const c = this.mueve; return c && !this.atras(c) && this.fase !== "acaba" && this.fase !== "va" ? c : null; }
  /** While she has the helmet in her hands, or has left it on its ring. */
  get cascoFuera(): boolean { return !this.conCasco; }

  /** The nearest thing at hand that can be used now. */
  aMano(): Cosa | null {
    if (this.uso) return this.uso; const p = this.q.pos, e = this.esclusa, ve = (x: number, z: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; return d - .35 * (-Math.sin(this.q.rumbo) * dx - Math.cos(this.q.rumbo) * dz) / d; };
    let mejor: Cosa | null = null, nota = 1.25; const mira = (c: Cosa, s: { x: number; z: number }, extra = 0) => { const d = ve(s.x, s.z) + extra; if (d < nota) { nota = d; mejor = c; } }, esclusa = p.z > MAMPARO.z;
    if (esclusa) {
      const af = e.puertas.afuera, cerrada = af.abre === 0 && af.seguros === 1, llena = e.presion > .97 * PRESION.casa;
      if (af.abre > 0) { const f = enHoja("afuera", af.abre, FILO.s, 0, 0, _a); mira("afuera", { x: f.x, z: f.z }, -.35); } mira("afuera", this.junto("afuera"), cerrada ? .45 : 0); if (this.saliendo && e.puertas.adentro.abre > .9 && Math.abs(p.x) < .45) mira("adentro", { x: 0, z: MAMPARO.z }, -.3); if (e.puertas.adentro.abre === 0) mira("adentro", this.junto("adentro"), cerrada && llena ? -.2 : .5);
      if (e.puertas.afuera.abre === 0 && e.puertas.adentro.abre === 0) mira("valvula", VALVULA, cerrada && !llena && !e.silbando ? -.25 : .35);
      if (this.sucia) mira("cepillo", deCara(LIMPIEZA.cepillo.a, .60)); const m = this.polvo.resumen(); if (m.piso + m.bandeja > .5) mira("aspiradora", deCara(LIMPIEZA.aspiradora.a, .80));
    } else { mira("adentro", this.junto("adentro"), .1); if (this.seguro || !this.conCasco) mira("casco", deCara(ARO_CASCO.a, .73)); if (this.tunel) mira("tunel", ANTE_TUNEL, -.1); }
    return mejor;
  }
  private get sucia(): boolean { return ZONAS.some((z) => this.polvo.nivel(z.zona) > .03); }
  /** There is air to breathe where she is, and nothing that could let it out. */
  get seguro(): boolean { const e = this.esclusa; return e.puertas.afuera.abre === 0 && e.puertas.afuera.seguros === 1 && (this.q.pos.z < MAMPARO.z || e.presion > .97 * PRESION.casa); }
  /** From the airlock the inner leaf is pushed; everywhere else she stands on the side the leaf opens to. */
  private atras(c: Cual): boolean { return this.uso === c && this.fase !== "va" ? this.detras : c === "adentro" && (this.q.pos.z > MAMPARO.z || this.saliendo && this.esclusa.puertas.adentro.abre > .9); }
  private detras = false;
  private junto(c: Cual): Sitio {
    const a = this.esclusa.puertas[c].abre, s0 = Math.abs(ESCOTILLA[c].gozne);
    if (this.atras(c)) { enHoja(c, a, s0, -ANTE, 0, _a); return { x: _a.x, z: _a.z, rumbo: deFrente(c, a, true) }; }
    // Shut, she stands before the wheel; as it opens she goes out round the free edge, and always looks at what she holds.
    const k = suave(a / .28), K = CAMINO[c]; let i = 0; while (i < K.length - 2 && a > K[i + 1]![0]) i++; const p0 = K[i]!, p1 = K[i + 1]!, u = Math.min(1, Math.max(0, (a - p0[0]) / (p1[0] - p0[0]))); enHoja(c, a, mezcla(p0[1], p1[1], u), mezcla(p0[2], p1[2], u), 0, _a); const x = _a.x, z = _a.z; enHoja(c, a, mezcla(s0, FILO.s, k), 0, 0, _b); return { x, z, rumbo: Math.atan2(x - _b.x, z - _b.z) };
  }

  usar(): void {
    if (this.uso) { this.suelta = true; return; } const c = this.aMano(); if (!c || !this.q.apoyada) return;
    this.uso = c; this.sostiene = this.t = this.llega = this.n = this.espera = 0; this.asas = null; this.suelta = this.esta = false; this.fase = "va";
  }
  /** Whether what she is doing can be left halfway now: not a leaf on its way, nor the helmet in the air. */
  get puedeSoltar(): boolean { return !!this.uso && !this.suelta && !["mueve", "traba", "acaba", "pasa"].includes(this.fase) && !(this.uso === "tunel" && this.n > 0); }
  /** Walking away is letting go, if what she is doing can be left halfway. */
  dejar(dt: number, anda: boolean): void { this.sostiene = anda ? this.sostiene + dt : 0; if (this.uso && this.sostiene > .15) this.suelta = true; }

  private a(s: Sitio, dt: number, vel: number, pide: Vector3): { listo: boolean; encara: number | undefined } {
    const dx = s.x - this.q.pos.x, dz = s.z - this.q.pos.z, d = Math.hypot(dx, dz);
    // Asked to go sideways, a step can be left halfway with one foot in the air, and then the body does not move: she stops until both are down, and goes on facing her way.
    const q = this.q; if (d < .06 || Math.hypot(q.pos.x - this.ultima.x, q.pos.z - this.ultima.z) > .04) { this.ultima.copy(q.pos); this.parada = 0; } else this.parada += dt;
    q.pies.forEach((p, i) => { this.alzado[i] = p.vuela ? this.alzado[i]! + dt : 0; }); const colgado = d > .06 && Math.max(...this.alzado) > 1.3;
    // Or she marks time: steps that bring her no nearer.
    if (d < .06 || d < this.cerca - .04 || Math.hypot(s.x - this.iba.x, s.z - this.iba.z) > .04) { this.cerca = d; this.iba.set(s.x, 0, s.z); this.sinAvance = 0; } else this.sinAvance += dt;
    if ((this.parada > .55 || colgado || this.sinAvance > 1.2) && this.junta <= 0) { this.alzado.fill(0); this.parada = this.sinAvance = 0; this.cerca = d; this.junta = 1.6; } this.junta = Math.max(0, this.junta - dt);
    if (this.junta > 1.15) { pide.set(0, 0, 0); this.parada = 0; return { listo: false, encara: undefined }; }
    if (d > .03) pide.set(dx, 0, dz).multiplyScalar(Math.min(vel, d * (vel > .9 ? 9 : 3)) / d); else pide.set(0, 0, 0);
    // Being there has two edges, to come in and to go out: swaying on a single one she would never have arrived.
    this.esta = d < (this.esta ? .12 : .06);
    return { listo: this.esta && Math.abs(vuelta(s.rumbo, this.q.rumbo)) < .14, encara: d > .06 && this.junta > 0 ? undefined : d < .70 || vel > .6 ? s.rumbo : undefined };
  }
  private dir(v: Vector3): Vector3 { return v.applyAxisAngle(Y, -this.q.rumbo); }
  private toma(dt: number, si: boolean): void { this.llega = Math.min(1, Math.max(0, this.llega + dt / .30 * (si ? 1 : -1))); }
  private fin(): void { this.uso = null; this.asas = null; this.espera = 0; this.fase = ""; this.llega = 0; this.zona = null; }

  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q; q.manos.D = q.manos.I = null; let inclina = 0, baja = 0, encara: number | undefined; if (!this.uso) { q.inclina = q.baja = 0; return undefined; } this.t += dt;
    // Nothing keeps her for ever: what she cannot get to, she leaves.
    if (this.fase === "va" && this.t > TARDA) this.suelta = true;
    if (this.uso === "afuera" || this.uso === "adentro") {
      const c = this.uso, e = this.esclusa, h = e.puertas[c]; if (this.fase === "va") this.detras = this.atras(c); const s = this.junto(c), r = this.a(s, dt, this.fase === "mueve" ? .92 : .60, pide); encara = r.encara;
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (r.listo && this.llega >= 1) { this.fase = h.abre > 0 ? "mueve" : h.seguros > 0 ? "suelta" : "mueve"; this.n = h.abre > 0 ? -1 : 1; this.t = 0; if (this.fase === "mueve") this.mover(c); } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "suelta") { e.girar(c, -1, dt); inclina = .10; const topada = h.seguros > .5 && this.t > 1.1; if (h.seguros === 0) { this.fase = "mueve"; this.n = 1; this.t = 0; this.mover(c); } else if (topada || this.suelta) this.fase = "acaba"; }
      else if (this.fase === "traba") { e.girar(c, 1, dt); inclina = .06; if (h.seguros === 1 || this.t > 4) this.fase = "acaba"; }
      else if (this.fase === "mueve") { inclina = .10; e.ritmo = this.llevada(dt, Math.hypot(s.x - q.pos.x, s.z - q.pos.z)); if (this.n > 0 ? h.abre === 1 : h.abre === 0) { if (this.n < 0) { if (this.enRueda || this.t > 9) { this.fase = "traba"; this.t = 0; } } else this.fase = "acaba"; } }
      if (this.fase === "acaba") { e.ritmo = 1; this.toma(dt, false); if (this.llega <= 0) { this.fin(); } }
      if (this.uso) { this.cambiar(c, h.abre, dt); this.enVolante(c, h.abre, h.giro); }
    } else if (this.uso === "valvula") {
      const e = this.esclusa, r = this.a(VALVULA, dt, .60, pide); encara = r.encara;
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (this.llega >= 1) { const va = haciaDonde(e.presion, this.saliendo); this.n = e.silbando ? 0 : va > 0 || this.conCasco ? va : 0; e.girarValvula(this.n as -1 | 0 | 1); this.fase = "gira"; this.t = 0; } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "gira" && (this.t > (this.n ? 1.5 : .9) || this.suelta)) this.fase = "acaba"; else if (this.fase === "acaba") { this.toma(dt, false); if (this.llega <= 0) this.fin(); }
      if (this.uso) { const an = Math.PI * .30 - e.volante * GIRO_VALVULA * .55; this.palma("D", _a.set(TABLERO.x + .085 * Math.cos(an), TABLERO.valvula + .085 * Math.sin(an), MAMPARO.z + MAMPARO.grueso / 2 + .115), _b.set(-Math.sin(an), Math.cos(an), 0), _c.set(-.35, .1, -1), this.llega, .012); inclina = .10 * this.llega; }
    } else if (this.uso === "tunel") {
      const r = this.a(ANTE_TUNEL, dt, .75, pide); encara = r.encara; const suelta = this.suelta && this.n === 0; this.toma(dt, r.listo && !suelta || this.n > 0); if (suelta && this.llega <= 0) this.fin();
      if (this.uso) { if (this.llega >= 1 && this.n === 0 && (this.espera += dt) > .35) { this.n = 1; this.ocurre("tunel"); } for (const l of ["D", "I"] as const) this.palma(l, enTunel(l), _b.set(0, 1, 0), _c.set(0, .1, -1), this.llega, TUNEL.radio); inclina = .14 * this.llega; }
    } else if (this.uso === "casco") {
      const u = this.utiles.casco, en = deCara(ARO_CASCO.a, .73), lejos = Math.hypot(q.pos.x, q.pos.z);
      // From along the wall the corner of the bench is in between: she comes away from the wall first.
      const r = this.a(this.fase === "va" && lejos > 1.38 && Math.hypot(en.x - q.pos.x, en.z - q.pos.z) > .35 ? { x: q.pos.x * 1.15 / lejos, z: q.pos.z * 1.15 / lejos, rumbo: en.rumbo } : en, dt, .60, pide); if (Math.hypot(en.x - q.pos.x, en.z - q.pos.z) > .2) r.listo = false; encara = r.encara; const quita = this.n === 0 ? this.conCasco : this.n > 0; if (this.fase === "va") { if (r.listo) { this.n = this.conCasco ? 1 : -1; this.fase = "pasa"; this.t = 0; this.lleva = null; } else if (this.suelta) this.fin(); }
      if (this.fase === "pasa") { inclina = .26 * this.llega * suave((((this.n === 0 ? this.conCasco : this.n > 0) ? this.t : 3 - this.t) - 1.2) / .8);
        const DURA = 3.0, k = this.t / DURA, va = quita ? k : 1 - k, peso = suave(k / .16) * (1 - suave((k - .86) / .14)); this.llega = peso;
        const cabeza = q.alMundo(_a.set(0, 1.012, -.02)), alto = _d.copy(cabeza).setY(cabeza.y + .235), m = u.lugar, v = Math.min(1, Math.max(0, (va - .18) / .64));
        const p = u.objeto.position; if (v < .35) p.lerpVectors(cabeza, alto, suave(v / .35)); else { const w = suave((v - .35) / .65); p.lerpVectors(alto, m, w); p.y += .03 * Math.sin(w * Math.PI); }
        this.enAlto = suave(v / .12) * (1 - suave((v - .86) / .14)) * suave(peso);
        u.objeto.quaternion.copy(_q.setFromAxisAngle(Y, q.rumbo)).slerp(u.giro, suave((v - .4) / .6));
        const fuera = v > .02; if (fuera === this.conCasco) { this.conCasco = !fuera; if (quita === fuera) this.ocurre(quita ? "quitaCasco" : "poneCasco"); }
        const cen = _c.copy(p), lx = Math.cos(q.rumbo), lz = -Math.sin(q.rumbo); for (const l of ["D", "I"] as const) { const s = l === "D" ? 1 : -1; q.manos[l] = q.agarrar(l, q.alCuerpo(new Vector3(cen.x + lx * s * .195, cen.y - .115, cen.z + lz * s * .195)), new Vector3(-s * .15, .75, -.65).normalize(), new Vector3(-s * .3, .3, 1).normalize(), .12, peso); }
        q.mira.lerp(this.alOjo(p), .7 * peso).normalize(); if (k >= 1) this.fin();
      }
    } else {
      const cepillo = this.uso === "cepillo", u = cepillo ? this.utiles.cepillo : this.utiles.boquilla, casa = deCara(cepillo ? LIMPIEZA.cepillo.a : LIMPIEZA.aspiradora.a, cepillo ? .62 : .80);
      if (this.fase === "va" || this.fase === "vuelve") {
        const r = this.a(casa, dt, .75, pide); encara = r.encara; if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (this.llega >= 1) { this.lleva = u; this.fase = "trabaja"; this.t = this.n = 0; this.suelta = false; this.ocurre("toma"); } else if (this.suelta && this.llega <= 0) this.fin(); if (this.uso) this.alUtil(u, this.llega); }
        else { if (r.listo) this.t = Math.max(this.t, 100); if (this.t >= 100) { const k = suave((this.t - 100) / .45); this.alUtil(u, 1, k); if (k >= 1) { this.lleva = null; u.objeto.position.copy(u.lugar); u.objeto.quaternion.copy(u.giro); this.ocurre("deja"); this.fase = "libre"; } } else { this.colgando(u); if (this.t > 99) this.t = 50; } }
      } else if (this.fase === "libre") { this.toma(dt, false); this.alUtil(u, this.llega); if (this.llega <= 0) this.fin(); }
      else if (this.fase === "trabaja") {
        if (cepillo) {
          const r = this.a(BARRE, dt, .75, pide); encara = r.encara; if (!r.listo && this.n === 0) { this.colgando(u); this.t = 0; } else {
            const z = ZONAS[Math.floor(this.n)]!; const k = suave(this.t / .45), fase = this.t * 2 * Math.PI * 1.7, va = Math.sin(fase), otro = z.zona === "piernas" || z.zona === "botas" ? (Math.floor(this.t / 1.5) % 2 ? -1 : 1) : 1;
            _a.set(z.en[0] * (z.zona === "piernas" || z.zona === "botas" ? otro : 1), z.en[1] + va * z.largo, z.en[2] - .012 * Math.cos(fase)); inclina = z.inclina * k; baja = z.baja * k;
            // The bristles lie on her; the grip is a hand's breadth out from there, to her right.
            const sale = _b.set(.72, .42, -.55).normalize(), mano = _c.copy(_a).addScaledVector(sale, .115); q.manos.D = q.empunar("D", mano.clone(), new Vector3(-.5, -.7, -.7).cross(sale).cross(sale).negate().normalize(), sale.clone(), u.radio, 1);
            const cer = q.alMundo(_a.clone()); this.zona = z.zona; this.foco.copy(cer); q.mira.lerp(this.alOjo(this.foco), .85 * k).normalize();
            if (this.t > .45) { this.polvo.cepillar(z.zona, dt * Math.abs(Math.cos(fase)) * 1.7, cer, _d.set(-Math.sin(q.rumbo) * .5, -1, -Math.cos(q.rumbo) * .5)); if (Math.floor((this.t * 3.4)) !== Math.floor((this.t - dt) * 3.4)) this.ocurre("cepilla"); }
            if (this.polvo.nivel(z.zona) < .02 || this.t > 6) { this.n++; this.t = 0; if (this.n >= ZONAS.length) this.suelta = true; }
          }
        } else {
          // It goes to the nearest thing left to take, over the grate or on the floor within reach.
          const m = this.n % 1 ? this.foco : this.siguiente(this.foco); if (!m || this.t > 14) this.suelta = true; else {
            const s: Sitio = this.frente(m), r = this.a(s, dt, .6, pide); encara = r.encara; const cerca = Math.hypot(s.x - q.pos.x, s.z - q.pos.z) < .35, k = cerca ? 1 : 0; this.sube += (k - this.sube) * Math.min(1, dt * 4); inclina = .62 * this.sube; baja = .17 * this.sube;
            const barre = q.alCuerpo(_a.copy(this.apunta.lerp(_b.set(m.x, 0, m.z), Math.min(1, dt * 3.5)))), sale = new Vector3(.05, .86, .50).normalize(), mano = barre.clone().setY(.035).addScaledVector(sale, .30 + .22 * (1 - this.sube)); mano.x = Math.min(.34, Math.max(-.12, mano.x)); mano.z = Math.max(-.60, Math.min(-.22, mano.z));
            q.manos.D = q.empunar("D", mano, new Vector3(-.75, -.05, -.62).cross(sale).cross(sale).negate().normalize(), sale, u.radio, 1); q.mira.lerp(this.alOjo(_b.set(m.x, 0, m.z)), .8 * this.sube).normalize();
            const punta = _c.set(0, -.30, 0).applyQuaternion(u.objeto.quaternion).add(u.objeto.position); if (punta.y < ALCANCE) { this.polvo.aspirar({ x: punta.x, y: Math.max(BANDEJA.y + .05, punta.y - .10), z: punta.z }, dt); if (Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.ocurre("aspira"); }
          }
        }
        if (this.suelta) { this.fase = "vuelve"; this.t = 0; this.zona = null; }
      }
    }
    if (this.uso !== "aspiradora") this.sube = 0; const k = Math.min(1, dt * 7); q.inclina += (inclina - q.inclina) * k; q.baja += (baja - q.baja) * k; return encara;
  }
  /** After her pose: what she carries goes where the hand really is. */
  tras(): void {
    // The helmet is where her two palms are, and not where they were sent.
    if (this.uso === "casco" && this.enAlto > 0) { const p = this.utiles.casco.objeto.position; _a.copy(this.q.palma("D", _a)).add(this.q.palma("I", _b)).multiplyScalar(.5); this.q.alMundo(_a); _a.y += .125; p.lerp(_a, this.enAlto); }
    const u = this.lleva; if (!u || this.fase === "libre") return; this.enPuno(u, u.objeto.position, u.objeto.quaternion); if (this.fase === "vuelve" && this.t >= 100) { const k = suave((this.t - 100) / .45); u.objeto.position.lerp(u.lugar, k); u.objeto.quaternion.slerp(u.giro, k); } }

  private readonly ultima = new Vector3();
  private esta = false;
  private parada = 0;
  private sinAvance = 0;
  private cerca = 0;
  private readonly iba = new Vector3();
  /** How long each foot has been in the air. */
  private readonly alzado = [0, 0];
  private junta = 0;
  private sube = 0;
  private enAlto = 0;
  private readonly apunta = new Vector3();
  private alOjo(p: Vector3): Vector3 { return this.q.alCuerpo(_d.copy(p)).sub(this.q.e.P("cabeza")).normalize(); }
  /** The tool in the closed hand, as the hand is. */
  private enPuno(u: Util, p: Vector3, g: Quaternion): void {
    const q = this.q, r = q.palmas.D, m = _q.setFromAxisAngle(Y, q.rumbo).multiply(q.e.Q("manoD")), y = _a.copy(r.pulgar).applyQuaternion(m).normalize(), z = _b.copy(r.dedos).applyQuaternion(m); z.addScaledVector(y, -z.dot(y)).normalize();
    q.alMundo(q.empunado("D", u.radio, p)); const x = _c.crossVectors(y, z); g.setFromRotationMatrix(_m.makeBasis(x, y, z));
  }
  private alUtil(u: Util, peso: number, k = 1): void { const eje = _b.copy(Y).applyQuaternion(u.giro); void k; this.palma("D", _a.copy(u.lugar), eje, _c.set(Math.sin(this.q.rumbo + .5) * -1, 0, Math.cos(this.q.rumbo + .5) * -1), peso, u.radio); }
  /** Carried at her side while she walks. */
  private colgando(u: Util): void { const q = this.q, sale = new Vector3(.12, .93, -.34).normalize(); q.manos.D = q.empunar("D", new Vector3(.24, .60, -.16), new Vector3(.5, -.6, -.6).cross(sale).cross(sale).negate().normalize(), sale, u.radio, 1); }
  /** A hand round a bar, said in the frame of the room. `pulgar` may be turned round to the side a wrist can do. */
  private palma(lado: "D" | "I", eje: Vector3, barra: Vector3, dedos: Vector3, peso: number, radio: number): void {
    const q = this.q, d = this.dir(dedos.clone()).normalize(), b = this.dir(barra.clone()).normalize(); if (b.y < -.05 || (Math.abs(b.y) <= .05 && b.x * (lado === "D" ? -1 : 1) < 0)) b.negate(); d.addScaledVector(b, -d.dot(b)).normalize(); q.manos[lado] = q.empunar(lado, q.alCuerpo(eje.clone()), d, b, radio, peso);
  }
  private asas: Record<"D" | "I", Agarre> | null = null;
  private espera = 0;
  /** Both hands on the wheel, each at its own side. */
  private get enRueda(): boolean { const m = this.asas; return !m || (["D", "I"] as const).every((l) => m[l].asa === 0 && m[l].u >= 1); }
  /** The hand on the side of the free edge, seen from where she stands. */
  private delFilo(c: Cual): "D" | "I" { return Math.sign(Math.cos(deFrente(c, 0, false))) * -Math.sign(ESCOTILLA[c].gozne) > 0 ? "D" : "I"; }
  /** How far each hand is from what it holds, in metres, as she was last seen. */
  private falta(l: "D" | "I"): number { const m = this.asas![l]; return this.q.alMundo(this.q.empunado(l, m.radio, _a)).distanceTo(m.meta); }
  /** The leaf goes only as her hands take it: 0 when none has hold of it. */
  private llevada(dt: number, lejos: number): number {
    const m = this.asas; if (!m) return 0; let d = 1; for (const l of ["D", "I"] as const) if (m[l].u >= 1) d = Math.min(d, this.falta(l));
    const r = Math.min(1, Math.max(0, 1.5 - d / .025)) * Math.min(1, Math.max(.15, 1.3 - lejos / .25)); this.espera = r > .1 ? 0 : this.espera + dt;
    // A hand a little off its place would hold the leaf still, or all but still. And after a while it goes to its end whatever happens: with it halfway she could not leave.
    return Math.max(r, this.espera > 2 ? .10 : 0, Math.min(1, (this.t - TARDA) / 3));
  }
  /** Hand over hand: one lets go only while the other has hold. */
  private cambiar(c: Cual, a: number, dt: number): void {
    const filo = this.delFilo(c), otra = filo === "D" ? "I" : "D", cierra = this.n < 0, nueva = (asa: Asa): Agarre => ({ asa, de: asa, u: 1, meta: new Vector3(), radio: .014 });
    const m = this.asas ??= { D: nueva(a > .2 && !this.detras ? 2 : 0), I: nueva(a > .2 && !this.detras ? 2 : 0) }; for (const l of ["D", "I"] as const) m[l].u = Math.min(1, m[l].u + dt / .36);
    const va = (l: "D" | "I", asa: Asa) => { const x = m[l], y = m[l === "D" ? "I" : "D"]; if (x.asa === asa || x.u < 1 || y.u < 1 || this.falta(l === "D" ? "I" : "D") > .025) return; x.de = x.asa; x.asa = asa; x.u = 0; };
    if (this.fase === "va" || this.detras) return;
    if (cierra) { if (a < .12 && m[otra].asa === 1) va(filo, 0); if (a < .02 && m[filo].asa === 0) va(otra, 0); else if (a < .17 && a >= .02 && m[otra].asa === 2) va(otra, 1); }
    else { if (a > .17 && m[filo].asa === 2) va(otra, 2); else if (a > .05 && m[otra].asa === 0) va(otra, 1); if (a > .13 && m[otra].asa === 1) va(filo, 2); }
  }
  /** Both hands on the wheel, taking turns to let go and take it again; when the leaf swings away they go over to its rim, one after the other. */
  private enVolante(c: Cual, abre: number, giro: number): void {
    const atras = this.atras(c), s0 = Math.abs(ESCOTILLA[c].gozne), signoX = -Math.sign(ESCOTILLA[c].gozne), gira = this.fase === "suelta" || this.fase === "traba", vista = Math.sign(Math.cos(deFrente(c, 0, atras))) * signoX, PASO_MANO = .9;
    const mira = new Vector3(-Math.sin(this.q.rumbo), .05, -Math.cos(this.q.rumbo));
    // From beyond the rim she takes the leaf between her palms, one on each face, with the fingers along it.
    const adentro = enHoja(c, abre, 0, 0, 0, new Vector3()).sub(enHoja(c, abre, 1, 0, 0, _b)), alCanto = mira.clone().lerp(adentro, .9 * Math.max(0, mira.dot(adentro)) * suave((abre - .24) / .12)).normalize();
    for (const l of ["D", "I"] as const) {
      // Seen from where she stands, right is +1.
      const lado = (l === "D" ? 1 : -1) * vista, u = ((giro / PASO_MANO + (l === "D" ? 0 : .5)) % 1 + 1) % 1, vuelve = gira ? suave((u - .74) / .26) : 0, lleva = (gira ? u * (1 - vuelve) - .37 : 0) * PASO_MANO;
      const asa = (i: Asa): { eje: Vector3; barra: Vector3; radio: number } => {
        // The rim stands out on the face of the rods, with a hollow behind it: that hand closes tighter, to hook its fingers there.
        const varillas = (l === "D") === (c === "afuera") ? suave((abre - .24) / .12) : 0;
        if (i === 2) return { eje: enHoja(c, abre, FILO.s, FILO.n + .013 * varillas, l === "D" ? .82 : .67, new Vector3()), barra: new Vector3(0, 1, 0), radio: varillas > .5 ? .018 : FILO.radio };
        const an = i === 1 ? .80 : (lado > 0 ? .25 : Math.PI - .25) + lleva * signoX, ds = HOJA.volante * Math.cos(an);
        const eje = enHoja(c, abre, s0 + ds, atras ? -.135 : .135, PASO.centro + HOJA.volante * Math.sin(an), new Vector3()), barra = enHoja(c, abre, -Math.sin(an), 0, 0, _a).sub(enHoja(c, abre, 0, 0, 0, _b)).setY(Math.cos(an)).normalize().clone();
        return { eje: eje.addScaledVector(mira, -.035 * Math.sin(Math.PI * vuelve)), barra, radio: .014 };
      };
      const m = this.asas?.[l], k = m ? suave(m.u) : 1, dedos = mira.clone().lerp(alCanto, (m?.asa === 2 ? k : 0) + (m?.de === 2 ? 1 - k : 0) * (m?.asa === 2 ? 0 : 1)).normalize(), y = asa(m?.asa ?? 0), x = m && m.u < 1 ? asa(m.de) : y;
      // Going over it draws back a little, so as not to scrape the face.
      if (m && m.u < 1) { if (x.barra.dot(y.barra) < 0) x.barra.negate(); y.eje.lerpVectors(x.eje, y.eje.clone(), k).addScaledVector(mira, -.07 * Math.sin(Math.PI * k)); y.barra.lerpVectors(x.barra, y.barra.clone(), k).normalize(); if (k < .5) y.radio = x.radio; }
      if (m) { m.meta.copy(y.eje); m.radio = y.radio; } this.palma(l, y.eje, y.barra, dedos, this.llega, y.radio);
    }
    this.q.mira.lerp(this.alOjo(enHoja(c, abre, s0, .10, PASO.centro + .1, this.foco)), .6 * this.llega).normalize();
  }
  private mover(c: Cual): void { if (this.n > 0) this.esclusa.empujar(c); else this.esclusa.cerrar(c); }
  private frente(m: Vector3): Sitio {
    // From the side she already is, an arm away.
    const q = this.q, dx = q.pos.x - m.x, dz = q.pos.z - m.z, d = Math.hypot(dx, dz) || 1, x = m.x + dx / d * .50, z = Math.max(MAMPARO.z + .32, m.z + dz / d * .50), l = Math.hypot(x, z), f = l > 1.70 ? 1.70 / l : 1; return { x: x * f, z: z * f, rumbo: Math.atan2(q.pos.x - m.x, q.pos.z - m.z) };
  }
  /** Where most dust is left, near her hand first. */
  private siguiente(salida: Vector3): Vector3 | null {
    const p = this.polvo, q = this.q.pos; let nota = 0, hay = false; for (let i = 0; i < p.tamanos.length; i++) { const r = p.tamanos[i]!; if (!r || p.posiciones[i * 3 + 1]! > .02) continue; const x = p.posiciones[i * 3]!, z = p.posiciones[i * 3 + 2]!, v = r * 40 / (.3 + Math.hypot(x - this.apunta.x, z - this.apunta.z) + .3 * Math.hypot(x - q.x, z - q.z)); if (v > nota) { nota = v; hay = true; salida.set(x, 0, z); } }
    for (let k = 0; k < p.alturas.length; k++) { const h = p.alturas[k]!; if (h < .04) continue; const x = REJILLA.x - REJILLA.medioX + (k % BANDEJA.nx + .5) * 2 * REJILLA.medioX / BANDEJA.nx, z = REJILLA.z - REJILLA.medioZ + (Math.floor(k / BANDEJA.nx) + .5) * 2 * REJILLA.medioZ / BANDEJA.nz, v = h / (.3 + Math.hypot(x - this.apunta.x, z - this.apunta.z)); if (v > nota) { nota = v; hay = true; salida.set(x, 0, z); } }
    return hay ? salida : null;
  }
}


