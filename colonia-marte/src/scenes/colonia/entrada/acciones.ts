/** What she does here with her hands: goes to the thing by herself, takes hold of it, works it and lets go. The machine (`Esclusa`) and the dust (`Polvo`) decide what comes of it. */
import { Matrix4, Quaternion, Vector3, type Group } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import { GIRO_VALVULA, type Esclusa } from "./esclusa";
import { deFrente, enHoja } from "./lugar";
import { ARO_CASCO, enPared, ESCOTILLA, HOJA, LIMPIEZA, MAMPARO, PASO, PRESION, REJILLA, TABLERO, type Cual } from "./medidas";
import { ALCANCE, BANDEJA, type Polvo, type Zona } from "./polvo";


export type Cosa = Cual | "valvula" | "cepillo" | "aspiradora" | "casco";
export type SucesoAccion = "toma" | "deja" | "cepilla" | "aspira" | "quitaCasco" | "poneCasco";
export interface Util { objeto: Group; lugar: Vector3; giro: Quaternion; radio: number }
type Sitio = { x: number; z: number; rumbo: number };
const Y = new Vector3(0, 1, 0), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }, mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _q = new Quaternion(), _m = new Matrix4();
/** How far from the face of the leaf she stands, and where her hands take its edge. */
/** Where she stands as each leaf moves: [open, metres from the hinge, metres out of its face]. She goes round the free edge, outside of what it sweeps. */
const CAMINO: Record<Cual, readonly (readonly [number, number, number])[]> = { afuera: [[0, .88, .54], [.3, 1.6, .50], [.6, 1.95, .10], [1, 1.95, -.25]], adentro: [[0, .88, .54], [.14, 1.45, .42], [.27, 1.82, -.06], [.40, 1.84, -.25], [.55, 1.75, -.37], [.70, 1.6, -.43], [1, 1.6, -.42]] };
const ANTE = .54, FILO = HOJA.radio + Math.abs(ESCOTILLA.afuera.gozne) - .13;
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
  get mueve(): Cual | null { return (this.uso === "afuera" || this.uso === "adentro") && this.fase !== "va" ? this.uso : null; }
  /** She and the leaf need the whole room: 0 no, else which one. */
  get baila(): Cual | null { const c = this.mueve; return c && !this.atras(c) && this.fase !== "acaba" ? c : null; }
  /** While she has the helmet in her hands, or has left it on its ring. */
  get cascoFuera(): boolean { return !this.conCasco; }

  /** The nearest thing at hand that can be used now. */
  aMano(): Cosa | null {
    if (this.uso) return this.uso; const p = this.q.pos, e = this.esclusa, ve = (x: number, z: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; return d - .35 * (-Math.sin(this.q.rumbo) * dx - Math.cos(this.q.rumbo) * dz) / d; };
    let mejor: Cosa | null = null, nota = 1.25; const mira = (c: Cosa, s: { x: number; z: number }, extra = 0) => { const d = ve(s.x, s.z) + extra; if (d < nota) { nota = d; mejor = c; } }, esclusa = p.z > MAMPARO.z;
    if (esclusa) {
      const af = e.puertas.afuera, cerrada = af.abre === 0 && af.seguros === 1, llena = e.presion > .97 * PRESION.casa;
      if (af.abre > 0) { const f = enHoja("afuera", af.abre, FILO, 0, 0, _a); mira("afuera", { x: f.x, z: f.z }, -.35); } mira("afuera", this.junto("afuera"), cerrada ? .45 : 0); if (e.puertas.adentro.abre === 0) mira("adentro", this.junto("adentro"), cerrada && llena ? -.2 : .5);
      if (e.puertas.afuera.abre === 0 && e.puertas.adentro.abre === 0) mira("valvula", VALVULA, cerrada && !llena && !e.silbando ? -.25 : .35);
      if (this.sucia) mira("cepillo", deCara(LIMPIEZA.cepillo.a, .60)); const m = this.polvo.resumen(); if (m.piso + m.bandeja > .5) mira("aspiradora", deCara(LIMPIEZA.aspiradora.a, .80));
    } else { mira("adentro", this.junto("adentro"), .1); if (this.seguro || !this.conCasco) mira("casco", deCara(ARO_CASCO.a, .73)); }
    return mejor;
  }
  private get sucia(): boolean { return ZONAS.some((z) => this.polvo.nivel(z.zona) > .03); }
  /** There is air to breathe where she is, and nothing that could let it out. */
  get seguro(): boolean { const e = this.esclusa; return e.puertas.afuera.abre === 0 && e.puertas.afuera.seguros === 1 && (this.q.pos.z < MAMPARO.z || e.presion > .97 * PRESION.casa); }
  /** From the airlock the inner leaf is pushed; everywhere else she stands on the side the leaf opens to. */
  private atras(c: Cual): boolean { return c === "adentro" && this.q.pos.z > MAMPARO.z; }
  private junto(c: Cual): Sitio {
    const a = this.esclusa.puertas[c].abre, s0 = Math.abs(ESCOTILLA[c].gozne);
    if (this.atras(c)) { enHoja(c, 0, s0, -ANTE - .04, 0, _a); return { x: _a.x, z: _a.z, rumbo: deFrente(c, 0, true) }; }
    // Shut, she stands before the wheel; as it opens she goes out round the free edge, and always looks at what she holds.
    const k = suave((a - .06) / .40), K = CAMINO[c]; let i = 0; while (i < K.length - 2 && a > K[i + 1]![0]) i++; const p0 = K[i]!, p1 = K[i + 1]!, u = Math.min(1, Math.max(0, (a - p0[0]) / (p1[0] - p0[0]))); enHoja(c, a, mezcla(p0[1], p1[1], u), mezcla(p0[2], p1[2], u), 0, _a); const x = _a.x, z = _a.z; enHoja(c, a, mezcla(s0, FILO, k), 0, 0, _b); return { x, z, rumbo: Math.atan2(x - _b.x, z - _b.z) };
  }

  usar(): void {
    if (this.uso) { this.suelta = true; return; } const c = this.aMano(); if (!c || !this.q.apoyada) return;
    this.uso = c; this.t = this.llega = this.n = 0; this.suelta = this.esta = false; this.fase = "va";
  }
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
  private fin(): void { this.uso = null; this.fase = ""; this.llega = 0; this.zona = null; }

  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q; q.manos.D = q.manos.I = null; let inclina = 0, baja = 0, encara: number | undefined; if (!this.uso) { q.inclina = q.baja = 0; return undefined; } this.t += dt;
    if (this.uso === "afuera" || this.uso === "adentro") {
      const c = this.uso, e = this.esclusa, h = e.puertas[c], s = this.junto(c), r = this.a(s, dt, this.fase === "mueve" ? .92 : .60, pide); encara = r.encara;
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (r.listo && this.llega >= 1) { this.fase = h.abre > 0 ? "mueve" : h.seguros > 0 ? "suelta" : "mueve"; this.n = h.abre > 0 ? -1 : 1; this.t = 0; if (this.fase === "mueve") this.mover(c); } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "suelta") { e.girar(c, -1, dt); inclina = .10; const topada = h.seguros > .5 && this.t > 1.1; if (h.seguros === 0) { this.fase = "mueve"; this.n = 1; this.t = 0; this.mover(c); } else if (topada || this.suelta) this.fase = "acaba"; }
      else if (this.fase === "traba") { e.girar(c, 1, dt); inclina = .06; if (h.seguros === 1 || this.t > 4) this.fase = "acaba"; }
      else if (this.fase === "mueve") { inclina = .10; const lejos = Math.hypot(s.x - q.pos.x, s.z - q.pos.z); e.ritmo = this.atras(c) ? 1 : Math.min(1, Math.max(.12, 1.15 - lejos / .22)); if (this.atras(c)) { if (h.abre > .22 || this.t > 3) this.fase = "acaba"; } else if (this.n > 0 ? h.abre >= .985 : h.abre === 0) { if (this.n < 0) { this.fase = "traba"; this.t = 0; } else this.fase = "acaba"; } }
      if (this.fase === "acaba") { e.ritmo = 1; this.toma(dt, false); if (this.llega <= 0) { this.fin(); } }
      if (this.uso) this.enVolante(c, h.abre, h.giro);
    } else if (this.uso === "valvula") {
      const e = this.esclusa, r = this.a(VALVULA, dt, .60, pide); encara = r.encara;
      if (this.fase === "va") { this.toma(dt, r.listo && !this.suelta); if (this.llega >= 1) { const vacia = e.presion < PRESION.casa / 2; this.n = e.silbando ? 0 : vacia ? 1 : this.conCasco ? -1 : 0; e.girarValvula(this.n as -1 | 0 | 1); this.fase = "gira"; this.t = 0; } else if (this.suelta && this.llega <= 0) this.fin(); }
      else if (this.fase === "gira" && (this.t > (this.n ? 1.5 : .9) || this.suelta)) this.fase = "acaba"; else if (this.fase === "acaba") { this.toma(dt, false); if (this.llega <= 0) this.fin(); }
      if (this.uso) { const an = Math.PI * .30 - e.volante * GIRO_VALVULA * .55; this.palma("D", _a.set(TABLERO.x + .085 * Math.cos(an), TABLERO.valvula + .085 * Math.sin(an), MAMPARO.z + MAMPARO.grueso / 2 + .115), _b.set(-Math.sin(an), Math.cos(an), 0), _c.set(-.35, .1, -1), this.llega, .012); inclina = .10 * this.llega; }
    } else if (this.uso === "casco") {
      const u = this.utiles.casco, r = this.a(deCara(ARO_CASCO.a, .73), dt, .60, pide); encara = r.encara; const quita = this.n === 0 ? this.conCasco : this.n > 0; if (this.fase === "va") { if (r.listo) { this.n = this.conCasco ? 1 : -1; this.fase = "pasa"; this.t = 0; this.lleva = null; } else if (this.suelta) this.fin(); }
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
            const sale = _b.set(.72, .42, -.55).normalize(), mano = _c.copy(_a).addScaledVector(sale, .115); q.manos.D = q.empunar("D", mano.clone(), new Vector3(-.45, .1, -.35).cross(sale).cross(sale).negate().normalize(), sale.clone(), u.radio, 1);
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
  private colgando(u: Util): void { const q = this.q, sale = new Vector3(-.12, .42, .90).normalize(); q.manos.D = q.empunar("D", new Vector3(.24, .60, -.16), new Vector3(-.5, -.8, .1).cross(sale).cross(sale).negate().normalize(), sale, u.radio, 1); }
  /** A hand round a bar, said in the frame of the room. `pulgar` may be turned round to the side a wrist can do. */
  private palma(lado: "D" | "I", eje: Vector3, barra: Vector3, dedos: Vector3, peso: number, radio: number): void {
    const q = this.q, d = this.dir(dedos.clone()).normalize(), b = this.dir(barra.clone()).normalize(); if (b.y < -.05 || (Math.abs(b.y) <= .05 && b.x * (lado === "D" ? -1 : 1) < 0)) b.negate(); d.addScaledVector(b, -d.dot(b)).normalize(); q.manos[lado] = q.empunar(lado, q.alCuerpo(eje.clone()), d, b, radio, peso);
  }
  /** Both hands on the wheel, taking turns to let go and take it again; when the leaf swings away they go over to its edge. */
  private enVolante(c: Cual, abre: number, giro: number): void {
    const atras = this.atras(c), s0 = Math.abs(ESCOTILLA[c].gozne), n = atras ? -.065 : HOJA.grueso + .06, signoX = -Math.sign(ESCOTILLA[c].gozne);
    for (const l of ["D", "I"] as const) {
      // Seen from where she stands, right is +1.
      const s = l === "D" ? 1 : -1, pasa = Math.min(1, Math.max(0, (abre - (l === "D" ? .10 : .22)) / .12)), k = suave(pasa), cambia = 1 - .9 * Math.sin(Math.PI * pasa), vista = Math.sign(Math.cos(deFrente(c, 0, atras))) * signoX, PASO_MANO = .9, u = ((giro / PASO_MANO + (l === "D" ? 0 : .5)) % 1 + 1) % 1, vuelve = this.fase === "suelta" || this.fase === "traba" ? suave((u - .74) / .26) : 0, lleva = (this.fase === "suelta" || this.fase === "traba" ? u * (1 - vuelve) - .37 : 0) * PASO_MANO;
      const lado = s * vista, an = (lado > 0 ? .25 : Math.PI - .25) + lleva * signoX, ds = HOJA.volante * Math.cos(an), y = PASO.centro + HOJA.volante * Math.sin(an);
      const eje = enHoja(c, abre, mezcla(s0 + ds, FILO, k), mezcla(n, atras ? -.02 : HOJA.grueso + .02, k), mezcla(y, .98 + (l === "D" ? .10 : -.12), k), new Vector3()), junto = enHoja(c, abre, mezcla(s0 + ds, FILO, k) + .01 * -Math.sin(an), 0, 0, _a).sub(enHoja(c, abre, mezcla(s0 + ds, FILO, k), 0, 0, _b)).multiplyScalar(100).setY(Math.cos(an)); junto.lerp(Y, k).normalize();
      const mira = _c.set(-Math.sin(this.q.rumbo), .05, -Math.cos(this.q.rumbo)); eje.addScaledVector(mira, -.035 * Math.sin(Math.PI * vuelve)); this.palma(l, eje, junto.clone(), mira.clone(), this.llega * cambia, .014);
    }
    this.q.mira.lerp(this.alOjo(enHoja(c, abre, s0, n, PASO.centro + .1, this.foco)), .6 * this.llega).normalize();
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


