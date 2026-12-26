/** What is fixed on the shell: the pipes and cables with what they join, the handrails and the three blind mouths. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Matrix4, Quaternion, TorusGeometry, Vector3 } from "three";
import { cabeza, cara, disco, losa, muro, nervio, type Sobre } from "./forma";
import { BOCAS, MAMPARO, PASO, R } from "./medidas";
import { cano, en, HECHOS, Obra, torno, varilla, type Hecho } from "./obra";

type V = [number, number, number];
const AIRE: Hecho = { color: "#4f86b8", gasto: .5, brillo: .3 }, AGUA: Hecho = { color: "#5c8f68", gasto: .5, brillo: .3 }, OXIGENO: Hecho = { color: "#cf7a35", gasto: .6, brillo: .3 }, ENERGIA: Hecho = { color: "#d8b13c", gasto: .5, brillo: .25 };
const Zf = MAMPARO.z + MAMPARO.grueso / 2, Zt = MAMPARO.z - MAMPARO.grueso / 2;
/** A point over the curved wall, `d` metres in. */
const P = (a: number, y: number, d: number): V => [(R - d) * Math.sin(a), y, (R - d) * Math.cos(a)];
const arco = (a0: number, a1: number, y: number, d: number): V[] => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / .24)); return Array.from({ length: n + 1 }, (_, i) => P(a0 + (a1 - a0) * i / n, y, d)); };
/** Places something made along +y at `p`, pointing to `dir`. */
const hacia = (p: Vector3 | V, dir: Vector3): Matrix4 => new Matrix4().compose(Array.isArray(p) ? new Vector3(...p) : p, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize()), new Vector3(1, 1, 1));
/** Flange with its bolts where a pipe goes through a face. `p` on the face, `n` out of it. */
function brida(o: Obra, p: V, n: V, r: number): void {
  const m = hacia(p, new Vector3(...n));
  o.pon(torno([[0, -.004], [r * 2.4, -.004], [r * 2.3, .012], [r * 1.35, .014], [r * 1.2, .034], [0, .034]], 10), HECHOS.aluminio, m);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; o.pon(new CylinderGeometry(.006, .007, .01, 6), HECHOS.acero, m.clone().multiply(en(r * 1.8 * Math.cos(a), .018, r * 1.8 * Math.sin(a)))); }
}
/** Pipe through these points: one ring at each point of a gentle bend and a short elbow only at a sharp corner, far lighter than `cano` along an arc. */
function curvo(puntos: V[], radio: number, codo = radio * 3, lados = 7): BufferGeometry {
  const p = puntos.map((q) => new Vector3(...q)), via = [p[0]!];
  for (let i = 1; i + 1 < p.length; i++) {
    const a = p[i]!, d0 = p[i - 1]!.clone().sub(a), d1 = p[i + 1]!.clone().sub(a);
    if (d0.angleTo(d1) > 2.7) { via.push(a); continue; }
    const k = Math.min(codo, d0.length() * .45, d1.length() * .45), A = a.clone().addScaledVector(d0.normalize(), k), B = a.clone().addScaledVector(d1.normalize(), k);
    for (let t = 0; t <= 4; t++) { const u = t / 4; via.push(A.clone().multiplyScalar((1 - u) ** 2).addScaledVector(a, 2 * u * (1 - u)).addScaledVector(B, u * u)); }
  }
  via.push(p[p.length - 1]!);
  const pos: number[] = [], nor: number[] = [], ind: number[] = [], giro = new Quaternion(), antes = new Vector3(0, 1, 0), v = new Vector3();
  via.forEach((c, i) => {
    const dir = via[Math.min(i + 1, via.length - 1)]!.clone().sub(via[Math.max(0, i - 1)]!).normalize(); giro.premultiply(new Quaternion().setFromUnitVectors(antes, dir)); antes.copy(dir);
    for (let k = 0; k < lados; k++) { const a = k / lados * Math.PI * 2; v.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(giro); nor.push(v.x, v.y, v.z); pos.push(c.x + v.x * radio, c.y + v.y * radio, c.z + v.z * radio); }
  });
  for (let i = 0; i + 1 < via.length; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; ind.push(a, a + lados, b, b, a + lados, b + lados); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(ind); return g;
}
/** A rigid line: the pipe, a clamp every half metre with its foot to what holds it, and a band of its colour. `apoyo` gives the point of the surface behind. */
function linea(o: Obra, puntos: V[], radio: number, tubo: Hecho, banda: Hecho, apoyo?: (p: Vector3) => Vector3 | null): void {
  o.pon(curvo(puntos, radio), tubo);
  const p = puntos.map((q) => new Vector3(...q));
  let recorrido = .2, k = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const d = p[i + 1]!.clone().sub(p[i]!), l = d.length(); d.normalize();
    for (; recorrido < l; recorrido += .5, k++) {
      const c = p[i]!.clone().addScaledVector(d, recorrido);
      if (recorrido < radio * 4 || l - recorrido < radio * 4) continue;
      // Every third place wears the band of the line; the rest, a clamp.
      if (k % 3 === 1) { for (const s of [-.02, .02]) o.pon(new CylinderGeometry(radio * 1.12, radio * 1.12, .026, 8, 1, true), banda, hacia(c.clone().addScaledVector(d, s), d)); continue; }
      o.pon(new CylinderGeometry(radio * 1.3, radio * 1.3, .022, 8, 1, true), HECHOS.acero, hacia(c, d));
      const q = apoyo?.(c); if (!q) continue;
      const pie = q.clone().sub(c), largo = pie.length(); pie.normalize();
      o.pon(new CylinderGeometry(.006, .006, largo - radio, 6), HECHOS.acero, hacia(c.clone().addScaledVector(pie, (largo + radio) / 2), pie));
      o.pon(new CylinderGeometry(.018, .02, .008, 8), HECHOS.aluminio, hacia(q.clone().addScaledVector(pie, -.004), pie));
    }
    recorrido -= l;
  }
}
const alMuro = (p: Vector3): Vector3 | null => { const r = Math.hypot(p.x, p.z); return r > R - .2 ? new Vector3(p.x * (R - .012) / r, p.y, p.z * (R - .012) / r) : null; };

