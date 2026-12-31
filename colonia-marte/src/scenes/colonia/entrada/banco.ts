/** What is used in the entrance: the bench along the wall with its tools, the hooks, the ring for the helmet, gloves, boots, the brush and the vacuum with its hose. */
import { BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Matrix4, Mesh, MeshLambertMaterial, Shape, SphereGeometry, type Material } from "three";
import { BURBUJA } from "../../personas/traje";
import { anillo, caja, forro, Limpieza, perno, tubo, type Anillo } from "./limpieza";
import { ARO_CASCO, BANCO, GANCHOS, R } from "./medidas";
import { en, enMuro, HECHOS, Obra, torno, varilla, type Hecho } from "./obra";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
type P3 = [number, number, number];
export interface Obstaculo { x: number; z: number; rumbo: number; medioX: number; medioZ: number }

const SUELA: Hecho = { color: "#37302f", gasto: .2, brillo: .1 }, LONA: Hecho = { color: "#d6cfc0" }, REFUERZO: Hecho = { color: "#7f7a78", brillo: .1 }, TABLA: Hecho = { color: "#b4b2ae", metal: .7, gasto: .9, brillo: .45 };
/** The neck ring she wears, as it is seen in the game: pale lilac metal. */
const ARO_SUYO: Hecho = { color: "#c3bccd", metal: .5, gasto: .35, brillo: .6 }, LABIO_SUYO: Hecho = { color: "#8f89a4", metal: .4, gasto: .4, brillo: .5 };
const FONDO = R - BANCO.hondo;
/** A point at wall angle `a`, `q` metres from the middle of the room. */
const punto = (a: number, q: number, y: number): P3 => [q * Math.sin(a), y, q * Math.cos(a)];
/** Frame at wall angle `a`, `q` from the middle: +z looks into the room. */
const mira = (a: number, q: number, y: number) => enMuro(R, a, y, R - q);
/** Curved plate between two radii and two angles, its underside at `y`. */
function sector(q0: number, q1: number, a0: number, a1: number, y: number, grueso: number, canto = .004): BufferGeometry {
  const s = new Shape(), n = Math.ceil((a1 - a0) * q1 / .11);
  for (let i = 0; i <= n; i++) { const [x, , z] = punto(a0 + (a1 - a0) * i / n, q1, 0); s[i ? "lineTo" : "moveTo"](x, -z); }
  for (let i = n; i >= 0; i--) { const [x, , z] = punto(a0 + (a1 - a0) * i / n, q0, 0); s.lineTo(x, -z); }
  return new ExtrudeGeometry(s, { depth: grueso - canto * 2, bevelEnabled: true, bevelThickness: canto, bevelSize: canto, bevelOffset: -canto, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y + canto, 0);
}
const arco = (a0: number, a1: number, q: number, y: number, n = 8): P3[] => Array.from({ length: n + 1 }, (_, i) => punto(a0 + (a1 - a0) * i / n, q, y));
const brida = (o: Obra, m: Matrix4, r = .030) => { o.pon(torno([[0, 0], [r, 0], [r, .006], [r * .55, .009], [r * .5, .022], [0, .022]], 8), HECHOS.aluminio, m); for (let i = 0; i < 2; i++) { const a = i * Math.PI + .5; o.pon(perno(.0055), HECHOS.acero, m.clone().multiply(en(Math.cos(a) * r * .74, .006, Math.sin(a) * r * .74, -Math.PI / 2))); } };

// --- bench -----------------------------------------------------------------------------------------------------------
const PATAS = [BANCO.desde + .025, (BANCO.desde + BANCO.hasta) / 2, BANCO.hasta - .025], Q_PATA = FONDO + .07, Q_ATRAS = R - .045;
function mesa(o: Obra): void {
  const { desde, hasta, alto } = BANCO, medio = PATAS[1]!, bajo = alto - .030;
  // Top: two plates with a seam between, a rolled front edge and a low upstand against the wall.
  for (const [a, b] of [[desde, medio - .0018], [medio + .0018, hasta]] as const) {
    o.pon(sector(FONDO, R - .012, a, b, alto - .024, .024), TABLA);
    o.pon(sector(R - .022, R - .008, a, b, alto, .045, .003), HECHOS.aluminio);
  }
  o.pon(tubo(arco(desde, hasta, FONDO - .004, alto - .012, 12), .014, 7), HECHOS.aluminio);
  for (const e of [desde, hasta]) o.pon(new SphereGeometry(.015, 7, 5), HECHOS.goma, en(...punto(e, FONDO - .004, alto - .012)));
  for (let a = desde + .06; a < hasta; a += .2) { o.pon(perno(.006), HECHOS.acero, en(...punto(a, FONDO + .030, alto + .0005), -Math.PI / 2)); o.pon(perno(.006), HECHOS.acero, mira(a, R - .022, alto + .022)); }
  // Frame of tube: rails, posts bolted to the floor and tied to the wall, a brace in each bay.
  o.pon(tubo(arco(desde + .025, hasta - .025, Q_PATA, bajo, 9), .016, 6), HECHOS.oscuro).pon(tubo(arco(desde + .025, hasta - .025, Q_ATRAS, bajo, 9), .016, 6), HECHOS.oscuro);
  for (const a of PATAS) {
    for (const q of [Q_PATA, Q_ATRAS]) {
      o.pon(varilla(.019, bajo - .012, 8), HECHOS.oscuro, en(...punto(a, q, (bajo + .012) / 2)));
      brida(o, en(...punto(a, q, .0005)), .036);
      for (const y of [bajo, .12]) o.pon(anillo(.022, .006, Math.PI * 2), HECHOS.acero, en(...punto(a, q, y), Math.PI / 2));
    }
    o.pon(tubo([punto(a, Q_PATA, bajo), punto(a, Q_ATRAS, bajo)], .014, 6), HECHOS.oscuro);
    o.pon(tubo([punto(a, Q_PATA + .02, bajo - .16), punto(a, Q_ATRAS - .01, .13)], .009, 5), HECHOS.acero);
    // Wall plate of the back post.
    for (const y of [.14, bajo - .06]) { o.pon(caja(.066, .040, .008, .003), HECHOS.aluminio, mira(a, R - .012, y)).pon(caja(.030, .026, .026, .004), HECHOS.aluminio, mira(a, R - .028, y)); for (const s of [-.022, .022]) o.pon(perno(.0065), HECHOS.acero, mira(a, R - .012, y).multiply(en(s, 0, .004))); }
  }
  o.pon(tubo(arco(PATAS[0]!, PATAS[2]!, Q_ATRAS, .12, 9), .012, 5), HECHOS.oscuro);
}
/** Small vise clamped at the front edge: two jaws, their screw and the sliding bar with its knobs. */
function mordaza(o: Obra): void {
  const m = mira(BANCO.desde + .115, FONDO + .055, BANCO.alto), v = new Obra();
  v.pon(caja(.105, .014, .075, .004), HECHOS.azul, en(0, .007, -.008));
  for (const x of [-.040, .040]) for (const z of [-.034, .016]) v.pon(perno(.007), HECHOS.acero, en(x, .0145, z, -Math.PI / 2));
  v.pon(torno([[0, 0], [.028, 0], [.022, .030], [0, .030]], 12), HECHOS.azul, en(0, .012, -.012));
  v.pon(caja(.050, .040, .062, .006), HECHOS.azul, en(0, .052, -.004));
  for (const [z, s] of [[-.006, 1], [.042, -1]] as const) { v.pon(caja(.096, .045, .018, .005), HECHOS.azul, en(0, .088, z)); v.pon(caja(.092, .020, .005, .001), HECHOS.acero, en(0, .100, z + s * .0118)); }
  v.pon(varilla(.009, .085, 10), HECHOS.acero, en(0, .056, .052, Math.PI / 2)).pon(varilla(.014, .016, 10), HECHOS.azul, en(0, .056, .082, Math.PI / 2));
  v.pon(varilla(.0045, .095, 8), HECHOS.acero, en(0, .056, .093, 0, 0, Math.PI / 2 - .5));
  for (const s of [-1, 1]) v.pon(new SphereGeometry(.008, 7, 5), HECHOS.goma, en(s * .0475 * Math.cos(.5), .056 - s * .0475 * Math.sin(.5), .093));
  o.suma(v, m);
}
/** Tray with the five tools of the suit, each of its own shape and colour. In its frame x runs along the bench and +z is towards the room. */
export const BANDEJA = { a: BANCO.desde + .37, ancho: .46, fondo: .25 } as const;
function bandeja(o: Obra): void {
  const b = new Obra(), { ancho, fondo } = BANDEJA;
  b.pon(caja(ancho, .006, fondo, .002), HECHOS.oscuro, en(0, .004, 0));
  for (const s of [-1, 1]) { b.pon(caja(ancho, .026, .007, .003), HECHOS.aluminio, en(0, .018, s * (fondo / 2 - .0035))); b.pon(caja(.007, .026, fondo - .014, .003), HECHOS.aluminio, en(s * (ancho / 2 - .0035), .018, 0)); }
  const y = .0075;
  // Open-ended spanner with a ring at the other end.
  const s = new Shape(); s.moveTo(-.055, -.008); s.lineTo(.050, -.007); s.quadraticCurveTo(.062, -.024, .085, -.018); s.lineTo(.068, -.007); s.lineTo(.068, .006); s.lineTo(.086, .016); s.quadraticCurveTo(.064, .026, .050, .008); s.lineTo(-.055, .009); s.quadraticCurveTo(-.085, .024, -.090, 0); s.quadraticCurveTo(-.085, -.024, -.055, -.008);
  const ojo = new Shape(); ojo.absarc(-.073, 0, .008, 0, Math.PI * 2, true); s.holes.push(ojo);
  b.pon(new ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 1, curveSegments: 5 }).rotateX(-Math.PI / 2), HECHOS.acero, en(-.105, y + .002, .066, 0, .08));
  // Screwdriver: fluted red handle, steel shank, flat tip.
  const d = new Obra().pon(torno([[0, -.050], [.012, -.048], [.015, -.030], [.013, .006], [.016, .014], [.008, .020], [0, .020]], 10), HECHOS.roja);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; d.pon(varilla(.0028, .034, 5), HECHOS.goma, en(Math.sin(a) * .013, -.022, Math.cos(a) * .013)); }
  d.pon(varilla(.0048, .085, 8), HECHOS.acero, en(0, .060, 0)).pon(caja(.011, .014, .0025, 0), HECHOS.acero, en(0, .108, 0));
  b.suma(d, en(-.095, y + .016, -.004, 0, 0, -Math.PI / 2 + .02));
  // Spare gaskets threaded on a card with a peg.
  b.pon(caja(.095, .004, .085, .001), LONA, en(-.150, y + .002, -.062, 0, .12));
  for (const [r, c, k] of [[.036, HECHOS.goma, 0], [.030, HECHOS.roja, 1], [.024, HECHOS.goma, 2], [.018, HECHOS.agarre, 3]] as const) b.pon(anillo(r, .0042, Math.PI * 2), c, en(-.150 + k * .002, y + .0085 + k * .0065, -.062, Math.PI / 2));
  b.pon(varilla(.005, .040, 8), HECHOS.acero, en(-.150, y + .020, -.062));
  // Torch: knurled body, wide head, glass and switch.
  const l = new Obra().pon(torno([[0, -.075], [.016, -.073], [.019, -.062], [.017, -.056], [.017, .030], [.027, .050], [.028, .074], [.024, .076], [0, .076]], 18), HECHOS.azul);
  l.pon(torno([[0, .0765], [.022, .0765], [.014, .082], [0, .083]], 16), { color: "#e8dfb8", brillo: 1 }).pon(anillo(.026, .0028, Math.PI * 2), HECHOS.acero, en(0, .075, 0, Math.PI / 2));
  for (let i = 0; i < 4; i++) l.pon(anillo(.0172, .0022, Math.PI * 2), HECHOS.goma, en(0, -.040 + i * .011, 0, Math.PI / 2));
  l.pon(caja(.012, .022, .007, .003), HECHOS.roja, en(0, .014, .0185));
  b.suma(l, en(.078, y + .029, .062, 0, -.14, 0).multiply(en(0, 0, 0, 0, 0, -Math.PI / 2)));
  // Oil can with its long spout and pump.
  b.pon(torno([[0, 0], [.033, .001], [.035, .012], [.035, .062], [.028, .074], [.012, .082], [.012, .092], [0, .093]], 18), { color: "#6c7f52", metal: .5, gasto: .7, brillo: .6 }, en(.150, y, -.048));
  b.pon(tubo([[.150, y + .090, -.048], [.146, y + .112, -.048], [.118, y + .128, -.040], [.060, y + .140, -.026]], .0035, 6), HECHOS.laton);
  b.pon(anillo(.0345, .0022, Math.PI * 2), HECHOS.acero, en(.150, y + .016, -.048, Math.PI / 2)).pon(caja(.008, .006, .040, .002), HECHOS.acero, en(.158, y + .096, -.048, 0, 1.57));
  o.suma(b, mira(BANDEJA.a, FONDO + .175, BANCO.alto));
}
/** Drawer hung under the top, with its runners and a bar to pull it. */
export const CAJON = { a: BANCO.hasta - .21, y: BANCO.alto - .092 } as const;
function cajon(o: Obra): void {
  const c = new Obra();
  c.pon(caja(.30, .070, .30, .006), HECHOS.oscuro, en(0, 0, -.165));
  c.pon(caja(.34, .098, .016, .006), HECHOS.blanca, en(0, -.002, -.006));
  for (const x of [-.158, .158]) { c.pon(caja(.014, .020, .31, .002), HECHOS.acero, en(x, .012, -.170)); c.pon(caja(.016, .028, .05, .002), HECHOS.acero, en(x, .048, -.09)); for (const y of [-.034, .034]) c.pon(perno(.0055), HECHOS.acero, en(x * .97, y, .0025)); }
  c.pon(tubo([[-.065, -.008, .000], [-.062, -.008, .030], [.062, -.008, .030], [.065, -.008, .000]], .0075, 8, .15), HECHOS.agarre);
  for (const x of [-.065, .065]) c.pon(torno([[0, 0], [.013, 0], [.012, .005], [0, .006]], 10).rotateX(Math.PI / 2), HECHOS.acero, en(x, -.008, .002));
  c.pon(caja(.060, .010, .002, 0), HECHOS.roja, en(0, .028, .0035));
  o.suma(c, mira(CAJON.a, FONDO + .030, CAJON.y));
}
/** Folding stool before the bench: two crossed frames, their pin, rubber feet and a sewn canvas seat. */
export const BANQUETA = { a: BANCO.desde + .29, q: 1.78, alto: .34 } as const;
function banqueta(o: Obra): void {
  const b = new Obra(), h = BANQUETA.alto;
  for (const [x, s] of [[-.135, 1], [.135, 1], [-.112, -1], [.112, -1]] as const) { b.pon(tubo([[x, .016, s * .115], [x, h - .018, -s * .105]], .011, 6), HECHOS.aluminio); b.pon(torno([[0, 0], [.018, 0], [.016, .018], [.012, .024], [0, .024]], 10), HECHOS.goma, en(x, .0005, s * .115)); }
  b.pon(varilla(.006, .29, 8), HECHOS.acero, en(0, h / 2, .002, 0, 0, Math.PI / 2));
  for (const x of [-.147, .147]) b.pon(perno(.009), HECHOS.laton, en(x, h / 2, .002, 0, x < 0 ? -Math.PI / 2 : Math.PI / 2));
  for (const s of [-1, 1]) { b.pon(varilla(.012, .30, 10), HECHOS.aluminio, en(0, h - .015, s * .105, 0, 0, Math.PI / 2)); b.pon(varilla(.008, s > 0 ? .27 : .224, 8), HECHOS.aluminio, en(0, .070, s * .088, 0, 0, Math.PI / 2)); }
  // Canvas: it sags a little between the two bars.
  const f = (z: number, y: number, x = .125): Anillo => ({ c: [0, y, z], u: [x, 0, 0], v: [0, .0055, 0], e: .25 });
  b.pon(forro([f(-.116, h - .012), f(-.105, h + .001), f(-.055, h - .010), f(0, h - .015), f(.055, h - .010), f(.105, h + .001), f(.116, h - .012)], 12), HECHOS.azul);
  for (const x of [-.108, .108]) b.pon(tubo([[x, h + .006, -.104], [x, h - .006, -.050], [x, h - .0095, 0], [x, h - .006, .050], [x, h + .006, .104]], .0016, 4), LONA);
  o.suma(b, mira(BANQUETA.a, BANQUETA.q, 0));
}

