/** What she does in the shelter with her hands: pulls a rolled bag down, hooks it, opens its tap and turns to see the meter go down. */
import { Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import type { Estado } from "./estado";
import { rodeo } from "./lugar";
import { BARRA, CELDAS, COLUMNAS, enColumna, LLAVE, MEDIDOR, sitioDe, type Sitio } from "./medidas";

export type SucesoAccion = "toma" | "engancha" | "abre" | "llena";
const Y = new Vector3(0, 1, 0), RITMO = 1 / .34;
const suave = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export class Acciones {
  /** The column she works, or null. */
  uso: number | null = null;
  fase: "" | "va" | "baja" | "abre" | "mira" | "acaba" = "";
  /** How much each hand is there, 0 to 1. */
  readonly llega = { D: 0, I: 0 };
  private t = 0; private suelta = false; private sostiene = 0;
  constructor(private q: Caminante, readonly estado: Estado, private ocurre: (s: SucesoAccion) => void) {}
  get ocupada(): boolean { return this.uso !== null; }
  /** The column whose bar she holds: it does not go up by itself. */
  get tiene(): number { return this.uso !== null && (this.fase === "baja" || this.fase === "abre") ? this.uso : -1; }

  /** Bar of a column, where a hand takes it: 1 right, -1 left. */
  enBarra(i: number, lado: 1 | -1, salida = new Vector3()): Vector3 { const c = this.estado.columnas[i]!; return salida.set(...enColumna(i, lado * BARRA.manos, BARRA.arriba + (BARRA.abajo - BARRA.arriba) * c.baja, BARRA.fuera)); }
  /** The tap where the hand holds it. */
  enLlave(i: number, salida = new Vector3()): Vector3 { const g = Math.PI / 2 * (1 - this.estado.columnas[i]!.llave), l = LLAVE.largo - .030; return salida.set(...enColumna(i, LLAVE.x - Math.sin(g) * l, LLAVE.y + Math.cos(g) * l, LLAVE.fuera)); }
  /** The nearest column that still wants water, what is in front of her first. */
  aMano(): number | null {
    if (this.uso !== null) return this.uso; const p = this.q.pos; let mejor: number | null = null, nota = .80;
    COLUMNAS.forEach((a, i) => {
      if (this.estado.columnas[i]!.llave > .5) return; const s = sitioDe(i), frente = -Math.sin(this.q.rumbo) * Math.sin(a) - Math.cos(this.q.rumbo) * Math.cos(a), d = Math.hypot(s.x - p.x, s.z - p.z) - .20 * frente; if (d < nota) { nota = d; mejor = i; }
    });
    return mejor;
  }
  usar(): void { if (this.uso !== null) { this.suelta = true; return; } const c = this.aMano(); if (c !== null && this.q.apoyada) this.empezar(c); }
  empezar(i: number): void { this.uso = i; this.enLlave_ = false; this.sostiene = this.t = this.llega.D = this.llega.I = 0; this.suelta = this.esta = false; this.fase = "va"; this.junta = this.parada = this.sinAvance = 0; this.cerca = 99; }
  /** Walking away is letting go. */
  dejar(dt: number, anda: boolean): void { this.sostiene = anda ? this.sostiene + dt : 0; if (this.uso !== null && this.sostiene > .15) this.suelta = true; }
  fin(): void { this.uso = null; this.fase = ""; this.llega.D = this.llega.I = 0; }
  /** Whether her right hand has gone over to the tap. */
  private enLlave_ = false;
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
    const q = this.q, i = this.uso; q.manos.D = q.manos.I = null; const k = Math.min(1, dt * 7);
    if (i === null) { q.inclina -= q.inclina * k; q.baja -= q.baja * k; return undefined; }
    this.t += dt; const c = this.estado.columnas[i]!, s = sitioDe(i), va = this.fase === "va" ? rodeo(q.pos, s) : s;
    const r = this.a(this.fase === "mira" || this.fase === "acaba" ? { x: q.pos.x, z: q.pos.z, rumbo: s.rumbo } : va, dt, .75, pide); let encara = r.encara; if (va !== s) { r.listo = false; encara = undefined; }
    const quiere = { D: 0, I: 0 };
    if (this.fase === "va") {
      if (r.listo && !this.suelta) quiere.D = quiere.I = 1; if (c.enganchada) { quiere.D = 0; }
      if (this.suelta && this.llega.I <= 0) { this.fin(); return encara; }
      else if (r.listo && !this.suelta && this.llega.I >= 1) { this.ocurre("toma"); this.pasa(c.enganchada ? "abre" : "baja"); }
    } else if (this.fase === "baja") {
      quiere.D = quiere.I = 1; if (this.suelta) this.pasa("acaba");
      else { c.baja = Math.min(1, c.baja + dt / 1.5 * Math.min(1, .35 + this.t * 2) * (c.baja > .85 ? .6 : 1)); if (c.baja >= 1) { c.enganchada = true; this.ocurre("engancha"); this.pasa("abre"); } }
    } else if (this.fase === "abre") {
      // Her left hand stays on the bar; the right one goes from it to the tap.
      quiere.I = 1; if (this.t > .40) this.enLlave_ = true; quiere.D = this.t > .22 && this.t < .40 ? 0 : 1; if (this.t <= .22) quiere.D = 0;
      if (this.suelta && c.llave < .5) this.pasa("acaba"); else if (this.t > .85) { if (c.llave <= 0) this.ocurre("abre"); c.llave = Math.min(1, c.llave + dt / .7); if (c.llave >= 1 && this.t > 1.75) this.pasa("mira"); }
    } else if (this.fase === "mira") {
      if (this.t > .35) encara = s.rumbo + Math.PI;
      if (this.suelta || c.agua >= CELDAS) this.pasa("acaba");
    } else { if (c.llave > .5) encara = s.rumbo + Math.PI; if (this.llega.D <= 0 && this.llega.I <= 0 && (this.t > .9 || this.suelta)) { this.fin(); return encara; } }
    for (const l of ["D", "I"] as const) this.llega[l] = Math.min(1, Math.max(0, this.llega[l] + dt * RITMO * (quiere[l] > .5 ? 1 : -1.6)));

    // Hands: both round the bar, thumbs towards each other; the right one then round the tap, thumb to its end.
    const mira = new Vector3(Math.sin(COLUMNAS[i]!), 0, Math.cos(COLUMNAS[i]!)).applyAxisAngle(Y, -q.rumbo), derecha = new Vector3(-mira.z, 0, mira.x), barra = this.enBarra(i, 1), p = new Vector3();
    const dedos = mira.clone().setY(.25 - .55 * c.baja).normalize();
    const enLlave = this.enLlave_; if (this.llega.D > 0 && !enLlave) q.manos.D = q.empunar("D", q.alCuerpo(barra.clone()), dedos, derecha.clone().negate(), .012, suave(this.llega.D));
    if (this.llega.D > 0 && enLlave) { const g = Math.PI / 2 * (1 - c.llave), eje = derecha.clone().multiplyScalar(-Math.sin(g)).setY(Math.cos(g)).normalize(), d = mira.clone().addScaledVector(eje, -mira.dot(eje)).normalize(); q.manos.D = q.empunar("D", q.alCuerpo(this.enLlave(i, p)), d, eje, .010, suave(this.llega.D)); }
    if (this.llega.I > 0) q.manos.I = q.empunar("I", q.alCuerpo(this.enBarra(i, -1, p)), dedos.clone(), derecha.clone(), .012, suave(this.llega.I));
    const w = Math.max(this.llega.D, this.llega.I), alto = this.fase === "abre" || c.enganchada ? LLAVE.y : barra.y, hondo = Math.min(1, Math.max(0, (BARRA.arriba - alto) / (BARRA.arriba - LLAVE.y)));
    // First to what she works, then to the meter over the bench.
    const mirado = this.fase === "mira" || this.fase === "acaba" ? p.set(0, MEDIDOR.y0 + .4, 0) : this.fase === "abre" && this.t > .3 ? this.enLlave(i, p) : p.copy(barra).lerp(this.enBarra(i, -1), .5);
    q.mira.lerp(q.alCuerpo(mirado.clone()).sub(q.e.P("cabeza")).normalize(), .8 * (this.fase === "mira" || this.fase === "acaba" ? suave(this.t * 1.5) : w)).normalize();
    q.inclina += ((.03 + .34 * hondo) * w - q.inclina) * k; q.baja += (.13 * hondo * w - q.baja) * k; return encara;
  }
}
