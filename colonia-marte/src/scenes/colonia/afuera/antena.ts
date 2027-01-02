/** A dish on a motor and a fork, with a bar behind to turn it by hand, and a loudspeaker beside it. */
import { Color, DoubleSide, Group, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3, type MeshLambertMaterial } from "three";
import { barra, C, caja, cil, en, Obra, torno, tornillo, tubo, type Guardar } from "./forma";
import type { Recepcion } from "../../../game/antena";
import { ENLAZA, oye } from "./oido";
import { ANTENA, MANDO } from "./medidas";

const APAGADA = new Color("#3a3138"), AMBAR = new Color("#ffcf6a"), VERDE = new Color("#8cf09a");
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const EL_MIN = 5 * Math.PI / 180, EL_MAX = 48 * Math.PI / 180;

export class Antena {
  readonly raiz = new Group(); readonly puesto = new Group();
  private giro = new Group(); readonly alza = new Group();
  private luces: InstancedMesh;
  readonly ry: number;
  /** Where its foot is. */
  readonly en: { x: number; z: number };
  az: number; el: number;
  constructor(az: number, el: number, metal: MeshLambertMaterial, plato: MeshLambertMaterial, guardar: Guardar, suelo: (x: number, z: number) => number, sitio: { readonly en: { x: number; z: number }; readonly mando: { x: number; z: number } } = ANTENA) {
    this.en = sitio.en; this.az = az; this.el = el;
    const { eje: E, radio: R } = ANTENA, { en: p, mando } = sitio, y0 = suelo(p.x, p.z); this.raiz.position.set(p.x, y0, p.z);
    const pie = new Obra(.55, (_, y) => y);
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + 1.6, x = Math.sin(a) * .46, z = Math.cos(a) * .46, h = suelo(p.x + x, p.z + z) - y0;
      barra(pie, V(x, h + .03, z), V(Math.sin(a) * .05, .62, Math.cos(a) * .05), .022, C.aluminio);
      barra(pie, V(x * .6, h * .6 + .26, z * .6), V(0, .22, 0), .011, C.acero, 8);
      pie.pon(torno([[0, 0], [.085, 0], [.078, .014], [.034, .026], [.026, .05], [0, .05]], 18), C.oscuro, en(x, h - .004, z));
      pie.pon(torno([[0, 0], [.008, 0], [.008, .07], [.022, .072], [.022, .083], [0, .086]], 8), C.naranja, en(x * 1.12, h - .02, z * 1.12, Math.cos(a) * .25, 0, -Math.sin(a) * .25));
    }
    pie.pon(cil(.055, .64, 20), C.blanca, en(0, .50, 0));
    for (const y of [.22, .60, .78]) pie.pon(cil(.066, .030, 20), C.acero, en(0, y, 0));
    // Azimuth motor: a drum with its bolts.
    pie.pon(torno([[.05, 0], [.125, 0], [.135, .025], [.135, .095], [.11, .12], [.05, .12]], 28), C.oscuro, en(0, .80, 0));
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; pie.pon(tornillo(), C.laton, en(Math.sin(a) * .115, .918, Math.cos(a) * .115)); }
    pie.pon(caja(.15, .12, .11, .02), C.blanca, en(0, .34, -.09));
    pie.pon(caja(.11, .022, .012, .004), C.azul, en(0, .375, -.147));
    this.raiz.add(pie.malla(metal, guardar));
    const horca = new Obra();
    horca.pon(cil(.09, .045, 24), C.acero, en(0, .945, 0));
    horca.pon(caja(.44, .055, .085, .02), C.blanca, en(0, .975, -.06));
    for (const s of [-1, 1]) {
      barra(horca, V(s * .19, .98, -.06), V(s * .19, E, -.06), .026, C.blanca, 12);
      horca.pon(cil(.052, .05, 20), C.oscuro, en(s * .19, E, -.06, 0, 0, Math.PI / 2));
    }
    // Elevation motor on one arm.
    horca.pon(caja(.075, .14, .10, .022), C.naranja, en(.245, E - .02, -.06));
    horca.pon(tubo([V(0, .86, -.14), V(.14, .90, -.16), V(.25, 1.00, -.12), V(.25, E - .09, -.07)], .009), C.goma);
    this.giro.add(horca.malla(metal, guardar));
    this.alza.position.set(0, E, -.06); this.giro.add(this.alza);
    // The dish opens towards +z: a paraboloid with thickness, a lip, ribs behind and the horn on three struts.
    const perfil: Vector2[] = [], HONDO = .11, sigue = (r: number) => .075 + HONDO * (r / R) ** 2;
    for (let i = 0; i <= 14; i++) { const r = i / 14 * R; perfil.push(new Vector2(r, sigue(r))); }
    const d = new Obra(.9);
    d.pon(new LatheGeometry(perfil, 48), "#ded8cc", en(0, 0, 0, Math.PI / 2));
    d.pon(new LatheGeometry(perfil.map((q) => new Vector2(q.x, q.y - .012)).reverse(), 48), "#b8b2aa", en(0, 0, 0, Math.PI / 2));
    d.pon(new TorusGeometry(R, .013, 10, 56), C.aluminio, en(0, 0, sigue(R) - .006));
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; d.pon(tornillo(.0055), C.acero, en(Math.sin(a) * (R - .022), Math.cos(a) * (R - .022), sigue(R - .022) + .001, Math.PI / 2)); }
    // Seams between its eight petals.
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .2, q: Vector3[] = []; for (let i = 1; i <= 6; i++) { const r = .05 + (R - .07) * i / 6; q.push(V(Math.sin(a) * r, Math.cos(a) * r, sigue(r) + .0015)); } d.pon(tubo(q, .0028, 5), "#9a938c"); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .59, q: Vector3[] = []; for (let i = 0; i <= 4; i++) { const r = .07 + (R * .86 - .07) * i / 4; q.push(V(Math.sin(a) * r, Math.cos(a) * r, sigue(r) - .026)); } d.pon(tubo(q, .010, 6), C.acero); }
    d.pon(cil(.085, .07, 24), C.oscuro, en(0, 0, .045, Math.PI / 2));
    for (const s of [-1, 1]) d.pon(cil(.022, .06, 14), C.acero, en(s * .14, 0, .0, 0, 0, Math.PI / 2));
    d.pon(caja(.30, .05, .05, .012), C.acero, en(0, 0, .03));
    d.pon(cil(.045, .09, 16), C.acero, en(0, -.02, -.055, Math.PI / 2));
    // The bar: two arms between those of the fork, a grip at each end of what she holds, and a weight that balances the dish.
    { const { atras, abajo, medio, mano } = ANTENA.barra;
      for (const s of [-1, 1]) {
        d.pon(tubo([V(s * .11, 0, .02), V(s * .11, -.01, -.12), V(s * .115, -abajo * .55, -atras * .62), V(s * .10, -abajo, -atras)], .011), C.aluminio);
        d.pon(cil(.0145, .11, 14), C.goma, en(s * mano, -abajo, -atras, 0, 0, Math.PI / 2)); d.pon(cil(.017, .012, 14), C.naranja, en(s * medio, -abajo, -atras, 0, 0, Math.PI / 2));
      }
      d.pon(cil(.011, medio * 2, 12), C.aluminio, en(0, -abajo, -atras, 0, 0, Math.PI / 2));
      d.pon(cil(.008, .22, 10), C.acero, en(0, -.028, -.20, 0, 0, Math.PI / 2)); d.pon(caja(.12, .075, .085, .016), C.oscuro, en(0, -.030, -.20)); }
    const foco = .34;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + Math.PI, r = R * .82; barra(d, V(Math.sin(a) * r, Math.cos(a) * r, sigue(r)), V(Math.sin(a) * .03, Math.cos(a) * .03, foco), .008, C.aluminio, 8); }
    d.pon(torno([[0, 0], [.045, 0], [.045, .012], [.026, .03], [.022, .085], [.012, .09], [0, .09]], 20), C.laton, en(0, 0, foco - .05, Math.PI / 2));
    d.pon(tubo([V(0, 0, foco + .035), V(0, -.09, foco - .02), V(0, -R * .80, sigue(R * .8) + .02), V(0, -R * .5, sigue(R * .5) - .035), V(0, -.06, .02)], .007), C.goma);
    plato.side = DoubleSide;
    this.alza.add(d.malla(plato, guardar));
    this.raiz.add(this.giro);
    // --- the post ---
    this.ry = Math.atan2(mando.x - p.x, mando.z - p.z);
    this.puesto.position.set(mando.x, suelo(mando.x, mando.z), mando.z); this.puesto.rotation.y = this.ry;
    const q = new Obra(.55, (_, y) => y);
    q.pon(torno([[0, 0], [.15, 0], [.145, .022], [.055, .042], [.038, .075], [0, .075]], 24), C.oscuro, en(0, -.006, 0));
    q.pon(cil(.028, .64, 14), C.aluminio, en(0, .37, 0));
    q.pon(caja(.30, .22, .14, .045), C.blanca, en(0, MANDO.alto, .005));
    q.pon(caja(.305, .030, .144, .012), C.azul, en(0, MANDO.alto - .085, .005));
    for (const x of [-.128, .128]) for (const y of [-.055, .085]) q.pon(tornillo(.0065), C.oscuro, en(x, MANDO.alto + y, .076, Math.PI / 2));
    // A round loudspeaker on top, leaning towards her.
    q.pon(cil(.075, .045, 28), C.oscuro, en(-.055, MANDO.alto + .165, -.01, Math.PI / 2 - .35));
    q.pon(new TorusGeometry(.070, .009, 8, 28), C.aluminio, en(-.055, MANDO.alto + .173, .011, -.35));
    for (let k = -4; k <= 4; k++) q.pon(caja(2 * Math.sqrt(.062 ** 2 - (k * .013) ** 2), .0045, .004, .0015), C.acero, en(-.055, MANDO.alto + .173 + k * .0122, .0135 - k * .0045, -.35));
    q.pon(cil(.012, .08, 8), C.acero, en(-.055, MANDO.alto + .11, -.015));
    q.pon(caja(.055, .175, .04, .012), C.oscuro, en(.11, MANDO.alto + .185, -.02));
    q.pon(tubo([V(0, .63, -.06), V(0, .40, -.055), V(.012, .16, -.06), V(0, .08, -.10), V(0, .045, -.15)], .009), C.goma);
    this.puesto.add(q.malla(metal, guardar));
    this.luces = new InstancedMesh(guardar(new SphereGeometry(.0105, 14, 10)), guardar(new MeshBasicMaterial()), 5); guardar(this.luces);
    for (let i = 0; i < 5; i++) { this.luces.setMatrixAt(i, en(.11, MANDO.alto + .117 + i * .034, .004)); this.luces.setColorAt(i, APAGADA); }
    this.puesto.add(this.luces);
    this.poner(oye(az, el), false);
  }
  /** The bar in the world: its left end, its middle or its right end, where her hands go. */
  asa(lado: number, salida: Vector3): Vector3 { return this.alza.localToWorld(salida.set(-lado * ANTENA.barra.mano, -ANTENA.barra.abajo, -ANTENA.barra.atras)); }
  /** How far from the foot the bar is, seen from above. */
  get lejosBarra(): number { return .06 + ANTENA.barra.atras * Math.cos(this.el) - ANTENA.barra.abajo * Math.sin(this.el); }
  poner(r: Recepcion, enlazada: boolean): void {
    this.giro.rotation.y = this.az; this.alza.rotation.x = -this.el;
    // Four amber lamps for the hint, one green for the signal itself: for whoever cannot hear it.
    for (let i = 0; i < 5; i++) this.luces.setColorAt(i, i === 4 ? (enlazada || r.claridad > ENLAZA.claridad ? VERDE : APAGADA) : r.guia > i * .24 + .01 ? AMBAR : APAGADA);
    this.luces.instanceColor!.needsUpdate = true;
  }
}
