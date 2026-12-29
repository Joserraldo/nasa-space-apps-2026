/** What she does here with her hands: goes to the thing by herself, round what is in the way, takes hold of it, works it and lets go. */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import type { Campo } from "./energia";
import { rodeo, type Circulo, type Punto } from "./fisica";
import { MANDO, PANEL } from "./medidas";
import type { Oficio } from "./oficio";
import type { Panel } from "./panel";

export type Que = "desplegar" | "girar" | "barrer" | "antena" | "cuerda";
export interface Cosa { que: Que; i: number }
export type SucesoAccion = "manivela" | "abierto" | "gira" | "toma" | "deja" | "escobilla" | "barrido" | "senal" | "enlace" | "cuerda" | "suelta";
export interface Datos { i?: number; claridad?: number; guia?: number; grados?: number }
/** What the player asks while her hands are busy: `x`, `y` as pushed, and `va` the same seen on the ground. */
export interface Pide { x: number; y: number; va: Punto }

const Y = new Vector3(0, 1, 0), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _e = new Vector3(), _m = new Matrix4(), _q = new Quaternion();
/** Radians each second as a panel turns; seconds to unfold. */
const GIRA = .45, DESPLIEGA = 4.5;
const PUESTOS = [-.42, 0, .42];

export class Acciones {
  uso: Cosa | null = null;
  /** 0 hands free, 1 holding. */
  llega = 0;
  fase = "";
  suelta = false;
  /** What else she can do, each in its own file. */
  readonly oficios: Partial<Record<Que, Oficio>> = {};
  /** Where to go first when something long is in between. */
  paso: (p: Punto, meta: Punto) => Punto = (_, meta) => meta;
  private t = 0; private dt = 0; private anda = 0; private radios = 0; private puesto = 0; private hechos: number[] = []; private u = 0; private v = .4; private avisa = 0; private fijo = 0;
  private tarda = 0; private desvia = 0; private lado = 1; private salido = false; private esta = false; private parada = 0; private sinAvance = 0; private cerca = 0; private junta = 0; private readonly iba = new Vector3(); private readonly ultima = new Vector3(); private readonly alzado = [0, 0];
  constructor(readonly q: Caminante, readonly paneles: readonly Panel[], private campo: Campo, readonly cosas: () => Circulo[], readonly ocurre: (s: SucesoAccion, d?: Datos) => void) {}

  get ocupada(): boolean { return this.uso !== null; }
  /** Where she stands at a control post: before the wheel, a little to the left, so that her right hand meets it. */
  private ante(p: { mando: Punto; ry: number }): { x: number; z: number; rumbo: number } {
    const s = Math.sin(p.ry), c = Math.cos(p.ry); return { x: p.mando.x + s * .43 - c * .08, z: p.mando.z + c * .43 + s * .08, rumbo: p.ry };
  }
  /** A place in front of the face of a panel: `d` metres out of the post, `u` to her right. */
  private frente(p: Panel, d: number, u: number): { x: number; z: number; rumbo: number } {
    const s = Math.sin(p.az), c = Math.cos(p.az); return { x: p.en_.x + s * d + c * u, z: p.en_.z + c * d - s * u, rumbo: p.az };
  }

  /** The nearest thing at hand that can be used now. */
  aMano(): Cosa | null {
    if (this.uso) return this.uso; const p = this.q.pos; let mejor: Cosa | null = null, nota = Infinity;
    const mira = (que: Que, i: number, x: number, z: number, hasta: number, pesa = 0) => { const d = Math.hypot(x - p.x, z - p.z); if (d < hasta && d + pesa < nota) { nota = d + pesa; mejor = { que, i }; } };
    this.paneles.forEach((pa, i) => {
      const a = this.ante(pa), sucio = pa.abre >= 1 && pa.capa.media() > .05;
      mira(pa.abre < 1 ? "desplegar" : "girar", i, a.x, a.z, 1.15);
      // Before a dusty face, the brush; and at the post too, once it is well aimed.
      if (sucio) { const f = this.frente(pa, .75, 0); if ((p.x - pa.en_.x) * Math.sin(pa.az) + (p.z - pa.en_.z) * Math.cos(pa.az) > .2) mira("barrer", i, f.x, f.z, 1.0, -.1); mira("barrer", i, a.x, a.z, 1.15, this.campo.vista.paneles[i]!.deFrente > .7 ? -.05 : .05); }
    });
    for (const que of Object.keys(this.oficios) as Que[]) this.oficios[que]!.sitio((x, z, hasta, pesa) => mira(que, 0, x, z, hasta, pesa), p);
    return mejor;
  }

