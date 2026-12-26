/** A round pressure hatch: its frame stays in the wall, its leaf swings on a hinge, and a hand wheel moves the dogs that hold it. */
import { Box3, BoxGeometry, BufferGeometry, CircleGeometry, CylinderGeometry, Group, Matrix4, Mesh, Quaternion, Sphere, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, type Material } from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { ABIERTA, ESCOTILLA, HOJA, MAMPARO, PASO, type Cual } from "./medidas";
import { disco as anillado, losa, nervio, remache, type Sobre } from "./forma";
import { en, HECHOS, Obra, torno, varilla, type Hecho } from "./obra";
import { COSTILLAS, VENTANILLA } from "./medidas";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export type Lado = "dentro" | "fuera";

/**
 * How far each leaf turns. The outer one takes the shared 95 degrees. The inner one cannot: it is 1.6 m wide and the workshop behind the
 * parting wall is only 1.75 m deep, so past some 72 degrees its far edge goes into the curved wall.
 */
export { ABIERTA };
/** Lowest point of the leaf over the floor: its bottom is cut flat, a 0.80 m leaf centred at 0.745 m would go into it. */
export const BAJO = .008;
const EJE = .07, U = Math.abs(ESCOTILLA.afuera.gozne), Y = new Vector3(0, 1, 0);
/** Where the six dogs are, counted from the direction away from the hinge: none where the rim turns too close to the pin. */
const SEGUROS = [0, 52, 115, 152, 208, 308].map((g) => g * Math.PI / 180);
/** Crank radius, rod length, travel of a bolt and the radius where its inner end rests when holding. */
const LEVA = .11, VARILLA = .5822, CARRERA = .055, FUERA = .68, PERNO = .158, ZV = -.046;
const VIDRIO: Hecho = { color: "#22364a", metal: .35, gasto: 0, brillo: 1, chapa: 4 }, AMARILLO: Hecho = { color: "#d8a92e", metal: 0, gasto: .5, brillo: .3 }, HOJA_PINTADA: Hecho = { color: "#c9c4b8", metal: .1, gasto: .7, brillo: .3 }, HOJA_CHAPA: Hecho = { ...HOJA_PINTADA, chapa: 3 };

/** A box with one flat chamfer on every edge (44 triangles): for the many small parts. */
export function bloque(x: number, y: number, z: number, canto = .006): BufferGeometry {
  const c = Math.min(canto, x / 2.5, y / 2.5, z / 2.5), m = [x / 2, y / 2, z / 2], pts: Vector3[] = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) for (let e = 0; e < 3; e++) pts.push(new Vector3(i * (m[0]! - (e === 0 ? 0 : c)), j * (m[1]! - (e === 1 ? 0 : c)), k * (m[2]! - (e === 2 ? 0 : c))));
  return new ConvexGeometry(pts);
}
/** A screw head, cheap: there are dozens. It sticks out along +z. */
export const cabeza = (r = .011, lados = 6): BufferGeometry => mergeGeometries([new CylinderGeometry(r * .85, r * 1.15, r * .8, lados, 1, true).rotateX(Math.PI / 2).translate(0, 0, r * .4).toNonIndexed(), new CircleGeometry(r * .85, lados).translate(0, 0, r * .8).toNonIndexed()])!;
/** The smallest screw heads: six flats to a point. */
const punta = (r = .009): BufferGeometry => new CylinderGeometry(0, r * 1.1, r * .9, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, r * .45);
/** Turned piece round the z axis from [radius, z], with its corners kept sharp. */
export const disco = (perfil: readonly (readonly [number, number])[], lados = 28): BufferGeometry => toCreasedNormals(torno(perfil, lados), .7).rotateX(Math.PI / 2);
/** Cuts off flat whatever goes under `y`. */
function plano(g: BufferGeometry, y: number): BufferGeometry {
  const p = g.getAttribute("position"), n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) if (p.getY(i) < y) { p.setY(i, y); if (Math.abs(n.getZ(i)) < .6) n.setXYZ(i, 0, -1, 0); }
  return g;
}
/** A closed bead of radius `r`, flat along the bottom; it stands `grueso` to the side `cara` looks to. */
function cordon(r: number, grueso: number, bajo: number, cara: 1 | -1 = 1, tramos = 56, cresta = false): BufferGeometry {
  const plana: Sobre = (u, v, w) => ({ p: new Vector3(u, v, w * cara), n: new Vector3(0, 0, cara) });
  return plano(anillado(plana, cresta ? [[r + grueso, 0], [r, grueso], [r - grueso, 0]] : [[r + grueso, 0], [r + grueso * .55, grueso * .9], [r - grueso * .55, grueso * .9], [r - grueso, 0]], tramos), bajo);
}
/** A round bar from `a` to `b`. */
export function barra(a: Vector3, b: Vector3, r: number, lados = 6, abierta = false): BufferGeometry {
  const d = b.clone().sub(a), l = d.length(), g = abierta ? new CylinderGeometry(r, r, l, lados, 1, true) : varilla(r, l, lados); g.applyQuaternion(new Quaternion().setFromUnitVectors(Y, d.normalize())); const m = a.clone().add(b).multiplyScalar(.5); return g.translate(m.x, m.y, m.z);
}
const polar = (r: number, a: number, z = 0): Vector3 => new Vector3(r * Math.cos(a), r * Math.sin(a), z);
/** Turned so that +x points outwards at angle `a`, then set at radius `r`. */
const radial = (r: number, a: number, z: number): Matrix4 => new Matrix4().makeRotationZ(a).multiply(en(r, 0, z));
/** The shallow dome of the leaf: it bulges to the side with more air (+z). */
const comba = (r: number): number => r < .7 ? .06 * (1 - (r / .7) ** 2) : 0;

