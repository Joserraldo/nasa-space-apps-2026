/**
 * What the sheet of the walls and of the leaves has that is too fine to model: joints, rivets, stamped beads, soft dents, and the wear where hands, boots and tools go.
 * It is painted once into one picture, so it costs no triangles and one look per point. R: light and shade of the relief under lamps that hang from above (.5 flat).
 * G: grime. B: paint rubbed bright. The shader finds the place in it from where a point is, see `pintura.ts`.
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from "three";
import { BANCO, BOCAS, COSTILLAS, GANCHOS, LIMPIEZA, PASO, R, TABLERO } from "./medidas";

export const CHAPA = { ancho: 2048, alto: 768 } as const;
/** Pieces of the picture, in points, and what each covers, in metres: the round wall unrolled, both faces of the parting wall and the pushed face of a leaf. */
export const HOJAS_CHAPA = {
  muro: { x: 0, y: 0, w: 2048, h: 384, u0: 0, u1: 2 * Math.PI * R, v0: 0, v1: 2.65 },
  esclusa: { x: 0, y: 384, w: 768, h: 384, u0: -2.2, u1: 2.2, v0: 0, v1: 2.75 },
  taller: { x: 768, y: 384, w: 768, h: 384, u0: -2.2, u1: 2.2, v0: 0, v1: 2.75 },
  hoja: { x: 1536, y: 384, w: 512, h: 384, u0: -.8, u1: .8, v0: -.8, v1: .8 },
} as const;
type Parte = (typeof HOJAS_CHAPA)[keyof typeof HOJAS_CHAPA];
/** Degrees round the wall of the upright frames, as in `estructura.ts`, and the rows of panels between them. */
export interface Paneles { cuadernas: readonly number[]; filas: readonly (readonly [number, number])[] }

const azar = (n: number): number => { const s = Math.sin(n * 91.73 + 7.1) * 43758.5453; return s - Math.floor(s); };

