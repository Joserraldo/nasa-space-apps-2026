/**
 * The soft part of the house as cloth: points with weight, joined by threads that do not stretch, that fall at 3.71 m/s2, lie on the ground, and are pushed by the air
 * inside. Nothing says how it must look on the way: half full it leans and sways, full it is a drum. (Position based dynamics with small steps, Macklin and others, 2019.)
 *
 * It travels as the real ones do, pleated like a bellows and tied, nearly as wide as it will be and a third as long. Each pleat stays behind the one before it, and each
 * ring keeps its order round the middle: a sheet that does both cannot cross itself, whatever the air does to it.
 *
 * One half is worked out, from the keel to the crown; the other is its mirror. Axes of the house: x to the side, y up, z towards the door.
 */
import { GRAVEDAD as G } from "../../game/fisica-marte";
export const NU = 33, NS = 78, RADIO = 1.72, EJE = 1.78, BOCA = 2.3, RECTO = 4.2, FONDO = 1.45, POLO = .30;
const /** Kilos for each square metre: many layers, and still light here. */ PESO = 3.0, DE = Math.PI / 180;

/** Outline of the full house, by the way walked along the cloth from the mouth: radius and place along the axis. */
const PERFIL = (() => {
  const p: [number, number][] = [[RADIO, BOCA], [RADIO, BOCA - RECTO]], n = 60, fin = Math.acos((POLO / RADIO) ** (1 / .8));
  for (let k = 1; k <= n; k++) { const a = fin * k / n; p.push([RADIO * Math.cos(a) ** .8, BOCA - RECTO - FONDO * Math.sin(a) ** .92]); }
  const s = [0]; for (let k = 1; k < p.length; k++) s.push(s[k - 1]! + Math.hypot(p[k]![0] - p[k - 1]![0], p[k]![1] - p[k - 1]![1])); return { p, s, largo: s[s.length - 1]! };
})();
export const LARGO = PERFIL.largo, DS = LARGO / (NS - 1);
export function perfil(s: number): { r: number; z: number } { const { p, s: q } = PERFIL; let k = 1; while (k < q.length - 1 && q[k]! < s) k++; const t = Math.min(1, Math.max(0, (s - q[k - 1]!) / (q[k]! - q[k - 1]!))); return { r: p[k - 1]![0] + (p[k]![0] - p[k - 1]![0]) * t, z: p[k - 1]![1] + (p[k]![1] - p[k - 1]![1]) * t }; }
/** A place of the full house: `u` 0 at the keel and 1 at the crown, `s` metres from the mouth. */
export function lleno(u: number, s: number): [number, number, number] { const { r, z } = perfil(s), a = (-90 + 180 * u) * DE; return [Math.cos(a) * r, EJE + Math.sin(a) * r, z]; }

/** Middle of the window: way up, and metres from the mouth. */
export const VENTANA = { u: (28 + 90) / 180, s: 2.45 } as const;

