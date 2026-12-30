/** What cleans her on the airlock side: the dust brush on its peg and the vacuum bolted to the wall, with its corrugated hose and nozzle. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, Quaternion, Shape, TorusGeometry, TubeGeometry, Vector3, type Material } from "three";
import { LIMPIEZA, R } from "./medidas";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { en, enMuro, HECHOS, Obra, torno, varilla, type Hecho } from "./obra";
type Guardar = <T extends { dispose(): void }>(x: T) => T;

/** The shared box with one step in its edges instead of two: a third of the triangles. */
export const caja = (x: number, y: number, z: number, canto = .003): BufferGeometry => canto > 0 && [x, y, z].sort((a, b) => a - b)[1]! > .045 ? new RoundedBoxGeometry(x, y, z, 1, Math.min(canto, x / 2.01, y / 2.01, z / 2.01)) : new BoxGeometry(x, y, z);
/** As the shared `tubo`, with rings only where the pipe bends: a straight run is one piece. */
export const tubo = (puntos: readonly (readonly [number, number, number])[], radio: number, lados = 8, tension = .5): BufferGeometry => { const c = new CatmullRomCurve3(puntos.map((p) => new Vector3(...p)), false, "catmullrom", tension); return new TubeGeometry(c, puntos.length < 3 ? 1 : Math.max(5, Math.round(c.getLength() / .075)), radio, lados); };
/** Socket screw with few faces (the shared one is too dear for dozens of them); it sticks out along +z. */
export const perno = (r = .007): BufferGeometry => torno([[r, -.002], [r, r * .8], [0, r * .8]], 5).rotateX(Math.PI / 2);
export const anillo = (r: number, grueso: number, arco = Math.PI * 2, lados = 4, tramos = Math.max(8, Math.min(24, Math.round(r * arco * 40)))): BufferGeometry => new TorusGeometry(r, grueso, lados, tramos, arco);
/** A skin over rings: each ring has a centre, two axes and how square it is (1 round, towards 0 boxy). Both ends are closed. */
export interface Anillo { c: readonly [number, number, number]; u: readonly [number, number, number]; v: readonly [number, number, number]; e?: number }
export function forro(anillos: readonly Anillo[], lados = 16): BufferGeometry {
  const pos: number[] = [], ind: number[] = [];
  const primero = anillos[0]!, ultimo = anillos[anillos.length - 1]!, lomo = new Vector3(...ultimo.c).sub(new Vector3(...primero.c));
  const giro = new Vector3(...primero.u).cross(new Vector3(...primero.v)).dot(lomo) < 0;
  const pow = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e;
  for (const { c, u, v, e = 1 } of anillos) for (let k = 0; k < lados; k++) { const a = k / lados * Math.PI * 2, co = pow(Math.cos(a), e), si = pow(Math.sin(a), e); for (let j = 0; j < 3; j++) pos.push(c[j]! + u[j]! * co + v[j]! * si); }
  const tri = (a: number, b: number, c: number) => giro ? ind.push(a, b, c) : ind.push(a, c, b);
  for (let i = 0; i + 1 < anillos.length; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; tri(a, a + lados, b); tri(b, a + lados, b + lados); }
  // Caps, with their own points so that the edge stays sharp.
  for (const [i, al] of [[0, false], [anillos.length - 1, true]] as const) {
    const base = pos.length / 3; for (let k = 0; k < lados; k++) pos.push(pos[(i * lados + k) * 3]!, pos[(i * lados + k) * 3 + 1]!, pos[(i * lados + k) * 3 + 2]!);
    pos.push(...anillos[i]!.c);
    for (let k = 0; k < lados; k++) { const a = base + k, b = base + (k + 1) % lados; if (al) tri(base + lados, b, a); else tri(base + lados, a, b); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
}

const NAILON: Hecho = { color: "#8d7a62", gasto: 0, brillo: .1 }, FILTRO: Hecho = { color: "#c2ae92", gasto: 0 }, MANGUERA: Hecho = { color: "#bd6a32", gasto: .2, brillo: .3 };
/** Where things are kept, from the shared measures. */
const A_CEP = LIMPIEZA.cepillo.a, A_ASP = LIMPIEZA.aspiradora.a, Y_ASP = LIMPIEZA.aspiradora.y;
const A_BOQ = A_ASP - .115, Y_BOQ = .80, FUERA_CEP = .045, FUERA_BOQ = .055;
/** Hose: its own length, the longest it may ever be drawn, and how far from the outlet the nozzle can be taken. */
export const MANGUERA_LARGO = 1.25, MANGUERA_TOPE = 1.9, ALCANCE = 1.55;
export interface Reposo { position: Vector3; quaternion: Quaternion }
const reposo = (a: number, y: number, fuera: number): Reposo => ({ position: new Vector3((R - fuera) * Math.sin(a), y, (R - fuera) * Math.cos(a)), quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a + Math.PI) });

/** The Apollo lunar dust brush (34 x 13.3 x 4.4 cm, nylon bristles) at the size of a child's hand: 26 cm. Handle along +y, bristles at -y, origin in the middle of the handle. */
function cepillo(): Obra {
  const o = new Obra(), oval = (y: number, ax: number, az: number, e = 1): Anillo => ({ c: [0, y, 0], u: [ax, 0, 0], v: [0, 0, az], e });
  o.pon(forro([oval(-.062, .014, .010), oval(-.040, .0125, .012), oval(-.005, .0135, .0132), oval(.040, .0128, .0125), oval(.066, .014, .0115), oval(.075, .010, .008)], 14), HECHOS.aluminio);
  for (let i = 0; i < 5; i++) o.pon(anillo(.0134, .0016, Math.PI * 2), HECHOS.goma, en(0, -.026 + i * .012, 0, Math.PI / 2));
  o.pon(anillo(.011, .0035, Math.PI * 2), HECHOS.acero, en(0, .086, 0));
  // Stainless head: a fan clamped round the bristles, with its two rivets.
  o.pon(forro([oval(-.060, .015, .0105, .6), oval(-.078, .026, .013, .5), oval(-.092, .044, .0155, .35), oval(-.112, .048, .016, .3)], 20), HECHOS.acero);
  for (const s of [-1, 1]) for (const x of [-.028, .028]) o.pon(perno(.0045), HECHOS.laton, en(x, -.101, s * .0158, 0, s > 0 ? 0 : Math.PI));
  // Bristles in rows, spreading a little and unequal.
  const pelo = new CylinderGeometry(.0017, .0011, 1, 3, 1, true), n = 17, filas = 5;
  for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) {
    const u = (i + (f % 2) * .5) / (n - .5) * 2 - 1, w = f / (filas - 1) * 2 - 1, largo = .068 + .006 * Math.sin(i * 2.4 + f * 1.7), x0 = u * .044, z0 = w * .0125;
    const a = new Vector3(x0, -.110, z0), b = new Vector3(x0 * 1.14 + .002 * Math.sin(i * 5.1 + f), -.110 - largo, z0 * 1.25), d = a.clone().sub(b);
    o.pon(pelo, NAILON, new Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()), new Vector3(1, d.length(), 1)));
  }
  return o;
}

