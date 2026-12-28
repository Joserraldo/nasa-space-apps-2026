/** What does not move round the machines: shell, dished heads, frames, deck, the two hatches and the lamp strips. */
import { CylinderGeometry, TorusGeometry, Vector3 } from "three";
import { cabeza, cara, disco, losa, piso, type Sobre } from "../entrada/forma";
import { alReves, en, HECHOS, Obra, type Hecho } from "../entrada/obra";
import { caja as canteada } from "../comun/formas";
import { HONDO, R, RACK, RECTO, YE } from "./medidas";
/** Edges are worked only where they are thick enough to be seen. */
const caja = (x: number, y: number, z: number, canto = .006) => canteada(x, y, z, Math.min(x, y, z) < .022 ? 0 : canto);

const CASCO: Hecho = { color: "#b9b6ae", gasto: .5, brillo: .3 }, FORRO: Hecho = { color: "#c9c5bb", gasto: .4, brillo: .25 }, PISO: Hecho = { color: "#97928a", gasto: .9, brillo: .3 }, PASILLO: Hecho = { color: "#6f7a80", gasto: 1, brillo: .35 };
/** A place on the dished head at the end `fin` (1 the way in, -1 the far one), `dentro` metres out of it. */
export function enTapa(fin: 1 | -1, x: number, y: number, dentro = 0): [number, number, number] {
  return [x, y, fin * (RECTO + HONDO * Math.sqrt(Math.max(0, 1 - (x * x + (y - YE) ** 2) / (R * R))) - dentro)];
}
/** The round shell seen from inside: u is the angle from the top, v runs along the room. */
const casco: Sobre = (u, v, w) => ({ p: new Vector3((R - w) * Math.sin(u), YE + (R - w) * Math.cos(u), v), n: new Vector3(-Math.sin(u), -Math.cos(u), 0) });
export const CUADERNAS = [-RECTO, -1.22, 0, 1.22, RECTO] as const;

