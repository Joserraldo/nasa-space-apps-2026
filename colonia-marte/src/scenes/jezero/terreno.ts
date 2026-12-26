/**
 * Ground of the exterior. The near relief is ours, seeded, and keeps the real slope of each place; the far rim is read from the
 * NASA elevation data (289 m per pixel), too coarse for the ground she steps on.
 */
import { sampleDEM, type DEM } from "../../environment/dem";
import { noise } from "../../environment/noise";
import { aSenda, aTramo, EXAGERA, INICIO, ROVER, SENDAS, SITIO_IDS, SITIOS, type Redondo } from "./recorrido";

const SEMILLA = 2026;
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Noise from -1 to 1. */
const n = (x: number, z: number, metros: number, k: number) => noise(x / metros, z / metros, SEMILLA + k) * 2 - 1;

/** Below zero on the ground she can walk; the edge is a small scarp, uneven as a real one. */
export function borde(x: number, z: number): number {
  let d = Infinity;
  for (const [a, b, r] of SENDAS) d = Math.min(d, aTramo(x, z, a, b) - r);
  return d + n(x, z, 11, 1) * 2 + n(x, z, 4, 2) * .5;
}

/** The south wall: an apron of sand, two scarps of bare beds (pared.ts draws the rock) and the ground that rises inside them. */
export const PARED = { talud: 4.2, escarpe: 9, arriba: 14, repisa: 10 } as const;
/** How much of the wall there is at each x: it dies out to both sides. */
export const lados = (x: number) => suave((x + 47) / 24) * (1 - suave((x - 30) / 26));
/** Farthest z she can reach at each x, so the rock always starts beyond it. */
const HASTA = (() => {
  const v: number[] = [];
  for (let i = 0; i <= 240; i++) { let z = 60; while (z > 38 && borde(-66 + i * .5, z) >= 0) z -= .2; v.push(z); }
  return v.map((_, i) => Math.max(...v.slice(Math.max(0, i - 3), i + 4)));
})();
/** Where the lower scarp stands (its foot), at each x. */
export function frente(x: number): number {
  const u = Math.min(239.999, Math.max(0, (x + 66) * 2)), i = Math.floor(u), hasta = mezcla(HASTA[i]!, HASTA[i + 1]!, u - i);
  return Math.max(49 + n(x, 0, 17, 3) * 1.6 + n(x, 0, 6, 4) * 1.4 + n(x, 0, 2.4, 16) * .45, hasta + 1.2 + Math.abs(n(x, 0, 3.1, 17)) * .9);
}
function pared(x: number, z: number): number {
  const t = z - frente(x), l = lados(x);
  if (t <= -PARED.talud || l <= 0) return 0;
  // Fallen sand lies at about 33 degrees against the rock, higher in some places than in others.
  const talud = (1.8 + .8 * n(x, 0, 6, 14) + .35 * n(x, 0, 2.4, 18)) * l;
  if (t <= 0) return talud * ((t + PARED.talud) / PARED.talud) ** 1.5;
  // Behind the rock the ground climbs out of sight, one step for each scarp.
  // The crest is bitten: notches and sunken stretches, different on each scarp.
  const muesca = (s: number) => suave((n(x, s, 7, 19) - .15) / .5) * 1.3 + suave((n(x, s, 2.2, 20) - .35) / .3) * .35;
  const a = (PARED.escarpe * (1 + .13 * n(x, 0, 13, 5)) - muesca(1)) * l, b = (PARED.arriba * (1 + .12 * n(x, 0, 19, 15)) - muesca(9) + n(x, 0, 3.2, 21) * .25) * l, sube = (de: number) => Math.min(1, Math.max(0, (t - de) / 3.6));
  const repisa = Math.min(1, Math.max(0, (t - 5.6) / (PARED.repisa - 5.6))) * .9 * l;
  return mezcla(talud, a, sube(2)) + repisa + (b - a - repisa) * sube(PARED.repisa + 1.4) + suave((t - 16) / 20) * 2 * l;
}

/** Relief without the clearings. */
function relieve(x: number, z: number): number {
  const b = borde(x, z), lomas = n(x, z, 15, 7) * .55 + n(x, z, 6, 8) * .16 + n(x, z, 2.2, 9) * .035;
  const inicio = 2.2 * Math.exp(-(((x - INICIO[0]) ** 2 + (z - INICIO[1]) ** 2) / 260));
  const escarpe = (.95 + .35 * n(x, z, 8, 10)) * suave((b + .1) / 1.5), afuera = suave((b - 2) / 14) * n(x, z, 21, 11) * 1.5;
  return lomas + inicio + escarpe + afuera + pared(x, z);
}