/** Hand tool of the vacuum: handle of radius 0.016 along +y, the hose on top and the flat mouth with its short bristles below. */
function boquilla(): Obra {
  const o = new Obra();
  o.pon(torno([[.0135, -.066], [.0175, -.058], [.016, -.050], [.016, .050], [.019, .056], [.022, .060], [.022, .086], [.0185, .090], [0, .090]], 12), HECHOS.oscuro);
  for (let i = 0; i < 6; i++) o.pon(anillo(.0163, .0018, Math.PI * 2), HECHOS.goma, en(0, -.034 + i * .013, 0, Math.PI / 2));
  o.pon(anillo(.0228, .0022, Math.PI * 2), HECHOS.acero, en(0, .068, 0, Math.PI / 2)).pon(anillo(.0228, .0022, Math.PI * 2), HECHOS.acero, en(0, .080, 0, Math.PI / 2));
  o.pon(caja(.008, .012, .008, .002), HECHOS.acero, en(.0245, .074, 0)).pon(caja(.008, .010, .012, .003), HECHOS.roja, en(0, .030, .017));
  const oval = (y: number, ax: number, az: number, e: number): Anillo => ({ c: [0, y, 0], u: [ax, 0, 0], v: [0, 0, az], e });
  o.pon(forro([oval(-.064, .014, .014, 1), oval(-.085, .022, .013, .8), oval(-.112, .040, .012, .45), oval(-.132, .044, .013, .35)], 18), HECHOS.aluminio);
  o.pon(forro([oval(-.1325, .046, .0145, .35), oval(-.142, .046, .0145, .35)], 18), HECHOS.goma);
  const pelo = new CylinderGeometry(.0013, .0009, .018, 3, 1, true);
  for (const z of [-.010, .010]) for (let i = 0; i < 12; i++) o.pon(pelo, NAILON, en(-.038 + i * .0069, -.150, z, z * 14));
  return o;
}