/** Bottle of oxygen for the suits, strapped to the workshop face of the parting wall. */
const BOTELLA = { x: -1.45, z: Zt - .13, r: .1 } as const;
/** Fuse box of the entrance, on the wall at the workshop side. */
const CUADRO = { a: 1.95, y: 1.36 } as const;
/** Water tank over the bench. */
const TANQUE = { a: -2.08, y: 1.72 } as const;

function conductos(o: Obra): void {
  // AIR: from a bulkhead fitting over the tunnel (the fans are in the common room), high along the wall, through the parting wall, to the outlet grille of the airlock.
  const a1 = Math.PI - .2, am = Math.acos(MAMPARO.z / (R - .11));
  brida(o, P(a1, 2.3, .012), [-Math.sin(a1), 0, -Math.cos(a1)], .042);
  linea(o, [P(a1, 2.3, .012), ...arco(a1 - .05, 1.22, 2.3, .11), P(1.18, 2.3, .05)], .042, HECHOS.blanca, AIRE, alMuro);
  brida(o, [P(am, 2.3, .11)[0], 2.3, Zf], [0, 0, 1], .042); brida(o, [P(am, 2.3, .11)[0], 2.3, Zt], [0, 0, -1], .042);
  const R1 = muro(1.11, 2.26);
  o.pon(losa(R1, -.17, .17, -.1, .14, .085, .095, .014, 3, 1), HECHOS.aluminio);
  for (let i = 0; i < 5; i++) o.pon(losa(R1, -.135, .135, -.07 + i * .037, -.05 + i * .037, .097, .014, .004, 3, 1), HECHOS.oscuro);
  for (const u of [-.148, .148]) for (const v of [-.08, .12]) o.pon(cabeza(R1, u, v, .085), HECHOS.acero);
  // WATER: from the tunnel side, along the workshop wall, down into the tank over the bench, which has its stopcock underneath.
  const a2 = -Math.PI + .2;
  brida(o, P(a2, 2.18, .012), [-Math.sin(a2), 0, -Math.cos(a2)], .024);
  linea(o, [P(a2, 2.18, .012), ...arco(a2 + .04, TANQUE.a - .05, 2.18, .085), P(TANQUE.a, 2.14, .09), P(TANQUE.a, TANQUE.y + .14, .1)], .024, HECHOS.aluminio, AGUA, alMuro);
  const t = P(TANQUE.a, TANQUE.y, .11);
  o.pon(torno([[0, -.16], [.05, -.16], [.092, -.13], [.095, -.11], [.095, .1], [.092, .12], [.05, .15], [0, .15]], 18), HECHOS.aluminio, en(...t));
  for (const dy of [-.08, .07]) { o.pon(new CylinderGeometry(.099, .099, .028, 18, 1, true), HECHOS.acero, en(t[0], t[1] + dy, t[2])); o.pon(losa(muro(TANQUE.a, t[1] + dy), -.12, .12, -.014, .014, .028, .03, .004, 3, 1), HECHOS.acero); }
  o.pon(new CylinderGeometry(.099, .099, .03, 18, 1, true), AGUA, en(t[0], t[1], t[2]));
  o.pon(varilla(.018, .07, 10), HECHOS.laton, en(t[0], t[1] - .19, t[2]));
  o.pon(new TorusGeometry(.035, .007, 6, 16), HECHOS.roja, en(t[0], t[1] - .23, t[2], Math.PI / 2));
  o.pon(varilla(.005, .07, 6), HECHOS.roja, en(t[0], t[1] - .23, t[2], 0, 0, Math.PI / 2));
  // POWER: from the fuse box, one conduit up and across the ceiling to the workshop lamp, another through the parting wall to the airlock lamp.
  const C = muro(CUADRO.a, CUADRO.y);
  o.pon(losa(C, -.15, .15, -.2, .2, .07, .08, .012, 3, 1), HECHOS.aluminio);
  o.pon(losa(C, -.115, .115, -.165, .165, .082, .014, .006, 3, 1), HECHOS.blanca);
  for (let i = 0; i < 4; i++) { o.pon(losa(C, -.085 + i * .05, -.055 + i * .05, -.03, .05, .095, .014, .004), HECHOS.goma); o.pon(cabeza(C, -.07 + i * .05, .095, .082, .012, .008), i === 1 ? HECHOS.roja : HECHOS.agarre); }
  for (const u of [-.13, .13]) for (const v of [-.18, .18]) o.pon(cabeza(C, u, v, .07), HECHOS.acero);
  o.pon(losa(C, -.1, .1, -.13, -.09, .084, .004, .001, 2, 1), ENERGIA);
  const techo = (x: number, z: number): V => [x, ALTURA(x, z) - .03, z], sube = (x: number, z: number): Vector3 => new Vector3(x, ALTURA(x, z), z);
  const aB = CUADRO.a + .05, b0 = P(aB, 2.43, .07);
  linea(o, [P(aB, CUADRO.y + .2, .05), P(aB, 2.42, .06), b0, techo(b0[0] * .75, -1.0), techo(.5, -1.2), techo(.11, -1.2)], .014, HECHOS.goma, ENERGIA, (p) => p.y > 2.5 ? sube(p.x, p.z) : alMuro(p));
  brida(o, P(aB, CUADRO.y + .2, .075), [0, 1, 0], .014);
  const aA = CUADRO.a - .05, ap = Math.acos(MAMPARO.z / (R - .07)), px = P(ap, 2.44, .07)[0];
  linea(o, [P(aA, CUADRO.y + .2, .05), P(aA, 2.4, .06), ...arco(aA - .04, 1.55, 2.44, .07), techo(1.6, .5), techo(1.0, .9), techo(.31, .9)], .014, HECHOS.goma, ENERGIA, (p) => p.y > 2.5 ? sube(p.x, p.z) : alMuro(p));
  brida(o, P(aA, CUADRO.y + .2, .075), [0, 1, 0], .014); brida(o, [px, 2.44, Zf], [0, 0, 1], .016); brida(o, [px, 2.44, Zt], [0, 0, -1], .016);
  // OXYGEN: from the bottle strapped in the workshop, through the parting wall, to a manifold in the airlock with a drop to each suit port cover.
  const { x, z, r } = BOTELLA;
  o.pon(torno([[0, .012], [r * .8, .012], [r, .05], [r, .86], [r * .9, .93], [r * .45, .99], [.03, 1.0], [.03, 1.04], [0, 1.04]], 18), HECHOS.blanca, en(x, 0, z));
  o.pon(new CylinderGeometry(r * 1.01, r * 1.01, .07, 18, 1, true), OXIGENO, en(x, .76, z));
  for (const y of [.3, .66]) { o.pon(new CylinderGeometry(r * 1.05, r * 1.05, .035, 18, 1, true), HECHOS.oscuro, en(x, y, z)); o.pon(losa(cara(Zt, -1), -x - .14, -x + .14, y - .018, y + .018, .03, .032, .004), HECHOS.oscuro); for (const s of [-.125, .125]) o.pon(cabeza(cara(Zt, -1), -x + s, y, .03), HECHOS.acero); }
  o.pon(varilla(.026, .07, 10), HECHOS.laton, en(x, 1.07, z));
  o.pon(new TorusGeometry(.045, .008, 6, 16), HECHOS.roja, en(x, 1.14, z, Math.PI / 2));
  for (const g of [0, Math.PI / 2]) o.pon(varilla(.005, .09, 6), HECHOS.roja, en(x, 1.14, z, 0, g, Math.PI / 2));
  o.pon(varilla(.008, .04, 8), HECHOS.laton, en(x, 1.12, z));
  linea(o, [[x, 1.07, z], [x + .11, 1.07, z], [x + .11, 1.74, z + .06], [x + .11, 1.74, Zt]], .016, HECHOS.aluminio, OXIGENO);
  brida(o, [x + .11, 1.74, Zt], [0, 0, -1], .016); brida(o, [x + .11, 1.74, Zf], [0, 0, 1], .016);
  const colector = (p: Vector3) => new Vector3(p.x, p.y, Zf);
  linea(o, [[x + .11, 1.74, Zf], [x + .11, 1.74, Zf + .055], [x + .11, 1.55, Zf + .055], [-1.84, 1.55, Zf + .055], [-1.84, 1.34, Zf + .055]], .016, HECHOS.aluminio, OXIGENO, colector);
  linea(o, [[-1.23, 1.55, Zf + .055], [-1.23, 1.34, Zf + .055]], .016, HECHOS.aluminio, OXIGENO);
  for (const tx of [-1.84, -1.23]) { o.pon(torno([[0, 0], [.03, 0], [.03, .03], [.022, .045], [0, .045]], 12), HECHOS.laton, en(tx, 1.33, Zf + .055)); o.pon(losa(cara(Zf, 1), tx - .03, tx + .03, 1.335, 1.37, .045, .045, .004), HECHOS.acero); }
  // HEATING LOOP of the hatch seals, behind the panels: it leaves the tunnel fitting, runs round at knee and hip height to the neck of the outer hatch and comes back. Only the open stretches show it.
  for (const [a0, a3] of [[.44, .9], [2.15, 2.65], [-.9, -.44]] as const) for (const [y, h] of [[.72, AGUA], [.86, OXIGENO]] as const) linea(o, arco(a0, a3, y, -.02), .02, HECHOS.aluminio, h);
}
/** Under side of the dome, the same as `techoY` of the shell. */
const ALTURA = (x: number, z: number): number => 2.6 + .12 * Math.max(0, 1 - (x * x + z * z) / (R * R));