export class Escotilla {
  readonly raiz = new Group(); readonly hoja = new Group(); readonly volante = new Group();
  /** Room taken by what stays on the frame in front of its face (keepers and hinge), in the frame's own metres; the leaf must miss it. */
  readonly estorbos: { caja: Box3; inversa: Matrix4 }[] = [];
  private readonly mecanismo: Mesh; private readonly base: Float32Array; private readonly baseN: Float32Array; private readonly tramos: { desde: number; hasta: number; que: "varilla" | "perno" | "leva"; a: number }[] = [];
  private puesto = -1; private readonly lado: 1 | -1; private readonly seguros: number[];

  constructor(readonly cual: Cual, material: Material, guardar: Guardar) {
    const e = ESCOTILLA[cual], s = this.lado = (e.gozne < 0 ? 1 : -1), malla = (o: Obra) => o.malla(material, guardar);
    this.seguros = SEGUROS.map((a) => s > 0 ? a : Math.PI - a);
    this.raiz.add(this.marco(material, guardar), this.hoja);
    this.hoja.position.set(e.gozne, PASO.centro, e.z - EJE);
    const centro = en(s * U, 0, 0), bajo = BAJO - PASO.centro;

    // --- the leaf, centred on itself --------------------------------------------------------------------------------
    const o = new Obra();
    // Closed outline: hollow face (-z), rim, then the bulging face.
    const perfil: [number, number][] = [];
    for (let i = 0; i <= 3; i++) { const r = .7 * i / 3; perfil.push([r, comba(r)]); }
    perfil.push([.72, -.025], [.788, -.025], [.8, -.013], [.8, .028], [.788, .04], [.7, .04]);
    for (let i = 2; i >= 0; i--) { const r = .7 * i / 3; perfil.push([r, comba(r) + .04]); }
    o.pon(plano(disco(perfil, 44), bajo), HOJA_CHAPA, centro);
    // Ribs on the hollow face, following the dome, and a ring that ties them.
    for (const g of [26, 154, 206, 270, 334]) {
      const a = g * Math.PI / 180, fin = g === 270 ? .66 : .7, r = new BoxGeometry(fin - .13, .034, .024, 3, 1, 1).translate((fin + .13) / 2, 0, -.009), p = r.getAttribute("position");
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + comba(p.getX(i)));
      r.computeVertexNormals(); o.pon(r, HOJA_PINTADA, centro.clone().multiply(new Matrix4().makeRotationZ(a)));
    }
    o.pon(cordon(.645, .014, -.69, -1, 48, true), HOJA_PINTADA, en(s * U, 0, comba(.645) - .006));
    // The pressed edge of both faces, with its row of screws.
    o.pon(cordon(.752, .007, -.722, -1, 56, true), HECHOS.aluminio, en(s * U, 0, -.024)).pon(cordon(.752, .012, -.722, 1), HECHOS.aluminio, en(s * U, 0, .028));
    this.presion(o, s);
    // Window: thick glass on both faces, each in a ring screwed down.
    const vy = VENTANILLA.y, zf = comba(vy), ry = (z: number, atras: boolean) => en(s * U, vy, z, 0, atras ? 0 : Math.PI);
    for (const atras of [false, true]) {
      const z = atras ? zf + .04 : zf, d = atras ? 1 : -1;
      o.pon(disco([[.085, -.02], [.155, -.02], [.155, .012], [.142, .024], [.105, .024], [.095, .012], [.085, .012], [.085, -.02]], 32), HECHOS.aluminio, ry(z + d * .004, atras));
      o.pon(disco([[0, .016], [.045, .014], [.088, .006], [.088, -.004]].reverse() as [number, number][], 28), VIDRIO, ry(z + d * .004, atras));
      o.pon(new TorusGeometry(.09, .007, 3, 32), HECHOS.goma, en(s * U, vy, z + d * .018));
      for (let i = 0; i < 6; i++) { const q = polar(.129, i / 6 * Math.PI * 2 + .39); o.pon(cabeza(.009, 8), HECHOS.acero, en(s * U + q.x, vy + q.y, z + d * .027, atras ? 0 : Math.PI)); }
    }
    // Gear box of the wheel, a cover on each face, and the guides of the six bolts.
    o.pon(disco([[0, -.082], [.045, -.082], [.062, -.07], [.072, -.07], [.082, -.056], [.082, .065], [0, .065]], 20), HECHOS.oscuro, centro);
    o.pon(disco([[0, .08], [.13, .08], [.13, .108], [.105, .118], [.07, .118], [.06, .132], [0, .132]], 20), HECHOS.oscuro, centro);
    for (let i = 0; i < 6; i++) { const q = polar(.105, i / 6 * Math.PI * 2 + .5); o.pon(punta(), HECHOS.acero, en(s * U + q.x, q.y, .118)); }
    for (const a of this.seguros) for (const r of [.69, .775]) {
      const m = centro.clone().multiply(radial(r, a, 0));
      o.pon(new TorusGeometry(.021, .009, 3, 6).rotateY(Math.PI / 2), HECHOS.acero, m.clone().multiply(en(0, 0, ZV))).pon(new BoxGeometry(.034, .066, .012), HECHOS.acero, m.clone().multiply(en(0, 0, -.029)));
    }
    // Arrows that show which way to turn, on both faces.
    for (const atras of [false, true]) {
      const z = atras ? .04 + comba(.27) + .003 : comba(.27) - .003;
      const arco = new TorusGeometry(.27, .011, 3, 12, 1.15).scale(1, 1, .25), punta = new CylinderGeometry(0, .032, .06, 3).scale(1, 1, .2);
      for (const g of [-.95, 2.19]) { o.pon(arco, AMARILLO, centro.clone().multiply(en(0, 0, z, 0, 0, g))); const q = polar(.27, g + 1.19); o.pon(punta, AMARILLO, en(s * U + q.x, q.y, z, 0, 0, g + 1.19)); }
    }
    // The two arms of the hinge, screwed to the leaf, with their knuckles on the pin line.
    for (const y of [-.19, .19]) {
      o.pon(bloque(.25, .07, .022, .008), HECHOS.acero, en(s * .14, y, -.043)).pon(bloque(.11, .11, .014, .005), HECHOS.acero, en(s * .25, y, -.034)).pon(varilla(.03, .058, 10), HECHOS.acero, en(0, y, 0)).pon(bloque(.05, .056, .05, .012), HECHOS.acero, en(s * .022, y, -.022));
      for (const dx of [-.033, .033]) for (const dy of [-.035, .035]) o.pon(cabeza(.01), HECHOS.oscuro, en(s * (.25 + dx), y + dy, -.042, Math.PI));
    }
    this.hoja.add(malla(o));