/** Strokes on one piece of the picture, said in its metres. */
class Lienzo {
  constructor(private readonly d: Uint8Array, private readonly p: Parte) {}
  /** Calls `que` for every point of the box, with its place in metres. */
  private barre(u0: number, v0: number, u1: number, v1: number, que: (i: number, u: number, v: number) => void): void {
    const p = this.p, du = (p.u1 - p.u0) / p.w, dv = (p.v1 - p.v0) / p.h;
    const i0 = Math.max(0, Math.floor((u0 - p.u0) / du)), i1 = Math.min(p.w - 1, Math.ceil((u1 - p.u0) / du)), j0 = Math.max(0, Math.floor((v0 - p.v0) / dv)), j1 = Math.min(p.h - 1, Math.ceil((v1 - p.v0) / dv));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) que(((p.y + j) * CHAPA.ancho + p.x + i) * 4, p.u0 + (i + .5) * du, p.v0 + (j + .5) * dv);
  }
  private suma(i: number, canal: 0 | 1 | 2, q: number): void { this.d[i + canal] = Math.max(0, Math.min(255, this.d[i + canal]! + q * 255)); }
  /** A straight stroke `ancho` wide with soft ends and edges, on one channel. */
  raya(u0: number, v0: number, u1: number, v1: number, ancho: number, canal: 0 | 1 | 2, q: number): void {
    const du = u1 - u0, dv = v1 - v0, l2 = du * du + dv * dv || 1, fino = Math.max(ancho, (this.p.u1 - this.p.u0) / this.p.w * 1.3);
    this.barre(Math.min(u0, u1) - fino, Math.min(v0, v1) - fino, Math.max(u0, u1) + fino, Math.max(v0, v1) + fino, (i, u, v) => {
      const t = Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / l2)), e = 1 - Math.hypot(u - u0 - du * t, v - v0 - dv * t) / fino;
      if (e > 0) this.suma(i, canal, q * Math.min(1, e * 2));
    });
  }
  /** A groove between two sheets: dark, with the lip under it catching the light. */
  junta(u0: number, v0: number, u1: number, v1: number): void {
    const h = Math.abs(v1 - v0) < Math.abs(u1 - u0), o = .007;
    this.raya(u0, v0, u1, v1, .007, 0, -.20); this.raya(u0, v0, u1, v1, .007, 1, .45);
    this.raya(u0 + (h ? 0 : o), v0 - (h ? o : 0), u1 + (h ? 0 : o), v1 - (h ? o : 0), .006, 0, .17);
  }
  /** A bead pressed out of the sheet: light on top, shade below. */
  cordon(u0: number, v0: number, u1: number, v1: number): void {
    const h = Math.abs(v1 - v0) < Math.abs(u1 - u0), o = .011;
    this.raya(u0 + (h ? 0 : o), v0 + (h ? o : 0), u1 + (h ? 0 : o), v1 + (h ? o : 0), .012, 0, h ? .15 : -.09);
    this.raya(u0 - (h ? 0 : o), v0 - (h ? o : 0), u1 - (h ? 0 : o), v1 - (h ? o : 0), .012, 0, h ? -.17 : .09);
  }
  /** Rounded rectangle of beads. */
  marco(u0: number, v0: number, u1: number, v1: number, r = .05): void {
    this.cordon(u0 + r, v0, u1 - r, v0); this.cordon(u0 + r, v1, u1 - r, v1); this.cordon(u0, v0 + r, u0, v1 - r); this.cordon(u1, v0 + r, u1, v1 - r);
    for (const [u, v, a, b] of [[u0, v0 + r, u0 + r, v0], [u1 - r, v0, u1, v0 + r], [u1, v1 - r, u1 - r, v1], [u0 + r, v1, u0, v1 - r]] as const) this.cordon(u, v, a, b);
  }
  remache(u: number, v: number, r = .009): void {
    this.barre(u - r * 2, v - r * 2.6, u + r * 2, v + r * 2, (i, x, y) => {
      const a = (x - u) / r, b = (y - v) / r, d = Math.hypot(a, b);
      if (d < 1) this.suma(i, 0, .30 * b - .06 * a + .04);
      else if (d < 2) { this.suma(i, 1, .20 * (2 - d) * (b < 0 ? 1.6 : .5)); this.suma(i, 0, -.14 * (2 - d) * Math.max(0, -b / d)); }
    });
  }
  /** Rivets along a line, one every `paso`. */
  fila(u0: number, v0: number, u1: number, v1: number, paso = .13, r = .0085): void {
    const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / paso));
    for (let k = 0; k <= n; k++) this.remache(u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n, r);
  }
  /** A soft dent: its upper slope looks down and is darker, the lower one takes the light. */
  bollo(u: number, v: number, ru: number, rv: number, q = 1): void {
    this.barre(u - ru, v - rv, u + ru, v + rv, (i, x, y) => {
      const a = (x - u) / ru, b = (y - v) / rv, d = a * a + b * b;
      if (d < 1) this.suma(i, 0, -(b - .3 * a) * (1 - d) * (1 - d) * .55 * q);
    });
  }
  /** Grime that builds up where something keeps touching: blotchy, denser in the middle. */
  mancha(u: number, v: number, ru: number, rv: number, q: number, canal: 1 | 2 = 1): void {
    this.barre(u - ru, v - rv, u + ru, v + rv, (i, x, y) => {
      const a = (x - u) / ru, b = (y - v) / rv, d = a * a + b * b;
      if (d >= 1) return;
      const grumo = .55 + .45 * Math.sin(x * 71 + Math.sin(y * 53) * 2.1) * Math.sin(y * 87 + Math.sin(x * 37) * 1.7) + .35 * (azar(x * 613 + y * 331) - .5);
      this.suma(i, canal, q * (1 - d) * Math.max(0, grumo));
    });
  }
  /** Finger marks of a hand: four or five short smears fanned from one place, over a light grime. */
  mano(u: number, v: number, giro: number, q = 1): void {
    this.mancha(u, v, .075, .085, .34 * q);
    for (let k = 0; k < 4; k++) { const a = giro + (k - 1.5) * .28, c = Math.sin(a), s = Math.cos(a); this.raya(u + c * .045 + (k - 1.5) * .012, v + s * .045, u + c * .10 + (k - 1.5) * .018, v + s * .10, .012, 1, .20 * q); }
  }
  /** `n` marks of boots: short dark strokes, more of them low. */
  botas(u0: number, u1: number, v0: number, v1: number, n: number, semilla: number): void {
    for (let k = 0; k < n; k++) {
      const u = u0 + (u1 - u0) * azar(semilla + k), t = azar(semilla + k + .37), v = v0 + (v1 - v0) * t * t, a = (azar(semilla + k + .71) - .5) * 1.1, l = .025 + .07 * azar(semilla + k + .13);
      this.raya(u, v, u + Math.cos(a) * l, v + Math.sin(a) * l, .006 + .008 * azar(k + .5), 1, .30 + .3 * azar(semilla - k));
      if (k % 3 === 0) this.raya(u, v + .012, u + Math.cos(a) * l * .7, v + .012 + Math.sin(a) * l * .7, .004, 2, .25);
    }
  }
  /** Scratches of tools and buckles: thin, bright, more or less the same way. */
  aranazos(u: number, v: number, ru: number, rv: number, n: number, rumbo: number, semilla: number): void {
    for (let k = 0; k < n; k++) {
      const x = u + ru * (azar(semilla + k) * 2 - 1), y = v + rv * (azar(semilla + k + .41) * 2 - 1), a = rumbo + (azar(semilla + k + .77) - .5) * .9, l = .03 + .09 * azar(semilla + k + .2);
      this.raya(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, .0035, 2, .45); this.raya(x, y - .005, x + Math.cos(a) * l, y - .005 + Math.sin(a) * l, .0035, 1, .28);
    }
  }
  /** What runs down from something that drips or sweats. */
  chorro(u: number, v: number, largo: number, q = .3): void { this.raya(u, v, u + .006, v - largo * .6, .008, 1, q); this.raya(u + .006, v - largo * .6, u + .004, v - largo, .005, 1, q * .6); }
}