/** Half pleats, as metres of cloth from the mouth: a collar that stays flat, then in and out by turns. The one that carries the windows is as deep as their frame. */
const COLLAR = .30, VENTANA_ALTO = .44, DOBLEZ = .27, CAE = .21;
const PLIEGUES = (() => {
  const l: number[] = [COLLAR], a = VENTANA.s - VENTANA_ALTO / 2, n = 2 * Math.round((a - COLLAR) / DOBLEZ / 2); for (let k = 1; k <= n; k++) l.push(COLLAR + (a - COLLAR) * k / n);
  l.push(a + VENTANA_ALTO, a + 2 * VENTANA_ALTO); const b = a + 2 * VENTANA_ALTO, fin = LARGO - (RADIO - POLO) / Math.cos(.06), m = Math.max(2, 2 * Math.round((fin - b) / DOBLEZ / 2)); for (let k = 1; k <= m; k++) l.push(b + (fin - b) * k / m); return l;
})();
/** Radius and place along the axis of the pleated cloth, `s` metres from the mouth. The end lies flat, like a lid. */
function plegada(s: number): { r: number; z: number } {
  let r = RADIO, z = BOCA - Math.min(s, COLLAR); for (let k = 1; k < PLIEGUES.length && s > PLIEGUES[k - 1]!; k++) { const d = Math.min(s, PLIEGUES[k]!) - PLIEGUES[k - 1]!; r += (k & 1 ? -1 : 1) * d * Math.sqrt(1 - CAE * CAE); z -= d * CAE; }
  const d = s - PLIEGUES[PLIEGUES.length - 1]!; return d > 0 ? { r: r - d * Math.cos(.06), z: z - d * Math.sin(.06) } : { r, z };
}
export class Tela {
  readonly n = NU * NS; readonly pos = new Float32Array(NU * NS * 3); readonly norma = new Float32Array(NU * NS * 3);
  private ant = new Float32Array(NU * NS * 3); private vel = new Float32Array(NU * NS * 3); private w = new Float32Array(NU * NS); private area = new Float32Array(NU * NS); private junto = new Float32Array(NS); private forma: Float32Array;
  private a: Uint16Array; private b: Uint16Array; private l0: Float32Array; private suave: Float32Array; /** Threads that only pull: cloth gathers, it does not push. */ private tira: Uint8Array; private pega: { a: number; b: number; l: number; k: number; viva: boolean }[] = [];
  /** Air inside, as the cubic metres it fills without pushing. */ aire = 0; volumen = 0; /** Pascals that push the cloth now; below zero it is Mars that pushes: a closed bag does not grow without air. */ empuje = 0; /** 0 to 1, once it is being filled to live in. Air at real pressure makes a drum of the cloth, that answers to its own shape and no longer to its weight; done with threads it would ask for millions of steps, so here the shape itself pulls. */ rigidez = 0; readonly cabe: number; /** Folds that have just come unstuck. */ sueltos = 0; vivo = 0;
  constructor() {
    const { pos, w } = this, a: number[] = [], b: number[] = [], l: number[] = [], c: number[] = [], f: number[] = [], doblan: number[] = [], id = (i: number, j: number) => j * NU + i;
    for (let j = 0; j < NS; j++) for (let i = 0; i < NU; i++) { const k = id(i, j), p = lleno(i / (NU - 1), j * DS), r = perfil(j * DS).r; pos.set(p, k * 3); w[k] = j === 0 ? 0 : 1 / (PESO * DS * r * Math.PI / (NU - 1) * (i === 0 || i === NU - 1 ? .5 : 1)); }
    // The end plate is metal: its ring keeps its shape and weighs.
    for (let i = 0; i < NU; i++) w[id(i, NS - 1)] = 1 / 1.1;
    const une = (p: number, q: number, blando: number, tira = 0) => { f.push(tira); a.push(p); b.push(q); l.push(Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!)); c.push(blando); };
    for (let j = 1; j < NS; j++) for (let i = 0; i < NU; i++) {
      une(id(i, j - 1), id(i, j), 0); if (i) { une(id(i - 1, j), id(i, j), 0, 1); une(id(i - 1, j - 1), id(i, j), 2e-4, 1); une(id(i, j - 1), id(i - 1, j), 2e-4, 1); }
      if (j > 1) { doblan.push(a.length); une(id(i, j - 2), id(i, j), 9e-2); } if (i > 1) une(id(i - 2, j), id(i, j), 8e-3);
    }
    for (let i = 0; i + 8 < NU; i += 2) une(id(i, NS - 1), id(i + 8, NS - 1), 0); for (let i = 0; i + 16 < NU; i += 4) une(id(i, NS - 1), id(i + 16, NS - 1), 0);
    // The windows have a stiff frame: that patch keeps its shape whatever the rest does.
    { const ci = Math.round(VENTANA.u * (NU - 1)), cj = Math.round(VENTANA.s / DS), q = [-2, 0, 2].flatMap((x) => [-2, 0, 2].map((y) => id(ci + x, cj + y))); for (let m = 0; m < q.length; m++) for (let k = m + 1; k < q.length; k++) une(q[m]!, q[k]!, 0); }
    this.forma = pos.slice(); this.a = Uint16Array.from(a); this.b = Uint16Array.from(b); this.l0 = Float32Array.from(l); this.suave = Float32Array.from(c); this.tira = Uint8Array.from(f); this.doblan = Uint16Array.from(doblan); this.llano = Float32Array.from(doblan, (k) => l[k]!); this.marca = this.llano.slice(); for (let j = 1; j < NS; j++) this.junto[j] = Math.min(.013, .6 * (pos[id(0, j - 1) * 3 + 2]! - pos[id(0, j) * 3 + 2]!), .7 * (plegada((j - 1) * DS).z - plegada(j * DS).z)); this.medir(); this.cabe = this.volumen;
  }
  /** Normals and the room there is inside. Only what looks to the side counts: the mouth and the middle plane do not. */
  private medir(): void {
    const { pos, norma, area } = this; let v = 0;
    for (let j = 0; j < NS; j++) for (let i = 0; i < NU; i++) {
      const k = j * NU + i, i0 = i ? k - 1 : k, i1 = i < NU - 1 ? k + 1 : k, j0 = j ? k - NU : k, j1 = j < NS - 1 ? k + NU : k, A = i0 * 3, B = i1 * 3, C = j0 * 3, D = j1 * 3;
      let ax = pos[B]! - pos[A]!, ay = pos[B + 1]! - pos[A + 1]!, az = pos[B + 2]! - pos[A + 2]!; const bx = pos[D]! - pos[C]!, by = pos[D + 1]! - pos[C + 1]!, bz = pos[D + 2]! - pos[C + 2]!;
      if (i === 0 || i === NU - 1) { ax *= 1; ay = 0; az = 0; }                                     // the mirror goes on straight across the middle
      const nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, l = Math.hypot(nx, ny, nz) || 1e-9, f = (j === 0 || j === NS - 1 ? .5 : .25) * (i === 0 || i === NU - 1 ? 1 : 1);
      norma[k * 3] = nx / l; norma[k * 3 + 1] = ny / l; norma[k * 3 + 2] = nz / l; area[k] = l * f; v += pos[k * 3]! * nx * f;
    }
    this.volumen = Math.max(.4, 2 * v);
  }
  /** As it was made: full, stretched and at rest. */
  extender(): void { this.pos.set(this.forma); this.vel.fill(0); this.pega = []; this.atada = 0; this.suelta = 9; this.medir(); this.aire = this.volumen; }
  /** Leaves it as it travels: pleated against the capsule and tied, each pleat stuck to the next. */
  plegar(): void {
    const { pos, vel } = this;
    for (let j = 1; j < NS; j++) { const { r, z } = plegada(j * DS); for (let i = 0; i < NU; i++) { const k = (j * NU + i) * 3, a = (-90 + 180 * i / (NU - 1)) * DE; pos[k] = Math.cos(a) * r; pos[k + 1] = EJE + Math.sin(a) * r; pos[k + 2] = z; } }
    vel.fill(0); this.pega = []; const en = (s: number) => Math.min(NS - 1, Math.round(s / DS));
    for (let m = 2; m + 2 < PLIEGUES.length; m += 2) for (let i = 1; i < NU; i += 4) { const p = en(PLIEGUES[m]!) * NU + i, q = en(PLIEGUES[m + 2]!) * NU + i, l = Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!); this.pega.push({ a: p, b: q, l: l + .02, k: 95 - 55 * m / PLIEGUES.length + 5 * (((Math.sin(m * 12.9 + i) * 43758.5) % 1 + 1) % 1), viva: true }); }
    const recuerda = () => this.doblan.forEach((c, k) => { const p = this.a[c]! * 3, q = this.b[c]! * 3; this.marca[k] = this.l0[c] = Math.hypot(pos[p]! - pos[q]!, pos[p + 1]! - pos[q + 1]!, pos[p + 2]! - pos[q + 2]!); });
    // Months in the packing: it finds its rest there, so that nothing springs when the straps give way.
    recuerda(); this.atada = 0; for (let t = 0; t < 25; t++) { this.suelta = 0; this.medir(); this.aire = this.volumen; this.paso(1 / 60, true); } recuerda(); vel.fill(0); this.suelta = 0;
    for (const e of this.pega) e.l = Math.hypot(pos[e.a * 3]! - pos[e.b * 3]!, pos[e.a * 3 + 1]! - pos[e.b * 3 + 1]!, pos[e.a * 3 + 2]! - pos[e.b * 3 + 2]!) + .02;
    this.medir(); this.aire = this.atada = this.volumen;
  }
  /** Cloth that has been folded for months remembers it: each crease opens little by little, and does not spring. */
  private doblan: Uint16Array; private llano: Float32Array; private marca: Float32Array; private suelta = 0;
  /** Air it was tied with: until there is more, the straps hold it still. */
  private atada = 0;
  /** Which way each ring looks: square to the line from its keel to its crown, taken over a few of them. */
  private ej = new Float32Array(NS * 2);
  private ejes(): void {
    const { pos, ej } = this, y = (j: number, i: number) => pos[(j * NU + i) * 3 + 1]!, z = (j: number, i: number) => pos[(j * NU + i) * 3 + 2]!, N = NU - 1, a = 5;
    let sy = 0, sz = 0; const suma = (j: number, f: number) => { if (j < 0 || j >= NS) return; sy += f * (y(j, N) - y(j, 0) + y(j, N - 5) - y(j, 5)); sz += f * (z(j, N) - z(j, 0) + z(j, N - 5) - z(j, 5)); };
    for (let j = 0; j < a; j++) suma(j, 1);
    for (let j = 0; j < NS; j++) { suma(j + a, 1); suma(j - a - 1, -1); const l = Math.max(Math.abs(sy), .4 * Math.hypot(sy, sz), 1e-6), t = Math.min(1.7, Math.max(-1.7, sz / l)), m = Math.hypot(1, t); ej[j * 2] = -t / m; ej[j * 2 + 1] = 1 / m; }
  }
  get pegados(): number { return this.pega.reduce((s, p) => s + (p.viva ? 1 : 0), 0); }
  /** One frame. */
  paso(dt: number, quieta = false): void {
    const { pos, ant, vel, w, norma, area, a, b, l0, suave, tira, pega, junto } = this, n = 6, h = dt / n, ih = 1 / h, sube = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); }; this.sueltos = 0;
    if (this.atada && this.aire <= this.atada + .01) { this.vivo = 0; return; } this.atada = 0; this.medir(); let vivo = 0;
    // The straps give way little by little, and a bag that is nearly full no longer swings: the more it is stretched, the more its own padding brakes it.
    this.suelta += dt; const peso = quieta ? 0 : G * sube(this.suelta / 1.4), lleno = sube((this.volumen / this.cabe - .80) / .14), roce = Math.exp(-h * (1.1 + 26 * (1 - sube(this.suelta / 1.1)) + 7 * lleno)), abre = Math.max(sube(this.suelta / 7), lleno); for (let k = 0; k < this.doblan.length; k++) l0[this.doblan[k]!] = this.marca[k]! + (this.llano[k]! - this.marca[k]!) * abre;
    for (let s = 0; s < n; s++) {
      if (s === 3) this.medir();
      const p = this.empuje = Math.min(900, Math.max(-70, (this.aire / this.volumen - 1) * 5200));
      for (let k = NU; k < this.n; k++) {
        const o = k * 3, f = p * area[k]! * w[k]! * h; let vx = vel[o]!, vy = vel[o + 1]!, vz = vel[o + 2]!;
        // Thick padding full of air: moving against its own face is what costs it.
        const vn = vx * norma[o]! + vy * norma[o + 1]! + vz * norma[o + 2]!, q = vn * Math.min(1, h * 3.2); vx -= norma[o]! * q; vy -= norma[o + 1]! * q; vz -= norma[o + 2]! * q;
        vx = (vx + norma[o]! * f) * roce; vy = (vy + norma[o + 1]! * f - peso * h) * roce; vz = (vz + norma[o + 2]! * f) * roce;
        ant[o] = pos[o]!; ant[o + 1] = pos[o + 1]!; ant[o + 2] = pos[o + 2]!; pos[o] = pos[o]! + vx * h; pos[o + 1] = pos[o + 1]! + vy * h; pos[o + 2] = pos[o + 2]! + vz * h;
      }
      for (let c = 0; c < a.length; c++) {
        const i = a[c]! * 3, j = b[c]! * 3, wi = w[a[c]!]!, wj = w[b[c]!]!, sw = wi + wj; if (sw === 0) continue;
        const dx = pos[i]! - pos[j]!, dy = pos[i + 1]! - pos[j + 1]!, dz = pos[i + 2]! - pos[j + 2]!, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; if (tira[c] && l <= l0[c]!) continue; const g = -(l - l0[c]!) / (sw + suave[c]! * ih * ih) / l;
        pos[i] = pos[i]! + dx * g * wi; pos[i + 1] = pos[i + 1]! + dy * g * wi; pos[i + 2] = pos[i + 2]! + dz * g * wi; pos[j] = pos[j]! - dx * g * wj; pos[j + 1] = pos[j + 1]! - dy * g * wj; pos[j + 2] = pos[j + 2]! - dz * g * wj;
      }
      for (const e of pega) {
        if (!e.viva) continue; const i = e.a * 3, j = e.b * 3, dx = pos[i]! - pos[j]!, dy = pos[i + 1]! - pos[j + 1]!, dz = pos[i + 2]! - pos[j + 2]!, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; if (l <= e.l) continue;
        const wi = w[e.a]!, wj = w[e.b]!, g = (l - e.l) / (wi + wj + 2e-3 * ih * ih), fuerza = g * ih * ih; if (fuerza > e.k && !quieta) { e.viva = false; this.sueltos++; continue; } const m = g / l; if (!quieta) e.k -= fuerza * .12 * h;                                     // stuck cloth creeps
        pos[i] = pos[i]! - dx * m * wi; pos[i + 1] = pos[i + 1]! - dy * m * wi; pos[i + 2] = pos[i + 2]! - dz * m * wi; pos[j] = pos[j]! + dx * m * wj; pos[j + 1] = pos[j + 1]! + dy * m * wj; pos[j + 2] = pos[j + 2]! + dz * m * wj;
      }
      if (this.rigidez > 0) { const q = 1 - Math.exp(-h * 5 * this.rigidez), f = this.forma; for (let o = NU * 3; o < f.length; o++) pos[o] = pos[o]! + (f[o]! - pos[o]!) * q; }
      // Round each ring the points keep their order about its middle...
      for (let j = 1; j < NS - 1; j++) {
        const q = j * NU, cy = (pos[q * 3 + 1]! + pos[(q + NU - 1) * 3 + 1]!) / 2;
        for (let i = 0; i < NU - 1; i++) { const A = (q + i) * 3, B = A + 3, ax = pos[A]!, ay = pos[A + 1]! - cy, bx = pos[B]!, by = pos[B + 1]! - cy, c = ax * by - ay * bx - .004; if (c >= 0) continue; const g = -c / (ax * ax + ay * ay + bx * bx + by * by + 1e-6); pos[A] = ax + by * g; pos[A + 1] = pos[A + 1]! - bx * g; pos[B] = bx - ay * g; pos[B + 1] = pos[B + 1]! + ax * g; }
      }
      // ...and along the cloth each one stays behind the one before, looking the way that part of the house leans.
      this.ejes(); const { ej } = this;
      for (let k = NU; k < this.n; k++) { const j = (k / NU) | 0, ey = ej[j * 2]!, ez = ej[j * 2 + 1]!, o = k * 3, p = o - NU * 3, d = (pos[o + 1]! - pos[p + 1]!) * ey + (pos[o + 2]! - pos[p + 2]!) * ez + junto[j]!; if (d > 0) { const u = w[k - NU]!, v = w[k]!, m = d / (u + v); pos[p + 1] = pos[p + 1]! + m * u * ey; pos[p + 2] = pos[p + 2]! + m * u * ez; pos[o + 1] = pos[o + 1]! - m * v * ey; pos[o + 2] = pos[o + 2]! - m * v * ez; } }
      for (let k = NU; k < this.n; k++) {
        const o = k * 3, i = k % NU; if (i === 0 || i === NU - 1 || pos[o]! < 0) pos[o] = 0;
        // It lies on the ground, the upper side over the lower one, and drags on it.
        const piso = .045 + .075 * i / (NU - 1); if (pos[o + 1]! < piso) { pos[o + 1] = piso; const r = .10; pos[o] = pos[o]! - (pos[o]! - ant[o]!) * r; pos[o + 2] = pos[o + 2]! - (pos[o + 2]! - ant[o + 2]!) * r; }
        vel[o] = (pos[o]! - ant[o]!) * ih; vel[o + 1] = (pos[o + 1]! - ant[o + 1]!) * ih; vel[o + 2] = (pos[o + 2]! - ant[o + 2]!) * ih; { const l = Math.hypot(vel[o]!, vel[o + 1]!, vel[o + 2]!); if (l > 3.5) { const q = 3.5 / l; vel[o] = vel[o]! * q; vel[o + 1] = vel[o + 1]! * q; vel[o + 2] = vel[o + 2]! * q; } } if (s === n - 1) vivo += vel[o]! ** 2 + vel[o + 1]! ** 2 + vel[o + 2]! ** 2;
      }
    }
    this.vivo = Math.sqrt(vivo / this.n);
  }
  /** Highest point of the crown and how far back the end is: for the tests and for who looks at it. */
  medidas(): { alto: number; fondo: number } { let alto = 0; for (let j = 8; j < NS; j++) alto = Math.max(alto, this.pos[(j * NU + NU - 1) * 3 + 1]!); return { alto, fondo: this.pos[((NS - 1) * NU + 16) * 3 + 2]! }; }
}