export function altura(x: number, z: number): number {
  let h = relieve(x, z);
  for (const id of SITIO_IDS) {
    const s = SITIOS[id], dx = x - s.en[0], dz = z - s.en[1], w = 1 - suave((Math.hypot(dx, dz) - s.claro) / 5);
    if (w > 0) h = mezcla(h, PISO[id] + (dx * s.sube[0] + dz * s.sube[1]) * Math.tan(s.pendiente * Math.PI / 180), w);
  }
  return h;
}
/** Height in the middle of each place. */
const PISO = { "llanura-central": 0, "cerca-de-perseverance": .35, "pie-de-la-pared-sur": .5 } as const;

/** Ground as it is drawn: a grid, and the height she walks on is read from the same triangles. */
export const CAMPO = { x0: -66, z0: -54, paso: .5, nx: 241, nz: 289 } as const;
export function rejilla(): Float32Array {
  const { x0, z0, paso, nx, nz } = CAMPO, y = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    // The outer strip sinks under the far relief, so no edge can be seen.
    const orilla = Math.min(i, j, nx - 1 - i, nz - 1 - j) * paso;
    y[j * nx + i] = altura(x0 + i * paso, z0 + j * paso) - 5 * (1 - suave(orilla / 9));
  }
  return y;
}
/** How sunken each point of the grid is against the 3 m around it, from 0 to 1: that is where the dust gathers. */
export function hondura(y: Float32Array): Float32Array {
  const { nx, nz } = CAMPO, r = 6, o = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let s = 0;
    for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [4, 4], [-4, 4], [4, -4], [-4, -4]] as const) s += y[Math.min(nz - 1, Math.max(0, j + b)) * nx + Math.min(nx - 1, Math.max(0, i + a))]!;
    o[j * nx + i] = Math.min(1, Math.max(0, (s / 8 - y[j * nx + i]!) / .16));
  }
  return o;
}
export function leer(y: Float32Array, x: number, z: number): number {
  const { x0, z0, paso, nx, nz } = CAMPO, u = Math.min(nx - 1.001, Math.max(0, (x - x0) / paso)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / paso));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i, y00 = y[k]!, y10 = y[k + 1]!, y01 = y[k + nx]!, y11 = y[k + nx + 1]!;
  return a + b <= 1 ? y00 + (y10 - y00) * a + (y01 - y00) * b : y11 + (y01 - y11) * (1 - a) + (y10 - y11) * (1 - b);
}

/** Far relief: each bearing keeps its real skyline as seen from the plain, raised by EXAGERA and brought near. */
export const LEJOS = { desde: 48, hasta: 620 } as const;
export function alturaLejos(dem: DEM, rumbo: number, d: number): number {
  const real = 1500 + Math.max(0, d - 60) / (LEJOS.hasta - 60) * 28500, x = Math.sin(rumbo) * real, z = -Math.cos(rumbo) * real;
  const sube = sampleDEM(dem, x, z) - sampleDEM(dem, 0, 0) - real * real / (2 * 3389500);
  return d * Math.tan(EXAGERA * Math.atan(sube / real)) * suave((d - 60) / 70) - 1.2 * (1 - suave((d - 48) / 40));
}

/**
 * Crests and gullies of the rim. The elevation data (one point each 289 m) has them smoothed away, so these are ours: they run down the
 * slope, begin past the plain and stay small beside the real skyline.
 */
export function quebradas(rumbo: number, d: number): number {
  const u = rumbo / (Math.PI * 2), onda = (k: number, s: number) => {
    // Noise that closes on itself after one turn.
    const w = (noise(d / 45, s, SEMILLA) - .5) * 1.5 + d / 160, a = noise(u * k + w, d / 75, SEMILLA + s), b = noise((u - 1) * k + w, d / 75, SEMILLA + s), t = suave((u - .9) / .1);
    return 1 - Math.abs(mezcla(a, b, t) * 2 - 1);
  };
  return (onda(64, 20) ** 2 * .6 + onda(158, 21) ** 2 * .4 - .42) * d * .032 * suave((d - 110) / 130);
}

