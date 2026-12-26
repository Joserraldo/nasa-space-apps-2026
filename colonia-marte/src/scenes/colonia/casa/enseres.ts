/** The rest of the room: the window and its covers, the grille with its ribbons, the post of the light knob, the fold-down desk and what is lived with. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, DynamicDrawUsage, Group, Mesh, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";
import { cabeza, cara, disco, losa, type Sobre } from "../entrada/forma";
import { en, HECHOS, Obra, torno, tubo } from "../entrada/obra";
import { Cinta, N } from "./cinta";
import { colorear } from "./cortinas";
import { anchoEn, LLAVE, MESA, OJO, PALANCA, REJILLA, SUBE_VENTANA, TAPA, VENTANA_EN } from "./medidas";
import { caja } from "./formas";
import { BLANDOS, tela } from "./pintura";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
type P3 = [number, number, number];
/** The flat of a window: u along the house, v up its slope, w into the room. */
function plano(lado: 1 | -1): Sobre {
  const c = Math.cos(SUBE_VENTANA), s = Math.sin(SUBE_VENTANA), n = new Vector3(-lado * c, -s, 0), alto = new Vector3(-lado * s, c, 0);
  return (u, v, w) => ({ p: new Vector3(lado * VENTANA_EN.x, VENTANA_EN.y, VENTANA_EN.z + u).addScaledVector(alto, v).addScaledVector(n, w), n: n.clone() });
}
/** The stiff frame of each window, as deep as the padding of the wall. */
function marcos(o: Obra): void {
  for (const lado of [1, -1] as const) {
    const S = plano(lado);
    o.pon(disco(S, [[OJO + .085, -.02], [OJO + .075, .025], [OJO + .045, .050], [OJO + .012, .052], [OJO, .040], [OJO, -.075]], 40), HECHOS.aluminio);
    o.pon(disco(S, [[OJO + .006, -.012], [OJO - .012, -.006], [OJO - .012, -.03]], 40), HECHOS.goma);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; o.pon(cabeza(S, (OJO + .062) * Math.cos(a), (OJO + .062) * Math.sin(a), .037, .010, .007), HECHOS.acero); }
    // Ears of the hinge and the catch.
    for (const v of [-.12, .12]) o.pon(losa(S, -TAPA.radio - .045, -TAPA.radio + .005, v - .025, v + .025, .065, .05, .008), HECHOS.acero);
    o.pon(losa(S, TAPA.radio - .005, TAPA.radio + .04, -.035, .035, .060, .045, .008), HECHOS.roja);
  }
}
/** A cover: a dished disc with its ribs and its handle, about its hinge at the origin. `+z` of the piece goes to the far edge, `+x` into the room. */
export function tapa(material: Material, guardar: Guardar): Group {
  const o = new Obra(), r = TAPA.radio;
  const S: Sobre = (u, v, w) => ({ p: new Vector3(w, v, r + .02 + u), n: new Vector3(1, 0, 0) });
  o.pon(disco(S, [[r, -.012], [r - .006, .012], [r - .03, .018], [r - .07, .008], [.09, .026], [0, .028]], 40), HECHOS.blanca);
  o.pon(disco((u, v, w) => ({ p: new Vector3(-.012 - w, v, r + .02 - u), n: new Vector3(-1, 0, 0) }), [[r, -.012], [r - .03, .006], [0, .012]], 40), HECHOS.aluminio);
  for (const a of [0, Math.PI / 3, -Math.PI / 3]) o.pon(caja(.012, .030, r * 1.7, .005), HECHOS.aluminio, en(.022, 0, r + .02, a));
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; o.pon(cabeza(S, (r - .045) * Math.cos(a), (r - .045) * Math.sin(a), .013, .009, .006), HECHOS.acero); }
  for (const v of [-.12, .12]) o.pon(new CylinderGeometry(.016, .016, .055, 10), HECHOS.acero, en(.004, v, 0));
  // Handle: a bar on two feet, below the middle.
  o.pon(tubo([[.015, -.15, .36], [.09, -.15, .375], [.09, -.15, .485], [.015, -.15, .50]], .012, 7, .15), HECHOS.roja);
  const g = new Group(); g.add(o.malla(material, guardar)); return g;
}
/** Turns a cover to `a` (0 shut, 1 open) on the +x or -x window. */
export function ponerTapa(g: Group, lado: 1 | -1, a: number): void {
  const c = Math.cos(SUBE_VENTANA), s = Math.sin(SUBE_VENTANA), dentro = new Vector3(-lado * c, -s, 0), alto = new Vector3(-lado * s, c, 0), largo = new Vector3(0, 0, 1);
  const t = a * TAPA.abre, x = dentro.clone().multiplyScalar(Math.cos(t)).addScaledVector(largo, -Math.sin(t)), z = largo.clone().multiplyScalar(Math.cos(t)).addScaledVector(dentro, Math.sin(t)), y = z.clone().cross(x);
  g.matrixAutoUpdate = false; g.matrix.makeBasis(x, y, z).setPosition(new Vector3(lado * VENTANA_EN.x, VENTANA_EN.y, VENTANA_EN.z - TAPA.radio - .02).addScaledVector(dentro, .075)); g.matrixWorldNeedsUpdate = true; void alto;
}

