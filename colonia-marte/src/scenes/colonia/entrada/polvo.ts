/** The dust of Mars on her suit: brushed off it falls, goes through the grate or lies on the floor, and the vacuum takes it. No scene, no objects made per frame, no mass lost. */
import { G, MAMPARO, PRESION, R, REJILLA } from "./medidas";

export type Zona = "botas" | "piernas" | "brazos" | "torso" | "mochila";
export const ZONAS: readonly Zona[] = ["botas", "piernas", "brazos", "torso", "mochila"];
/**
 * Grams on each zone when it is as dirty as it gets (34 g in all). [S]: no figure was found for the mass that stuck to an Apollo suit
 * (NTRS 20090015239 and NASA/TP-2006-213726 describe it without weighing it), so this is chosen to be seen and played with.
 */
export const CAPACIDAD: Readonly<Record<Zona, number>> = { botas: 12, piernas: 10, brazos: 4, torso: 5, mochila: 3 };
/** How dirty she comes in. */
export const LLEGA: Readonly<Record<Zona, number>> = { botas: 1, piernas: .85, brazos: .6, torso: .45, mochila: .35 };
/** At most this many grains, each one a clump of about GRANO grams. */
export const MAX_GRANOS = 400, GRANO = .1;
/** Cells of the tray under the grate, and the height of its bottom [D]. */
export const BANDEJA = { nx: 12, nz: 10, y: -.05 } as const;
/** Density of loose dust, g/cm3 [S]. */
export const DENSIDAD = 1.2;
/** Reach of the vacuum nozzle, metres. */
export const ALCANCE = .25;
/** Drag of the air of the house on a clump, per second: it then settles at G / ARRASTRE = 0.6 m/s. It falls with the pressure. */
export const ARRASTRE = 6;
const LIBRE = 0, CAE = 1, QUIETO = 2, FIJO = 1 / 120;
const CELDA_X = 2 * REJILLA.medioX / BANDEJA.nx, CELDA_Z = 2 * REJILLA.medioZ / BANDEJA.nz;
/** Grams that make one millimetre in a cell. */
const POR_MM = CELDA_X * CELDA_Z * 1e-3 * DENSIDAD * 1e6;

export type Punto = { x: number; y: number; z: number };
/** Grams. `volando` counts the grains in the air and what is about to leave the brush; `piso` the grains lying outside the grate. */
export type Masas = { traje: number; aire: number; volando: number; piso: number; bandeja: number; aspirado: number; total: number };

export class Polvo {
  /** x, y, z of each grain, and its radius in metres (0: not there). Ready for an InstancedMesh. */
  readonly posiciones = new Float32Array(MAX_GRANOS * 3);
  readonly tamanos = new Float32Array(MAX_GRANOS);
  /** Depth of the dust in each cell of the tray, millimetres, row by row (z) from -x, -z. */
  readonly alturas = new Float32Array(BANDEJA.nx * BANDEJA.nz);
  private readonly vel = new Float32Array(MAX_GRANOS * 3);
  private readonly pos = new Float64Array(MAX_GRANOS * 3);
  private readonly masa = new Float64Array(MAX_GRANOS);
  private readonly estado = new Uint8Array(MAX_GRANOS);
  private readonly celdas = new Float64Array(BANDEJA.nx * BANDEJA.nz);
  private readonly traje: Record<Zona, number>;
  private readonly inicial: number;
  private readonly resto: Masas = { traje: 0, aire: 0, volando: 0, piso: 0, bandeja: 0, aspirado: 0, total: 0 };
  private pendiente = 0;
  private aire = 0;
  private aspirado = 0;
  private presion: number = PRESION.marte;
  private turno = 0;
  private semilla: number;

  constructor(semilla = 1) {
    this.semilla = semilla >>> 0;
    this.traje = { ...LLEGA };
    let t = 0;
    for (const z of ZONAS) t += this.traje[z] = LLEGA[z] * CAPACIDAD[z];
    this.inicial = t;
  }

  /** 0 to 1: how dirty a zone is. */
  nivel(zona: Zona): number { return this.traje[zona] / CAPACIDAD[zona]; }
  /** 0 as she came in, 1 with nothing left on the suit. */
  limpio(): number { let t = 0; for (const z of ZONAS) t += this.traje[z]; return Math.max(0, Math.min(1, 1 - t / this.inicial)); }

  /** As it was left another day: what is missing from the suit was already taken away. */
  dejar(limpio: number): void { for (const z of ZONAS) { const sale = this.traje[z] * limpio; this.traje[z] -= sale; this.aspirado += sale; } }