function paredes(o: Obra): void {
  o.pon(alReves(new CylinderGeometry(R + .004, R + .004, RECTO * 2, 48, 1, true)), CASCO, en(0, YE, 0, Math.PI / 2));
  // Liner plates between the frames, screwed at their corners.
  const giros = [-1.72, -1.23, -.74, -.25, .25, .74, 1.23, 1.72];
  for (let j = 0; j + 1 < CUADERNAS.length; j++) for (let i = 0; i + 1 < giros.length; i++) {
    const u0 = giros[i]! + .006, u1 = giros[i + 1]! - .006, v0 = CUADERNAS[j]! + .05, v1 = CUADERNAS[j + 1]! - .05;
    const S: Sobre = (u, v, w) => casco(u / R, v, w);
    o.pon(losa(S, u0 * R, u1 * R, v0, v1, .022, .02, .006, 5), FORRO);
    for (const u of [u0 * R + .04, u1 * R - .04]) for (const v of [v0 + .04, v1 - .04]) o.pon(cabeza(S, u, v, .022, .009, .004), HECHOS.acero);
  }
  for (const z of CUADERNAS) o.pon(new TorusGeometry(R - .03, .032, 4, 52, Math.PI * 1.22), HECHOS.aluminio, en(0, YE, z, 0, 0, -Math.PI * .11));
}
/** A dished head with its round hatch, shut. */
function tapa(o: Obra, fin: 1 | -1): void {
  const S = cara(fin * RECTO, fin === 1 ? -1 : 1, 0, YE), perfil: [number, number][] = [];
  for (let k = 0; k <= 9; k++) { const r = R * Math.cos(k / 9 * Math.PI / 2); perfil.push([k === 9 ? 0 : r, -HONDO * Math.sqrt(Math.max(0, 1 - (r / R) ** 2))]); }
  o.pon(disco(S, perfil, 40), CASCO);
  // Welded seams of the head, with their screws.
  for (const r of [1.05, 1.72]) { const zz = fin * (RECTO + HONDO * Math.sqrt(1 - (r / R) ** 2) - .012); o.pon(new TorusGeometry(r, .014, 3, 44), HECHOS.aluminio, en(0, YE, zz)); for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, x = r * Math.cos(t), y = YE + r * Math.sin(t); if (y > .06) o.pon(new CylinderGeometry(.006, .011, .012, 6, 1, true), HECHOS.acero, en(x, y, zz - fin * .018, -fin * Math.PI / 2)); } }
  // Hatch: collar, leaf, ring of screws, wheel.
  const y = .72, z = fin * (RECTO + .16), H = cara(z, fin === 1 ? -1 : 1, 0, y), h = .55;
  o.pon(disco(H, [[h + .13, -.27], [h + .11, .11], [h + .05, .12], [h + .03, .05], [h, .05], [h - .02, .01], [h - .09, .02], [.34, .035], [.32, .05], [.14, .055], [0, .055]], 44), HECHOS.blanca);
  for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8 + .2; o.pon(cabeza(H, (h + .08) * Math.cos(t), (h + .08) * Math.sin(t), .116, .012, .007), HECHOS.acero); }
  const rueda = z - fin * .13;
  o.pon(new TorusGeometry(.14, .017, 8, 32), HECHOS.roja, en(0, y, rueda)); for (let k = 0; k < 3; k++) o.pon(new CylinderGeometry(.011, .011, .27, 8), HECHOS.roja, en(0, y, rueda, 0, 0, k * Math.PI / 3));
  o.pon(new CylinderGeometry(.038, .045, .09, 14), HECHOS.acero, en(0, y, z - fin * .085, Math.PI / 2));
  for (const s of [-.24, .24]) o.pon(caja(.22, .09, .05, .012), HECHOS.aluminio, en(.56, y + s, z - fin * .11));
  // Grab bars at both sides of the way through.
  for (const x of [-.78, .78]) { const zz = enTapa(fin, x, 1.0, .09)[2]; o.pon(new CylinderGeometry(.016, .016, .46, 10), HECHOS.agarre, en(x, 1.0, zz)); for (const s of [-.22, .22]) o.pon(caja(.03, .03, .10, .006), HECHOS.acero, en(x, 1.0 + s, zz + fin * .05)); }
}
function cubierta(o: Obra): void {
  const P = piso(0), largo = RECTO + .25, n = 8, paso = largo * 2 / n;
  for (let j = 0; j < n; j++) {
    const v0 = -largo + j * paso + .004, v1 = v0 + paso - .008;
    for (const x of [-1, 1]) {
      o.pon(losa(P, x < 0 ? -2.1 : .48, x < 0 ? -.48 : 2.1, v0, v1, 0, .012, .004), PISO);
      for (const u of [x * .53, x * (RACK.frente - .08)]) for (const v of [v0 + .05, v1 - .05]) o.pon(cabeza(P, u, v, -.001, .009, .003), HECHOS.acero);
    }
    // The hatches of the middle lift out: under them run the drains.
    o.pon(losa(P, -.47, .47, v0, v1, .002, .014, .006), PASILLO);
    for (const u of [-.12, .12]) o.pon(caja(.075, .006, .02, .002), HECHOS.oscuro, en(u, .004, -(v0 + v1) / 2));
    for (let k = -2; k <= 2; k++) for (const u of [-.3, .3]) o.pon(caja(.20, .005, .016, .002), PASILLO, en(u, .003, -(v0 + v1) / 2 + k * .11, 0, .5 * Math.sign(u)));
  }
  o.pon(new CylinderGeometry(.01, .01, .01, 6), PISO, en(0, -.05, 0));
}
export const LAMPARA = { x: .48, y: YE + Math.sqrt(R * R - .48 ** 2) - .085, z: [1.3, -1.15] as const } as const;
function lamparas(o: Obra): void {
  for (const x of [-LAMPARA.x, LAMPARA.x]) for (const z of LAMPARA.z) {
    o.pon(caja(.15, .05, .92, .02), HECHOS.blanca, en(x, LAMPARA.y + .035, z, 0, 0, -Math.asin(x / R)));
    for (const s of [-.47, .47]) o.pon(caja(.17, .07, .035, .012), HECHOS.aluminio, en(x, LAMPARA.y + .03, z + s, 0, 0, -Math.asin(x / R)));
  }
}
export function cuarto(o: Obra): void { paredes(o); tapa(o, 1); tapa(o, -1); cubierta(o); lamparas(o); }