interface Baranda { a: V; b: V; fuera: V }
const sobreMuro = (a: number, y: number): V => P(a, y, .02);
const BARANDAS_RECTAS: Baranda[] = [
  // Beside the outer hatch, on the last frame at her left going in.
  { a: sobreMuro(.47, .74), b: sobreMuro(.47, 1.34), fuera: [-Math.sin(.47), 0, -Math.cos(.47)] },
  // Both sides of the inner hatch, airlock face, and one on the workshop face.
  { a: [.852, 1.02, Zf], b: [.852, 1.38, Zf], fuera: [0, 0, 1] },
  { a: [-.892, .9, Zf], b: [-.892, 1.34, Zf], fuera: [0, 0, 1] },
  { a: [-.92, .82, Zt], b: [-.92, 1.34, Zt], fuera: [0, 0, -1] },
];
/** Rails along the curved wall: two at her height, one high for grown-ups. */
const BARANDAS_MURO = [{ a0: -1.13, a1: -.91, y: .98 }, { a0: 1.82, a1: 2.13, y: .95 }, { a0: .9, a1: 1.22, y: 1.52 }] as const;
function pasamanos(o: Obra): void {
  const pie = (p: V, n: Vector3) => {
    o.pon(torno([[0, -.002], [.034, -.002], [.032, .01], [.018, .024], [0, .024]], 8), HECHOS.aluminio, hacia(p, n));
    const lado = new Vector3().crossVectors(n, new Vector3(0, 1, 0)).normalize();
    for (const s of [-.024, .024]) o.pon(new CylinderGeometry(.005, .006, .008, 6), HECHOS.acero, hacia(new Vector3(...p).addScaledVector(lado, s).addScaledVector(n, .012), n));
  };
  for (const { a, b, fuera } of BARANDAS_RECTAS) {
    const n = new Vector3(...fuera), sale = (p: V): V => new Vector3(...p).addScaledVector(n, .052).toArray() as V;
    pie(a, n); pie(b, n);
    o.pon(curvo([a, sale(a), sale(b), b], .015, .035, 8), HECHOS.agarre);
  }
  for (const { a0, a1, y } of BARANDAS_MURO) {
    for (const a of [a0, (a0 + a1) / 2, a1]) pie(P(a, y, .016), new Vector3(-Math.sin(a), 0, -Math.cos(a)));
    o.pon(curvo([P(a0, y, .016), ...arco(a0, a1, y, .072), P(a1, y, .016)], .016, .035, 8), HECHOS.agarre);
    o.pon(varilla(.009, .056, 8), HECHOS.acero, hacia(P((a0 + a1) / 2, y, .044), new Vector3(-Math.sin((a0 + a1) / 2), 0, -Math.cos((a0 + a1) / 2))));
  }
}