// --- hooks, gloves, tether -------------------------------------------------------------------------------------------
function ganchos(o: Obra): void {
  const [a, b] = GANCHOS.angulos, y = GANCHOS.y;
  o.pon(sector(R - .016, R - .006, a - .085, b + .085, y - .004, .048, .003), HECHOS.aluminio);
  for (const q of [a - .070, (a + b) / 2, b + .070]) for (const h of [.008, .032]) o.pon(perno(.0065), HECHOS.acero, mira(q, R - .016, y + h));
  for (const [q, lados] of [[a, [-.062, .062]], [b, [0]]] as const) for (const x of lados) {
    const m = mira(q, R - .016, y + .020).multiply(en(x, 0, 0));
    o.pon(torno([[0, 0], [.014, 0], [.012, .006], [0, .007]], 10).rotateX(Math.PI / 2), HECHOS.acero, m);
    o.pon(tubo([[0, 0, .002], [0, -.004, .046], [0, .004, .062], [0, .028, .066]], .0055, 8), HECHOS.acero, m).pon(new SphereGeometry(.0085, 7, 5), HECHOS.roja, m.clone().multiply(en(0, .030, .066)));
  }
}
/** Pressure glove for a child, 16 cm from the wrist ring to the fingertips, hanging by its strap: fingers down, palm to the room. `s` is -1 or 1, the side of the thumb. */
function guante(s: number): Obra {
  const o = new Obra(), ov = (y: number, ax: number, az: number, e = 1, x = 0): Anillo => ({ c: [x, y, 0], u: [ax, 0, 0], v: [0, 0, az], e });
  // Strap from the hook to the wrist ring.
  o.pon(anillo(.014, .0036, Math.PI * 2), LONA, en(0, -.006, 0, 0, Math.PI / 2)).pon(caja(.014, .022, .007, .002), LONA, en(0, -.028, 0));
  o.pon(torno([[.020, -.036], [.030, -.038], [.033, -.044], [.033, -.056], [.029, -.058]], 20), HECHOS.acero, en(0, 0, 0, 0, 0, 0)).pon(anillo(.0335, .0028, Math.PI * 2), HECHOS.roja, en(0, -.050, 0, Math.PI / 2));
  o.pon(varilla(.022, .003, 14), HECHOS.goma, en(0, -.040, 0));
  o.pon(forro([ov(-.056, .030, .027), ov(-.072, .026, .021), ov(-.078, .029, .022), ov(-.084, .027, .019), ov(-.094, .033, .019, .8), ov(-.118, .039, .018, .7), ov(-.136, .037, .015, .65), ov(-.141, .030, .010, .6)], 12), LONA);
  // Palm and finger pads of rubber, and the bar over the knuckles.
  o.pon(forro([ov(-.098, .024, .004, .6), ov(-.130, .030, .004, .6)], 12), REFUERZO, en(0, 0, .0165));
  o.pon(tubo([[-.032, -.120, -.017], [0, -.122, -.022], [.032, -.120, -.017]], .0035, 6), REFUERZO);
  const dedo = (p: P3[], r: number) => { o.pon(tubo(p, r, 6), LONA); const f = p[p.length - 1]!; o.pon(new SphereGeometry(r * 1.06, 6, 4), REFUERZO, en(...f)); };
  [-.0270, -.009, .009, .0270].forEach((x, i) => { const largo = [.040, .050, .053, .046][s > 0 ? i : 3 - i]!; dedo([[x, -.132, 0], [x * 1.05, -.136 - largo * .55, .002], [x * 1.08, -.136 - largo, .008]], .0088); });
  dedo([[s * .028, -.092, .004], [s * .047, -.116, .010], [s * .050, -.142, .016]], .0105);
  return o;
}
/** A coiled safety tether with its two snap hooks, on the second hook. */
function cuerda(o: Obra): void {
  const c = new Obra();
  for (let i = 0; i < 4; i++) c.pon(anillo(.078 - (i % 2) * .006, .0065, Math.PI * 2), HECHOS.agarre, en((i - 1.5) * .004, -.078 - i * .003, (i - 1.5) * .010, .03 * (i - 1.5), .05 * (i % 2)));
  c.pon(caja(.030, .040, .058, .008), HECHOS.oscuro, en(0, -.150, 0));
  for (const x of [-.022, .030]) { c.pon(tubo([[x * .5, -.155, .012], [x, -.185, .022], [x, -.215, .024]], .006, 6), HECHOS.agarre); c.pon(anillo(.017, .0046, Math.PI * 1.75), HECHOS.acero, en(x, -.238, .024, 0, 0, Math.PI * .65)); c.pon(varilla(.0028, .024, 6), HECHOS.roja, en(x + .009, -.234, .024, 0, 0, .35)); }
  o.suma(c, mira(GANCHOS.angulos[1], R - .070, GANCHOS.y + .024));
}