function muro(d: Uint8Array, p: Paneles): void {
  const L = new Lienzo(d, HOJAS_CHAPA.muro), U = (grados: number) => grados * Math.PI / 180 * R;
  for (let i = 0; i + 1 < p.cuadernas.length; i++) {
    const a = U(p.cuadernas[i]!) + .032, b = U(p.cuadernas[i + 1]!) - .032;
    p.filas.forEach(([v0, v1], f) => {
      const n = i * 4 + f;
      // Rivets along the long edges, inside the four screws of the corners.
      if (b - a > .3) for (const v of [v0 + .03, v1 - .03]) L.fila(a + .15, v, b - .15, v, .14);
      if (f === 1 || f === 2) {
        // Wide sheets are two, joined by a strap, or one with a pressed frame: by turns.
        const m = (a + b) / 2;
        if ((i + f) % 2) { L.junta(m, v0 + .02, m, v1 - .02); L.fila(m - .028, v0 + .08, m - .028, v1 - .08, .12); L.fila(m + .028, v0 + .08, m + .028, v1 - .08, .12); } else L.marco(a + .09, v0 + .09, b - .09, v1 - .09);
      } else if (f === 3) L.cordon(a + .08, (v0 + v1) / 2, b - .08, (v0 + v1) / 2);
      // A dent here and there, more often low.
      if (azar(n) < (f < 2 ? .55 : .2)) L.bollo(a + (b - a) * (.2 + .6 * azar(n + .3)), v0 + (v1 - v0) * (.25 + .5 * azar(n + .6)), .10 + .08 * azar(n + .9), .07 + .05 * azar(n + .1), .8 + .5 * azar(n));
      // Grime that settles along the foot of every sheet.
      L.raya(a + .02, v0 + .008, b - .02, v0 + .008, .022, 1, .16);
      // Water of the breath runs from a screw or two of the upper sheets.
      if (f >= 2 && azar(n + .2) < .3) L.chorro(azar(n + .4) < .5 ? a + .035 : b - .035, v1 - .045, .10 + .2 * azar(n + .8), .2);
    });
  }
  // Boots: everywhere low, and much more by the ways in and out and under the bench.
  const bajo = p.filas[0]!;
  L.botas(0, 2 * Math.PI * R, bajo[0] + .02, bajo[1] - .1, 150, 3);
  const pasos = [p.cuadernas[0]! + 9, p.cuadernas[p.cuadernas.length - 1]! - 9, ...BOCAS.map((q) => ((q.a * 180 / Math.PI) + 360) % 360)];
  pasos.forEach((g, k) => { L.botas(U(g) - .55, U(g) + .55, .09, .46, 34, 40 + k * 7); L.mancha(U(g), .12, .6, .24, .38); });
  L.botas(U(BANCO.desde * 180 / Math.PI), U(BANCO.hasta * 180 / Math.PI), .09, .36, 24, 90);
  // Hands: beside each round mouth, where one leans to open it, and beside the way out.
  BOCAS.forEach((q, k) => { const g = ((q.a * 180 / Math.PI) + 360) % 360; for (const s of [-1, 1]) { const u = U(g) + s * .52; L.mano(u, .98 + .08 * azar(k + s), -s * .8); L.mano(u + s * .03, .80 + .05 * azar(k * 3 + s), -s * 1.1, .7); L.aranazos(u - s * .06, .9, .06, .16, 6, 1.1, 120 + k * 5 + s); } });
  for (const [g, s] of [[p.cuadernas[0]! + 5, 1], [p.cuadernas[p.cuadernas.length - 1]! - 5, -1]] as const) { L.mano(U(g), 1.12, s * .6); L.mano(U(g) + s * .07, .96, s * 1.0, .7); }
  // The brush and the vacuum: dusty hands put them back, and the dust they shake off stays under them.
  for (const [a, y] of [[LIMPIEZA.cepillo.a, LIMPIEZA.cepillo.y], [LIMPIEZA.aspiradora.a - .115, .80]] as const) { const u = a * R; L.mano(u - .09, y - .02, .7); L.mano(u + .08, y - .08, -.6, .8); L.chorro(u, y - .2, .3, .34); L.mancha(u, y - .34, .17, .22, .3); }
  L.aranazos(LIMPIEZA.aspiradora.a * R, LIMPIEZA.aspiradora.y - .2, .2, .12, 9, .2, 200);
  // The bench: its edge rubs a line into the paint, and above it the tools leave theirs.
  const b0 = BANCO.desde * R, b1 = BANCO.hasta * R;
  L.raya(b0, BANCO.alto + .06, b1, BANCO.alto + .06, .03, 1, .3);
  for (let k = 0; k < 7; k++) { const u = b0 + (b1 - b0) * (k + .5) / 7; L.aranazos(u, BANCO.alto + .13 + .06 * azar(k), .09, .07, 7, .1 + 1.2 * azar(k + .5), 230 + k * 11); if (k % 2) L.mancha(u, BANCO.alto + .1, .09, .07, .45); }
  for (const a of GANCHOS.angulos) { L.mano(a * R + .06, GANCHOS.y - .2, -.3, .6); L.mancha(a * R, GANCHOS.y - .12, .07, .13, .2); }
}