    // --- wheels of both faces on one shaft ----------------------------------------------------------------------------
    const v = new Obra().pon(varilla(.02, .3, 8), HECHOS.acero, en(0, 0, .025, Math.PI / 2));
    for (const d of [-1, 1]) {
      const z = d < 0 ? -.135 : .185, r = HOJA.volante;
      v.pon(new TorusGeometry(r, .0145, 6, 40), HECHOS.roja, en(0, 0, z));
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; v.pon(new TubeGeometry(new CatmullRomCurve3([polar(.03, a, z - d * .018), polar(.1, a, z - d * .016), polar(r - .008, a, z)]), 4, .0095, 5), HECHOS.acero); }
      v.pon(disco([[0, -.034], [.036, -.034], [.044, -.022], [.044, -.004], [.022, .004], [.022, .014], [0, .016]], 12), HECHOS.acero, en(0, 0, z - d * .014, d < 0 ? Math.PI : 0));
    }
    this.volante.position.set(s * U, 0, 0); this.volante.add(malla(v)); this.hoja.add(this.volante);

    // --- cam, rods and bolts: one mesh whose points are moved by hand -------------------------------------------------
    const partes: BufferGeometry[] = []; let n = 0;
    const junta = (que: "varilla" | "perno" | "leva", a: number, f: Obra) => { const g = f.malla(material, (x) => x).geometry; partes.push(g); this.tramos.push({ desde: n, hasta: n += g.getAttribute("position").count, que, a }); };
    const leva = new Obra().pon(disco([[0, -.075], [.05, -.075], [.05, -.066], [0, -.066]], 12), HECHOS.acero).pon(disco([[.084, -.035], [.128, -.035], [.128, -.022], [.084, -.022], [.084, -.035]], 24), HECHOS.acero);
    for (const a of this.seguros) { const q = polar(LEVA, a); leva.pon(disco([[0, -.068], [.008, -.068], [.015, -.062], [.015, -.03], [0, -.03]], 6), HECHOS.laton, en(q.x, q.y, 0)); }
    junta("leva", 0, leva);
    for (const a of this.seguros) {
      // Rod along +x from its crank end at the origin.
      junta("varilla", a, new Obra().pon(barra(new Vector3(0, 0, 0), new Vector3(VARILLA, 0, 0), .0095, 6, true), HECHOS.acero).pon(new TorusGeometry(.017, .007, 3, 6), HECHOS.acero).pon(new TorusGeometry(.015, .007, 3, 6), HECHOS.acero, en(VARILLA, 0, 0)).pon(varilla(.0145, .045, 6), HECHOS.laton, en(VARILLA * .55, 0, 0, 0, 0, Math.PI / 2)));
      junta("perno", a, new Obra().pon(barra(new Vector3(0, 0, 0), new Vector3(PERNO - .012, 0, 0), .0165, 8, true), HECHOS.acero).pon(barra(new Vector3(PERNO - .012, 0, 0), new Vector3(PERNO, 0, 0), .011, 7), HECHOS.acero).pon(varilla(.022, .022, 6), HECHOS.roja, en(.038, 0, 0, 0, 0, Math.PI / 2)));
    }
    const g = guardar(mergeGeometries(partes)!); partes.forEach((p) => p.dispose()); g.boundingSphere = new Sphere(new Vector3(), .9);
    this.base = Float32Array.from(g.getAttribute("position").array); this.baseN = Float32Array.from(g.getAttribute("normal").array);
    this.mecanismo = new Mesh(g, material); this.mecanismo.castShadow = this.mecanismo.receiveShadow = true; this.mecanismo.position.set(s * U, 0, 0); this.hoja.add(this.mecanismo);
    this.poner(0, 0, 1);
  }

  /** The face the air pushes on, the one without rods: stiffeners riveted to the dome, the soft seal inside the pressed edge, the ring under the wheel and the maker's plate. */
  private presion(o: Obra, s: 1 | -1): void {
    // As in `chapa.ts`: u goes to the free edge of the leaf.
    const S: Sobre = (u, v, w) => ({ p: new Vector3(s * (U + u), v, comba(Math.hypot(u, v)) + .04 + w), n: new Vector3(0, 0, 1) });
    for (const g of COSTILLAS) {
      const c = Math.cos(g * Math.PI / 180), n = Math.sin(g * Math.PI / 180);
      o.pon(nervio(S, [.33 * c, .33 * n], [.655 * c, .655 * n], -.001, .042, .017, .11), HOJA_PINTADA);
      for (const r of [.345, .635]) o.pon(remache(S, r * c, r * n, .016, .014, .008), HECHOS.acero);
    }
    o.pon(anillado(S, [[.712, -.001], [.704, .012], [.692, .012], [.684, -.001]], 48), HECHOS.goma);
    for (let i = 0; i < 12; i++) { const a = (i + .25) / 12 * Math.PI * 2; o.pon(remache(S, .732 * Math.cos(a), .732 * Math.sin(a), -.002, .012, .004), HECHOS.oscuro); }
    o.pon(anillado(S, [[.178, -.001], [.168, .009], [.128, .009]], 32), HECHOS.aluminio);
    o.pon(losa(S, -.50, -.34, -.14, -.05, .011, .012, .004, 3, 1), HECHOS.laton).pon(losa(S, -.482, -.358, -.125, -.065, .014, .004, .002, 3, 1), HECHOS.aluminio);
    for (const u of [-.491, -.349]) for (const v of [-.131, -.059]) o.pon(remache(S, u, v, .011, .006, .004), HECHOS.acero);
  }

  /** What stays put: flanges, seal, sill, keepers of the dogs and the fixed half of the hinge. Its origin is the centre of the opening, on the seal plane. */
  private marco(material: Material, guardar: Guardar): Mesh {
    const e = ESCOTILLA[this.cual], s = this.lado, o = new Obra(), R0 = PASO.radio, R1 = .87, suelo = .001 - PASO.centro, umbral = .027 - PASO.centro;
    // Flat at the floor outside, and at the sill in the opening.
    const anillo = (z0: number, z1: number) => { const g = disco([[R0, z0], [R1 - .007, z0], [R1, z0 + .007], [R1, z1 - .007], [R1 - .007, z1], [R0, z1], [R0, z0]], 56), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const min = Math.hypot(p.getX(i), p.getY(i)) < .79 ? umbral : suelo; if (p.getY(i) < min) p.setY(i, min); } g.computeVertexNormals(); return toCreasedNormals(g, .7); };
    const doble = this.cual === "adentro", atras = doble ? MAMPARO.grueso + .014 : .05;
    o.pon(anillo(-.018, .012), HECHOS.acero);
    // Lining of the hole.
    o.pon(plano(disco([[R0 + .045, atras - .022], [R0, atras - .022], [R0, .011], [R0 + .045, .011]], 48), umbral), HECHOS.aluminio);
    o.pon(anillo(atras - .024, atras), HECHOS.acero);
    o.pon(cordon(.757, .0095, .019 - PASO.centro, -1, 56, true), HECHOS.goma, en(0, 0, -.018));
    const tornillos = (z: number, ry: number) => { for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2, q = polar(.822, a); if (q.y > -.69) o.pon(cabeza(.012, 8), HECHOS.oscuro, en(q.x, q.y, z, 0, ry)); } };
    // The far face of the outer frame is out on Mars: nobody sees it from the room.
    tornillos(-.018, Math.PI); if (doble) tornillos(atras, 0);
    // Rubbed strips on the sill.
    for (const x of [-.05, 0, .05]) o.pon(bloque(.022, .004, atras + .008, .0015), HECHOS.aluminio, en(x, umbral + .001, (atras - .018) / 2));
    const estorbo = (x: number, y: number, z: number, dx: number, dy: number, dz: number, m = new Matrix4()) => this.estorbos.push({ caja: new Box3(new Vector3(x - dx / 2, y - dy / 2, z - dz / 2), new Vector3(x + dx / 2, y + dy / 2, z + dz / 2)), inversa: m.clone().invert() });
    // Keepers: a post outside the leaf, with the eye that takes the bolt.
    const zp = -EJE + ZV;
    for (const a of this.seguros) {
      const m = new Matrix4().makeRotationZ(a), pon = (g: BufferGeometry, h: Hecho, x: number, y: number, z: number, rx = 0) => o.pon(g, h, m.clone().multiply(en(x, y, z, rx)));
      pon(bloque(.03, .075, -zp - .018 + .024, .008), HECHOS.acero, .853, 0, (zp - .018 - .018) / 2);
      pon(new TorusGeometry(.019, .008, 4, 7).rotateY(Math.PI / 2), HECHOS.acero, .826, 0, zp);
      pon(new BoxGeometry(.05, .1, .012), HECHOS.acero, .846, 0, -.023);
      for (const y of [-.036, .036]) pon(punta(), HECHOS.oscuro, .846, y, -.029, Math.PI);
      // Only the eye and the post come near the leaf.
      estorbo(.842, 0, (zp - .02 - .02) / 2, .046, .05, -zp + .02, m); estorbo(.826, 0, zp, .016, .05, .05, m);
    }
    // Fixed half of the hinge: a foot on the flange, a neck and two ears round the pin.
    const X = e.gozne, zg = -EJE;
    for (const y of [-.19, .19]) {
      const fuera = -s;
      o.pon(bloque(.085, .17, .022, .008), HECHOS.acero, en(X + fuera * -.043, y, -.029));
      o.pon(bloque(.04, .16, .05, .01), HECHOS.acero, en(X + fuera * .012, y, -.045));
      for (const d of [-.052, .052]) o.pon(varilla(.028, .04, 10), HECHOS.acero, en(X, y + d, zg)).pon(bloque(.05, .04, .045, .01), HECHOS.acero, en(X + fuera * .014, y + d, zg + .016));
      o.pon(varilla(.014, .165, 8), HECHOS.laton, en(X, y, zg)).pon(varilla(.022, .012, 6), HECHOS.oscuro, en(X, y + .083, zg)).pon(varilla(.022, .012, 6), HECHOS.oscuro, en(X, y - .083, zg));
      for (const d of [-.065, .065]) o.pon(cabeza(.011), HECHOS.oscuro, en(X - fuera * .062, y + d, -.04, Math.PI));
    }
    const m = o.malla(material, guardar); m.position.set(0, PASO.centro, e.z); return m;
  }

  /** `abre` 0 shut to 1 lying along its hinge; `giro` turn of the wheel in radians; `seguros` 0 free to 1 holding. */
  poner(abre: number, giro: number, seguros: number): void {
    this.hoja.rotation.y = this.lado * abre * ABIERTA[this.cual]; this.volante.rotation.z = giro;
    if (seguros !== this.puesto) this.mover(this.puesto = seguros);
  }
  /** Slider and crank: the cam turns, each rod pulls its bolt in. */
  private mover(s: number): void {
    const rb = FUERA - (1 - s) * CARRERA, delta = Math.acos((rb * rb + LEVA * LEVA - VARILLA * VARILLA) / (2 * rb * LEVA));
    const g = this.mecanismo.geometry, P = g.getAttribute("position").array as Float32Array, N = g.getAttribute("normal").array as Float32Array, m = new Matrix4(), v = new Vector3();
    for (const t of this.tramos) {
      if (t.que === "leva") m.makeRotationZ(delta);
      else if (t.que === "perno") m.copy(radial(rb, t.a, ZV));
      else { const c = polar(LEVA, t.a + delta, ZV), b = polar(rb, t.a, ZV); m.makeRotationZ(Math.atan2(b.y - c.y, b.x - c.x)).setPosition(c); }
      for (let i = t.desde; i < t.hasta; i++) { v.fromArray(this.base, i * 3).applyMatrix4(m).toArray(P, i * 3); v.fromArray(this.baseN, i * 3).transformDirection(m).toArray(N, i * 3); }
    }
    g.getAttribute("position").needsUpdate = g.getAttribute("normal").needsUpdate = true;
  }
  /** Centre of the wheel of one face, in the world. `dentro` is the face towards the colony (-z), `fuera` the one towards Mars. */
  eje(salida: Vector3, lado: Lado = "dentro"): Vector3 { this.volante.updateWorldMatrix(true, false); return this.volante.localToWorld(salida.set(0, 0, lado === "dentro" ? -.135 : .185)); }
  /** Where each hand holds the rim, turning with the wheel: 0 her left hand, 1 her right one, facing the door. */
  agarre(i: 0 | 1, salida: Vector3, lado: Lado = "dentro"): Vector3 {
    const x = (i === 0 ? 1 : -1) * (lado === "dentro" ? 1 : -1) * HOJA.volante;
    this.volante.updateWorldMatrix(true, false); return this.volante.localToWorld(salida.set(x, 0, lado === "dentro" ? -.135 : .185));
  }
}