// --- boots -----------------------------------------------------------------------------------------------------------
/** Suit boot, 21 cm: lugged sole, upper with its toe cap, soft ankle with pleats, locking ring on top and a strap with buckle. Toe towards +z, origin under the heel middle. */
function bota(): Obra {
  const o = new Obra(), planta = (y: number, ancho: number, z0: number, z1: number, e = .8): Anillo => ({ c: [0, y, (z0 + z1) / 2], u: [ancho, 0, 0], v: [0, 0, (z1 - z0) / 2], e });
  o.pon(forro([planta(.006, .043, -.066, .137), planta(.012, .048, -.070, .142), planta(.030, .048, -.070, .142), planta(.034, .044, -.066, .137)], 14), SUELA);
  for (let i = 0; i < 7; i++) o.pon(caja(i < 1 || i > 5 ? .060 : .084, .0065, .014, .002), SUELA, en(0, .0035, -.052 + i * .029));
  o.pon(forro([planta(.033, .042, -.063, .134), planta(.055, .043, -.064, .128), planta(.072, .040, -.062, .100), planta(.086, .037, -.058, .052, .9), planta(.098, .037, -.056, .040, 1)], 14), LONA);
  o.pon(forro([planta(.0335, .0435, .072, .1365), planta(.052, .0425, .080, .128), planta(.066, .032, .082, .108, 1), planta(.070, .018, .084, .096, 1)], 16), REFUERZO);
  const tobillo: Anillo[] = []; for (const [y, q] of [[.092, .040], [.104, .046], [.112, .041], [.124, .047], [.132, .042], [.148, .046], [.168, .044]] as const) tobillo.push({ c: [0, y, -.010], u: [q, 0, 0], v: [0, 0, q * 1.08] });
  o.pon(forro(tobillo, 14), LONA);
  o.pon(torno([[.040, .166], [.048, .168], [.050, .176], [.050, .186], [.044, .190], [.038, .188]], 18), HECHOS.acero, en(0, 0, -.010)).pon(anillo(.0505, .0026, Math.PI * 2), HECHOS.roja, en(0, .180, -.010, Math.PI / 2));
  o.pon(varilla(.040, .004, 18), HECHOS.goma, en(0, .174, -.010));
  o.pon(tubo([[-.041, .048, .030], [-.036, .082, .048], [0, .097, .050], [.036, .082, .048], [.041, .048, .030]], .0065, 6), REFUERZO);
  o.pon(caja(.020, .008, .016, .002), HECHOS.acero, en(.018, .098, .050, 0, 0, -.35)).pon(caja(.010, .005, .022, .001), HECHOS.roja, en(.018, .104, .050, 0, 0, -.35));
  return o;
}
/** Where the boots stand: on a low rack of bars under the bench, toes to the room. */
export const BOTAS = { a: BANCO.desde + .12, q: R - .34, rejilla: .045 } as const;
function botas(o: Obra): void {
  const r = new Obra(), h = BOTAS.rejilla;
  for (let i = 0; i < 6; i++) r.pon(varilla(.0055, .27, 8), HECHOS.acero, en(0, h - .0055, -.060 + i * .036, 0, 0, Math.PI / 2));
  for (const x of [-.130, .130]) { r.pon(caja(.016, .016, .24, .003), HECHOS.oscuro, en(x, h - .018, .030)); for (const z of [-.078, .138]) r.pon(torno([[0, 0], [.016, 0], [.015, .004], [.008, .006], [.008, h - .022], [0, h - .022]], 10), HECHOS.aluminio, en(x, .0005, z)); }
  r.suma(bota(), en(-.062, h, -.006, 0, -.07)).suma(bota(), en(.064, h, .004, 0, .10));
  o.suma(r, mira(BOTAS.a, BOTAS.q, 0));
}