  /** The same object every time. */
  resumen(): Readonly<Masas> {
    const r = this.resto;
    r.traje = r.piso = r.bandeja = 0; r.volando = this.pendiente; r.aire = this.aire; r.aspirado = this.aspirado;
    for (const z of ZONAS) r.traje += this.traje[z];
    for (let i = 0; i < MAX_GRANOS; i++) if (this.estado[i] === CAE) r.volando += this.masa[i]!; else if (this.estado[i] === QUIETO) r.piso += this.masa[i]!;
    for (let i = 0; i < this.celdas.length; i++) r.bandeja += this.celdas[i]!;
    r.total = r.traje + r.aire + r.volando + r.piso + r.bandeja + r.aspirado;
    return r;
  }

  /** The brush works on a zone: `pos` where the bristles are, `dir` the way of the stroke. */
  cepillar(zona: Zona, dt: number, pos: Punto, dir: Punto): void {
    const antes = this.traje[zona];
    if (!(dt > 0) || antes <= 0) return;
    // dm/dt = -(.6 m + .08 full): a full zone is clean in about 3.5 s of brushing.
    const b = .6, c = .08 * CAPACIDAD[zona] / b, queda = Math.max(0, (antes + c) * Math.exp(-b * dt) - c), sale = antes - queda;
    this.traje[zona] = queda;
    const fino = sale * .25 * Math.min(1, this.presion / PRESION.casa);     // the finest stays in the air, if there is air
    this.aire += fino; this.pendiente += sale - fino;
    const largo = Math.hypot(dir.x, dir.y, dir.z) || 1;
    while (this.pendiente >= GRANO || (queda === 0 && this.pendiente > 1e-12)) {
      const m = Math.min(GRANO, this.pendiente);
      const sale1 = this.soltar(
        pos.x + (this.azar() - .5) * .08, pos.y + (this.azar() - .5) * .08, pos.z + (this.azar() - .5) * .08,
        dir.x / largo * .45 + (this.azar() - .5) * .3, dir.y / largo * .45 + (this.azar() - .3) * .3, dir.z / largo * .45 + (this.azar() - .5) * .3, m);
      if (!sale1) break;
      this.pendiente -= m;
    }
  }

  /** One grain into the air (cepillar uses it). False if there is no room for it. */
  soltar(x: number, y: number, z: number, vx: number, vy: number, vz: number, gramos: number): boolean {
    const i = this.hueco();
    if (i < 0) return false;
    this.estado[i] = CAE; this.masa[i] = gramos;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = Math.max(0, y); this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.pintar(i);
    return true;
  }

  paso(dt: number, presion: number): void {
    this.presion = presion;
    if (!(dt > 0)) return;
    // The fine dust settles, and the air going down through the grate takes it to the tray [D].
    if (this.aire > 0) {
      const cae = this.aire < 1e-4 ? this.aire : this.aire * -Math.expm1(-dt / 20), parte = cae / this.celdas.length;
      this.aire -= cae;
      for (let k = 0; k < this.celdas.length; k++) this.echar(k, parte);
    }
    const n = Math.max(1, Math.ceil(dt / FIJO - 1e-6)), h = dt / n, k = ARRASTRE * Math.max(0, presion) / PRESION.casa;
    // Exact fall with linear drag, so that the path does not depend on the step.
    const e = Math.exp(-k * h), f = k > 1e-9 ? -Math.expm1(-k * h) / k : h, fin = k > 1e-9 ? -G / k : 0, flota = .5 * Math.min(1, presion / PRESION.casa) * Math.sqrt(h);
    for (let s = 0; s < n; s++) for (let i = 0; i < MAX_GRANOS; i++) if (this.estado[i] === CAE) this.caer(i, h, k, e, f, fin, flota);
  }

  /** The nozzle at `pos` for `dt` seconds: grains and tray dust within ALCANCE go in. */
  aspirar(pos: Punto, dt: number): void {
    if (!(dt > 0)) return;
    for (let i = 0; i < MAX_GRANOS; i++) {
      if (this.estado[i] === LIBRE) continue;
      const a = i * 3, dx = pos.x - this.pos[a]!, dy = pos.y - this.pos[a + 1]!, dz = pos.z - this.pos[a + 2]!, d = Math.hypot(dx, dy, dz);
      if (d > ALCANCE) continue;
      const corre = (.5 + 2.5 * (1 - d / ALCANCE)) * dt;
      if (d <= corre + .03) { this.aspirado += this.masa[i]!; this.quitar(i); continue; }
      this.estado[i] = CAE;
      this.pos[a] = this.pos[a]! + dx / d * corre; this.pos[a + 1] = this.pos[a + 1]! + dy / d * corre; this.pos[a + 2] = this.pos[a + 2]! + dz / d * corre;
      this.vel[a] = this.vel[a + 1] = this.vel[a + 2] = 0;
      this.pintar(i);
    }
    for (let k = 0; k < this.celdas.length; k++) {
      const m = this.celdas[k]!;
      if (m <= 0) continue;
      const x = REJILLA.x - REJILLA.medioX + (k % BANDEJA.nx + .5) * CELDA_X, z = REJILLA.z - REJILLA.medioZ + (Math.floor(k / BANDEJA.nx) + .5) * CELDA_Z;
      const cerca = 1 - Math.hypot(pos.x - x, pos.y - BANDEJA.y, pos.z - z) / ALCANCE;
      if (cerca <= 0) continue;
      const va = Math.min(m, (.05 + 4 * m) * cerca * dt);
      this.celdas[k] = m - va; this.aspirado += va; this.alturas[k] = this.celdas[k]! / POR_MM;
    }
    const fino = this.aire * -Math.expm1(-dt * .15);
    this.aire -= fino; this.aspirado += fino;
  }