/** The grille at the end of the dome; its louvres turn and the lever moves them with a rod. */
export class Rejilla {
  readonly raiz = new Group();
  private lamas: Mesh[] = []; private palanca = new Group(); private varilla: Mesh;
  private cintas: Cinta[]; private geos: BufferGeometry[] = [];
  constructor(o: Obra, material: Material, cloth: Material, guardar: Guardar) {
    const { x, y, z, ancho, alto } = REJILLA, a = ancho / 2, h = alto / 2;
    o.pon(caja(ancho + .10, alto + .10, .03, .012), HECHOS.aluminio, en(x, y, z - .09));
    for (const s of [-1, 1]) { o.pon(caja(.035, alto + .08, .12, .008), HECHOS.blanca, en(x + s * (a + .02), y, z - .025)); o.pon(caja(ancho + .075, .035, .12, .008), HECHOS.blanca, en(x, y + s * (h + .02), z - .025)); }
    o.pon(caja(ancho, alto, .008, 0), HECHOS.goma, en(x, y, z - .07));
    for (const s of [-1, 1]) for (const t of [-1, 1]) o.pon(cabeza(cara(z + .037, 1), x + s * (a + .02), y + t * (h + .02), 0, .011, .006), HECHOS.acero);
    for (let i = -3; i <= 3; i++) o.pon(new CylinderGeometry(.0032, .0032, alto + .01, 5), HECHOS.acero, en(x + i * .062, y, z + .022));
    // It stands on two struts off the end of the dome.
    for (const s of [-1, 1]) o.pon(tubo([[x + s * .18, y - h - .05, z - .05], [x + s * .22, y - .45, z - .15], [x + s * .24, .02, z - .12]], .016, 7), HECHOS.acero);
    const lama = guardar(colorear(caja(ancho - .02, .052, .006, .002), "#cfc9be", [.2, .5, .3]));
    for (let i = 0; i < 4; i++) { const m = new Mesh(lama, material); m.position.set(x, y - h + .045 + i * .07, z - .025); this.lamas.push(m); this.raiz.add(m); }
    // Lever on a quadrant, to her right of the grille.
    const P = PALANCA;
    o.pon(disco(cara(P.z - .02, 1, P.x, P.y), [[.075, 0], [.068, .012], [0, .012]], 20), HECHOS.aluminio);
    o.pon(tubo([[P.x, P.y, P.z - .03], [P.x - .03, P.y, P.z - .09], [x + a + .03, y - h, z - .07]], .012, 6), HECHOS.oscuro);
    const p = new Obra(); p.pon(new CylinderGeometry(.009, .009, .15, 8), HECHOS.acero, en(0, .075, .012)).pon(new SphereGeometry(.026, 12, 8), HECHOS.roja, en(0, .155, .012)).pon(new CylinderGeometry(.022, .022, .03, 12), HECHOS.oscuro, en(0, 0, .008, Math.PI / 2));
    this.palanca.add(p.malla(material, guardar)); this.palanca.position.set(P.x, P.y, P.z);
    this.varilla = new Mesh(guardar(colorear(new CylinderGeometry(.006, .006, 1, 6), "#8d8f96", [1, .6, .7])), material);
    this.raiz.add(this.palanca, this.varilla);
    // Three ribbons tied to the bars.
    this.cintas = [-.14, .0, .14].map((dx, i) => new Cinta(x + dx, y - h + .06 + .015 * i, z + .028, .36 - .03 * i, i * 2.1));
    ["#e2b23c", "#d8d2c4", "#c9603f"].forEach((color, i) => {
      const g = guardar(new BufferGeometry()), ind: number[] = []; g.setAttribute("position", new BufferAttribute(new Float32Array((N + 1) * 6), 3).setUsage(DynamicDrawUsage));
      for (let k = 0; k < N; k++) ind.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); g.setIndex(ind); colorear(g, color, [0, 0, -1]);
      this.geos.push(g); const m = new Mesh(g, cloth); m.frustumCulled = false; this.raiz.add(m); o.pon(new TorusGeometry(.009, .003, 4, 8), HECHOS.tela, en(this.cintas[i]!.x, this.cintas[i]!.y, this.cintas[i]!.z - .004));
    });
    for (const c of this.cintas) for (let i = 0; i < 180; i++) c.paso(1 / 60, 1);
    this.poner(1, 0);
  }
  /** Tip angle of the middle ribbon: for the tests. */
  get caida(): number { return this.cintas[1]!.caida(); }
  poner(abre: number, dt: number): void {
    for (const m of this.lamas) m.rotation.x = (1 - abre) * 0 + abre * 1.35;
    const an = -.75 + 1.5 * abre; this.palanca.rotation.z = -an;
    // The rod goes from the lever to the edge of the louvres.
    const A = new Vector3(PALANCA.x + Math.sin(an) * .09, PALANCA.y + Math.cos(an) * .09, PALANCA.z + .02), B = new Vector3(REJILLA.x + REJILLA.ancho / 2 + .01, REJILLA.y - REJILLA.alto / 2 + .045 + abre * .05, REJILLA.z - .0), d = B.clone().sub(A), l = d.length();
    this.varilla.position.copy(A).addScaledVector(d, .5); this.varilla.scale.set(1, l, 1); this.varilla.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    this.cintas.forEach((c, i) => {
      if (dt > 0) c.paso(dt, abre);
      const g = this.geos[i]!, p = g.getAttribute("position"); for (let k = 0; k <= N; k++) { const x = c.p[k * 3]!, y = c.p[k * 3 + 1]!, z = c.p[k * 3 + 2]!, w = .017; p.setXYZ(k * 2, x - w, y, z); p.setXYZ(k * 2 + 1, x + w, y, z); } p.needsUpdate = true; g.computeVertexNormals();
    });
  }
}

