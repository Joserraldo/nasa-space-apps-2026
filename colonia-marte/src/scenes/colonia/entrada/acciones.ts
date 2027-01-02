/** What she does here with her hands: goes to the thing by herself, takes hold of it, works it and lets go. The machine (`Esclusa`) and the dust (`Polvo`) decide what comes of it. */
import { Matrix4, Quaternion, Vector3, type Group } from "three";
import { CUERPO } from "../../jezero/recorrido";
import type { Caminante } from "../../personas/andar";
import { COMODA, enRueda } from "../../personas/rueda";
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
/** Seconds to take the helmet off, or to put it on. */
const DURA_CASCO = 3.6;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }, mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _q = new Quaternion(), _m = new Matrix4();
/** Seconds after which she gives up getting somewhere, and a leaf goes on by itself. Both take less than nine. */
const TARDA = 12;
/** Metres from a leaf to the rim of its wheel, on the side it opens to and behind it, as `escotilla.ts` draws them; and the pressed edge of the leaf, where a hand closes round it: from the hinge, out of its face, half its thickness, and its height. */
const RUEDA = .205, DETRAS = .115, FILO = { s: 1.63, n: .062, radio: .033, y: .70 } as const;
/**
 * A leaf is 1.6 m across and heavy, and nobody runs round a room holding on to one. She starts it with her hands, lets go, steps out of its way and it swings alone; and she shuts it the same way,
 * by its edge, to press it home and turn its wheel at the end. `libre`: where neither leaf nor wall reaches her. `tira` and `junta`: how open it is when she lets go of the wheel, and when it waits for her to press it home.
 */