  private caer(i: number, h: number, k: number, e: number, f: number, fin: number, flota: number) {
    const a = i * 3, v = this.vel, p = this.pos;
    let vx = v[a]!, vz = v[a + 2]!;
    const vy = v[a + 1]!;
    let x = p[a]! + vx * f, z = p[a + 2]! + vz * f;
    const y = p[a + 1]! + (k > 1e-9 ? fin * h + (vy - fin) * f : vy * h - G * h * h / 2);
    v[a + 1] = k > 1e-9 ? fin + (vy - fin) * e : vy - G * h;
    vx *= e; vz *= e;
    if (flota > 1e-3) { vx += (this.azar() - .5) * flota; vz += (this.azar() - .5) * flota; }
    // The wall and the parting wall stop it.
    const r = Math.hypot(x, z), tope = R - .03;
    if (r > tope) { x *= tope / r; z *= tope / r; vx = vz = 0; }
    const muro = MAMPARO.z + MAMPARO.grueso / 2 + .01;
    if (z < muro) { z = muro; vz = 0; }
    v[a] = vx; v[a + 2] = vz; p[a] = x; p[a + 1] = y; p[a + 2] = z;
    if (y <= 0) {
      const cx = Math.floor((x - REJILLA.x + REJILLA.medioX) / CELDA_X), cz = Math.floor((z - REJILLA.z + REJILLA.medioZ) / CELDA_Z);
      if (cx >= 0 && cx < BANDEJA.nx && cz >= 0 && cz < BANDEJA.nz) {
        // Between the bars and on down to the tray.
        if (y <= BANDEJA.y) { this.echar(cz * BANDEJA.nx + cx, this.masa[i]!); this.quitar(i); return; }
      } else { p[a + 1] = 0; v[a] = v[a + 1] = v[a + 2] = 0; this.estado[i] = QUIETO; }
    }
    this.pintar(i);
  }

  private echar(k: number, gramos: number) { this.celdas[k] = this.celdas[k]! + gramos; this.alturas[k] = this.celdas[k]! / POR_MM; }
  private pintar(i: number) {
    const a = i * 3;
    this.posiciones[a] = this.pos[a]!; this.posiciones[a + 1] = this.pos[a + 1]!; this.posiciones[a + 2] = this.pos[a + 2]!;
    this.tamanos[i] = .006 * Math.cbrt(this.masa[i]! / GRANO);
  }
  private quitar(i: number) { this.estado[i] = LIBRE; this.masa[i] = 0; this.tamanos[i] = 0; }

  /** A free slot; with none, two clumps lying close become one. */
  private hueco(): number {
    for (let n = 0; n < MAX_GRANOS; n++) { const i = (this.turno + n) % MAX_GRANOS; if (this.estado[i] === LIBRE) { this.turno = i + 1; return i; } }
    let viejo = -1;
    for (let n = 0; n < MAX_GRANOS && viejo < 0; n++) { const i = (this.turno + n) % MAX_GRANOS; if (this.estado[i] === QUIETO) viejo = i; }
    if (viejo < 0) return -1;
    let otro = -1, corta = Infinity;
    for (let j = 0; j < MAX_GRANOS; j++) {
      if (j === viejo || this.estado[j] !== QUIETO) continue;
      const d = (this.pos[j * 3]! - this.pos[viejo * 3]!) ** 2 + (this.pos[j * 3 + 2]! - this.pos[viejo * 3 + 2]!) ** 2;
      if (d < corta) { corta = d; otro = j; }
    }
    if (otro < 0) return -1;
    this.masa[otro] = this.masa[otro]! + this.masa[viejo]!; this.pintar(otro); this.quitar(viejo); this.turno = viejo + 1;
    return viejo;
  }

  /** mulberry32 */
  private azar(): number {
    let t = (this.semilla = (this.semilla + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
