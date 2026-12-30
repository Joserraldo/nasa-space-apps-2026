/** What does not move in the shelter: shell, deck, ceiling, way in, bench, water main and the frame that holds the bags. */
import { CircleGeometry, CylinderGeometry, Path, Shape, ShapeGeometry, TorusGeometry, Vector3 } from "three";
import { cabeza, cara, disco, losa, nervio, type Sobre } from "../entrada/forma";
import { alReves, en, HECHOS, Obra, tubo, type Hecho } from "../entrada/obra";
import { caja } from "../comun/formas";
import { tela } from "../comun/pintura";
import { ALTO, ARRIBA, BANCO, BOLSA, CAJON, COLUMNAS, enColumna, enRayo, LINTERNA, LLAVE, MEDIDOR, PARTES, PUERTA, R, TUBERIA } from "./medidas";

const CASCO: Hecho = { color: "#b9b6ae", gasto: .5, brillo: .3 }, PISO: Hecho = { color: "#a39c90", gasto: .9, brillo: .25 }, JUNTA: Hecho = { color: "#5d5852" }, AGUA: Hecho = { color: "#3f7797", gasto: .5, brillo: .4 };
const PASO = Math.PI * 2 / PARTES;
/** Round surfaces: u goes round (metres at one metre from the middle), v is the distance to the middle. */
const plano = (y: number, mira: 1 | -1): Sobre => (u, v, w) => ({ p: new Vector3(v * Math.sin(u), y + w * mira, v * Math.cos(u)), n: new Vector3(0, mira, 0) });

