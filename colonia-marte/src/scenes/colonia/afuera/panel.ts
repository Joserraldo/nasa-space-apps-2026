/** A solar panel that folds like a triptych, on a leg that turns, with its control post: crank, needle and brush. */
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector3, type MeshLambertMaterial } from "three";
import { barra, bloque, C, caja, cil, en, juntar, Obra, torno, tornillo, tubo, type Guardar } from "./forma";
import { Capa, haciaDe, type Vec3 } from "./fisica";
import { MANDO, PANEL } from "./medidas";

export interface Pinturas { metal: MeshLambertMaterial; celdas: (col: number) => MeshLambertMaterial; polvo: (mapa: CanvasTexture) => MeshLambertMaterial }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const { centro: AC, ala: AA, alto: H } = PANEL, ANCHO = AC + 2 * AA;

/** Screws every so often along a frame. */
function marco(o: Obra, x0: number, x1: number): void {
  const w = x1 - x0, xm = (x0 + x1) / 2;
  for (const y of [-H / 2, H / 2]) o.pon(caja(w, .032, .040, .010), C.aluminio, en(xm, y, -.004));
  for (const x of [x0 + .014, x1 - .014]) o.pon(caja(.028, H - .02, .038, .009), C.aluminio, en(x, 0, -.005));
  // Back skin with its stiffeners and the cells' wiring.
  o.pon(bloque(w - .04, H - .05, .008), C.blanca, en(xm, 0, -.012));
  for (const y of [-.24, 0, .24]) o.pon(caja(w - .05, .030, .014, .005), C.acero, en(xm, y, -.022));
  o.pon(caja(.030, H - .09, .012, .004), C.acero, en(xm, 0, -.026));
  for (const x of [x0 + .014, x1 - .014]) for (const y of [-H / 2, -.21, .21, H / 2]) o.pon(tornillo(.0065), C.oscuro, en(x, y, .016, Math.PI / 2));
  // On the back: a handle to carry it, a striped plate and the gland its wires leave by.
  o.pon(tubo([V(xm - .07, .12, -.030), V(xm - .06, .12, -.060), V(xm + .06, .12, -.060), V(xm + .07, .12, -.030)], .009), C.oscuro);
  for (let k = -3; k <= 3; k++) o.pon(bloque(.016, .060, .004), k % 2 ? C.oscuro : C.amarillo, en(xm + k * .017, -.12, -.019, 0, 0, .5));
  o.pon(cil(.020, .022, 12), C.goma, en(xm + w * .28, -.31, -.026, Math.PI / 2));
  o.pon(tubo([V(xm + w * .28, -.31, -.035), V(xm + w * .12, -.36, -.040), V(xm - w * .2, -.34, -.030), V(xm - w * .34, -.24, -.022)], .0065), C.goma);
  // Corner guards.
  for (const x of [x0 + .024, x1 - .024]) for (const y of [-H / 2 + .012, H / 2 - .012]) o.pon(caja(.052, .030, .048, .012), C.naranja, en(x, y, -.004));
}