/** Free radius and height of the centre of each blind mouth. The side ones are smaller than the tunnel: more would cut the parting wall or reach the vacuum. */
export const MEDIDA_BOCA = { tunel: { r: .72, y: PASO.centro }, taller: { r: .56, y: .70 }, rover: { r: .40, y: .76 } } as const;
function bocas(o: Obra): void {
  for (const { a, a_que } of BOCAS) {
    const { r, y } = MEDIDA_BOCA[a_que], S: Sobre = muro(a, y), lados = Math.round(24 + r * 32);
    // Bolted ring, deep enough to swallow the frames that pass behind.
    o.pon(disco(S, [[r + .008, -.01], [r + .006, .032], [r - .012, .046], [r - .068, .046], [r - .082, .03], [r - .086, -.01]], lados), HECHOS.acero);
    const n = Math.round(r * 24);
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.pon(cabeza(S, (r - .042) * Math.cos(t), (r - .042) * Math.sin(t), .046, .013, .009, 8), HECHOS.aluminio); }
    const i = r - .084;
    if (a_que !== "tunel") {
      o.pon(disco(S, [[i + .006, .026], [i * .93, .036], [i * .72, .056], [i * .56, .064], [i * .4, .07], [i * .2, .073], [i * .19, .085], [0, .086]], lados), HECHOS.blanca);
      for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2 + Math.PI / 2; o.pon(nervio(S, [i * .22 * Math.cos(t), i * .22 * Math.sin(t)], [i * .7 * Math.cos(t), i * .7 * Math.sin(t)], .05, .026, .02, .08), HECHOS.aluminio); o.pon(cabeza(S, i * .12 * Math.cos(t), i * .12 * Math.sin(t), .086), HECHOS.acero); }
      // Its gasket and two lifting handles.
      o.pon(disco(S, [[i + .004, .026], [i * .97, .044], [i * .91, .038]], lados), HECHOS.goma);
      for (const u of [-i * .52, i * .52]) { o.pon(curvo([P2(S, u, -.07, .055), P2(S, u, -.07, .098), P2(S, u, .07, .098), P2(S, u, .07, .055)], .011, .022, 7), HECHOS.agarre); for (const v of [-.07, .07]) o.pon(disco((x, y2, w) => S(u + x, v + y2, w), [[.022, .05], [.018, .066], [0, .066]], 6), HECHOS.acero); }
      continue;
    }
    // The tunnel: a temporary door. u > 0 is the side the inner hatch leaf comes near, so nothing stands out there.
    o.pon(disco(S, [[i + .006, .028], [i * .75, .028], [i * .5, .028], [i * .25, .028], [0, .028]], lados), PANEL_BAJO_T);
    o.pon(losa(S, -.34, .34, -.56, .52, .04, .014, .008, 6, 1), HECHOS.blanca);
    for (const u of [-.3, .3]) for (const v of [-.5, -.17, .16, .46]) o.pon(cabeza(S, u, v, .04), HECHOS.acero);
    for (const v of [-.34, .26]) { o.pon(losa(S, -.33, .33, v - .025, v + .025, .052, .014, .006, 6, 1), HECHOS.aluminio); for (const u of [-.29, 0, .29]) o.pon(cabeza(S, u, v, .052), HECHOS.acero); }
    o.pon(nervio(S, [-.29, -.3], [.29, .22], .04, .03, .009, .08), HECHOS.aluminio);
    // Two handles to pull it out, and the latch.
    for (const u of [-.22, -.02]) { o.pon(cano([P2(S, u, -.08, .036), P2(S, u, -.08, .082), P2(S, u, .1, .082), P2(S, u, .1, .036)], .013, .026, 10), HECHOS.roja); for (const v of [-.08, .1]) o.pon(disco((x, y2, w) => S(u + x, v + y2, w), [[.026, .038], [.022, .047], [0, .047]], 10), HECHOS.acero); }
    o.pon(losa(S, -.46, -.3, -.06, .0, .06, .02, .006, 2, 1), HECHOS.acero); o.pon(cabeza(S, -.43, -.03, .06, .02, .014), HECHOS.roja);
    for (const v of [-.3, .02, .34]) { o.pon(losa(S, .3, .46, v - .03, v + .03, .05, .012, .004, 2, 1), HECHOS.acero); o.pon(cano([P2(S, .345, v - .05, .052), P2(S, .345, v + .05, .052)], .012, .02, 8), HECHOS.acero); }
    // Warning stripes along the foot.
    for (let k = 0; k < 9; k++) o.pon(nervio(S, [-.28 + k * .066, -.5], [-.24 + k * .066, -.42], .04, .028, .0012), ENERGIA);
  }
}
const PANEL_BAJO_T: Hecho = { color: "#8d8a88", metal: .5, gasto: .8, brillo: .25 };
const P2 = (S: Sobre, u: number, v: number, w: number): V => S(u, v, w).p.toArray() as V;