/** One face of the parting wall; `esclusa` is the dusty side. */
function cara(d: Uint8Array, esclusa: boolean): void {
  const L = new Lienzo(d, esclusa ? HOJAS_CHAPA.esclusa : HOJAS_CHAPA.taller), c = PASO.centro;
  // Sheets: a belt over the opening, one at shoulder height and uprights between them.
  for (const y of [1.66, 2.12]) { L.junta(-2.2, y, 2.2, y); L.fila(-2.1, y + .032, 2.1, y + .032); L.fila(-2.1, y - .032, 2.1, y - .032); }
  for (const x of [-1.52, 1.40]) { L.junta(x, .08, x, 1.64); L.fila(x - .032, .14, x - .032, 1.58, .14); L.fila(x + .032, .14, x + .032, 1.58, .14); }
  for (const x of [-.72, .72]) { L.junta(x, 2.14, x, 2.62); L.fila(x + .03, 2.18, x + .03, 2.56, .12); }
  L.junta(-2.15, .42, -.93, .42); L.junta(.93, .42, 2.15, .42);
  for (const [x0, x1] of [[-.36, -.08], [.08, .36]] as const) L.marco(x0, 1.76, x1, 2.04, .04);
  for (const x of [-1.95, 1.95]) L.marco(x - .14, 1.76, x + .14, 2.04, .05);
  L.fila(-2.0, .11, -1.0, .11, .16); L.fila(1.0, .11, 2.0, .11, .16);
  L.bollo(-1.02, .26, .12, .09, 1.1); L.bollo(1.72, .22, .16, .11, 1.2); L.bollo(1.12, 1.9, .11, .08, .8); L.bollo(-1.25, 2.3, .13, .08, .6);
  // Who goes through steadies herself on the frame, at the height of her shoulder, and kicks the foot of it.
  const sucio = esclusa ? 1 : .7;
  for (const s of [-1, 1]) {
    L.mano(s * 1.01, c + .28, -s * .5, sucio); L.mano(s * 1.09, c + .08, -s * .9, sucio); L.mano(s * .99, c - .12, -s * 1.2, .7 * sucio);
    L.aranazos(s * 1.0, c + .1, .08, .3, 10, 1.4, 300 + s * 9 + (esclusa ? 0 : 50));
    L.botas(s * .72 - .28, s * .72 + .28, .02, .34, 30, 400 + s * 13 + (esclusa ? 0 : 50)); L.mancha(s * .86, .06, .36, .2, .4 * sucio);
  }
  L.botas(-2.1, 2.1, .02, .3, esclusa ? 60 : 30, esclusa ? 500 : 600);
  L.raya(-2.15, .085, -.93, .085, .03, 1, .25 * sucio); L.raya(.93, .085, 2.15, .085, .03, 1, .25 * sucio);
  if (esclusa) {
    // Backs that latch on the covers scrape them, and the hand that works the lever.
    for (const x of [-1.23, -1.84]) { L.aranazos(x, 1.13, .2, .08, 14, 0, 700 + x * 10); L.aranazos(x, .62, .18, .2, 9, 1.5, 720 + x * 10); L.mano(x + .17, 1.2, -.4, .8); L.mancha(x, .34, .26, .1, .45); }
    // By the air valve.
    L.mano(1.28, TABLERO.valvula + .02, -.9); L.mano(1.55, TABLERO.valvula - .16, -.2, .8); L.chorro(1.36, TABLERO.valvula - .12, .28);
  } else {
    L.mano(-1.3, 1.02, .4, .7); L.mano(1.35, 1.1, -.4, .7); L.aranazos(1.5, .7, .25, .2, 12, .5, 800);
  }
}