/** The wall unit: back plate, motor head, the pleated filter behind its guard rods and the dust can under two toggle latches. Its +z looks into the room. */
function cuerpoFijo(): Obra {
  const o = new Obra(), z = .150, r = .108;
  o.pon(caja(.17, .46, .010, .004), HECHOS.aluminio, en(0, .0, .013));
  for (const x of [-.066, .066]) for (const y of [-.207, -.06, .09, .207]) o.pon(perno(.008), HECHOS.acero, en(x, y, .019));
  // Two arms and band clamps hold the can off the wall.
  for (const y of [-.11, .165]) {
    o.pon(caja(.07, .028, .040, .004), HECHOS.oscuro, en(0, y, .034)).pon(anillo(r + .004, .007, Math.PI * 2), HECHOS.acero, en(0, y, z, Math.PI / 2));
    o.pon(caja(.030, .022, .022, .003), HECHOS.acero, en((r + .012) * Math.sin(.9), y, z + (r + .012) * Math.cos(.9), 0, .9)).pon(perno(.006), HECHOS.laton, en((r + .024) * Math.sin(.9), y, z + (r + .024) * Math.cos(.9), 0, .9));
  }
  // Dust can, with its rolled seams and the drain cap below.
  o.pon(torno([[0, -.212], [.060, -.210], [.096, -.198], [r, -.176], [r, -.062], [r + .006, -.056], [r + .006, -.046], [.094, -.044], [0, -.044]], 18), HECHOS.aluminio, en(0, 0, z));
  o.pon(torno([[0, -.226], [.028, -.226], [.030, -.210], [0, -.210]], 12), HECHOS.oscuro, en(0, 0, z));
  o.pon(anillo(r + .002, .0035, Math.PI * 2), HECHOS.acero, en(0, -.150, z, Math.PI / 2));
  // Filter: a star in plan, so every fold catches its own light.
  const estrella = new Shape(), pliegues = 24; for (let i = 0; i < pliegues * 2; i++) { const a = i / (pliegues * 2) * Math.PI * 2, q = i % 2 ? .072 : .088; estrella[i ? "lineTo" : "moveTo"](q * Math.cos(a), q * Math.sin(a)); }
  o.pon(new ExtrudeGeometry(estrella, { depth: .15, bevelEnabled: false }).rotateX(-Math.PI / 2), FILTRO, en(0, -.044, z));
  for (const y of [-.040, .104]) o.pon(anillo(.088, .007, Math.PI * 2), HECHOS.goma, en(0, y, z, Math.PI / 2));
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; o.pon(varilla(.0045, .160, 8), HECHOS.acero, en(Math.sin(a) * (r - .008), .033, z + Math.cos(a) * (r - .008))); }
  // Motor head.
  o.pon(torno([[0, .106], [r + .004, .106], [r + .006, .116], [r, .122], [r, .192], [.092, .214], [.060, .224], [0, .226]], 18), HECHOS.blanca, en(0, 0, z));
  for (let i = -4; i <= 4; i++) { const a = i * .16; o.pon(caja(.007, .040, .006, .002), HECHOS.goma, en((r + .001) * Math.sin(a), .150, z + (r + .001) * Math.cos(a), 0, a)); }
  o.pon(torno([[0, 0], [.016, 0], [.016, .008], [.012, .012], [0, .012]], 12), HECHOS.roja, en(.030, .221, z + .030)).pon(torno([[0, 0], [.007, 0], [.006, .006], [0, .007]], 8), HECHOS.agarre, en(-.030, .221, z + .030));
  // Toggle latches that let the can drop to be emptied.
  for (const a of [-1.05, 1.05]) {
    const m = (q: number, y: number) => en(Math.sin(a) * q, y, z + Math.cos(a) * q, 0, a);
    o.pon(caja(.026, .016, .010, .002), HECHOS.acero, m(r + .007, -.035)).pon(caja(.018, .050, .006, .002), HECHOS.acero, m(r + .014, -.062)).pon(caja(.026, .016, .010, .002), HECHOS.acero, m(r + .007, -.088));
    o.pon(varilla(.005, .032, 8).rotateZ(Math.PI / 2), HECHOS.roja, m(r + .020, -.084));
  }
  // Outlet of the hose, low on the front.
  o.pon(tubo([[0, -.150, z + r - .02], [0, -.156, z + r + .022], [0, -.188, z + r + .034]], .024, 12), HECHOS.oscuro);
  o.pon(anillo(.027, .0055, Math.PI * 2), HECHOS.acero, en(0, -.186, z + r + .034, Math.PI / 2 - .25));
  return o;
}
/** Outlet in the frame of the wall unit, where the hose begins. */
const SALIDA = new Vector3(0, -.190, .150 + .108 + .034);