  /** Starts it; with something in her hands already, lets it go. */
  usar(cosa: Cosa | null = this.aMano()): void {
    if (this.uso) { this.suelta = true; return; } if (!cosa || !this.q.apoyada) return;
    this.uso = { ...cosa }; this.fase = "va"; this.t = this.llega = this.anda = this.avisa = this.fijo = 0; this.suelta = this.esta = false; this.hechos = []; this.tarda = this.desvia = 0; this.salido = false; this.parada = this.sinAvance = this.junta = 0; this.cerca = 99;
    this.oficios[cosa.que]?.empieza();
  }
  fin(): void {
    if (this.uso?.que === "barrer") this.paneles[this.uso.i]!.guardarEscoba();
    this.uso = null; this.fase = ""; this.llega = 0; this.q.manos.D = this.q.manos.I = null; this.ocurre("suelta");
  }

  /** Walks to a spot and turns. Writes in `pide` the way she goes and returns the heading she keeps. */
  va(s: { x: number; z: number; rumbo: number }, dt: number, vel: number, pide: Vector3, cosas: readonly Circulo[] = this.cosas()): { listo: boolean; encara: number } {
    const q = this.q, paso = cosas.length ? this.paso(q.pos, s) : s, por = rodeo(q.pos, paso, cosas), directo = por.x === s.x && por.z === s.z, dx = por.x - q.pos.x, dz = por.z - q.pos.z, d = Math.hypot(dx, dz), resta = Math.hypot(s.x - q.pos.x, s.z - q.pos.z);
    // A step can be left halfway with one foot in the air, and then the body does not move: she stops until both are down, and goes on.
    if (resta < .06 || Math.hypot(q.pos.x - this.ultima.x, q.pos.z - this.ultima.z) > .04) { this.ultima.copy(q.pos); this.parada = 0; } else this.parada += dt;
    q.pies.forEach((p, i) => { this.alzado[i] = p.vuela ? this.alzado[i]! + dt : 0; });
    if (resta < .06 || resta < this.cerca - .04 || Math.hypot(s.x - this.iba.x, s.z - this.iba.z) > .04) { this.cerca = resta; this.iba.set(s.x, 0, s.z); this.sinAvance = 0; } else this.sinAvance += dt;
    if ((this.parada > .55 || (resta > .06 && Math.max(...this.alzado) > 1.3) || this.sinAvance > 2.5) && this.junta <= 0) { this.alzado.fill(0); this.parada = this.sinAvance = 0; this.cerca = resta; this.junta = 1.3; this.lado = -this.lado; this.desvia = 1.7; } this.junta = Math.max(0, this.junta - dt);
    if (this.junta > .9) { pide.set(0, 0, 0); this.parada = 0; return { listo: false, encara: q.rumbo }; }
    // And if the straight way is what stopped her, she steps aside a moment before going on.
    this.desvia = Math.max(0, this.desvia - dt);
    if (this.desvia > 0 && resta > .2) { const vx = -dz / (d || 1) * this.lado, vz = dx / (d || 1) * this.lado; pide.set(vx, 0, vz).multiplyScalar(vel * .8); return { listo: false, encara: Math.atan2(-vx, -vz) }; }
    if (resta > .03) pide.set(dx, 0, dz).multiplyScalar((directo ? Math.min(vel, resta * 3) : vel) / (d || 1)); else pide.set(0, 0, 0);
    // Being there has two edges, to come in and to go out.
    this.esta = resta < (this.esta ? .12 : .06);
    const encara = resta < .55 ? s.rumbo : Math.atan2(-dx, -dz);
    return { listo: this.esta && Math.abs(vuelta(s.rumbo, q.rumbo)) < .14, encara };
  }
  toma(dt: number, si: boolean): void { this.llega = Math.min(1, Math.max(0, this.llega + dt / .30 * (si ? 1 : -1))); }

  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps; `inclina` and `baja` are what her body must do. */
  antes(dt: number, p: Pide, pide: Vector3, cuerpo: { inclina: number; baja: number }): number | undefined {
    const q = this.q, uso = this.uso; q.manos.D = q.manos.I = null; let inclina = 0, baja = 0, encara: number | undefined;
    const sigue = () => { const k = Math.min(1, dt * 7); cuerpo.inclina += (inclina - cuerpo.inclina) * k; cuerpo.baja += (baja - cuerpo.baja) * k; return encara; };
    pide.set(0, 0, 0); if (!uso) return sigue(); this.t += dt; this.dt = dt;
    const oficio = this.oficios[uso.que]; if (oficio) return oficio.antes(dt, p, pide, cuerpo);
    // Pulling away is letting go.
    this.anda = (uso.que === "desplegar" || uso.que === "barrer" ? Math.hypot(p.x, p.y) > .5 : uso.que === "girar" ? p.y < -.6 : false) ? this.anda + dt : 0; if (this.anda > .35) this.suelta = true;
    const pa = this.paneles[uso.i]!;
    if (uso.que === "barrer") { [inclina, baja, encara] = this.barrer(dt, pa, pide); return sigue(); }
    const sitio = this.ante(pa), r = this.va(sitio, dt, .85, pide); encara = r.encara;
    if (this.fase === "va") {
      this.toma(dt, r.listo && !this.suelta);
      if (this.llega >= 1) { this.fase = "hace"; this.t = 0; this.ocurre("toma", { i: uso.i }); } else if (this.suelta && this.llega <= 0) this.fin();
    } else if (this.fase === "hace") {
      if (uso.que === "desplegar") {
        const antes = this.radios; this.radios += dt * 5.2; if (Math.floor(this.radios / Math.PI) !== Math.floor(antes / Math.PI)) this.ocurre("manivela", { i: uso.i });
        pa.abre = Math.min(1, pa.abre + dt / DESPLIEGA); pa.volante.rotation.z = -this.radios; inclina = .06;
        if (pa.abre >= 1) { this.ocurre("abierto", { i: uso.i }); this.fase = "acaba"; }
      } else {
        const x = Math.abs(p.x) > .25 ? p.x : 0; if (x) { pa.az -= x * GIRA * dt; const antes = this.radios; this.radios += x * dt * 4; pa.volante.rotation.z = -this.radios; if (Math.floor(this.radios / 2) !== Math.floor(antes / 2)) this.ocurre("gira", { i: uso.i }); } inclina = .06;
      }
      if (this.suelta) this.fase = "acaba";
    } else { this.toma(dt, false); if (this.llega <= 0) this.fin(); }
    if (this.uso) {
      // Her right hand on the knob of the wheel, going round with it.
      const w = pa.volante; w.updateWorldMatrix(true, false);
      const eje = q.alCuerpo(w.localToWorld(_a.set(MANDO.volante, 0, .040))), dedos = _b.set(-1, -.15, -.1).normalize(), pulgar = _c.set(0, 0, -1);
      q.manos.D = q.empunar("D", eje.clone(), dedos.clone(), pulgar.clone(), .013, this.llega);
      // The left one on the rail of the box, to brace herself.
      q.manos.I = q.empunar("I", q.alCuerpo(pa.puesto.localToWorld(_a.set(-MANDO.baranda, MANDO.alto - .020, .135))).clone(), new Vector3(.75, 0, -.65).normalize(), new Vector3(0, 1, 0), .012, this.llega);
      q.mira.lerp(this.alOjo(_d.set(0, .9, 0).add(pa.raiz.position)), .7 * this.llega).normalize();
      inclina += .05 * this.llega;
    }
    return sigue();
  }