function casco(o: Obra): void {
  o.pon(alReves(new CylinderGeometry(R, R, ALTO, 72, 1, true)), CASCO, en(0, ALTO / 2, 0));
  o.pon(new CircleGeometry(R, 60), JUNTA, en(0, -.012, 0, -Math.PI / 2)); o.pon(new CircleGeometry(R, 60), CASCO, en(0, ALTO, 0, Math.PI / 2));
  const S = plano(0, 1), T = plano(ALTO, -1);
  for (let i = 0; i < PARTES; i++) {
    const a = i * PASO + PASO / 2, m = .005;
    for (const [r0, r1] of [[.64, 1.24], [1.24, R - .02]] as const) { const g = m / r0; o.pon(losa(S, a + g, a + PASO - g, r0 + m, r1 - m, 0, .012, .004, 6), PISO); for (const u of [a + .05 / r0, a + PASO - .05 / r0]) for (const v of [r0 + .05, r1 - (r1 > 2 ? .5 : .05)]) o.pon(cabeza((x, y, w) => S(u + x / v, v + y, w), 0, 0, -.001, .008, .003), HECHOS.acero); }
    // Ribs that carry the metre of earth, from the ring in the middle to the wall. [D]
    o.pon(nervio(T, [a, .34], [a, R], 0, .05, .055, .5), HECHOS.aluminio);
  }
  o.pon(new TorusGeometry(.33, .035, 8, 48), HECHOS.acero, en(0, ALTO - .03, 0, Math.PI / 2));
}
/** The way in: a flat frame across the shell with its round hatch, shut. The passage to the life support is behind it. */
function entrada(o: Obra): void {
  const z = PUERTA.z, h = PUERTA.r, s = new Shape(), w = Math.sqrt(R * R - z * z);
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, ALTO); s.lineTo(-w, ALTO); s.closePath(); s.holes.push(new Path().absarc(0, PUERTA.y, h, 0, Math.PI * 2, true));
  o.pon(new ShapeGeometry(s, 48), CASCO, en(0, 0, z, 0, Math.PI));
  const H = cara(z, -1, 0, PUERTA.y);
  o.pon(disco(H, [[h + .09, 0], [h + .07, .05], [h, .055], [h - .02, .01], [h - .09, .018], [.36, .03], [.34, .045], [.15, .05], [0, .05]], 48), HECHOS.blanca);
  for (let i = 0; i < 14; i++) { const t = i * Math.PI / 7 + .2; o.pon(cabeza(H, (h + .035) * Math.cos(t), (h + .035) * Math.sin(t), .056), HECHOS.acero); }
  o.pon(new CylinderGeometry(.040, .045, .09, 16), HECHOS.acero, en(0, PUERTA.y, z - .085, Math.PI / 2));
  for (const y of [-.25, .25]) o.pon(losa(H, .45, .67, y - .045, y + .045, .075, .03, .01), HECHOS.aluminio);
  o.pon(losa(plano(0, 1), -.30, .30, 1.80, z, .045, .05, .008, 6), HECHOS.acero);
}
/** The wheel of the hatch, on its own because it turns. Its middle is the origin. */
export function rueda(o: Obra): void { o.pon(new TorusGeometry(PUERTA.rueda.r, .017, 8, 32), HECHOS.roja); for (let k = 0; k < 3; k++) o.pon(new CylinderGeometry(.011, .011, .29, 8), HECHOS.roja, en(0, 0, 0, 0, 0, k * Math.PI / 3)); /* Its shaft, back to the leaf. */ o.pon(new CylinderGeometry(.024, .03, .16, 12), HECHOS.roja, en(0, 0, .08, Math.PI / 2, 0, 0)); }
/** Round bench: five cushions and a back that leans, all of it round the post of the meter. */
function banco(o: Obra): void {
  const S = plano(0, 1), b = BANCO;
  o.pon(new CylinderGeometry(b.fuera - .07, b.fuera - .03, b.alto - .06, 60, 1, true), CASCO, en(0, (b.alto - .06) / 2, 0));
  o.pon(disco((u, v, w) => ({ p: new Vector3(u, w, -v), n: new Vector3(0, 1, 0) }), [[b.fuera, b.alto - .06], [b.fuera, b.alto - .035], [b.fuera - .01, b.alto - .03], [.05, b.alto - .03]], 60), HECHOS.aluminio);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, p = Math.PI * 2 / 5, g = .02;
    o.pon(losa((u, v, w) => { const q = S(u, v, w); q.p.y += -.10 * (v - b.dentro) ** 2; return q; }, a + g, a + p - g, b.dentro, b.fuera - .008, b.alto + .015, .045, .016, 12, 3), tela("#b0603f"));
    // The back: a cone of padding.
    const D: Sobre = (u, v, w) => { const r = b.dentro - .01 - (v - b.alto) * .20 + w; return { p: new Vector3(r * Math.sin(u), v, r * Math.cos(u)), n: new Vector3(Math.sin(u), .2, Math.cos(u)).normalize() }; };
    o.pon(losa(D, a + g * 1.6, a + p - g * 1.6, b.alto + .01, b.respaldo, .035, .05, .016, 12, 3), tela("#a2563a"));
  }
  o.pon(disco((u, v, w) => ({ p: new Vector3(u, w, -v), n: new Vector3(0, 1, 0) }), [[.295, b.respaldo - .02], [.285, b.respaldo + .01], [.10, b.respaldo + .025], [.07, MEDIDOR.y0 - .05], [.05, MEDIDOR.y0 - .02], [0, MEDIDOR.y0 - .02]], 48), HECHOS.aluminio);
  // The post goes on to the ceiling over the meter.
  o.pon(new CylinderGeometry(.030, .030, ALTO - MEDIDOR.y1 - .02, 16), HECHOS.aluminio, en(0, (ALTO + MEDIDOR.y1 + .02) / 2, 0));
}
const punto = (r: number, a: number, y: number): [number, number, number] => [r * Math.sin(a), y, r * Math.cos(a)];
/** The main: it comes in by the side of the hatch, goes round behind the taps and ends at the other side. */
function agua(o: Obra): void {
  const a0 = 27 * Math.PI / 180, a1 = Math.PI * 2 - a0, via: [number, number, number][] = [[.80, TUBERIA.y, PUERTA.z], [.805, TUBERIA.y, PUERTA.z - .10]]; for (let k = 0; k <= 60; k++) via.push(punto(TUBERIA.r, a0 + .03 + (a1 - a0 - .06) * k / 60, TUBERIA.y));
  // Keep all the rings round the tight bend at the hatch. Along the broad arc a ring
  // every 12 cm suffices (about 1 mm deviation). Obra expands only the indexed faces.
  const lados = 10, principal = tubo(via, TUBERIA.radio, lados);
  const paso = lados + 1, fin = principal.getAttribute("position").count / paso - 1;
  const indices: number[] = [];
  for (let i = 0; i < fin;) {
    const j = Math.min(fin, i + (i < 14 ? 1 : 3));
    for (let k = 0; k < lados; k++) {
      const a = i * paso + k, b = j * paso + k;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    i = j;
  }
  o.pon(principal.setIndex(indices), AGUA);
  o.pon(new TorusGeometry(.036, .012, 6, 18), HECHOS.acero, en(.80, TUBERIA.y, PUERTA.z - .012)); o.pon(new CylinderGeometry(.030, .030, .03, 14), HECHOS.acero, en(...punto(TUBERIA.r, a1 - .02, TUBERIA.y), Math.PI / 2, a1 + Math.PI / 2));
  COLUMNAS.forEach((a, i) => {
    const m = (x: number, y: number, f: number, rx = 0, rz = 0) => en(...enColumna(i, x, y, f), rx, a + Math.PI, rz), L = LLAVE;
    // Tee, body of the tap and the short pipe up to the bag.
    o.pon(new CylinderGeometry(.029, .029, .06, 12), HECHOS.laton, m(L.x, TUBERIA.y, BOLSA.r - TUBERIA.r + (1 - Math.cos(L.x / TUBERIA.r)) * TUBERIA.r, 0, Math.PI / 2));
    o.pon(new CylinderGeometry(.015, .015, BOLSA.base - TUBERIA.y, 10), HECHOS.acero, m(L.x, (BOLSA.base + TUBERIA.y) / 2, .005)); o.pon(caja(.044, .044, .05, .008), HECHOS.laton, m(L.x, L.y, .02));
    // Where it is held to the wall.
    o.pon(caja(.016, .034, R - TUBERIA.r, .003), HECHOS.acero, m(-.30, TUBERIA.y, BOLSA.r - (R + TUBERIA.r) / 2));
    // Two rails for the bags, a hook at each end of the lower one, and the posts at the sides.
    o.pon(new CylinderGeometry(.013, .013, BOLSA.ancho + .06, 10), HECHOS.aluminio, m(0, ARRIBA + .012, 0, 0, Math.PI / 2));
    for (const x of [-1, 1]) { o.pon(caja(.05, .035, R - BOLSA.r + .02, .004), HECHOS.aluminio, m(x * .40, ARRIBA + .015, BOLSA.r - (R + BOLSA.r) / 2)); o.pon(caja(.030, .05, .014, .003), HECHOS.agarre, m(x * .42, BOLSA.base - .012, .012)); o.pon(caja(.022, .16, .012, .003), HECHOS.acero, m(x * .42, BOLSA.base - .08, .006)); o.pon(caja(.022, .012, R - BOLSA.r, 0), HECHOS.acero, m(x * .42, BOLSA.base - .155, BOLSA.r - (R + BOLSA.r) / 2)); }
    // Glass that shows how high the water is, joined to the pipe of the bag below and to its top above.
    o.pon(tubo([enColumna(i, L.x, BOLSA.base - .035, .005), enColumna(i, L.x + .10, BOLSA.base - .045, .01), enColumna(i, VIDRIO - .03, BOLSA.base - .045, .01), enColumna(i, VIDRIO, BOLSA.base - .005, .01)], .008, 6), HECHOS.acero);
    for (const y of [BOLSA.base, ARRIBA]) o.pon(new CylinderGeometry(.017, .017, .03, 10), HECHOS.laton, m(VIDRIO, y, .01));
    o.pon(tubo([enColumna(i, VIDRIO, ARRIBA + .01, .01), enColumna(i, VIDRIO - .01, ARRIBA + .035, .01), enColumna(i, VIDRIO - .07, ARRIBA + .03, .01), enColumna(i, VIDRIO - .09, ARRIBA - .02, .005)], .007, 6), HECHOS.acero);
  });
  for (const s of [-1, 1]) o.pon(caja(.02, .33, .32, .004), HECHOS.blanca, en(2.03 * Math.sin(s * .50), .175, 2.03 * Math.cos(s * .50), 0, s * .50));
  // A shelf under the main, all round: things to eat and blankets go in it, and it stops her feet short of the pipe.
  const M: Sobre = (u, v, w) => ({ p: new Vector3((BOLSA.r - .05 - w) * Math.sin(u), v, (BOLSA.r - .05 - w) * Math.cos(u)), n: new Vector3(-Math.sin(u), 0, -Math.cos(u)) });
  COLUMNAS.forEach((a, i) => { if (i === CAJON.columna) hueco(o, M, a); else { o.pon(losa(M, a - .255, a + .255, .03, .33, .0, .02, .006, 6), HECHOS.blanca); o.pon(losa(M, a - .06, a + .06, .235, .265, .014, .014, .005, 2), HECHOS.oscuro); } });
  o.pon(losa(plano(0, 1), .48, Math.PI * 2 - .48, BOLSA.r - .05, R, .345, .015, .004, 60), HECHOS.aluminio);
}
/** Where the drawer goes: the shelf stays at both sides of it, and it runs on two rails between two walls. */
function hueco(o: Obra, M: Sobre, a: number): void {
  const i = CAJON.columna, r = CAJON.frente + .02, aqui = (x: number) => a - x / r;
  for (const [u0, u1] of [[a - .255, aqui(CAJON.x1) - .003], [aqui(CAJON.x0) + .003, a + .255]] as const) o.pon(losa(M, u0, u1, .03, .33, .0, .02, .006, 4), HECHOS.blanca);
  o.pon(losa(M, aqui(CAJON.x1), aqui(CAJON.x0), .012, .036, .0, .02, .005, 6), HECHOS.acero);
  for (const x of [CAJON.x0 - .008, CAJON.x1 + .008]) { o.pon(caja(.008, .30, .26, .002), HECHOS.acero, en(...enColumna(i, x, .175, BOLSA.r - CAJON.frente - .15), 0, a + Math.PI)); o.pon(caja(.012, .014, .26, .002), HECHOS.aluminio, en(...enColumna(i, x + (x < 0 ? .014 : -.014), .075, BOLSA.r - CAJON.frente - .15), 0, a + Math.PI)); }
}
/** The bracket of the lantern: an arm from the wall with a lip that holds the grip, a brace under it, and the cable that charges it from the ring under the ceiling. */
function percha(o: Obra): void {
  const { a, r, y, agarre } = LINTERNA, abajo = y - agarre - .006, p = (d: number, h: number, x = 0) => enRayo(a, d, h, x);
  o.pon(tubo([p(R, abajo), p(r + .05, abajo), p(r + .032, abajo + .004), p(r + .030, abajo + .040)], .007, 8), HECHOS.acero);
  o.pon(tubo([p(R, abajo - .17), p(2.02, abajo)], .006, 6), HECHOS.acero);
  o.pon(caja(.075, .26, .016, .006), HECHOS.aluminio, en(...p(R - .012, abajo - .08), 0, a + Math.PI));
  for (const h of [abajo + .03, abajo - .19]) o.pon(new CylinderGeometry(.008, .008, .008, 8), HECHOS.acero, en(...p(R - .023, h), Math.PI / 2, a + Math.PI));
  o.pon(tubo([p(R - .02, abajo + .05, .02), p(R - .014, 1.5, .025), p(R - .014, ALTO - .10, .02), p(R - .18, ALTO - .025, .01), p(LAMPARA.r, ALTO - .03)], .006, 6), HECHOS.oscuro);
}
/** Place of the glass, right of the bags. */
export const VIDRIO = .495;
/** Ring lamp round the post, under the ceiling. */
export const LAMPARA = { y: ALTO - .115, r: .30 } as const;
function lampara(o: Obra): void {
  o.pon(new TorusGeometry(LAMPARA.r, .032, 6, 48), HECHOS.blanca, en(0, LAMPARA.y + .026, 0, Math.PI / 2)); for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; o.pon(new CylinderGeometry(.008, .008, .10, 8), HECHOS.acero, en(...punto(LAMPARA.r, a, LAMPARA.y + .07))); }
}
/** Case of the meter: glass held by four rods with a ring at every tenth. */
function medidor(o: Obra): void {
  const { y0, y1, radio: r } = MEDIDOR;
  for (const y of [y0 - .012, y1 + .012]) o.pon(new CylinderGeometry(r + .022, r + .022, .028, 24), HECHOS.aluminio, en(0, y, 0));
  for (let k = 0; k < 4; k++) o.pon(new CylinderGeometry(.005, .005, y1 - y0, 6), HECHOS.aluminio, en(...punto(r + .014, k * Math.PI / 2 + .4, (y0 + y1) / 2)));
  for (let k = 1; k < 10; k++) o.pon(new TorusGeometry(r + .010, k === 5 ? .0055 : .003, 5, 24), HECHOS.acero, en(0, y0 + (y1 - y0) * k / 10, 0, Math.PI / 2));
}
export function cuarto(o: Obra): void { casco(o); entrada(o); banco(o); agua(o); lampara(o); medidor(o); percha(o); }