const LIBRE: Record<Cual, { x: number; z: number }> = { afuera: { x: .80, z: .80 }, adentro: { x: -.95, z: -1.20 } }, TIRA = .13, SUELTA = .90, JUNTA = .11;
/** Where she stands to take the edge of the open leaf, before the face she comes to: metres from the hinge and from the leaf. */
const BORDE = { s: 1.52, n: -.25 } as const;
/** The outer leaf she shuts from behind it, as a round vault door is shut: both palms on it, her weight on them, and walking after it. Metres from the hinge, and from the face to her. */
/** From the hinge to where her whole body is past the free edge of the outer leaf. Turning any sooner, she walks against that edge and stays there. */
const PUNTA = Math.abs(ESCOTILLA.afuera.gozne) + HOJA.radio + CUERPO + .04;
const EMPUJA = { s: 1.32, n: .315, ancho: .125, alto: .80, cara: .054 } as const;
interface Agarre { meta: Vector3; /** Under 0, an open palm. */ radio: number }
/** The two handles of the temporary door of the tunnel (`tuberia.ts`), by hand; she stands before the middle of them. */
const TUNEL = { D: -.22, I: -.02, alto: .01, fuera: .082, radio: .013 } as const;
const enTunel = (l: "D" | "I"): Vector3 => muro(Math.PI, PASO.centro)(TUNEL[l], TUNEL.alto, TUNEL.fuera).p;
const ANTE_TUNEL: Sitio = (() => { const p = enTunel("D").add(enTunel("I")).multiplyScalar(.5); return { x: p.x, z: p.z + COMODA, rumbo: 0 }; })();
/** Pushing, she goes behind the wheel as far as it goes. */
const ANTE = DETRAS + COMODA + .025;
const deCara = (a: number, dentro: number): Sitio => ({ ...enPared(a, dentro), rumbo: a + Math.PI });
/** The wheel of the valve is small and high: before the middle of it, near enough to turn it by its lower right side with the elbow bent. */
const VALVULA: Sitio = { x: TABLERO.x, z: MAMPARO.z + MAMPARO.grueso / 2 + .115 + .24, rumbo: 0 }, BARRE: Sitio = { x: REJILLA.x, z: REJILLA.z, rumbo: Math.PI * .80 };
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
  /** She is behind the open outer leaf, where the usual corner does not see her. */
  get tapada(): boolean { return this.uso === "afuera" && this.porBorde === true && this.esclusa.puertas.afuera.abre > .55; }
  get baila(): Cual | null { if (this.uso === "afuera" && this.porBorde) return "afuera"; const c = this.mueve; return c && !this.atras(c) && this.fase !== "acaba" && this.fase !== "va" ? c : null; }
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
    if (this.uso === c && this.porBorde !== null ? this.porBorde : a > .2) { if (c === "afuera") {
        // Round its free edge, without stopping at the corners.
        const { s, n } = this.enLaHoja(c, a); if (this.fase === "va" && a > .9 && s > .3 && (n < .20 || n < .40 && s > 1.70)) { if (n < -.12 && s < PUNTA) { enHoja(c, a, 2.10, -.10, 0, _a); return { x: _a.x, z: _a.z, rumbo: .7 }; } enHoja(c, a, 1.96, .56, 0, _a); return { x: _a.x, z: _a.z, rumbo: Math.PI * .72 }; }
        enHoja(c, a, EMPUJA.s, EMPUJA.n, 0, _a); return { x: _a.x, z: _a.z, rumbo: deFrente(c, a, false) };
      } enHoja(c, a, BORDE.s, BORDE.n, 0, _a); return { x: _a.x, z: _a.z, rumbo: deFrente(c, a, true) }; }
    /* Coming along the leaf she keeps clear of the wheel until she is before it. */ const falta = this.uso === c && this.fase === "sigue" ? Math.min(1, Math.max(0, Math.abs(this.enLaHoja(c, a).s - s0) - .05) / .15) : 0; enHoja(c, a, s0, RUEDA + COMODA + .16 * falta, 0, _a); return { x: _a.x, z: _a.z, rumbo: deFrente(c, a, false) };
  }

  usar(): void {
    if (this.uso) { this.suelta = true; return; } const c = this.aMano(); if (!c || !this.q.apoyada) return;
    this.uso = c; this.sostiene = this.t = this.llega = this.n = this.espera = 0; this.asas = {}; this.porBorde = null; this.suelta = this.esta = false; this.fase = "va";
  }
  /** Whether what she is doing can be left halfway now: not a leaf on its way, nor the helmet in the air. */
  get puedeSoltar(): boolean { return !!this.uso && !this.suelta && !["mueve", "jala", "aparta", "tira", "sigue", "cierra", "traba", "acaba", "pasa"].includes(this.fase) && !(this.uso === "tunel" && this.n > 0); }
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
    return { listo: this.esta && Math.abs(vuelta(s.rumbo, this.q.rumbo)) < .14, encara: d > .06 && this.junta > 0 ? undefined : d < (this.fase === "va" ? .40 : .30) || vel > .9 ? s.rumbo : undefined };
  }
  private dir(v: Vector3): Vector3 { return v.applyAxisAngle(Y, -this.q.rumbo); }
  private toma(dt: number, si: boolean): void { this.llega = Math.min(1, Math.max(0, this.llega + dt / .30 * (si ? 1 : -1))); }
  private fin(): void { this.uso = null; this.q.cabecea = 0; this.asas = {}; this.porBorde = null; this.esclusa.ritmo = 1; this.espera = 0; this.fase = ""; this.llega = 0; this.zona = null; }

  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q; q.manos.D = q.manos.I = null; let inclina = 0, baja = 0, encara: number | undefined; if (!this.uso) { q.inclina = q.baja = 0; return undefined; } this.t += dt;
    // Nothing keeps her for ever: what she cannot get to, she leaves.
    if (this.fase === "va" && this.t > TARDA) this.suelta = true;
    if (this.uso === "afuera" || this.uso === "adentro") {
      const c = this.uso, e = this.esclusa, h = e.puertas[c]; if (this.fase === "va") { this.detras = this.atras(c); this.porBorde = !this.detras && h.abre > .2; }
      // While the leaf swings alone she waits out of its way; and as soon as it has gone by, she goes to its wheel.
      const { s: s0, n } = this.enLaHoja(c, h.abre), pasa = this.fase === "sigue" && (n < .33 || s0 > 1.78 && h.abre > .45), rueda = this.junto(c), s: Sitio = /* Having pulled, she steps to the open side and the leaf goes by before her. Backing off before it, she ended shut in between it and the wall. */ this.fase === "aparta" || pasa ? { ...LIBRE[c], rumbo: Math.atan2(LIBRE[c].x - ESCOTILLA[c].gozne * .4, LIBRE[c].z - ESCOTILLA[c].z) } : rueda, r = this.a(s, dt, ["mueve", "jala", "tira", "cierra", "aparta"].includes(this.fase) ? .92 : this.fase === "va" && this.porBorde ? .88 : .60, pide), lejos = Math.hypot(s.x - q.pos.x, s.z - q.pos.z); encara = r.encara;
      // On her way round the leaf she is nowhere yet.
      if (this.fase === "va" && this.porBorde && c === "afuera") { const v = enHoja(c, h.abre, EMPUJA.s, EMPUJA.n, 0, _d); if (Math.hypot(v.x - q.pos.x, v.z - q.pos.z) > .16) r.listo = false; }
      const pasaA = (f: string) => { this.fase = f; this.t = this.espera = 0; };
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (r.listo && this.llega >= 1) { this.n = h.abre > 0 ? -1 : 1; if (this.porBorde) { pasaA("tira"); this.mover(c); } else if (h.abre > 0 || h.seguros === 0) { pasaA(this.detras ? "mueve" : this.n > 0 ? "jala" : "cierra"); this.mover(c); } else pasaA("suelta"); } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "suelta") { e.girar(c, -1, dt); inclina = .10; const topada = h.seguros > .5 && this.t > 1.1; if (h.seguros === 0) { this.n = 1; pasaA(this.detras ? "mueve" : "jala"); this.mover(c); } else if (topada || this.suelta) this.fase = "acaba"; }
      else if (this.fase === "traba") { e.girar(c, 1, dt); inclina = .08; if (h.seguros === 1 || this.t > 4) this.fase = "acaba"; }
      else if (this.fase === "mueve") { inclina = this.n > 0 ? .06 : -.05; /* Pulling, she leans away from it: bent over it, her face went into the wheel. */ e.ritmo = this.llevada(dt, lejos); if (this.n > 0 ? h.abre === 1 : h.abre === 0) { if (this.n < 0) pasaA("traba"); else this.fase = "acaba"; } }
      else if (this.fase === "jala") { inclina = -.09; e.ritmo = .55 * this.llevada(dt, lejos); if (h.abre >= TIRA) pasaA("aparta"); }
      else if (this.fase === "aparta") { this.toma(dt, false); e.ritmo = this.paso(c, h.abre, 1); if (h.abre === 1 && this.llega <= 0 && (lejos < .25 || this.t > 5)) this.fin(); }
      else if (this.fase === "tira" && c === "afuera") { inclina = .17; e.ritmo = this.llevada(dt, lejos); if (h.abre === 0) pasaA("sigue"); }
      else if (this.fase === "tira") { inclina = -.04; e.ritmo = .55 * this.llevada(dt, lejos); if (h.abre <= SUELTA) pasaA("sigue"); }
      else if (this.fase === "sigue") {
        const cerca = !this.porBorde && !pasa && r.listo && h.abre < JUNTA + .02; this.toma(dt, cerca); if (this.porBorde && this.llega <= 0) this.porBorde = false;
        e.ritmo = Math.min(this.paso(c, h.abre, -1), Math.max(0, (h.abre - JUNTA) / .12)); if (cerca && this.llega >= 1 || this.t > 2 * TARDA) pasaA("cierra");
      } else if (this.fase === "cierra") { inclina = .14; e.ritmo = Math.max(.5 * this.llevada(dt, lejos), this.t > 3 ? .3 : 0); if (h.abre === 0) pasaA("traba"); }
      if (this.fase === "acaba") { e.ritmo = 1; this.toma(dt, false); if (this.llega <= 0) { this.fin(); } }
      if (this.uso) { if (this.porBorde) this.enFilo(c, h.abre); else this.enVolante(c, h.abre, h.giro); }
    } else if (this.uso === "valvula") {
      const e = this.esclusa, r = this.a(VALVULA, dt, .60, pide); encara = r.encara;
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (this.llega >= 1) { const va = haciaDonde(e.presion, this.saliendo); this.n = e.silbando ? 0 : va > 0 || this.conCasco ? va : 0; e.girarValvula(this.n as -1 | 0 | 1); this.fase = "gira"; this.t = 0; } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "gira" && (this.t > (this.n ? 1.5 : .9) || this.suelta)) this.fase = "acaba"; else if (this.fase === "acaba") { this.toma(dt, false); if (this.llega <= 0) this.fin(); }
      if (this.uso) { const an = -.40 - e.volante * GIRO_VALVULA * .32; this.palma("D", _a.set(TABLERO.x + .085 * Math.cos(an), TABLERO.valvula + .085 * Math.sin(an), MAMPARO.z + MAMPARO.grueso / 2 + .115), _b.set(-Math.sin(an), Math.cos(an), 0), _c.set(-.35, .1, -1), this.llega, .012); inclina = .10 * this.llega; }
    } else if (this.uso === "tunel") {
      const r = this.a(ANTE_TUNEL, dt, .75, pide); encara = r.encara; const suelta = this.suelta && this.n === 0; this.toma(dt, r.listo && !suelta || this.n > 0); if (suelta && this.llega <= 0) this.fin();
      if (this.uso) { if (this.llega >= 1 && this.n === 0 && (this.espera += dt) > .35) { this.n = 1; this.ocurre("tunel"); } for (const l of ["D", "I"] as const) this.palma(l, enTunel(l), _b.set(0, 1, 0), _c.set(0, .1, -1), this.llega, TUNEL.radio); inclina = .14 * this.llega; }
    } else if (this.uso === "casco") {
      const u = this.utiles.casco, en = deCara(ARO_CASCO.a, .73), lejos = Math.hypot(q.pos.x, q.pos.z);
      // From along the wall the corner of the bench is in between: she comes away from the wall first.
      const r = this.a(this.fase === "va" && lejos > 1.38 && Math.hypot(en.x - q.pos.x, en.z - q.pos.z) > .35 ? { x: q.pos.x * 1.15 / lejos, z: q.pos.z * 1.15 / lejos, rumbo: en.rumbo } : en, dt, .60, pide); if (Math.hypot(en.x - q.pos.x, en.z - q.pos.z) > .2) r.listo = false; encara = r.encara; const quita = this.n === 0 ? this.conCasco : this.n > 0; if (this.fase === "va") { if (r.listo) { this.n = this.conCasco ? 1 : -1; this.fase = "pasa"; this.t = 0; this.lleva = null; } else if (this.suelta) this.fin(); }
      // As a man does alone with an Apollo suit, seen picture by picture: both hands undo the latch, lie open on the sides and lift, and it comes off
      // tipped back while he bows his head. Only then is it brought down in front. His latch is under the chin; hers are the two golden ones at the sides of the ring. To put it on, the same way back.
      if (this.fase === "pasa") {
        const T = quita ? this.t : DURA_CASCO - this.t, en1 = (a: number, d: number) => suave((T - a) / d), traba = en1(.05, .45), sube = en1(.98, .34), alza2 = en1(1.30, .70), alza = en1(1.40, .85), lejos1 = (T - 2.30) / .95, fin = en1(3.22, .36), bow = en1(1.10, .55) * (1 - en1(2.45, .50)), peso = traba * (1 - fin); this.llega = peso;
        inclina = .22 * bow + .20 * en1(2.80, .40) * (1 - fin); q.cabecea = .60 * bow;
        const e = q.e, puesto = _a.set(0, 1.012, .0215).sub(e.R("pecho")).applyQuaternion(e.Q("pecho")).add(e.P("pecho")).clone(), giro = new Quaternion().setFromAxisAngle(Y, q.rumbo), /* Up it goes tipped back; and over in front it rolls the other way, its mouth towards her, so that the rim behind goes over the curls and not through them. */ atras = .42 * en1(1.40, .55) - 1.30 * en1(2.22, .50), p = u.objeto.position;
        u.objeto.quaternion.copy(giro).multiply(_q.setFromAxisAngle(X, atras)).slerp(u.giro, suave((lejos1 - .62) / .38));
        const alto = puesto.clone(); alto.y += .235 * alza; alto.z += .02 * alza; q.alMundo(alto); p.lerpVectors(alto, u.lugar, suave(lejos1 / .62)); p.y = mezcla(alto.y, u.lugar.y, suave((lejos1 - .42) / .58));
        const fuera = T > 1.44; if (fuera === this.conCasco) { this.conCasco = !fuera; if (quita === fuera) this.ocurre(quita ? "quitaCasco" : "poneCasco"); }
        const cen = q.alCuerpo(p.clone()), suyo = giro.clone().invert().multiply(u.objeto.quaternion), palmas = new Vector3();
        for (const l of ["D", "I"] as const) {
          const s = l === "D" ? 1 : -1, abre = en1(.62, .26), broche = new Vector3(s * (.166 + .004 * abre), -.112 - .008 * abre, -.030).add(cen), vidrio = new Vector3(s * .157, -.082, .004).applyQuaternion(suyo).add(cen);
          const meta = broche.lerp(vidrio, sube); meta.x += s * .018 * Math.sin(Math.PI * sube); palmas.add(vidrio);
          const dedos = new Vector3(-s * .14, .34, .93).lerp(new Vector3(-s * .22, .93, -.28).applyQuaternion(suyo), alza2).normalize(), pulgar = new Vector3(0, -.93, .34).lerp(new Vector3(0, .08, 1), alza2).normalize();
          q.manos[l] = q.agarrar(l, meta, dedos, pulgar, mezcla(.34 + .22 * abre, .13, sube), peso); q.manos[l]!.polo = new Vector3(s, -.55, -.12 - .45 * (1 - alza2));
        }
        this.deManos.copy(cen).addScaledVector(palmas, -.5); this.enAlto = alza * (1 - en1(3.00, .22)); q.mira.lerp(this.alOjo(p), .7 * peso * (1 - bow)).normalize(); if (this.t >= DURA_CASCO) { q.cabecea = 0; this.fin(); }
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
    if (this.uso === "casco" && this.enAlto > 0) { const p = this.utiles.casco.objeto.position; _a.copy(this.q.palma("D", _a)).add(this.q.palma("I", _b)).multiplyScalar(.5); this.q.alMundo(_a); p.lerp(_a.add(_b.copy(this.deManos).applyAxisAngle(Y, this.q.rumbo)), this.enAlto); }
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
  /** From the middle of her two palms to the middle of the helmet they hold, in her frame. */
  private readonly deManos = new Vector3();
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
  /** What each hand has hold of, in the room. */
  private asas: Partial<Record<"D" | "I", Agarre>> = {};
  /** Whether it is the edge of the leaf that she goes to, and not its wheel. */
  private porBorde: boolean | null = null;
  private espera = 0;
  /** How far each hand is from what it holds, in metres, as she was last seen. */
  private falta(l: "D" | "I"): number { const m = this.asas[l]; return m ? this.q.alMundo(m.radio < 0 ? this.q.palma(l, _a) : this.q.empunado(l, m.radio, _a)).distanceTo(m.meta) : 0; }
  /** The leaf goes only as her hands take it: 0 when none has hold of it. */
  private llevada(dt: number, lejos: number): number {
    const d = Math.max(this.falta("D"), this.falta("I")), r = Math.min(1, Math.max(0, 1.5 - d / .025)) * Math.min(1, Math.max(.15, 1.3 - lejos / .25)); this.espera = r > .1 ? 0 : this.espera + dt;
    // A hand a little off its place would hold the leaf still, or all but still. And after a while it goes to its end whatever happens: with it halfway she could not leave.
    return Math.max(r, this.espera > 2 ? .10 : 0, Math.min(1, (this.t - TARDA) / 3));
  }
  /** Where she is, seen from the leaf: metres along it from the hinge, and out of the face with the big wheel. */
  private enLaHoja(c: Cual, abre: number): { s: number; n: number } {
    const o = enHoja(c, abre, 0, 0, 0, _a), u = enHoja(c, abre, 1, 0, 0, _b).sub(o), v = enHoja(c, abre, 0, 1, 0, _c).sub(o), x = this.q.pos.x - o.x, z = this.q.pos.z - o.z; return { s: x * u.x + z * u.z, n: x * v.x + z * v.z };
  }
  /** How fast a leaf that swings alone may go: it waits for her if she is still in its way. `va` 1 opening, -1 closing. */
  private paso(c: Cual, abre: number, va: 1 | -1): number { const { s, n } = this.enLaHoja(c, abre), d = n * va; return s > 1.78 || d < -.05 ? 1 : Math.min(1, Math.max(0, (d - .36) / .12)); }
  /** One hand round the edge of the open leaf, the one on that side. */
  private enFilo(c: Cual, abre: number): void {
    if (c === "afuera") {
      const f = deFrente(c, abre, false), d = (v: Vector3) => v.applyAxisAngle(Y, f), signo = Math.sign(Math.cos(deFrente(c, 0, false))) * -Math.sign(ESCOTILLA[c].gozne); this.asas = {};
      for (const l of ["D", "I"] as const) { const s = l === "D" ? 1 : -1, en = enHoja(c, abre, EMPUJA.s + s * signo * EMPUJA.ancho, EMPUJA.cara, EMPUJA.alto, new Vector3()); this.asas[l] = { meta: en.clone(), radio: -1 }; this.q.manos[l] = this.q.agarrar(l, this.q.alCuerpo(en), this.dir(d(new Vector3(s * .16, .95, -.26))).normalize(), this.dir(d(new Vector3(-s, .12, 0))).normalize(), .10, this.llega); this.q.manos[l]!.polo = new Vector3(s * .6, -.8, .3); }
      return;
    }
    const l = ESCOTILLA[c].gozne < 0 ? "D" : "I", eje = enHoja(c, abre, FILO.s, FILO.n - .02, FILO.y, new Vector3()), mira = new Vector3(-Math.sin(this.q.rumbo), .02, -Math.cos(this.q.rumbo));
    this.asas = { [l]: { meta: eje.clone(), radio: FILO.radio } }; this.palma(l, eje, Y.clone(), mira, this.llega, FILO.radio); this.q.mira.lerp(this.alOjo(eje), .5 * this.llega).normalize();
  }
  /** Both hands on the wheel, taking turns to let go and take it again. */
  private enVolante(c: Cual, abre: number, giro: number): void {
    const atras = this.atras(c), s0 = Math.abs(ESCOTILLA[c].gozne), signoX = -Math.sign(ESCOTILLA[c].gozne), vista = Math.sign(Math.cos(deFrente(c, 0, atras))) * signoX, frente = deFrente(c, abre, atras), mira = new Vector3(-Math.sin(frente), .05, -Math.cos(frente));
    for (const l of ["D", "I"] as const) {
      // `an` as she sees it, and then along the leaf from its hinge.
      const { an: suyo, retira } = enRueda(l, giro * signoX * vista), an = vista > 0 ? suyo : Math.PI - suyo;
      const eje = enHoja(c, abre, s0 + HOJA.volante * Math.cos(an), atras ? -DETRAS : RUEDA, PASO.centro + HOJA.volante * Math.sin(an), new Vector3()).addScaledVector(mira, -.035 * retira), barra = enHoja(c, abre, -Math.sin(an), 0, 0, _a).sub(enHoja(c, abre, 0, 0, 0, _b)).setY(Math.cos(an)).normalize().clone();
      if (this.fase === "sigue" && this.llega <= 0) { this.asas = {}; continue; }
      this.asas[l] = { meta: eje.clone(), radio: .014 }; this.palma(l, eje, barra, mira.clone(), this.llega, .014);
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