/** The pushed face of a leaf, from its middle; +u goes to its free edge. */
function hoja(d: Uint8Array): void {
  const L = new Lienzo(d, HOJAS_CHAPA.hoja), P = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
  const corona = (r: number, n: number, que: (u: number, v: number, a: number) => void) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; que(...P(r, a), a); } };
  // The dome is made of petals riveted to a ring.
  corona(.635, 46, (u, v) => L.remache(u, v, .0095));
  // Rows of rivets hold the flanges of the stiffeners, and grime gathers along them.
  for (const g of COSTILLAS) { const a = g * Math.PI / 180; for (const s of [-1, 1]) L.fila(...P(.36, a + s * .09), ...P(.61, a + s * .055), .083, .007); L.raya(...P(.34, a - .05), ...P(.65, a - .028), .016, 1, .22); }
  L.bollo(-.36, -.34, .13, .1, .9); L.bollo(.42, -.12, .08, .11, .7);
  // Round the wheel: hands miss the rim and land on the sheet, mostly left and right, and turn as they grip.
  corona(.225, 40, (u, v, a) => L.mancha(u, v, .05, .05, .10 + .24 * Math.abs(Math.cos(a))));
  for (let k = 0; k < 22; k++) { const a = (k % 2 ? 0 : Math.PI) + (azar(k) - .5) * 1.5, r = .215 + .06 * azar(k + .3), b = a + .18 + .3 * azar(k + .6); L.raya(...P(r, a), ...P(r + .008, b), .0035, k % 3 ? 2 : 1, .4); }
  for (const s of [-1, 1]) { L.mano(s * .29, .02, s * 1.2, .9); L.mano(s * .25, -.11, s * 2.0, .6); }
  // Pushed shut near the free edge, and kicked at the bottom on the way over.
  L.mano(.47, .13, -.5, 1.1); L.mano(.53, -.02, -.9); L.aranazos(.55, .08, .08, .14, 8, 1.2, 900);
  L.botas(-.45, .45, -.72, -.5, 26, 950); L.mancha(0, -.68, .5, .13, .4);
  for (let k = 0; k < 6; k++) { const [u, v] = P(.645, .7 + k * 1.05); L.chorro(u, v - .02, .07 + .08 * azar(k), .25); }
}

export function crearChapa(paneles: Paneles): DataTexture {
  const d = new Uint8Array(CHAPA.ancho * CHAPA.alto * 4);
  for (let i = 0; i < d.length; i += 4) { d[i] = 128; d[i + 3] = 255; }
  muro(d, paneles); cara(d, true); cara(d, false); hoja(d);
  const t = new DataTexture(d, CHAPA.ancho, CHAPA.alto, RGBAFormat);
  t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