/** What stands out and is in the way when walking; same shape as the boxes of `jezero/recorrido.ts`. */
export function cajas(): { x: number; z: number; rumbo: number; medioX: number; medioZ: number }[] {
  const enMuro = (a: number, medio: number, fondo: number) => { const d = R - fondo / 2; return { x: d * Math.sin(a), z: d * Math.cos(a), rumbo: a, medioX: medio, medioZ: fondo / 2 }; };
  return [
    // Mouths: the part of the ring that reaches low.
    ...BOCAS.map(({ a, a_que }) => enMuro(a, MEDIDA_BOCA[a_que].r, a_que === "tunel" ? .09 : .10)),
    ...BARANDAS_MURO.filter((b) => b.y < 1.4).flatMap(({ a0, a1 }) => [0, 1].map((k) => enMuro(a0 + (a1 - a0) * (.25 + .5 * k), (a1 - a0) * R / 4, .09))),
    enMuro(CUADRO.a, .16, .10),
    { x: BOTELLA.x, z: (Zt + BOTELLA.z - BOTELLA.r) / 2, rumbo: 0, medioX: .14, medioZ: (Zt - BOTELLA.z + BOTELLA.r) / 2 },
  ];
}
export function instalaciones(o: Obra): void { conductos(o); pasamanos(o); bocas(o); }