/** Post of the general light. The knob is apart, to be turned. */
function poste(o: Obra): void {
  const { x, y, z } = LLAVE;
  o.pon(torno([[0, 0], [.07, 0], [.065, .014], [.025, .022], [0, .022]], 16), HECHOS.aluminio, en(x, 0, z));
  o.pon(new CylinderGeometry(.022, .022, y - .07, 12), HECHOS.acero, en(x, (y - .07) / 2, z));
  o.pon(caja(.11, .19, .15, .02), HECHOS.blanca, en(x, y, z));
  for (const s of [-1, 1]) for (const t of [-1, 1]) o.pon(cabeza(cara(0, 1), 0, 0, 0, .007, .004), HECHOS.acero, en(x + .056, y + s * .075, z + t * .056, 0, Math.PI / 2));
  // A sun and a low sun: what the two ends of the knob give.
  o.pon(new CylinderGeometry(.013, .013, .005, 14), { color: "#cfe4ff", brillo: .5 }, en(x + .056, y + .062, z + .042, 0, 0, Math.PI / 2)).pon(new CylinderGeometry(.013, .013, .005, 14), { color: "#f09a3c", brillo: .5 }, en(x + .056, y + .062, z - .042, 0, 0, Math.PI / 2));
}
export function perilla(material: Material, guardar: Guardar): Group {
  const o = new Obra();
  o.pon(torno([[0, 0], [.048, 0], [.046, .018], [.038, .030], [0, .032]], 20).rotateZ(-Math.PI / 2), HECHOS.oscuro);
  o.pon(caja(.012, .070, .018, .004), HECHOS.agarre, en(.036, 0, 0));
  const g = new Group(); g.add(o.malla(material, guardar)); g.position.set(LLAVE.x + .056, LLAVE.y - .02, LLAVE.z); return g;
}
/** Fold-down desk with its straps, what is left on it, pockets on the wall and socks drying on a line. */
function mesa(o: Obra): void {
  const { x0, z0, z1, y } = MESA, medio = (z0 + z1) / 2, x1 = anchoEn(y) - .05;
  o.pon(caja(x1 - x0, .028, z1 - z0, .010), HECHOS.blanca, en((x0 + x1) / 2, y - .014, medio));
  o.pon(tubo([[x0, y - .014, z0], [x0, y - .014, z1]], .015, 8), HECHOS.aluminio);
  for (const z of [z0 + .08, z1 - .08]) { o.pon(tubo([[x0 + .04, y, z], [anchoEn(1.12) - .03, 1.12, z]], .008, 6), BLANDOS.correa); o.pon(tubo([[x0 + .10, y - .03, z], [anchoEn(.22) - .03, .22, z]], .011, 6), HECHOS.oscuro); o.pon(caja(.05, .012, .05, .003), HECHOS.acero, en(x0 + .05, y + .006, z)); }
  // Paper with a drawing half done, crayons in a velcro box, a cup and a sprout in a jar.
  o.pon(caja(.17, .004, .23, 0), { color: "#efe8d6" }, en(x0 + .17, y + .003, medio + .12, 0, .2));
  o.pon(new TorusGeometry(.04, .005, 4, 18), { color: "#c9603f" }, en(x0 + .17, y + .007, medio + .12, Math.PI / 2));
  for (let i = 0; i < 4; i++) o.pon(new CylinderGeometry(.007, .007, .085, 7), { color: ["#c9603f", "#3d6a94", "#e2b23c", "#7d8a52"][i]!, brillo: .2 }, en(x0 + .12 + i * .019, y + .012, medio - .05 + .006 * i, Math.PI / 2, .3 + i * .1));
  o.pon(torno([[0, 0], [.032, 0], [.038, .085], [.033, .085], [.029, .012], [0, .012]], 16), HECHOS.azul, en(x0 + .34, y, medio + .30)); o.pon(new TorusGeometry(.022, .006, 5, 12), HECHOS.azul, en(x0 + .34, y + .045, medio + .34, 0, Math.PI / 2));
  o.pon(torno([[0, 0], [.045, 0], [.052, .09], [.046, .095], [0, .09]], 16), { color: "#b9785a", brillo: .2 }, en(x0 + .36, y, medio - .26));
  for (let i = 0; i < 7; i++) { const a = i * 2.4; o.pon(tubo([[x0 + .36, y + .09, medio - .26], [x0 + .36 + .02 * Math.cos(a), y + .14 + .008 * i, medio - .26 + .02 * Math.sin(a)], [x0 + .36 + .045 * Math.cos(a), y + .15 + .010 * i, medio - .26 + .045 * Math.sin(a)]], .0035, 4), { color: "#5c7a3c" }); o.pon(new SphereGeometry(.018, 7, 5).scale(1.2, .25, .8), { color: "#7da04a", brillo: .2 }, en(x0 + .36 + .052 * Math.cos(a), y + .152 + .010 * i, medio - .26 + .052 * Math.sin(a), 0, -a)); }
  // Pockets over the desk.
  const px = anchoEn(1.22) - .075;
  o.pon(losa(cara(0, 1), -.30, .30, -.17, .17, 0, .012, .008), BLANDOS.lona, en(px, 1.20, medio, 0, -Math.PI / 2, 0));
  for (let i = 0; i < 3; i++) { o.pon(losa(cara(0, 1), -.085, .085, -.11, .03, .022, .02, .012), tela(["#4f7f8c", "#c99b45", "#7d8a52"][i]!), en(px, 1.20, medio - .19 + i * .19, 0, -Math.PI / 2)); o.pon(new CylinderGeometry(.009, .009, .14, 7), i === 1 ? HECHOS.acero : HECHOS.roja, en(px - .03, 1.27, medio - .22 + i * .19, .15 * (i - 1))); }
  // The line from one side of the dome to the other, above head height, with socks.
  const zr = -2.30, alto = 1.80, xr = anchoEn(alto, zr) - .03, via: P3[] = [[-xr, alto, zr], [-.4, alto - .06, zr], [.3, alto - .06, zr], [xr, alto, zr]];
  o.pon(tubo(via, .004, 4), HECHOS.tela);
  [[-.80, "#c9603f"], [-.68, "#c9603f"], [.62, "#e8dcc4"], [.78, "#3d6a94"]].forEach(([x, c]) => { o.pon(tubo([[x as number, alto - .055, zr], [x as number, alto - .17, zr + .004], [(x as number) + .05, alto - .21, zr + .006]], .022, 7, .2), tela(c as string)); o.pon(caja(.016, .045, .026, .004), HECHOS.agarre, en(x as number, alto - .055, zr)); });
  // Handholds along the walkway, high up: for whoever is tall.
  for (const [x, z] of [[-.62, -1.55], [.62, -.15]] as const) { const h = 1.95; o.pon(tubo([[x, h + .12, z - .2], [x, h, z - .17], [x, h, z + .17], [x, h + .12, z + .2]], .016, 7, .15), HECHOS.agarre); }
  // Her little slippers by her bunk.
  for (const s of [-1, 1]) { o.pon(new SphereGeometry(1, 10, 8).scale(.048, .030, .085), tela("#c9603f"), en(.80, .028, 1.04 + s * .065, 0, 1.45 + s * .1)); o.pon(new TorusGeometry(.026, .009, 5, 10), tela("#e8dcc4"), en(.83, .048, 1.04 + s * .065, Math.PI / 2)); }
}
export function enseres(o: Obra): void { marcos(o); poste(o); mesa(o); }
