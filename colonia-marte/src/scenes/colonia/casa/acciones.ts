/** What she does in the house with her hands: goes to the thing by herself, takes it, moves it (walking with it if it travels) and lets go. */
import { Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import { altoTirador, borde, manija, xRiel, type Estado, type Mueve } from "./estado";
import { hacia, LECTURA, LITERAS, LLAVE, PALANCA, SITIOS, type Sitio } from "./medidas";

export type Cosa = `cortina${0 | 1 | 2 | 3 | 4}` | "tapa" | "luz" | "lectura" | "rejilla";
export type SucesoAccion = "corre" | "tapa" | "destapa" | "luz" | "lectura" | "aireAbre" | "aireCierra";
export const COSAS: readonly Cosa[] = ["cortina0", "cortina1", "cortina2", "cortina3", "cortina4", "tapa", "luz", "lectura", "rejilla"];
const Y = new Vector3(0, 1, 0), _a = new Vector3();
/** How far to her right side the thing is when she stands to work it. */
const AL_LADO = .10;

export class Acciones {
  uso: Cosa | null = null;
  /** 0 hands free, 1 holding. */
  llega = 0;
  fase: "" | "va" | "hace" | "acaba" = "";
  private t = 0;
  private suelta = false;
  private sostiene = 0;
  constructor(private q: Caminante, readonly estado: Estado, private ocurre: (s: SucesoAccion) => void) {}
  get ocupada(): boolean { return this.uso !== null; }

  private cortina(c: Cosa): number { return c.startsWith("cortina") ? Number(c.slice(7)) : -1; }
  /** What moves with this thing. */
  private mueve(c: Cosa): Mueve { const i = this.cortina(c); return i >= 0 ? this.estado.cortinas[i]! : c === "tapa" ? this.estado.tapa : c === "luz" ? this.estado.luz : c === "lectura" ? this.estado.lectura : this.estado.rejilla; }
  /** Where the hand takes it now. */
  asidero(c: Cosa, salida = new Vector3()): Vector3 {
    const i = this.cortina(c), e = this.estado;
    if (i >= 0) { const l = LITERAS[i]!, z = borde(l, e.cortinas[i]!.v); return salida.set(xRiel(l, (z - l.z0) / (l.z1 - l.z0)) - l.lado * .030, altoTirador(l), z); }
    if (c === "tapa") { const m = manija(e.tapa.v); return salida.set(m.x, m.y, m.z); }
    if (c === "luz") return salida.set(LLAVE.x + .09, LLAVE.y - .02, LLAVE.z);
    if (c === "lectura") return salida.set(LECTURA.x + .00, LECTURA.y - .05, 1.975);
    const an = -.75 + 1.5 * e.rejilla.v; return salida.set(PALANCA.x + Math.sin(an) * .15, PALANCA.y + Math.cos(an) * .15, PALANCA.z + .03);
  }
  /** Where she stands for it. */
  sitio(c: Cosa): Sitio {
    const i = this.cortina(c), p = this.asidero(c);
    // Facing +x her right is +z, so she stands a little short of it in z; and the other way round.
    if (i >= 0) { const s = LITERAS[i]!.lado; return { x: s * .555, z: Math.min(1.80, p.z - s * AL_LADO), rumbo: hacia(s) }; }
    if (c === "tapa") return { x: Math.min(1.15, p.x - .31), z: p.z - AL_LADO, rumbo: hacia(1) };
    return c === "luz" ? SITIOS.luz : c === "lectura" ? SITIOS.lectura : SITIOS.rejilla;
  }
  /** The nearest thing at hand, what is in front of her first. */
  aMano(): Cosa | null {
    if (this.uso) return this.uso; const p = this.q.pos; let mejor: Cosa | null = null, nota = .85;
    for (const c of COSAS) {
      const s = this.sitio(c), a = this.asidero(c, _a), dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz) || 1;
      let d = Math.hypot(s.x - p.x, s.z - p.z) - .30 * (-Math.sin(this.q.rumbo) * dx - Math.cos(this.q.rumbo) * dz) / l;
      // Her lamp is behind her curtain: drawn shut, there is nothing to press.
      if (c === "lectura" && this.estado.cortinas[0]!.v < .25) d += 9;
      // Of two bunks one over the other, the low one unless she looks up for the other.
      if (c === "cortina1" || c === "cortina3") d += .06;
      if (d < nota) { nota = d; mejor = c; }
    }
    return mejor;
  }
  usar(): void {
    if (this.uso) { this.suelta = true; return; } const c = this.aMano(); if (!c || !this.q.apoyada) return; this.empezar(c);
  }
  /** Does this very thing, wherever she is. */
  empezar(c: Cosa): void { this.uso = c; this.sostiene = this.t = this.llega = 0; this.suelta = this.esta = false; this.fase = "va"; this.junta = this.parada = this.sinAvance = 0; this.cerca = 99; }
  /** Walking away is letting go. */
  dejar(dt: number, anda: boolean): void { this.sostiene = anda ? this.sostiene + dt : 0; if (this.uso && this.sostiene > .15) this.suelta = true; }
  fin(): void { if (this.uso) { const m = this.mueve(this.uso); m.ritmo = 1; } this.uso = null; this.fase = ""; this.llega = 0; }
  private toma(dt: number, si: boolean): void { this.llega = Math.min(1, Math.max(0, this.llega + dt / .34 * (si ? 1 : -1))); }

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

  /** The way there goes by the middle: straight across she would catch on the corner of a bunk. */
  private paso(s: Sitio): Sitio {
    const p = this.q.pos;
    if (Math.abs(p.x) > .57 && Math.abs(p.z - s.z) > .12) return { x: Math.sign(p.x) * .42, z: p.z, rumbo: s.rumbo };
    if (Math.abs(s.x) > .62 && Math.abs(p.z - s.z) > .07) return { x: Math.sign(s.x) * .42, z: s.z, rumbo: s.rumbo };
    return s;
  }
  /** Before her pose. Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q; q.manos.D = q.manos.I = null; const c = this.uso; let inclina = 0, encara: number | undefined; if (!c) { q.inclina = q.baja = 0; return undefined; } this.t += dt;
    const m = this.mueve(c), viaja = this.cortina(c) >= 0 || c === "tapa", s = this.sitio(c), t = this.fase === "va" ? this.paso(s) : s, r = this.a(t, dt, this.fase === "va" ? .62 : .75, pide); encara = r.encara; if (t !== s) r.listo = false;
    if (this.fase === "va") {
      this.toma(dt, r.listo && !this.suelta);
      if (r.listo && this.llega >= 1) {
        this.fase = "hace"; this.t = 0; m.meta = m.meta > .5 && !this.enCamino(m) ? 0 : m.meta < .5 && !this.enCamino(m) ? 1 : m.meta;
        // A curtain or cover left halfway goes to the far end from where it is nearest.
        if (viaja) m.meta = m.v > .5 ? 0 : 1;
        this.ocurre(viaja ? (c === "tapa" ? (m.meta ? "destapa" : "tapa") : "corre") : c === "luz" ? "luz" : c === "lectura" ? "lectura" : m.meta ? "aireAbre" : "aireCierra");
      } else if (this.suelta && this.llega <= 0) this.fin();
    } else if (this.fase === "hace") {
      if (viaja) {
        // It goes only as fast as she goes with it.
        const lejos = Math.hypot(s.x - q.pos.x, s.z - q.pos.z); m.ritmo = Math.min(1, Math.max(.05, 1.2 - lejos / .18));
        if (this.suelta) { m.meta = m.v; this.fase = "acaba"; } else if (m.v === m.meta || this.t > 9) { this.fase = "acaba"; m.ritmo = 1; }
      } else if (this.t > .9) this.fase = "acaba";
    } else { this.toma(dt, false); if (this.llega <= 0) { this.fin(); return encara; } }
    // Her hand on it: the palm round a bar that stands up, the fingers towards where she looks.
    const p = this.asidero(c, _a), mira = new Vector3(-Math.sin(s.rumbo), 0, -Math.cos(s.rumbo));
    const barra = c === "lectura" || c === "rejilla" ? new Vector3(1, 0, 0) : c === "tapa" ? new Vector3(0, 0, 1) : Y.clone();
    const dedos = (c === "lectura" ? new Vector3(0, -.2, 1) : mira.clone()).applyAxisAngle(Y, -q.rumbo).normalize(), b = barra.applyAxisAngle(Y, -q.rumbo).normalize();
    if (b.y < -.05 || (Math.abs(b.y) <= .05 && b.x > 0)) b.negate(); dedos.addScaledVector(b, -dedos.dot(b)).normalize();
    // Only once she is nearly there: a hand stretched across the room would be worse than none.
    const junto = Math.min(1, Math.max(0, (.45 - Math.hypot(p.x - q.pos.x, p.z - q.pos.z) + .25) / .25));
    q.manos.D = q.empunar("D", q.alCuerpo(p.clone()), dedos, b, .011, this.llega * junto);
    q.mira.lerp(q.alCuerpo(_a.clone()).sub(q.e.P("cabeza")).normalize(), .65 * this.llega).normalize();
    inclina = (p.y < .9 ? .14 + (.9 - p.y) * .25 : .05) * this.llega;
    const k = Math.min(1, dt * 7); q.inclina += (inclina - q.inclina) * k; q.baja += ((p.y < .72 ? .05 : 0) * this.llega - q.baja) * k; return encara;
  }
  private enCamino(m: Mueve): boolean { return m.v !== m.meta; }
}