// --- helmet ----------------------------------------------------------------------------------------------------------
/** Her bubble is cut off below at this height (see `traje.ts`); the neck ring of the copy sits on that edge. */
const BORDE = .898, CORTE = Math.acos((BORDE - BURBUJA.y) / BURBUJA.abajo), BOCA_X = BURBUJA.ancho * Math.sin(CORTE), BOCA_Z = BURBUJA.fondo * Math.sin(CORTE), BAJO = BURBUJA.y - BORDE, ARO = .013;
/** Middle of the hung helmet: `ARO_CASCO.y` is the top of the pad it rests on, `fuera` its distance from the wall. */
export const COLGADO = { a: ARO_CASCO.a, fuera: ARO_CASCO.fuera, y: ARO_CASCO.y + ARO + BAJO } as const;
const elipse = (g: BufferGeometry, m: Matrix4) => g.applyMatrix4(new Matrix4().makeScale(1, 1, BOCA_Z / BOCA_X)).applyMatrix4(m);
function soporte(o: Obra): void {
  const s = new Obra(), y = -.012;
  // Open half-moon of padded tube, the gap towards the room so that the helmet slides in.
  s.pon(elipse(anillo(BOCA_X, .012, Math.PI * 1.45).rotateX(Math.PI / 2).rotateY(-Math.PI * .775), en(0, y, 0)), HECHOS.goma);
  for (const k of [-1, 1]) { const a = k * Math.PI * .275; s.pon(new SphereGeometry(.0135, 7, 5), HECHOS.roja, en(Math.sin(a) * BOCA_X, y, Math.cos(a) * BOCA_Z)); }
  for (let i = -2; i <= 2; i++) { const a = Math.PI + i * .50; s.pon(anillo(.0128, .0018, Math.PI * 2), LONA, en(Math.sin(a) * BOCA_X, y, Math.cos(a) * BOCA_Z, 0, a + Math.PI / 2)); }
  const atras = -COLGADO.fuera;
  s.pon(caja(.11, .17, .010, .004), HECHOS.aluminio, en(0, -.075, atras + .012));
  for (const x of [-.040, .040]) for (const h of [-.140, -.010]) s.pon(perno(.0075), HECHOS.acero, en(x, h, atras + .018));
  for (const x of [-.042, .042]) {
    s.pon(tubo([[x, y - .010, atras + .016], [x, y - .010, -BOCA_Z * .88]], .0085, 8), HECHOS.acero);
    s.pon(tubo([[x, -.130, atras + .016], [x * 1.3, y - .014, -BOCA_Z * .80]], .0065, 8), HECHOS.acero);
  }
  o.suma(s, mira(ARO_CASCO.a, R - COLGADO.fuera, ARO_CASCO.y));
}
/** Copy of her helmet: the same bubble, its metal neck ring and two latches. Origin in the middle of the bubble, +z is the front. */
function crearCopia(material: Material, guardar: Guardar): Group {
  const g = new Group(); g.name = "casco";
  const o = new Obra(), y = -BAJO;
  o.pon(elipse(anillo(BOCA_X, ARO, Math.PI * 2).rotateX(Math.PI / 2), en(0, y, 0)), ARO_SUYO);
  o.pon(elipse(anillo(BOCA_X + .010, .0045, Math.PI * 2).rotateX(Math.PI / 2), en(0, y + .006, 0)), LABIO_SUYO);
  for (const s of [-1, 1]) { o.pon(caja(.020, .040, .044, .005), ARO_SUYO, en(s * (BOCA_X + .016), y + .006, 0)).pon(caja(.008, .030, .018, .003), HECHOS.acero, en(s * (BOCA_X + .029), y + .010, 0)).pon(varilla(.005, .050, 8), HECHOS.oscuro, en(s * (BOCA_X + .024), y - .006, 0, Math.PI / 2)); }
  g.add(o.malla(material, guardar));
  const bola = guardar(new SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, CORTE)), p = bola.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * BURBUJA.ancho, p.getY(i) * (p.getY(i) > 0 ? BURBUJA.arriba : BURBUJA.abajo), p.getZ(i) * BURBUJA.fondo);
  bola.computeVertexNormals();
  const cristal = guardar(new MeshLambertMaterial({ color: "#d2a58a", emissive: "#3a2a26", transparent: true, opacity: 1, depthWrite: false, side: DoubleSide }));
  // Clear face on, milky and bright towards the rim, as a bubble of glass is.
  cristal.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float borde = 1.0 - abs(dot(normal, normalize(vViewPosition)));\n diffuseColor.a = 0.07 + 0.70 * borde * borde * borde;\n#include <opaque_fragment>"); };
  cristal.customProgramCacheKey = () => "cascoColgado";
  const vidrio = new Mesh(bola, cristal); vidrio.name = "vidrio"; vidrio.renderOrder = 20; g.add(vidrio);
  // Two glints of the lamp, so that the glass reads as glass.
  const brillo = guardar(new MeshLambertMaterial({ color: "#ffffff", emissive: "#ffffff", transparent: true, opacity: .8, depthWrite: false }));
  for (const [r, de, a, grueso] of [[.80, .55, .62, .0045], [.66, .75, .28, .0028]] as const) {
    const puntos: P3[] = Array.from({ length: 9 }, (_, i) => { const t = de + a * i / 8, f = Math.sqrt(1 - r * r); return [-BURBUJA.ancho * r * Math.cos(t) * 1.004, BURBUJA.arriba * r * Math.sin(t) * 1.004, BURBUJA.fondo * f * 1.004]; });
    const luz = new Mesh(guardar(tubo(puntos, grueso, 5)), brillo); luz.renderOrder = 21; g.add(luz);
  }
  g.position.set(...punto(COLGADO.a, R - COLGADO.fuera, COLGADO.y)); g.rotation.y = COLGADO.a + Math.PI; g.visible = false; return g;
}