export class Panel {
  readonly raiz = new Group(); readonly puesto = new Group();
  readonly cabeza = new Group(); readonly inclina = new Group(); private alaI = new Group(); private alaD = new Group();
  readonly volante = new Group(); private aguja = new Group(); readonly escoba = new Group();
  readonly capa: Capa;
  private velos: Mesh[] = [];
  /** 0 folded, 1 open. */ abre = 0; az: number;
  private lienzo = document.createElement("canvas"); private chico = document.createElement("canvas"); private grano = document.createElement("canvas");
  private textura: CanvasTexture; private pintado = -1; private luz = new MeshBasicMaterial({ color: "#3a3138" });
  /** Where the control post stands and which way it looks: she stands on that side. */
  readonly ry: number;
  constructor(readonly en_: { x: number; z: number }, readonly mando: { x: number; z: number }, az: number, pinta: Pinturas, guardar: Guardar, suelo: (x: number, z: number) => number, semilla: number) {
    this.az = az; this.capa = new Capa(28, 16, .5, semilla);
    const y0 = suelo(en_.x, en_.z); this.raiz.position.set(en_.x, y0, en_.z); guardar(this.luz);
    // --- the leg: it does not turn ---
    const pie = new Obra(.55, (_, y) => y);
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + .5, x = Math.sin(a) * .34, z = Math.cos(a) * .34, h = suelo(en_.x + x, en_.z + z) - y0;
      barra(pie, V(x, h + .03, z), V(Math.sin(a) * .035, .33, Math.cos(a) * .035), .017, C.aluminio);
      barra(pie, V(x * .55, h * .5 + .17, z * .55), V(Math.sin(a) * .035, .13, Math.cos(a) * .035), .009, C.acero, 8);
      pie.pon(torno([[0, 0], [.075, 0], [.070, .012], [.030, .022], [.022, .045], [0, .045]], 18), C.oscuro, en(x, h - .004, z));
      // A pin driven into the ground through the foot.
      pie.pon(torno([[0, .0], [.007, 0], [.007, .06], [.020, .062], [.020, .072], [0, .075]], 8), C.naranja, en(x * 1.14, h - .02, z * 1.14, Math.cos(a) * .25, 0, -Math.sin(a) * .25));
    }
    pie.pon(cil(.040, .50, 18), C.blanca, en(0, .36, 0));
    for (const y of [.14, .34, .58]) pie.pon(cil(.049, .028, 18), C.acero, en(0, y, 0));
    pie.pon(torno([[.030, 0], [.085, .0], [.092, .02], [.092, .085], [.070, .10], [.030, .10]], 24), C.oscuro, en(0, .57, 0));
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; pie.pon(tornillo(), C.laton, en(Math.sin(a) * .078, .668, Math.cos(a) * .078)); }
    // Where its cable leaves, at the foot.
    pie.pon(caja(.14, .11, .10, .018), C.blanca, en(0, .20, -.075));
    pie.pon(caja(.10, .022, .012, .004), C.naranja, en(0, .235, -.127));
    for (const x of [-.052, .052]) pie.pon(tornillo(.006), C.oscuro, en(x, .17, -.126, -Math.PI / 2));
    this.raiz.add(pie.malla(pinta.metal, guardar));
    // --- what turns: fork, hinge and the three leaves ---
    const horca = new Obra();
    horca.pon(cil(.030, .16, 16), C.acero, en(0, .73, 0));
    horca.pon(caja(.46, .045, .05, .012), C.aluminio, en(0, .77, -.015));
    for (const x of [-.215, .215]) { barra(horca, V(x, .77, -.015), V(x, PANEL.eje + .02, PANEL.cara - .050), .015, C.aluminio); horca.pon(cil(.028, .045, 16), C.oscuro, en(x, PANEL.eje + .02, PANEL.cara - .048, 0, 0, Math.PI / 2)); }
    horca.pon(tubo([V(0, .63, -.09), V(.11, .66, -.075), V(.10, .76, -.05), V(.06, PANEL.eje - .12, PANEL.cara - .055)], .0085), C.goma);
    this.cabeza.add(horca.malla(pinta.metal, guardar)); const horcaM = this.cabeza.children[0] as Mesh;
    this.inclina.position.set(0, PANEL.eje, PANEL.cara); this.inclina.rotation.x = -PANEL.alza; this.cabeza.add(this.inclina);
    // --- the dust picture ---
    this.lienzo.width = 448; this.lienzo.height = 256; this.chico.width = 28; this.chico.height = 16; this.grano.width = 448; this.grano.height = 256;
    { const g = this.grano.getContext("2d")!; let s = semilla * 911; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = "rgba(0,0,0,0.80)"; g.fillRect(0, 0, 448, 256); for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(0,0,0,${.25 + .75 * azar()})`; const r = .6 + 3 * azar() ** 3; g.beginPath(); g.arc(azar() * 448, azar() * 256, r, 0, 6.3); g.fill(); } }
    this.textura = guardar(new CanvasTexture(this.lienzo)); this.textura.colorSpace = SRGBColorSpace;
    const velo = pinta.polvo(this.textura);
    const hoja = (g: Group, x0: number, x1: number, u0: number, col: number) => {
      const o = new Obra(); marco(o, x0, x1); g.add(o.malla(pinta.metal, guardar));
      const w = x1 - x0 - .056, h = H - .052, xm = (x0 + x1) / 2;
      const cara = new Mesh(guardar(new PlaneGeometry(w, h)), pinta.celdas(col)); cara.position.set(xm, 0, .004); cara.receiveShadow = true; g.add(cara);
      const q = guardar(new PlaneGeometry(w, h)), uv = q.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setX(i, (u0 + uv.getX(i) * (x1 - x0)) / ANCHO);
      const d = new Mesh(q, velo); d.position.set(xm, 0, .007); d.receiveShadow = true; d.renderOrder = 2; g.add(d); this.velos.push(d);
    };
    const medio = new Group(); this.inclina.add(medio); hoja(medio, -AC / 2, AC / 2, AA, 4);
    this.alaD.position.set(AC / 2, 0, .030); this.alaI.position.set(-AC / 2, 0, .030); this.inclina.add(this.alaD, this.alaI);
    const d = new Group(), i = new Group(); d.position.z = i.position.z = -.030; this.alaD.add(d); this.alaI.add(i);
    hoja(d, .004, AA, AA + AC, 2); hoja(i, -AA, -.004, 0, 2);
    // Hinges.
    const goznes = new Obra();
    for (const x of [-AC / 2, AC / 2]) for (const y of [-.28, 0, .28]) { goznes.pon(cil(.014, .085, 12), C.acero, en(x, y, .028)); goznes.pon(caja(.030, .060, .010, .003), C.oscuro, en(x - Math.sign(x) * .020, y, .019)); }
    this.inclina.add(goznes.malla(pinta.metal, guardar));
    // The fork, the middle frame and the hinges turn as one: one mesh.
    { this.raiz.add(this.cabeza); this.raiz.updateMatrixWorld(true); const partes = [horcaM, medio.children[0] as Mesh, this.inclina.children[this.inclina.children.length - 1] as Mesh], una = juntar(partes, guardar); una.geometry.applyMatrix4(this.cabeza.matrixWorld.clone().invert()); this.cabeza.add(una); }
    // --- the control post ---
    this.ry = Math.atan2(mando.x - en_.x, mando.z - en_.z);
    this.puesto.position.set(mando.x, suelo(mando.x, mando.z), mando.z); this.puesto.rotation.y = this.ry;
    const p = new Obra(.55, (_, y) => y);
    p.pon(torno([[0, 0], [.15, 0], [.145, .022], [.055, .042], [.038, .075], [0, .075]], 24), C.oscuro, en(0, -.006, 0));
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 1; p.pon(tornillo(.011), C.laton, en(Math.sin(a) * .115, .022, Math.cos(a) * .115)); }
    p.pon(cil(.028, .62, 14), C.aluminio, en(0, .36, 0));
    p.pon(caja(.25, .19, .13, .035), C.blanca, en(0, MANDO.alto - .005, .01));
    p.pon(caja(.255, .028, .134, .010), C.naranja, en(0, MANDO.alto + .070, .01));
    for (const x of [-.104, .104]) for (const y of [-.07, .045]) p.pon(tornillo(.0065), C.oscuro, en(x, MANDO.alto + y, .076, Math.PI / 2));
    p.pon(cil(.034, .040, 16), C.acero, en(0, MANDO.alto, .085, Math.PI / 2));
    // Dial face, leaning back towards her, with its marks: the longer the needle reaches, the better.
    p.pon(cil(.090, .030, 32), C.aluminio, en(0, MANDO.alto + .150, -.005, Math.PI / 2 - .5));
    p.pon(cil(.078, .004, 32), "#e8e0ce", en(0, MANDO.alto + .1577, .0090, Math.PI / 2 - .5));
    for (let k = 0; k <= 10; k++) { const a = -2.1 + .42 * k, m = en(0, MANDO.alto + .1590, .0113, -.5).multiply(en(Math.sin(a) * .062, Math.cos(a) * .062, 0, 0, 0, -a)); p.pon(bloque(.0045, k > 7 ? .022 : .012, .002), k > 7 ? C.verde : C.oscuro, m); }
    // A rail on her left, to hold on to.
    p.pon(tubo([V(-.110, MANDO.alto + .045, .04), V(-.130, MANDO.alto + .045, .11), V(-MANDO.baranda, MANDO.alto + .030, .135), V(-MANDO.baranda, MANDO.alto - .070, .135), V(-.130, MANDO.alto - .085, .11), V(-.110, MANDO.alto - .085, .04)], .012), C.amarillo);
    p.pon(barraCurva(), C.goma);
    // Holster for the brush.
    for (const y of [.40, .62]) p.pon(new TorusGeometry(.020, .006, 8, 16), C.acero, en(.155, y, 0, Math.PI / 2));
    for (const y of [.40, .62]) p.pon(caja(.13, .016, .016, .004), C.acero, en(.075, y, 0));
    this.puesto.add(p.malla(pinta.metal, guardar));
    const v = new Obra();
    v.pon(new TorusGeometry(MANDO.volante, .0115, 10, 36), C.amarillo);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + Math.PI / 2; barra(v, V(0, 0, 0), V(Math.cos(a) * MANDO.volante, Math.sin(a) * MANDO.volante, 0), .0075, C.aluminio, 8); }
    v.pon(cil(.022, .030, 16), C.oscuro, en(0, 0, .004, Math.PI / 2));
    v.pon(cil(.013, .055, 12), C.rojo, en(MANDO.volante, 0, .032, Math.PI / 2));
    this.volante.add(v.malla(pinta.metal, guardar)); this.volante.position.set(0, MANDO.alto, .115); this.puesto.add(this.volante);
    const n = new Obra(); n.pon(bloque(.008, .066, .003), C.rojo, en(0, .028, 0)); n.pon(cil(.010, .008, 12), C.oscuro, en(0, 0, 0, Math.PI / 2));
    this.aguja.add(n.malla(pinta.metal, guardar, false)); const eje = new Group(); eje.position.set(0, MANDO.alto + .1600, .0145); eje.rotation.x = -.5; eje.add(this.aguja); this.puesto.add(eje);
    const bombillo = new Mesh(guardar(new SphereGeometry(.012, 14, 10)), this.luz); bombillo.position.set(-.080, MANDO.alto + .100, .030); this.puesto.add(bombillo);
    // The brush: origin at the grip, the head up its handle, the bristles towards +z.
    const e = new Obra();
    e.pon(cil(.0135, .13, 12), C.goma, en(0, .0, 0));
    e.pon(cil(.009, .34, 10), C.aluminio, en(0, .23, 0));
    e.pon(cil(.013, .03, 10), C.naranja, en(0, -.077, 0));
    e.pon(caja(.21, .055, .032, .014), C.azul, en(0, .40, .0));
    for (let k = 0; k < 19; k++) for (let j = 0; j < 4; j++) { const x = -.095 + k * .0105 + (j % 2) * .004, y = .381 + j * .0125; e.pon(cil(.0036, .046 + ((k * 7 + j * 3) % 5) * .0016, 5, .0012), k % 6 === 0 ? "#d9c9a4" : "#c2ab82", en(x, y, .036, Math.PI / 2 + (j - 1.5) * .09, 0, -x * .7)); }
    this.escoba.add(e.malla(pinta.metal, guardar)); this.guardarEscoba();
    this.poner(); this.pintar(true);
  }
  /** Back in its holster, in the frame of the world. */
  guardarEscoba(): void { this.puesto.updateMatrixWorld(true); this.escoba.position.set(.155, .41, 0).applyMatrix4(this.puesto.matrixWorld); this.escoba.rotation.set(0, this.ry + Math.PI / 2, 0); }
  get normal(): Vec3 { return haciaDe(this.az, PANEL.alza); }
  /** A point of the face in the world: `u` metres to the right of the middle, `v` over the lower edge, `d` out of it. */
  enCara(u: number, v: number, d = 0, salida = new Vector3()): Vector3 { this.inclina.updateWorldMatrix(true, false); return this.inclina.localToWorld(salida.set(u, v - H / 2, d)); }
  barre(u: number, v: number, dt: number): number { return this.capa.barre(u, v, .21, Math.min(1, dt * 9), ANCHO, H); }
  columna(u: number): number { return this.capa.columna(u - .25, u + .25, ANCHO); }
  /** Puts every part where the state says. `meta`: what the needle shows, 0 to 1. */
  poner(meta = 0, k = 1): void {
    this.cabeza.rotation.y = this.az; const a = Math.PI * .985 * (1 - this.abre); this.alaD.rotation.y = -a; this.alaI.rotation.y = a;
    this.aguja.rotation.z += (2.1 - 4.2 * Math.min(1, meta) - this.aguja.rotation.z) * k;
    this.luz.color.set(meta > .9 ? "#7fe08a" : meta > .5 ? "#ffcf6a" : "#5a3a3e");
  }
  /** Draws the dust again, if it changed enough to be seen. */
  pintar(ya = false): void {
    const m = this.capa.media(); for (const v of this.velos) v.visible = m > .008;
    if (!ya && Math.abs(m - this.pintado) < .0015) return; this.pintado = m;
    const c = this.chico.getContext("2d")!, img = c.createImageData(28, 16);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 28; i++) { const o = ((15 - j) * 28 + i) * 4; img.data.set([176, 122, 78, Math.round(255 * Math.min(.94, this.capa.d[j * 28 + i]! * 1.45))], o); }
    c.putImageData(img, 0, 0); const g = this.lienzo.getContext("2d")!;
    g.globalCompositeOperation = "copy"; g.imageSmoothingEnabled = true; g.drawImage(this.chico, 0, 0, 448, 256); g.globalCompositeOperation = "destination-in"; g.drawImage(this.grano, 0, 0); g.globalCompositeOperation = "source-over"; this.textura.needsUpdate = true;
  }
}
/** The wire from the box to the foot of the post. */
const barraCurva = () => tubo([V(0, .63, -.05), V(0, .40, -.055), V(.012, .16, -.06), V(0, .08, -.10), V(0, .045, -.15)], .009);