  private barrer(dt: number, pa: Panel, pide: Vector3): [number, number, number | undefined] {
    const q = this.q, i = this.uso!.i, ante = this.ante(pa), fuera = this.frente(pa, 1.05, 0); let inclina = 0, encara: number | undefined;
    const sinEl = () => this.cosas().filter((c) => Math.hypot(c.x - pa.en_.x, c.z - pa.en_.z) > .1);
    const delante = () => (q.pos.x - pa.en_.x) * Math.sin(pa.az) + (q.pos.z - pa.en_.z) * Math.cos(pa.az) > .45 && Math.hypot(q.pos.x - pa.en_.x, q.pos.z - pa.en_.z) < 1.25;
    if (this.fase === "va") {
      const r = this.va(ante, dt, .85, pide); encara = r.encara; this.toma(dt, r.listo && !this.suelta); inclina = .12 * this.llega;
      if (this.llega >= 1) { this.fase = "rodea"; this.ocurre("toma", { i }); } else if (this.suelta && this.llega <= 0) this.fin();
      if (this.uso) this.alGancho(pa, this.llega);
    } else if (this.fase === "rodea") {
      const r = this.va(fuera, dt, .85, pide); encara = r.encara; this.colgando(pa);
      if (delante() || r.listo) { this.fase = "barre"; this.t = 0; this.puesto = this.sucio(pa); }
      if (this.suelta) this.fase = "vuelve";
    } else if (this.fase === "barre") {
      const u0 = PUESTOS[this.puesto]!, sitio = this.frente(pa, PANEL.cara + .44, u0 + .10 + .45 * (this.u - u0)), r = this.va(sitio, dt, .6, pide, sinEl()); encara = r.encara;
      const cerca = Math.hypot(sitio.x - q.pos.x, sitio.z - q.pos.z) < .20 && Math.abs(vuelta(sitio.rumbo, q.rumbo)) < .3;
      if (cerca) {
        this.radios += dt; const k = this.radios;
        const u = u0 + .25 * Math.sin(k * 2.3), v = .43 + .40 * Math.sin(k * 6.7); this.u += (u - this.u) * Math.min(1, dt * 9); this.v += (v - this.v) * Math.min(1, dt * 9);
        const habia = pa.capa.media(), sale = pa.barre(this.u, this.v, dt); this.campo.barrido(i, habia);
        if (sale > 0 && Math.floor(k * 1.8) !== Math.floor((k - dt) * 1.8)) this.ocurre("escobilla", { i });
        this.fijo += dt;
        if (pa.columna(u0) < .03 || this.fijo > 7) { this.hechos.push(this.puesto); this.fijo = 0; if (this.hechos.length >= 3 || pa.capa.media() < .02) { this.fase = "vuelve"; this.ocurre("barrido", { i }); } else this.puesto = this.sucio(pa); }
        this.alPanel(pa, this.u, this.v); inclina = .10 + .22 * Math.max(0, .45 - this.v);
      } else {
        this.colgando(pa); this.u = u0; this.v = .43;
        // A place she cannot get to is left for another, and nobody waits for ever.
        this.tarda += dt; if (this.tarda > 8) { this.tarda = 0; this.hechos.push(this.puesto); if (this.hechos.length >= 3) this.fase = "vuelve"; else this.puesto = this.sucio(pa); }
      }
      if (this.suelta) this.fase = "vuelve";
    } else if (this.fase === "vuelve") {
      // Back out in front first, and from there to the post.
      if (!this.salido && (Math.hypot(q.pos.x - pa.en_.x, q.pos.z - pa.en_.z) > .97 || !delante())) this.salido = true;
      const cerca = !this.salido, r = this.va(cerca ? fuera : ante, dt, .85, pide, cerca ? sinEl() : this.cosas()); encara = r.encara; this.colgando(pa);
      if (!cerca && r.listo) { this.fase = "cuelga"; this.t = 0; }
    } else if (this.fase === "cuelga") {
      encara = ante.rumbo; const k = suave(this.t / .45); this.colgando(pa); pa.puesto.updateMatrixWorld(true);
      _a.set(.155, .41, 0).applyMatrix4(pa.puesto.matrixWorld); pa.escoba.position.lerp(_a, k); pa.escoba.quaternion.slerp(_q.setFromAxisAngle(Y, pa.ry + Math.PI / 2), k); this.mano(pa, this.llega); inclina = .12 * k;
      if (k >= 1) { pa.guardarEscoba(); this.ocurre("deja", { i }); this.fase = "libre"; }
    } else { this.toma(dt, false); this.alGancho(pa, this.llega); if (this.llega <= 0) this.fin(); }
    return [inclina, 0, encara];
  }
  private sucio(pa: Panel): number { let m = 0, d = -1; PUESTOS.forEach((u, i) => { const x = pa.columna(u) - (this.hechos.includes(i) ? 9 : 0); if (x > d) { d = x; m = i; } }); return m; }
  dir(v: Vector3): Vector3 { return v.applyAxisAngle(Y, -this.q.rumbo); }
  /** The right hand round the grip of the brush, as the brush lies. */
  private mano(pa: Panel, peso: number): void {
    const q = this.q, eje = pa.escoba.position, barra = this.dir(_b.set(0, 1, 0).applyQuaternion(pa.escoba.quaternion)).normalize(), dedos = _c.set(.5, -.6, -.6); dedos.addScaledVector(barra, -dedos.dot(barra)).normalize();
    q.manos.D = q.empunar("D", q.alCuerpo(_e.copy(eje)).clone(), dedos.clone(), barra.clone(), .0135, peso);
  }
  /** And the left one higher up the same handle, as with any broom. */
  private otra(pa: Panel): void {
    const q = this.q, barra = this.dir(new Vector3(0, 1, 0).applyQuaternion(pa.escoba.quaternion)).normalize(), dedos = new Vector3(.7, -.4, -.7); dedos.addScaledVector(barra, -dedos.dot(barra)).normalize();
    q.manos.I = q.empunar("I", q.alCuerpo(pa.escoba.localToWorld(new Vector3(0, .095, 0))).clone(), dedos, barra, .010, 1);
  }
  /** Reaching for it while it still hangs on the post. */
  private alGancho(pa: Panel, peso: number): void { this.mano(pa, peso); this.q.mira.lerp(this.alOjo(pa.escoba.position), .7 * peso).normalize(); }
  /** Lays the brush along `d` with the grip at `en`, bristles towards `cara`. */
  private poner(pa: Panel, en: Vector3, d: Vector3, cara: Vector3): void {
    const y = _a.copy(d).normalize(), z = _b.copy(cara).addScaledVector(y, -cara.dot(y)).normalize(), x = _c.crossVectors(y, z);
    // Moved, never put: from her side to the face and back it takes the time an arm takes.
    const k = 1 - Math.exp(-this.dt * 16); pa.escoba.position.lerp(en, k); pa.escoba.quaternion.slerp(_q.setFromRotationMatrix(_m.makeBasis(x, y, z)), k);
    // It is in her hand: it never stays farther than her arm goes.
    const hombro = this.q.alMundo(this.q.e.P("brazoD").clone()), lejos = pa.escoba.position.distanceTo(hombro); if (lejos > .29) pa.escoba.position.lerp(hombro, 1 - .29 / lejos);
  }
  /** Carried at her side, head up. */
  private colgando(pa: Panel): void {
    const q = this.q, en = q.alMundo(new Vector3(.24, .60, -.17)), d = new Vector3(.12, .93, -.33).applyAxisAngle(Y, q.rumbo), cara = new Vector3(0, .2, -1).applyAxisAngle(Y, q.rumbo);
    this.poner(pa, en, d, cara); this.mano(pa, 1);
  }
  /** Bristles on the face at that place: the grip is a brush length back towards her hip, so that the wrists stay straight. */
  private alPanel(pa: Panel, u: number, v: number): void {
    const q = this.q, toca = pa.enCara(u, v, .058, new Vector3()), cadera = q.alMundo(new Vector3(.15, .50, -.02)), d = toca.clone().sub(cadera).normalize(), n = pa.normal;
    this.poner(pa, toca.clone().addScaledVector(d, -.40), d, new Vector3(-n.x, -n.y, -n.z)); this.mano(pa, 1); this.otra(pa); q.mira.lerp(this.alOjo(toca), .85).normalize();
  }

  alOjo(p: Vector3): Vector3 { return this.q.alCuerpo(_d.copy(p)).sub(this.q.e.P("cabeza")).normalize(); }
}
