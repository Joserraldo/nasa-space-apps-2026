/** The five bunks, curved to the wall: end boards, trays, quilted mattresses and bags, rails, stores under the low ones, and what each sleeper keeps. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Shape, SphereGeometry, TorusGeometry } from "three";
import { cabeza, cara, losa } from "../entrada/forma";
import { en, HECHOS, Obra, tubo, type Hecho } from "../entrada/obra";
import { xRiel } from "./estado";
import { anchoEn, FRENTE, LECTURA, LITERAS, type Litera } from "./medidas";
import { caja } from "./formas";
import { BLANDOS, tela } from "./pintura";

type P3 = [number, number, number];
/** Board that closes the end of a bunk, cut to the curve of the wall. */
function tabique(o: Obra, lado: number, z: number, y0: number, y1: number): void {
  const s = new Shape(), n = 14, pared = (y: number) => anchoEn(y) - .045;
  s.moveTo(FRENTE, y0); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; s.lineTo(pared(y), y); }
  s.lineTo(FRENTE + .10, y1); s.quadraticCurveTo(FRENTE, y1, FRENTE, y1 - .10); s.closePath();
  const g = new ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -.011);
  if (lado < 0) g.scale(-1, 1, 1);
  o.pon(g, HECHOS.blanca, lado < 0 ? en(0, 0, z) : en(0, 0, z));
  // Front post and the bolts that hold the board to it.
  o.pon(tubo([[lado * FRENTE, y0, z], [lado * FRENTE, y1 - .08, z], [lado * (FRENTE + .05), y1 - .01, z]], .020, 8, .2), HECHOS.aluminio);
  for (let y = y0 + .12; y < y1; y += .36) for (const s2 of [-1, 1]) o.pon(cabeza(cara(z + s2 * .017, s2 as 1 | -1), lado * (FRENTE + .065) * s2, y, 0, .011, .006), HECHOS.acero);
}
/** A soft lumpy surface between two z, from the front of the bed to the wall. */
function mullido(z0: number, z1: number, x0: number, x1: number, y: number, alto: number, semilla: number): BufferGeometry {
  if (z1 < z0) [z0, z1] = [z1, z0];
  const NX = 10, NZ = 22, pos = new Float32Array((NX + 1) * (NZ + 1) * 3), ind: number[] = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NZ, orilla = Math.pow(Math.sin(Math.PI * u) * Math.sin(Math.PI * v), .35) || 0;
    const h = alto * orilla * (.75 + .25 * Math.sin(v * 19 + semilla) * Math.sin(u * 7 + semilla * 2)) + .007 * orilla * Math.abs(Math.sin(v * 34)) * -1;
    pos.set([x0 + (x1 - x0) * u, y + h, z0 + (z1 - z0) * v], (j * (NX + 1) + i) * 3);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, up = x1 > x0; ind.push(...(up ? [a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2] : [a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1])); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
const SACOS = ["#b5483a", "#3f6e82", "#6f7f46", "#7d628f", "#c08d3a"], ROPA = ["#e8dcc4", "#9fb3bd", "#c7b08f", "#b7a7c4", "#d9c48f"];
function cama(o: Obra, l: Litera, k: number): void {
  const s = l.lado, y = l.base, largo = l.z1 - l.z0, atras = anchoEn(y) - .05, medio = (l.z0 + l.z1) / 2;
  // The tray: a front lip, the flat of the bed and a belly that follows the wall.
  o.pon(caja(.045, .085, largo, .016), HECHOS.aluminio, en(s * FRENTE, y - .012, medio));
  for (const z of [l.z0 + .1, medio - .22, medio + .22, l.z1 - .1]) o.pon(cabeza(cara(0, 1), 0, 0, 0, .011, .006), HECHOS.acero, en(s * (FRENTE - .023), y - .012, z, 0, -s * Math.PI / 2));
  o.pon(caja(atras - FRENTE, .022, largo, .004), HECHOS.blanca, en(s * (FRENTE + atras) / 2, y - .045, medio));
  // Mattress, bag and pillow. The head is at the far end from where the curtain gathers, except hers.
  const cabecera = l.suya || l.junta === "z0" ? l.z1 - .20 : l.z0 + .20, al = Math.sign(medio - cabecera);
  o.pon(caja(atras - FRENTE - .06, .075, largo - .06, .034), BLANDOS.lona, en(s * (FRENTE + atras) / 2, y + .002, medio));
  o.pon(mullido(al > 0 ? cabecera + .24 : l.z0 + .05, al > 0 ? l.z1 - .05 : cabecera - .24, s * (FRENTE + .05), s * (atras - .03), y + .034, .085, k * 3 + 1), tela(SACOS[k]!));
  // The fold of the sheet over the bag, and the strap that keeps it.
  o.pon(mullido(cabecera + al * .20, cabecera + al * .34, s * (FRENTE + .045), s * (atras - .025), y + .05, .085, k), tela(ROPA[k]!));
  const zc = cabecera + al * .80;
  o.pon(tubo([[s * (FRENTE + .02), y - .02, zc], [s * (FRENTE + .08), y + .11, zc], [s * (FRENTE + .30), y + .132, zc], [s * (atras - .10), y + .12, zc], [s * atras, y + .04, zc]], .013, 4, .3), BLANDOS.correa);
  o.pon(caja(.050, .018, .045, .004), HECHOS.aluminio, en(s * (FRENTE + .22), y + .14, zc));
  const almohada = caja(atras - FRENTE - .24, .085, .27, .042);
  o.pon(almohada, tela(ROPA[k]!), en(s * (FRENTE + atras) / 2, y + .082, cabecera, 0, .08 * s));
  // The rail of the curtain, bowed, with its end fittings.
  const via: P3[] = Array.from({ length: 11 }, (_, i) => [xRiel(l, i / 10), l.riel + .022, l.z0 + largo * i / 10]);
  o.pon(tubo(via, .010, 8), HECHOS.acero);
  for (const z of [l.z0 + .016, l.z1 - .016]) o.pon(caja(.10, .045, .022, .006), HECHOS.oscuro, en(s * (FRENTE - .03), l.riel + .022, z));
  for (const u of [.33, .66]) { const z = l.z0 + largo * u, x = xRiel(l, u), arriba = l.riel + .20; o.pon(tubo([[x, l.riel + .03, z], [x + s * .06, l.riel + .10, z], [s * (anchoEn(arriba) - .02), arriba, z]], .007, 5), BLANDOS.correa); }
}
/** Under the low bunks: three soft drawers of cloth, strapped shut. */
function guardado(o: Obra, l: Litera): void {
  const s = l.lado, largo = (l.z1 - l.z0 - .06) / 3, alto = l.base - .10;
  for (let i = 0; i < 3; i++) {
    const z = l.z0 + .03 + largo * (i + .5);
    o.pon(caja(.05, alto, largo - .025, .022), BLANDOS.lona, en(s * (FRENTE + .045), alto / 2 + .015, z));
    for (const d of [-.11, .11]) o.pon(caja(.012, alto + .005, .026, .004), BLANDOS.correa, en(s * (FRENTE + .018), alto / 2 + .015, z + d));
    o.pon(new TorusGeometry(.030, .0065, 5, 12, Math.PI), HECHOS.acero, en(s * (FRENTE + .008), alto * .62, z, 0, s * Math.PI / 2, Math.PI));
    o.pon(caja(.008, .05, .09, .002), HECHOS.blanca, en(s * (FRENTE + .018), alto * .32, z));
  }
}
function escalera(o: Obra, l: Litera): void {
  const s = l.lado, z = l.z0 - .055;
  for (const y of [.24, .50, .76, 1.00]) o.pon(tubo([[s * (FRENTE + .06), y, z + .045], [s * (FRENTE + .06), y, z], [s * (FRENTE + .26), y, z], [s * (FRENTE + .26), y, z + .045]], .015, 7, .05), HECHOS.agarre);
}
/** A drawing on paper, pinned flat to the wall of her bunk: house, sun, two people and the little rover, in crayon. */
function dibujo(o: Obra, z: number, y: number): void {
  const x = anchoEn(y) - .10, hoja = new Obra(), p = (w: number, h: number, dz: number, dy: number, color: string, sobre = .003, giro = 0) => hoja.pon(caja(sobre, h, w, 0), { color }, en(-sobre, dy, dz, giro));
  p(.30, .22, 0, 0, "#efe8d6", .002);
  p(.085, .06, -.06, -.025, "#c8503c", .005); p(.062, .062, -.06, .012, "#3d6a94", .004, Math.PI / 4); p(.02, .03, -.06, -.04, "#4a3a30", .007);
  p(.040, .040, .09, .060, "#e8b13c", .005); for (let i = 0; i < 6; i++) p(.022, .006, .09 + .037 * Math.cos(i * 1.047), .06 + .037 * Math.sin(i * 1.047), "#e8b13c", .005, -i * 1.047);
  for (const [dz, h, c] of [[.035, .055, "#7d8a52"], [.075, .040, "#c9603f"]] as const) { p(.012, h, dz, -.05, c, .006); p(.020, .020, dz, -.05 + h / 2 + .012, "#a9745a", .006, .7); }
  p(.27, .010, 0, -.082, "#b5694a", .005);
  o.suma(hoja, en(x, y, z, 0, 0, -.12));
  for (const dz of [-.13, .13]) o.pon(new SphereGeometry(.011, 8, 6), HECHOS.roja, en(x - .012, y + .09, z + dz));
}
/** Her things: the drawing, a cloth rabbit, the pebbles she picked up in a net, a book and stars that glow over the bed. */
function susCosas(o: Obra, l: Litera): void {
  const y = l.base;
  dibujo(o, 1.05, .76);
  // The rabbit sits against the pillow.
  const gris: Hecho = tela("#cbbfae"), rosa: Hecho = tela("#c98b86"), px = 1.24, pz = 1.56;
  o.pon(new SphereGeometry(.062, 14, 10).scale(1, 1.15, .95), tela("#7a93a8"), en(px, y + .12, pz));
  o.pon(new SphereGeometry(.052, 14, 10), gris, en(px - .012, y + .228, pz));
  for (const d of [-.026, .026]) { o.pon(new SphereGeometry(.018, 8, 8).scale(.8, 3.2, 1.1), gris, en(px + .004, y + .315, pz + d * 1.2, d * 5)); o.pon(new SphereGeometry(.009, 6, 6).scale(.6, 3.6, 1), rosa, en(px - .010, y + .315, pz + d * 1.2, d * 5)); o.pon(new SphereGeometry(.0065, 6, 5), HECHOS.goma, en(px - .060, y + .238, pz + d * .8)); o.pon(new SphereGeometry(.022, 8, 6).scale(1.6, 1, 1), gris, en(px - .065, y + .068, pz + d * 1.9)); o.pon(new SphereGeometry(.018, 8, 6).scale(1, 2, 1), gris, en(px - .035, y + .135, pz + d * 2.6, d * 12)); }
  o.pon(new SphereGeometry(.008, 6, 5), rosa, en(px - .064, y + .218, pz));
  // Net with her pebbles, hung from two hooks.
  const nx = anchoEn(.62) - .12, nz = .66;
  for (let i = 0; i < 9; i++) o.pon(new IcosahedronGeometry(.022 + .008 * ((i * .37) % 1), 0), { color: ["#8a4a34", "#6b5a58", "#b9785a", "#4e4550"][i % 4]!, brillo: .2 }, en(nx + .012 * Math.sin(i * 2.3), .57 + .022 * (i % 3) - .006 * (i % 2), nz + (i - 4) * .019, i, i * 1.7, 0));
  for (let k = -3; k <= 3; k++) o.pon(tubo([[nx - .03, .68, nz + k * .034], [nx - .06, .58, nz + k * .030], [nx - .005, .53, nz + k * .022], [nx + .05, .60, nz + k * .034]], .0022, 3), HECHOS.tela);
  o.pon(tubo([[nx - .03, .68, nz - .11], [nx - .03, .675, nz + .11]], .005, 5), HECHOS.acero);
  // A book and a torch on the bed, by the wall.
  o.pon(caja(.14, .032, .19, .004), tela("#3f6e82"), en(1.44, y + .10, .60, 0, .25)); o.pon(caja(.13, .022, .18, .002), { color: "#efe8d6" }, en(1.44, y + .10, .595, 0, .25)); o.pon(caja(.145, .006, .195, .002), tela("#3f6e82"), en(1.44, y + .118, .60, 0, .25));
  o.pon(new CylinderGeometry(.019, .019, .11, 10), HECHOS.agarre, en(1.36, y + .09, .86, Math.PI / 2, .5)); o.pon(new CylinderGeometry(.026, .020, .03, 10), HECHOS.oscuro, en(1.335, y + .09, .81, Math.PI / 2, .5));
  // Stars that glow, stuck under the bunk above.
  for (let i = 0; i < 9; i++) { const sx = 1.02 + .36 * ((i * .618) % 1), sz = .50 + 1.3 * ((i * .414) % 1); for (let k = 0; k < 2; k++) o.pon(caja(.036, .003, .011, 0), { color: "#e9f2b0", brillo: .4 }, en(sx, 1.12 - .060, sz, 0, i + k * Math.PI / 2)); }
  // Reading lamp: foot with its button on the end board, neck and shade.
  const { x, y: ly, z } = LECTURA;
  o.pon(caja(.075, .10, .03, .010), HECHOS.azul, en(x + .03, ly - .03, 2.005));
  o.pon(tubo([[x + .03, ly - .01, 2.0], [x + .03, ly + .12, 1.95], [x, ly + .13, 1.86], [x - .02, ly + .07, z]], .009, 7), HECHOS.acero);
  o.pon(new CylinderGeometry(.022, .062, .075, 18, 1, true), HECHOS.agarre, en(x - .025, ly + .045, z - .004, .25));
}
/** What the grown ups keep, one or two things each. */
function ajenos(o: Obra, l: Litera, k: number): void {
  const s = l.lado, y = l.base, atras = anchoEn(y + .25) - .09, z = (l.z0 + l.z1) / 2;
  // A net pocket on the wall with something in it.
  o.pon(losa(cara(0, 1), -.17, .17, -.09, .09, 0, .01, .008), BLANDOS.lona, en(s * atras, y + .27, z + .22 * (k % 2 ? 1 : -1), 0, -s * Math.PI / 2));
  for (let i = 0; i < 3; i++) o.pon(new CylinderGeometry(.017, .017, .13 + .03 * ((i + k) % 2), 9), { color: ["#c9603f", "#d9d2c6", "#4f7f8c"][(i + k) % 3]!, brillo: .3 }, en(s * (atras - .025), y + .33, z + .22 * (k % 2 ? 1 : -1) - .08 + i * .075));
  if (k === 2) for (let i = 0; i < 3; i++) o.pon(caja(.24 - i * .015, .030, .30 - i * .03, .014), tela(i === 1 ? "#d9d2c6" : "#3d5a78"), en(s * (FRENTE + .34), y + .10 + i * .030, l.z0 + .36, 0, .25 + i * .1));
  if (k === 4) { o.pon(caja(.17, .025, .22, .004), tela("#8a4a34"), en(s * (FRENTE + .25), y + .10, l.z0 + .5, 0, -.4)); o.pon(caja(.008, .004, .15, 0), HECHOS.laton, en(s * (FRENTE + .25), y + .115, l.z0 + .5, 0, .9)); }
  if (k === 1 || k === 3) { o.pon(new TorusGeometry(.045, .006, 5, 16), HECHOS.oscuro, en(s * (atras - .06), y + .42, l.z1 - .30, 0, Math.PI / 2)); o.pon(caja(.02, .06, .05, .01), HECHOS.goma, en(s * (atras - .06), y + .38, l.z1 - .345)); }
}
export function literas(o: Obra): void {
  const hechos = new Set<string>();
  LITERAS.forEach((l, k) => {
    cama(o, l, k); if (l.base < 1) guardado(o, l);
    const clave = `${l.lado}${l.z0}`;
    if (!hechos.has(clave)) {
      hechos.add(clave); const doble = LITERAS.some((m) => m !== l && m.lado === l.lado && m.z0 === l.z0), alto = doble ? 1.88 : 1.12;
      for (const z of [l.z0 - .012, l.z1 + .012]) tabique(o, l.lado, z, 0, alto);
      if (doble) escalera(o, l);
    }
    if (l.suya) susCosas(o, l); else ajenos(o, l, k);
  });
}