export class Enseres {
  /** `cepillo` and `boquilla` can be taken in the hand: their origin is the middle of the handle, with the handle along +y and what works at -y. */
  readonly raiz = new Group(); readonly cepillo: Group; readonly boquilla: Group;
  /** Her helmet once she has taken it off and hung it: hidden until then. */
  readonly casco: Group;
  readonly limpieza: Limpieza;
  constructor(material: Material, guardar: Guardar) {
    this.limpieza = new Limpieza(material, guardar); this.cepillo = this.limpieza.cepillo; this.boquilla = this.limpieza.boquilla;
    const o = new Obra();
    mesa(o); mordaza(o); bandeja(o); cajon(o); banqueta(o); ganchos(o); cuerda(o); botas(o); soporte(o);
    for (const s of [-1, 1]) o.suma(guante(-s), mira(GANCHOS.angulos[0], R - .072, GANCHOS.y + .026).multiply(en(s * .062, 0, 0, 0, s * .12, s * .02)));
    o.suma(this.limpieza.fija);
    const fija = o.malla(material, guardar); fija.name = "enseres";
    this.casco = crearCopia(material, guardar);
    this.raiz.add(fija, this.limpieza.raiz, this.casco);
  }
  /** Where the brush and the nozzle hang. */
  get reposo() { return { cepillo: this.limpieza.reposoCepillo, boquilla: this.limpieza.reposoBoquilla }; }
  devolver(que: Group): void { this.limpieza.devolver(que); }
  /** Call after moving the nozzle: see `Limpieza.manguera`. */
  manguera(): number { return this.limpieza.manguera(); }
  cajas(): Obstaculo[] {
    const tramo = (BANCO.hasta - BANCO.desde) / 3, q = R - BANCO.hondo / 2;
    const banco = [0, 1, 2].map((i) => { const a = BANCO.desde + tramo * (i + .5); return { x: q * Math.sin(a), z: q * Math.cos(a), rumbo: a + Math.PI, medioX: q * Math.sin(tramo / 2), medioZ: BANCO.hondo / 2 }; });
    const de = (a: number, r: number, medioX: number, medioZ: number) => ({ x: r * Math.sin(a), z: r * Math.cos(a), rumbo: a + Math.PI, medioX, medioZ });
    return [...banco, de(BOTAS.a, BOTAS.q + .03, .14, .12), de(BANQUETA.a, BANQUETA.q, .15, .12), this.limpieza.caja()];
  }
}