/** The peg of the brush and the clip of the nozzle, screwed to the wall. */
function soportes(): Obra {
  const o = new Obra();
  const placa = (a: number, y: number) => { const m = enMuro(R, a, y), p = new Obra().pon(caja(.05, .075, .008, .003), HECHOS.aluminio, en(0, 0, .007)); for (const q of [-.024, .024]) p.pon(perno(.006), HECHOS.acero, en(0, q, .011)); o.suma(p, m); return m; };
  // Peg: out through the loop of the handle and turned up at the tip.
  const yc = LIMPIEZA.cepillo.y + .090, mc = placa(A_CEP, yc);
  o.pon(tubo([[0, 0, .008], [0, 0, FUERA_CEP + .008], [0, .004, FUERA_CEP + .016], [0, .018, FUERA_CEP + .018]], .0045, 8), HECHOS.acero, mc);
  // Clip: an open ring round the handle of the nozzle.
  const mb = placa(A_BOQ, Y_BOQ + .030);
  o.pon(caja(.016, .012, FUERA_BOQ - .028, .002), HECHOS.acero, mb.clone().multiply(en(0, 0, (FUERA_BOQ - .016 + .008) / 2)));
  o.pon(anillo(.0195, .0038, Math.PI * 1.5), HECHOS.roja, mb.clone().multiply(en(0, 0, FUERA_BOQ, Math.PI / 2, 0, 0)).multiply(en(0, 0, 0, 0, 0, Math.PI * .75)));
  return o;
}

