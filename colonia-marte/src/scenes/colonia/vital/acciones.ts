/** What she does in life support with her hands: takes the loose hose with both, puts it in its port and turns the coupling; opens and shuts the tap. Each one undoes itself the next time. */
import { Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import { conectado, type Estado } from "./estado";
import { ejeBarra, ejePalanca, empunadura, enchufeEn, enPalanca } from "./manos";
import { SITIOS, type Cosa, type Sitio } from "./medidas";

export type SucesoAccion = "toma" | "conecta" | "desconecta" | "abre" | "cierra";
/** Seconds: hands going to their place and back, the hose from its hook to the port, the turn of the coupling and of the lever. */
export const TIEMPOS = { llega: .55, vuelve: .50, lleva: 1.8, gira: 1.0, palanca: .9 } as const;

export class Acciones {
  uso: Cosa | null = null;
  fase: "" | "va" | "lleva" | "gira" | "mira" | "acaba" = "";
  /** How much each hand is there, 0 to 1. */
  readonly llega = { D: 0, I: 0 };
  private t = 0; private suelta = false; private sostiene = 0; /** What this use does: true joins or opens. */ pone = true;
  constructor(private q: Caminante, readonly estado: Estado, private ocurre: (s: SucesoAccion) => void) {}
  get ocupada(): boolean { return this.uso !== null; }
  /** She holds the plug: it does not go back by itself. */
  get tiene(): boolean { return this.uso === "tubo" && (this.fase === "lleva" || this.fase === "gira"); }
  /** The thing near enough to be used, what is in front of her first. */
  aMano(): Cosa | null {
    if (this.uso !== null) return this.uso; const p = this.q.pos; let mejor: Cosa | null = null, nota = .75;
    for (const c of ["tubo", "llave"] as const) { const s = SITIOS[c], dx = s.x - .28 - p.x, dz = s.z - p.z, d = Math.hypot(s.x - p.x, dz) - .15 * (-Math.sin(this.q.rumbo) * dx - Math.cos(this.q.rumbo) * dz) / (Math.hypot(dx, dz) || 1); if (d < nota) { nota = d; mejor = c; } }
    return mejor;
  }
  usar(): void { if (this.uso !== null) { this.suelta = true; return; } const c = this.aMano(); if (c !== null && this.q.apoyada) this.empezar(c); }
  empezar(c: Cosa): void { this.uso = c; this.pone = c === "tubo" ? !conectado(this.estado) : this.estado.llave < .5; this.t = this.llega.D = this.llega.I = 0; this.suelta = this.esta = false; this.fase = "va"; this.junta = this.parada = this.sinAvance = 0; this.cerca = 99; }
  /** Walking away is letting go. */
  dejar(dt: number, anda: boolean): void { this.sostiene = anda ? this.sostiene + dt : 0; if (this.uso !== null && this.sostiene > .15) this.suelta = true; }
  fin(): void { this.uso = null; this.fase = ""; this.llega.D = this.llega.I = 0; }
  private pasa(f: Acciones["fase"]): void { this.fase = f; this.t = 0; }

  // --- walking to a place: the same way as in the entrance, where what it guards against is told ------------------------
  private readonly ultima = new Vector3(); private readonly iba = new Vector3(); private readonly alzado = [0, 0];
  private esta = false; private parada = 0; private sinAvance = 0; private cerca = 0; private junta = 0;
  private a(s: Sitio, dt: number, vel: number, pide: Vector3): { listo: boolean; encara: number | undefined } {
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

  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q, cosa = this.uso, e = this.estado; q.manos.D = q.manos.I = null; const k = Math.min(1, dt * 5);
    if (cosa === null) { q.inclina -= q.inclina * k; q.baja -= q.baja * k; return undefined; }
    this.t += dt; const s = SITIOS[cosa], quieto = this.fase === "mira" || this.fase === "acaba";
    const r = this.a(quieto ? { x: q.pos.x, z: q.pos.z, rumbo: s.rumbo } : s, dt, .6, pide); const encara = r.encara;
    const quiere = { D: 0, I: 0 }, dos = cosa === "tubo";
    if (this.fase === "va") {
      if (r.listo && !this.suelta) { quiere.D = 1; quiere.I = +dos; }
      if (this.suelta && this.llega.D <= 0 && this.llega.I <= 0) { this.fin(); return encara; }
      if (r.listo && this.llega.D >= 1 && (!dos || this.llega.I >= 1)) { if (dos) this.ocurre("toma"); this.pasa(cosa === "llave" || !this.pone ? "gira" : "lleva"); }
    } else if (this.fase === "lleva") {
      quiere.D = quiere.I = 1;
      // Slow at the start and at the end.
      const va = dt / TIEMPOS.lleva * Math.min(1, .25 + this.t * 1.6);
      e.toma = Math.min(1, Math.max(0, e.toma + (this.pone ? va : -va * (e.toma < .2 ? .6 : 1))));
      if (this.suelta) this.pasa("acaba"); else if (this.pone && e.toma >= 1) this.pasa("gira"); else if (!this.pone && e.toma <= 0) this.pasa("acaba");
    } else if (this.fase === "gira") {
      quiere.D = 1; quiere.I = +dos;
      if (this.suelta) this.pasa("acaba");
      else if (dos) {
        if (this.t > .2) e.giro = Math.min(1, Math.max(0, e.giro + dt / TIEMPOS.gira * (this.pone ? 1 : -1)));
        if (this.pone && e.giro >= 1) { this.ocurre("conecta"); this.pasa("acaba"); } else if (!this.pone && e.giro <= 0 && this.t > .5) { this.ocurre("desconecta"); this.pasa("lleva"); }
      } else {
        if (this.t > .15) e.llave = Math.min(1, Math.max(0, e.llave + dt / TIEMPOS.palanca * (this.pone ? 1 : -1)));
        if (e.llave === (this.pone ? 1 : 0)) { this.ocurre(this.pone ? "abre" : "cierra"); this.pasa("mira"); }
      }
    } else if (this.fase === "mira") {
      quiere.D = 1; if (this.suelta || this.t > 3.2) this.pasa("acaba");
    } else if (this.llega.D <= 0 && this.llega.I <= 0 && (this.t > .9 || this.suelta)) { this.fin(); return encara; }
    for (const l of ["D", "I"] as const) this.llega[l] = Math.min(1, Math.max(0, this.llega[l] + dt * (quiere[l] > .5 ? 1 / TIEMPOS.llega : -1 / TIEMPOS.vuelve)));

    // Hands. The weight goes as it is: the arm itself starts and stops softly.
    const delante = new Vector3(-1, -.22, 0).normalize().applyAxisAngle(Y, -q.rumbo), p = new Vector3(), eje = new Vector3();
    if (dos) {
      ejeBarra(e, eje).applyAxisAngle(Y, -q.rumbo);
      if (this.llega.D > 0) q.manos.D = q.empunar("D", q.alCuerpo(empunadura(e, 1, p)), delante, eje.clone().negate(), .012, this.llega.D);
      if (this.llega.I > 0) q.manos.I = q.empunar("I", q.alCuerpo(empunadura(e, -1, p)), delante.clone(), eje, .012, this.llega.I);
    } else if (this.llega.D > 0) {
      ejePalanca(e, eje).applyAxisAngle(Y, -q.rumbo);
      q.manos.D = q.empunar("D", q.alCuerpo(enPalanca(e, p)), delante.addScaledVector(eje, -delante.dot(eje)).normalize(), eje, .011, this.llega.D);
    }
    const w = Math.max(this.llega.D, this.llega.I), mirado = dos ? enchufeEn(e.toma, p) : enPalanca(e, p), hondo = Math.min(1, Math.max(0, (.74 - mirado.y) / .22)), suave = w * w * (3 - 2 * w);
    // She looks at her hands; with the tap open, at the water that goes along.
    if (!dos && this.pone && (this.fase === "mira" || this.fase === "acaba")) p.set(-1.25, .72, .02 - .42 * Math.min(1, this.t * .7));
    q.mira.lerp(q.alCuerpo(p).sub(q.e.P("cabeza")).normalize(), .8 * suave).normalize();
    q.inclina += ((.05 + .30 * hondo) * suave - q.inclina) * k; q.baja += (.12 * hondo * suave - q.baja) * k; return encara;
  }
}
const Y = new Vector3(0, 1, 0);