export interface Roca extends Redondo { /** Shape, turn and how flat it is. */ forma: number; giro: number; chata: number; choca: boolean }
/**
 * Rocks: none on the ways nor in the clearings. They lie in families — one big block, what broke off it and its gravel — with more of them by
 * the scarp and at the foot of the wall, and a few on their own. Forms are those of `piedras.ts`.
 */
export function rocas(): Roca[] {
  let s = SEMILLA;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, r: Roca[] = [];
  const pieDe = (z: number) => suave((z - 26) / 14) * (1 - suave((z - 60) / 8));
  /** How likely a stone is here. */
  const hay = (x: number, z: number) => .10 + .55 * Math.exp(-(((borde(x, z) - .6) / 2.2) ** 2)) + .6 * pieDe(z);
  const poner = (x: number, z: number, talla: number, forma: number, giro = azar() * Math.PI * 2): Roca | null => {
    const choca = talla > .13, chata = .8 + azar() * .3;
    if (x < -60 || x > 48 || z < -48 || z > 60) return null;
    const sitio = Math.min(...SITIO_IDS.map((id) => Math.hypot(x - SITIOS[id].en[0], z - SITIOS[id].en[1]) - SITIOS[id].claro));
    // The clearings stay bare but for grit: the plate has to lie flat there.
    if (talla > .05 && sitio < talla) return null;
    if (choca && (aSenda(x, z) < 1.3 + talla || Math.hypot(x - INICIO[0], z - INICIO[1]) < 4.5)) return null;
    if (Math.hypot(x - ROVER.en[0], z - ROVER.en[1]) < 2.6 + talla) return null;
    // Loose stone does not rest on a slope steeper than it can.
    const e = .4, cae = Math.hypot(altura(x + e, z) - altura(x - e, z), altura(x, z + e) - altura(x, z - e)) / (2 * e);
    if (cae > (choca ? .65 : .9)) return null;
    // Between two that stop her there is room to pass: no pockets to get caught in.
    if (choca && r.some((o) => o.choca && Math.hypot(o.x - x, o.z - z) < o.r + talla + .5)) return null;
    // A ventifact points into the wind, wherever it lies.
    const roca = { x, z, r: talla, forma, giro: forma === 5 ? -.593 + (azar() - .5) * .35 : giro, chata, choca };
    r.push(roca);
    return roca;
  };
  const forma = () => Math.floor(azar() * 8);
  // Families. The blocks of one of them often come from the same rock, so they share their shape.
  for (let i = 0, familias = 0; i < 4000 && familias < 130; i++) {
    const x = -58 + azar() * 104, z = -46 + azar() * 104;
    if (azar() > hay(x, z)) continue;
    // Away from the ways there is room for landmarks: blocks up to her chest, two or three together.
    const orilla = borde(x, z) > -1 || pieDe(z) > .5, hito = aSenda(x, z) > 3.5 && azar() < .6;
    const grande = hito ? .6 + .45 * azar() ** 1.5 : orilla ? .3 + .6 * azar() ** 2 : .22 + .3 * azar() ** 2, suya = forma();
    const jefa = poner(x, z, grande, suya);
    if (!jefa) continue;
    familias++;
    // Broken off it, a little further.
    for (let n = 1 + Math.floor(azar() * 2) + (hito ? 1 : 0); n > 0; n--) {
      const a = azar() * Math.PI * 2, d = grande * (1.5 + 1.2 * azar()) + .7;
      poner(x + Math.cos(a) * d, z + Math.sin(a) * d, grande * (hito ? .4 + .35 * azar() : .22 + .3 * azar()), azar() < .55 ? suya : forma());
    }
    // And its gravel, against its foot: most of it downwind.
    for (let n = 4 + Math.floor(azar() * 7 * grande + azar() * 5); n > 0; n--) {
      const a = azar() < .5 ? .593 + (azar() - .5) * 2.2 : azar() * Math.PI * 2, d = grande * (.95 + .7 * azar() ** 1.5) + .03;
      poner(x + Math.cos(a) * d, z + Math.sin(a) * d, .03 + .085 * azar() ** 2, azar() < .5 ? suya : forma());
    }
  }
  // A few on their own.
  for (let i = 0, sueltas = 0; i < 3000 && sueltas < 50; i++) {
    const x = -58 + azar() * 104, z = -46 + azar() * 104;
    if (azar() > hay(x, z) + .08) continue;
    if (poner(x, z, .08 + .25 * azar() ** 2, forma())) sueltas++;
  }
  return r;
}
