/**
 * The soft part of the house as cloth: points with weight, joined by threads that do not stretch, that fall at 3.71 m/s2, lie on the ground, and are pushed by the air
 * inside. Nothing says how it must look on the way: folded it is a heap, half full it leans and sways, full it is a drum. (Position based dynamics with small steps,
 * Macklin and others, 2019.)
 *
 * One half is worked out, from the keel to the crown; the other is its mirror. Axes of the house: x to the side, y up, z towards the door.
 */
export const NU = 33, NS = 78, RADIO = 1.72, EJE = 1.78, BOCA = 2.3, RECTO = 4.2, FONDO = 1.45, POLO = .30;
const G = 3.71, /** Kilos for each square metre: many layers, and still light here. */ PESO = 5.5, DE = Math.PI / 180;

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

/** Folds of the packing and the strength with which each one is stuck to the next. */
const DOBLES = 13, HOLGURA = .10;
export class Tela {
  readonly n = NU * NS; readonly pos = new Float32Array(NU * NS * 3); readonly norma = new Float32Array(NU * NS * 3);
  private ant = new Float32Array(NU * NS * 3); private vel = new Float32Array(NU * NS * 3); private w = new Float32Array(NU * NS); private area = new Float32Array(NU * NS); private tras = new Float32Array(NU); private forma: Float32Array;
  private a: Uint16Array; private b: Uint16Array; private l0: Float32Array; private suave: Float32Array; private pega: { a: number; b: number; l: number; k: number; viva: boolean }[] = [];
  /** Air inside, as the cubic metres it fills without pushing. */ aire = 0; volumen = 0; /** Pascals that push the cloth now. */ empuje = 0; /** 0 to 1, once it is being filled to live in. Air at real pressure makes a drum of the cloth, that answers to its own shape and no longer to its weight; done with threads it would ask for millions of steps, so here the shape itself pulls. */ rigidez = 0; readonly cabe: number; /** Folds that have just come unstuck. */ sueltos = 0; vivo = 0;
  constructor() {
    const { pos, w } = this, a: number[] = [], b: number[] = [], l: number[] = [], c: number[] = [], id = (i: number, j: number) => j * NU + i;
    for (let j = 0; j < NS; j++) for (let i = 0; i < NU; i++) { const k = id(i, j), p = lleno(i / (NU - 1), j * DS), r = perfil(j * DS).r; pos.set(p, k * 3); w[k] = j === 0 ? 0 : 1 / (PESO * DS * r * Math.PI / (NU - 1) * (i === 0 || i === NU - 1 ? .5 : 1)); }
    // The end plate is metal: its ring keeps its shape and weighs.
    for (let i = 0; i < NU; i++) w[id(i, NS - 1)] = 1 / 1.1;
    const une = (p: number, q: number, blando: number) => { a.push(p); b.push(q); l.push(Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!)); c.push(blando); };
    for (let j = 1; j < NS; j++) for (let i = 0; i < NU; i++) {
      une(id(i, j - 1), id(i, j), 0); if (i) { une(id(i - 1, j), id(i, j), 0); une(id(i - 1, j - 1), id(i, j), 2e-4); une(id(i, j - 1), id(i - 1, j), 2e-4); }
      if (j > 1) une(id(i, j - 2), id(i, j), 5e-2); if (i > 1) une(id(i - 2, j), id(i, j), 2e-2);
    }
    for (let i = 0; i + 8 < NU; i += 2) une(id(i, NS - 1), id(i + 8, NS - 1), 0); for (let i = 0; i + 16 < NU; i += 4) une(id(i, NS - 1), id(i + 16, NS - 1), 0);
    // The windows have a stiff frame: that patch keeps its shape whatever the rest does.
    { const ci = Math.round(VENTANA.u * (NU - 1)), cj = Math.round(VENTANA.s / DS), q = [-2, 0, 2].flatMap((x) => [-3, 0, 3].map((y) => id(ci + x, cj + y))); for (let m = 0; m < q.length; m++) for (let k = m + 1; k < q.length; k++) une(q[m]!, q[k]!, 0); }
    this.forma = pos.slice(); this.a = Uint16Array.from(a); this.b = Uint16Array.from(b); this.l0 = Float32Array.from(l); this.suave = Float32Array.from(c); this.medir(); this.cabe = this.volumen;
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
  /** Leaves it as it travels: empty, drawn back towards the capsule and folded, each fold stuck to the next. */
  plegar(hasta: number): void {
    const { pos, vel } = this;
    for (let j = 1; j < NS; j++) for (let i = 0; i < NU; i++) {
      // It starts as a low bag in pleats, and then is left to fall.
      const k = (j * NU + i) * 3, s = j * DS, q = s / LARGO, f = q * DOBLES * 2, d = Math.abs((f % 2) - 1), u = i / (NU - 1), baja = Math.min(1, s / .9), p = lleno(u, s), alto = .10 + .20 * u + .30 * d * (.4 + .6 * u);
      pos[k] = p[0] * (1 - .12 * baja * d); pos[k + 1] = p[1] * (1 - baja) + alto * baja; pos[k + 2] = BOCA - hasta * q - .02 * d;
    }
    vel.fill(0); this.aire = 0;
    for (let t = 0; t < 110; t++) { this.paso(1 / 60, true); for (let j = 1; j < NS; j++) for (let i = 0; i < NU; i++) { const k = (j * NU + i) * 3 + 2, tope = BOCA - hasta * (.25 + .75 * j / (NS - 1)); if (pos[k]! < tope) { pos[k] = tope; vel[k] = 0; } } }
    // Now it is stuck as it lies.
    const paso = LARGO / DOBLES / DS; this.pega = [];
    for (let m = 0; m < DOBLES; m++) for (let i = 1; i < NU; i += 4) { const p = Math.round((m + .1) * paso) * NU + i, q = Math.min(NS - 1, Math.round((m + 1.1) * paso)) * NU + i; if (p === q || p < NU) continue; const l = Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!); this.pega.push({ a: p, b: q, l: l + .02, k: 16 + 26 * (((Math.sin(m * 12.9 + 2) * 43758.5) % 1 + 1) % 1), viva: true }); }
    // Tied like this it finds its rest: nothing may spring out before there is air.
    this.firme = true; for (let t = 0; t < 70; t++) this.paso(1 / 60, true); this.firme = false; vel.fill(0);
  }
  private firme = false;
  get pegados(): number { return this.pega.reduce((s, p) => s + (p.viva ? 1 : 0), 0); }
  /** One frame. `quieta` packs it: more drag, no air. */
  paso(dt: number, quieta = false): void {
    const { pos, ant, vel, w, norma, area, a, b, l0, suave, pega, tras } = this, n = 6, h = dt / n, ih = 1 / h, roce = Math.exp(-h * (quieta ? 6 : .55)); this.sueltos = 0; this.medir(); let vivo = 0;
    for (let s = 0; s < n; s++) {
      if (s === 3) this.medir();
      const p = this.empuje = Math.min(900, Math.max(0, this.aire / this.volumen - 1) * 5200);
      for (let k = NU; k < this.n; k++) {
        const o = k * 3, f = p * area[k]! * w[k]! * h; let vx = vel[o]!, vy = vel[o + 1]!, vz = vel[o + 2]!;
        // Thick padding full of air: moving against its own face is what costs it.
        const vn = vx * norma[o]! + vy * norma[o + 1]! + vz * norma[o + 2]!, q = vn * Math.min(1, h * 1.6); vx -= norma[o]! * q; vy -= norma[o + 1]! * q; vz -= norma[o + 2]! * q;
        vx = (vx + norma[o]! * f) * roce; vy = (vy + norma[o + 1]! * f - G * h) * roce; vz = (vz + norma[o + 2]! * f) * roce;
        ant[o] = pos[o]!; ant[o + 1] = pos[o + 1]!; ant[o + 2] = pos[o + 2]!; pos[o] = pos[o]! + vx * h; pos[o + 1] = pos[o + 1]! + vy * h; pos[o + 2] = pos[o + 2]! + vz * h;
      }
      for (let c = 0; c < a.length; c++) {
        const i = a[c]! * 3, j = b[c]! * 3, wi = w[a[c]!]!, wj = w[b[c]!]!, sw = wi + wj; if (sw === 0) continue;
        const dx = pos[i]! - pos[j]!, dy = pos[i + 1]! - pos[j + 1]!, dz = pos[i + 2]! - pos[j + 2]!, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, g = -(l - l0[c]!) / (sw + suave[c]! * ih * ih) / l;
        pos[i] = pos[i]! + dx * g * wi; pos[i + 1] = pos[i + 1]! + dy * g * wi; pos[i + 2] = pos[i + 2]! + dz * g * wi; pos[j] = pos[j]! - dx * g * wj; pos[j + 1] = pos[j + 1]! - dy * g * wj; pos[j + 2] = pos[j + 2]! - dz * g * wj;
      }
      if (!quieta || this.firme) for (const e of pega) {
        if (!e.viva) continue; const i = e.a * 3, j = e.b * 3, dx = pos[i]! - pos[j]!, dy = pos[i + 1]! - pos[j + 1]!, dz = pos[i + 2]! - pos[j + 2]!, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; if (l <= e.l) continue;
        const wi = w[e.a]!, wj = w[e.b]!, g = (l - e.l) / (wi + wj + 2e-3 * ih * ih), fuerza = g * ih * ih; if (fuerza > e.k && !this.firme) { e.viva = false; this.sueltos++; continue; } const m = g / l; if (!this.firme) e.k -= fuerza * .30 * h;                                     // stuck cloth creeps
        pos[i] = pos[i]! - dx * m * wi; pos[i + 1] = pos[i + 1]! - dy * m * wi; pos[i + 2] = pos[i + 2]! - dz * m * wi; pos[j] = pos[j]! + dx * m * wj; pos[j + 1] = pos[j + 1]! + dy * m * wj; pos[j + 2] = pos[j + 2]! + dz * m * wj;
      }
      if (this.rigidez > 0) { const q = 1 - Math.exp(-h * 5 * this.rigidez), f = this.forma; for (let o = NU * 3; o < f.length; o++) pos[o] = pos[o]! + (f[o]! - pos[o]!) * q; }
      tras.fill(BOCA);
      for (let k = NU; k < this.n; k++) {
        const o = k * 3, i = k % NU; if (i === 0 || i === NU - 1) pos[o] = 0; else if (pos[o]! < .004 * Math.min(i, NU - 1 - i)) pos[o] = .004 * Math.min(i, NU - 1 - i);
        // It lies on the ground, the upper side over the lower one, and drags on it.
        const piso = .045 + .075 * i / (NU - 1); if (pos[o + 1]! < piso) { pos[o + 1] = piso; const r = .55; pos[o] = pos[o]! - (pos[o]! - ant[o]!) * r; pos[o + 2] = pos[o + 2]! - (pos[o + 2]! - ant[o + 2]!) * r; }
        // Cloth does not go through cloth: what comes later along the way stays behind what came before, but for the depth of a fold.
        const m = tras[i]! + HOLGURA; if (pos[o + 2]! > m) pos[o + 2] = m; if (pos[o + 2]! < tras[i]!) tras[i] = pos[o + 2]!;
        vel[o] = (pos[o]! - ant[o]!) * ih; vel[o + 1] = (pos[o + 1]! - ant[o + 1]!) * ih; vel[o + 2] = (pos[o + 2]! - ant[o + 2]!) * ih; if (s === n - 1) vivo += vel[o]! ** 2 + vel[o + 1]! ** 2 + vel[o + 2]! ** 2;
      }
    }
    this.vivo = Math.sqrt(vivo / this.n);
  }
  /** Highest point of the crown and how far back the end is: for the tests and for who looks at it. */
  medidas(): { alto: number; fondo: number } { let alto = 0; for (let j = 8; j < NS; j++) alto = Math.max(alto, this.pos[(j * NU + NU - 1) * 3 + 1]!); return { alto, fondo: this.pos[((NS - 1) * NU + 16) * 3 + 2]! }; }
}