/** Rings of the hose, one crest and one groove by turns, and their sides. */
const ANILLOS = 100, LADOS = 6, RADIO = .020;
/** Narrowest the loop is in plan: a corrugated hose does not fold on itself. */
const VUELTA = .24;
const PUNTOS = 48;
/** How high a hose of length `l` hangs at `x` of the `h` it spans, rising `d` from end to end: a catenary. */
function colgada(h: number, d: number, l: number): (x: number) => number {
  const r = Math.sqrt(l * l - d * d) / h; let bajo = 1e-4, alto = 40;
  // sinh(k) / k = r, with k = h / 2a.
  for (let i = 0; i < 30; i++) { const k = (bajo + alto) / 2; if (Math.sinh(k) / k > r) alto = k; else bajo = k; }
  const a = h / (2 * bajo), x0 = h / 2 - a * Math.atanh(d / l), c = -a * Math.cosh(-x0 / a);
  return (x) => a * Math.cosh((x - x0) / a) + c;
}
export class Limpieza {
  readonly raiz = new Group(); readonly cepillo = new Group(); readonly boquilla = new Group(); readonly tubo: Mesh;
  readonly reposoCepillo = reposo(A_CEP, LIMPIEZA.cepillo.y, FUERA_CEP); readonly reposoBoquilla = reposo(A_BOQ, Y_BOQ, FUERA_BOQ);
  /** Where the hose leaves the body, in the room. */
  readonly salida = SALIDA.clone().applyMatrix4(enMuro(R, A_ASP, Y_ASP));
  private frente = new Vector3(-Math.sin(A_ASP), 0, -Math.cos(A_ASP));
  readonly fija = new Obra();
  private ultima = new Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  private largoActual = 0;
  constructor(material: Material, guardar: Guardar) {
    this.fija.suma(cuerpoFijo(), enMuro(R, A_ASP, Y_ASP)).suma(soportes());
    this.cepillo.name = "cepillo"; this.boquilla.name = "boquilla";
    this.cepillo.add(cepillo().malla(material, guardar)); this.boquilla.add(boquilla().malla(material, guardar));
    this.devolver(this.cepillo); this.devolver(this.boquilla);
    // Hose: one strip of rings that is only moved, never rebuilt.
    const n = ANILLOS * LADOS, g = guardar(new BufferGeometry()), ind: number[] = [], col = new Float32Array(n * 3), hecho = new Float32Array(n * 3), c = new Color(MANGUERA.color);
    for (let i = 0; i < n; i++) { const junta = Math.floor(i / LADOS) % 2 ? 1.08 : .58; col.set([c.r * junta, c.g * junta, c.b * junta], i * 3); hecho.set([0, MANGUERA.gasto!, MANGUERA.brillo!], i * 3); }
    for (let i = 0; i + 1 < ANILLOS; i++) for (let k = 0; k < LADOS; k++) { const a = i * LADOS + k, b = i * LADOS + (k + 1) % LADOS; ind.push(a, b, a + LADOS, b, b + LADOS, a + LADOS); }
    for (const [k, v] of [["position", new Float32Array(n * 3)], ["normal", new Float32Array(n * 3)], ["color", col], ["aHecho", hecho]] as const) g.setAttribute(k, new BufferAttribute(v, 3));
    g.setIndex(ind); this.tubo = new Mesh(g, material); this.tubo.name = "manguera"; this.tubo.castShadow = this.tubo.receiveShadow = true; this.tubo.frustumCulled = false;
    this.raiz.add(this.cepillo, this.boquilla, this.tubo); this.manguera();
  }
  /** Puts the brush or the nozzle back where it hangs. */
  devolver(que: Group): void { const r = que === this.cepillo ? this.reposoCepillo : this.reposoBoquilla; que.position.copy(r.position); que.quaternion.copy(r.quaternion); }
  /**
   * Draws the hose from the body to wherever the nozzle is, hanging with its own weight and never through the floor or the wall. A nozzle taken farther than it reaches is pulled back.
   * Returns its length in metres. Costs nothing while the nozzle is still.
   */
  manguera(): number {
    const b = this.boquilla; b.updateWorldMatrix(true, false); this.raiz.updateWorldMatrix(true, false);
    const m = new Matrix4().copy(this.raiz.matrixWorld).invert().multiply(b.matrixWorld);
    if (m.equals(this.ultima)) return this.largoActual;
    const fin = new Vector3(0, .086, 0).applyMatrix4(m), eje = new Vector3(0, 1, 0).transformDirection(m), lejos = fin.distanceTo(this.salida);
    if (lejos > ALCANCE && b.parent === this.raiz) { const vuelve = fin.clone().sub(this.salida).multiplyScalar(ALCANCE / lejos - 1); b.position.add(vuelve); return this.manguera(); }
    this.ultima.copy(m);
    const p = this.colgar(fin, eje);
    this.largoActual = p.reduce((t, q, i) => i ? t + q.distanceTo(p[i - 1]!) : 0, 0);
    const pos = this.tubo.geometry.getAttribute("position") as BufferAttribute, nor = this.tubo.geometry.getAttribute("normal") as BufferAttribute;
    const antes = new Vector3(0, 1, 0), dir = new Vector3(), giro = new Quaternion(), paso = new Quaternion(), v = new Vector3();
    for (let i = 0; i < ANILLOS; i++) {
      dir.copy(p[Math.min(i + 1, ANILLOS - 1)]!).sub(p[Math.max(0, i - 1)]!).normalize(); paso.setFromUnitVectors(antes, dir); giro.premultiply(paso); antes.copy(dir);
      const q = i % 2 ? RADIO : RADIO * .78;
      for (let k = 0; k < LADOS; k++) { const a = k / LADOS * Math.PI * 2; v.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(giro); nor.setXYZ(i * LADOS + k, v.x, v.y, v.z); pos.setXYZ(i * LADOS + k, p[i]!.x + v.x * q, p[i]!.y + v.y * q, p[i]!.z + v.z * q); }
    }
    pos.needsUpdate = nor.needsUpdate = true; this.tubo.geometry.computeBoundingSphere();
    return this.largoActual;
  }
  /**
   * Where the hose runs, at even steps: down out of the outlet, hanging by its own weight (on the floor if it is long enough to reach it) and up into the top of the nozzle.
   * In plan its loop bows to one side when the ends are close, and its bends are eased, as a corrugated hose does.
   */
  private colgar(fin: Vector3, eje: Vector3): Vector3[] {
    const a = this.salida.clone().addScaledVector(this.frente, .035); a.y -= .07;
    // It comes up beside the nozzle, on the side of the outlet, and turns over into its top.
    const costado = a.clone().sub(fin); costado.addScaledVector(eje, -costado.dot(eje)); if (costado.lengthSq() < 1e-6) costado.copy(this.frente); costado.normalize();
    const b = fin.clone().addScaledVector(eje, .06).addScaledVector(costado, .09);
    const dx = b.x - a.x, dz = b.z - a.z, llano = Math.hypot(dx, dz), comba = Math.max(.11, (VUELTA - llano) * .8);
    // To the side that is not the wall.
    let lx = -dz / (llano || 1), lz = dx / (llano || 1); if (lx * this.frente.x + lz * this.frente.z < 0) { lx = -lx; lz = -lz; }
    if (llano < 1e-3) { lx = this.frente.x; lz = this.frente.z; }
    const planta = (t: number): [number, number] => { const s = Math.sin(Math.PI * t) * comba; return [a.x + dx * t + lx * s, a.z + dz * t + lz * s]; };
    const vuelo = [0]; let antes = planta(0);
    for (let i = 1; i <= PUNTOS; i++) { const q = planta(i / PUNTOS); vuelo.push(vuelo[i - 1]! + Math.hypot(q[0] - antes[0], q[1] - antes[1])); antes = q; }
    const h = Math.max(.02, vuelo[PUNTOS]!), d = b.y - a.y, largo = Math.max(MANGUERA_LARGO - .17, Math.hypot(h, d) * 1.02), y = colgada(h, d, largo), suelo = RADIO * 1.15;
    const via = [this.salida.clone(), a.clone().lerp(this.salida, .5).addScaledVector(this.frente, .01)];
    for (let i = 0; i <= PUNTOS; i++) { const [x, z] = planta(i / PUNTOS); via.push(new Vector3(x, Math.max(suelo, a.y + y(vuelo[i]!)), z)); }
    via.push(fin.clone().addScaledVector(eje, .10).addScaledVector(costado, .075), fin.clone().addScaledVector(eje, .11).addScaledVector(costado, .03), fin.clone().addScaledVector(eje, .055), fin.clone());
    const tope = R - RADIO * 1.2 - .012, dentro = (q: Vector3) => { const r = Math.hypot(q.x, q.z); if (q.y < suelo) q.y = suelo; if (r > tope) { q.x *= tope / r; q.z *= tope / r; } };
    const medio = new Vector3();
    for (let k = 0; k < 14; k++) for (let i = 2; i < via.length - 2; i++) { via[i]!.lerp(medio.addVectors(via[i - 1]!, via[i + 1]!).multiplyScalar(.5), .5); dentro(via[i]!); }
    via.forEach(dentro);
    // Even steps along it, so that the corrugation is the same all the way.
    const hasta = [0]; for (let i = 1; i < via.length; i++) hasta.push(hasta[i - 1]! + via[i]!.distanceTo(via[i - 1]!));
    let j = 0; return Array.from({ length: ANILLOS }, (_, i) => { const s = hasta[hasta.length - 1]! * i / (ANILLOS - 1); while (j + 2 < via.length && hasta[j + 1]! < s) j++; const q = via[j]!.clone().lerp(via[j + 1]!, Math.min(1, (s - hasta[j]!) / ((hasta[j + 1]! - hasta[j]!) || 1))); dentro(q); return q; });
  }
  /** Obstacle of the wall unit. */
  caja() { const q = R - .14; return { x: q * Math.sin(A_ASP), z: q * Math.cos(A_ASP), rumbo: A_ASP + Math.PI, medioX: .13, medioZ: .14 }; }
}
