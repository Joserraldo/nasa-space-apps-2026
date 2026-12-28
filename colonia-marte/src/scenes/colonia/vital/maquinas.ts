/**
 * The ten racks. Each one is built in its own frame: x to the right of who faces it, y over the deck, z out of its face into the aisle.
 * What has a level or moves is only given its place here (`MIRILLAS`, `BOLSA`, `VISOR`...): the scene puts it in.
 */
import { CylinderGeometry, ExtrudeGeometry, Path, Shape, SphereGeometry, TorusGeometry } from "three";
import { cano, en, HECHOS, Obra, torno, type Hecho } from "../entrada/obra";
import { caja as canteada } from "../comun/formas";
import { tela } from "../comun/pintura";
import { ENCHUFE, EQUIPOS, LINEA, pared, RACK, TOMA, TOMA_TABLERO, type Equipo } from "./medidas";
/** Edges are worked only where they are thick enough to be seen. */
const caja = (x: number, y: number, z: number, canto = .006) => canteada(x, y, z, Math.min(x, y, z) < .022 ? 0 : canto);

const TAPA: Hecho = { color: "#d6d1c4", gasto: .6, brillo: .3 }, GRIS: Hecho = { color: "#8c9096", metal: .3, gasto: .7, brillo: .4 }, VERDE: Hecho = { color: "#6f8f7a", gasto: .7, brillo: .3 }, OCRE: Hecho = { color: "#9a8a58", gasto: .8, brillo: .3 }, BLANCO: Hecho = { color: "#e2e0d8", gasto: .5, brillo: .5 }, ORO: Hecho = { color: "#c59a48", metal: .7, gasto: .3, brillo: .6 }, FONDO: Hecho = { color: "#232a33", brillo: .5 };

/** Gauges: where the column of each level stands. */
export const MIRILLAS = [
  { equipo: "usada", u: -.25, y0: .90, y1: 1.52, f: .045, r: .030, clave: "nivelUsada", color: "#8f9a4e" },
  { equipo: "limpia", u: 0, y0: .48, y1: 1.46, f: .075, r: .038, clave: "nivelLimpia", color: "#3f95d0" },
  { equipo: "orina", u: -.19, y0: .34, y1: .72, f: .045, r: .028, clave: "nivelOrina", color: "#e2bb3c" },
] as const;
export const BOLSA_SAL = { equipo: "salmuera", u: 0, y: 1.20, f: -.06 } as const;
export const FILTRO_AIRE = { equipo: "co2", u: .17, y: .62, f: .012 } as const;
export const VISOR_O2 = { equipo: "oxigeno", u: -.20, y0: .72, y1: 1.34, f: .03 } as const;
export const PILOTOS = [{ equipo: "agua", u: .24, y: 1.72, que: "corre" }, { equipo: "energia", u: .22, y: 1.60, que: "falta" }] as const;

const tubito = (o: Obra, h: Hecho, r: number, pts: [number, number, number][]) => o.pon(cano(pts, r, r * 3, 6), h);
const perno = (o: Obra, x: number, y: number, z: number, r = .009) => o.pon(new CylinderGeometry(r * .6, r, .007, 6, 1, true), HECHOS.acero, en(x, y, z + .003, Math.PI / 2));
const circulo = (o: Obra, x: number, y: number, z: number, r: number, n: number, rp = .008) => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + .3; perno(o, x + r * Math.cos(a), y + r * Math.sin(a), z, rp); } };
/** A handle to pull a part out. */
const asa = (o: Obra, x: number, y: number, z: number, ancho = .09, h: Hecho = HECHOS.agarre) => tubito(o, h, .007, [[x - ancho / 2, y, z], [x - ancho / 2, y, z + .03], [x + ancho / 2, y, z + .03], [x + ancho / 2, y, z]]);
/** A round tank standing, with its domed ends. */
const tanque = (r: number, y0: number, y1: number, lados = 24) => torno([[0, y0], [r * .55, y0 + .008], [r * .9, y0 + r * .22], [r, y0 + r * .5], [r, y1 - r * .5], [r * .9, y1 - r * .22], [r * .55, y1 - .008], [0, y1]], lados);
const aro = (o: Obra, h: Hecho, r: number, x: number, y: number, z: number, g = .012) => o.pon(new TorusGeometry(r, g, 5, 22), h, en(x, y, z, Math.PI / 2));

/** Frame of a rack: two side plates cut to the curve of the shell, with holes to hold them by, shelves and the crown with its sign. */
function armazon(o: Obra, e: Equipo): void {
  const a = RACK.ancho / 2 - .012, fondo = (y: number) => pared(y) - .05 - RACK.frente;
  const s = new Shape(); s.moveTo(0, .02); s.lineTo(0, RACK.alto - .05); s.quadraticCurveTo(0, RACK.alto, -.05, RACK.alto);
  for (let k = 0; k <= 10; k++) { const y = RACK.alto - (RACK.alto - .02) * k / 10; s.lineTo(-fondo(y), y); }
  s.closePath();
  for (const y of [.42, 1.05, 1.55]) { const h = new Path(); h.absellipse(-fondo(y) * .5, y, .09, .16, 0, Math.PI * 2, true, 0); s.holes.push(h); }
  const lado = new ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelSize: .006, bevelThickness: .005, bevelSegments: 1, curveSegments: 6 }).rotateY(-Math.PI / 2);
  for (const x of [-a, a]) { o.pon(lado, TAPA, en(x + .007, 0, 0)); for (let y = .09; y < 1.8; y += .21) perno(o, x, y, .004, .008); }
  for (const y of [.045, RACK.alto - .03]) { const d = fondo(y) - .03; o.pon(caja(a * 2 - .02, .04, d, .012), GRIS, en(0, y, -d / 2 - .008)); }
  // Curved slats close the back.
  for (const y of [.3, .75, 1.2, 1.62]) o.pon(caja(a * 2 - .02, .09, .016, .006), GRIS, en(0, y, -fondo(y) + .03, -Math.atan((fondo(y + .05) - fondo(y - .05)) / .1)));
  o.pon(caja(a * 2 - .03, .095, .03, .012), HECHOS.blanca, en(0, 1.765, -.008));
  icono(o, e, 0, 1.765, .009);
}
/** The sign of each machine: a shape, not a word. */
export function icono(o: Obra, e: Equipo, x: number, y: number, z: number): void {
  const color: Record<Equipo, string> = { orina: "#d9ac2c", salmuera: "#a4623a", usada: "#848c48", agua: "#3f86bd", limpia: "#3f86bd", oxigeno: "#4f9c6a", co2: "#5d5a66", trazas: "#5fa9a6", energia: "#c9772c", repuestos: "#8a6f9c" };
  const h: Hecho = { color: color[e], brillo: .3 }, W = BLANCO;
  o.pon(new CylinderGeometry(.036, .036, .01, 24), h, en(x, y, z, Math.PI / 2));
  const gota = (dx: number, dy: number, s: number) => { o.pon(new CylinderGeometry(.0085 * s, .0085 * s, .004, 12), W, en(x + dx, y + dy - .004 * s, z + .007, Math.PI / 2)); o.pon(new CylinderGeometry(.0001, .0082 * s, .016 * s, 4), W, en(x + dx, y + dy + .008 * s, z + .007, 0, 0, 0)); };
  const bola = (dx: number, dy: number, r: number) => o.pon(new TorusGeometry(r, r * .32, 4, 10), W, en(x + dx, y + dy, z + .007));
  const raya = (dx: number, dy: number, l: number, giro: number) => o.pon(caja(l, .006, .004, 0), W, en(x + dx, y + dy, z + .007, 0, 0, giro));
  if (e === "orina" || e === "limpia") gota(0, 0, 1.4);
  else if (e === "salmuera") { gota(0, .006, 1); raya(0, -.018, .034, 0); }
  else if (e === "usada") { gota(-.011, -.004, 1); gota(.011, .004, 1); }
  else if (e === "agua") { gota(0, .004, 1.1); raya(0, -.018, .03, .5); raya(0, -.018, .03, -.5); }
  else if (e === "oxigeno") { bola(-.009, -.004, .009); bola(.011, .009, .006); }
  else if (e === "co2") { bola(-.014, 0, .006); bola(0, 0, .008); bola(.014, 0, .006); }
  else if (e === "trazas") for (const dy of [-.012, 0, .012]) { raya(-.008, dy, .018, .35); raya(.008, dy, .018, -.35); }
  else if (e === "energia") { raya(.004, .010, .024, 1.1); raya(0, 0, .016, -.25); raya(-.004, -.010, .024, 1.1); }
  else { bola(0, .007, .009); raya(0, -.010, .028, Math.PI / 2); raya(.006, -.018, .012, 0); }
}
/** A plate of the face: rounded, screwed, between two heights. */
function frente(o: Obra, y0: number, y1: number, h: Hecho = TAPA, ancho = RACK.ancho - .08, x = 0, z = -.03): void {
  o.pon(caja(ancho, y1 - y0, .022, .01), h, en(x, (y0 + y1) / 2, z));
  for (const sx of [-1, 1]) for (const sy of [y0 + .025, y1 - .025]) perno(o, x + sx * (ancho / 2 - .025), sy, z + .012, .007);
  // Two clips a side hold it to the plates of the rack.
  if (!x && ancho === RACK.ancho - .08) for (const sx of [-1, 1]) for (const y of [y0 + .05, y1 - .05]) o.pon(caja(.034, .03, .012, .003), HECHOS.acero, en(sx * (ancho / 2 + .008), y, z - .008));
}
/** Back of a gauge: dark strip between brass ends, with a mark at every quarter. */
function mirilla(o: Obra, u: number, y0: number, y1: number, f: number, r: number): void {
  o.pon(caja(r * 2 + .028, y1 - y0 + .03, .02, .008), FONDO, en(u, (y0 + y1) / 2, f - r - .008));
  for (const [y, s] of [[y0, -1], [y1, 1]] as const) o.pon(new CylinderGeometry(r + .012, r + .012, .03, 18), HECHOS.laton, en(u, y + s * .015, f));
  for (let k = 0; k <= 4; k++) o.pon(caja(k % 2 ? .016 : .026, .006, .008, 0), BLANCO, en(u + r + .016, y0 + (y1 - y0) * k / 4, f - .02));
  for (const sx of [-1, 1]) o.pon(new CylinderGeometry(.0035, .0035, y1 - y0, 5), HECHOS.acero, en(u + sx * (r + .005), (y0 + y1) / 2, f + r * .4));
}
/** Still that turns to boil urine in a vacuum: a drum with a bolted lid full of unions. */
function orina(o: Obra): void {
  o.pon(new CylinderGeometry(.24, .24, .30, 36), GRIS, en(.03, 1.26, -.25, Math.PI / 2));
  o.pon(new CylinderGeometry(.262, .262, .035, 40), HECHOS.aluminio, en(.03, 1.26, -.085, Math.PI / 2)); circulo(o, .03, 1.26, -.064, .235, 14, .012);
  o.pon(new CylinderGeometry(.10, .12, .05, 28), HECHOS.acero, en(.03, 1.26, -.045, Math.PI / 2)); circulo(o, .03, 1.26, -.018, .075, 6);
  for (const [dx, dy] of [[-.14, .09], [.14, .09], [-.12, -.12], [.13, -.11]] as const) { o.pon(new CylinderGeometry(.022, .026, .05, 12), HECHOS.laton, en(.03 + dx, 1.26 + dy, -.05, Math.PI / 2)); }
  tubito(o, HECHOS.goma, .011, [[-.11, 1.35, -.035], [-.11, 1.62, -.035], [.17, 1.62, -.035], [.17, 1.35, -.035]]);
  for (const x of [-.24, .30]) o.pon(caja(.05, .09, .36, .012), HECHOS.acero, en(x, 1.02, -.22));
  frente(o, .80, .98); asa(o, -.15, .89, -.016); asa(o, .15, .89, -.016);
  o.pon(tanque(.13, .24, .78), OCRE, en(.14, 0, -.22)); aro(o, HECHOS.acero, .132, .14, .40, -.22);
  o.pon(new CylinderGeometry(.06, .07, .12, 18), HECHOS.oscuro, en(-.19, .17, -.16)); tubito(o, HECHOS.acero, .012, [[-.19, .23, -.16], [-.19, .32, -.14], [-.19, .325, .0], [-.19, .34, .045]]);
  tubito(o, HECHOS.acero, .012, [[-.19, .74, .045], [-.19, .77, 0], [-.05, .77, -.12], [.08, .76, -.2]]);
  mirilla(o, -.19, .34, .72, .045, .028);
}
/** Warm dry air takes the last water out of the brine; what is left stays in a bag that is changed. */
function salmuera(o: Obra): void {
  // The window of the bag: a rounded frame.
  const s = new Shape(), r = .09, w = .28, h = .27; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const d = new Path(); d.absellipse(0, 0, .225, .215, 0, Math.PI * 2, true, 0); s.holes.push(d);
  o.pon(new ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 6 }), TAPA, en(0, 1.20, -.04));
  o.pon(new TorusGeometry(.222, .014, 5, 25), HECHOS.goma, en(0, 1.20, -.004));
  o.pon(new CylinderGeometry(.23, .23, .02, 32), FONDO, en(0, 1.20, -.19, Math.PI / 2));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; o.pon(caja(.05, .022, .03, .006), HECHOS.roja, en(.24 * Math.cos(a), 1.20 + .23 * Math.sin(a), .004, 0, 0, a)); }
  o.pon(new CylinderGeometry(.032, .032, .05, 14), HECHOS.laton, en(0, 1.45, -.08));
  for (const x of [-.11, .11]) o.pon(caja(.045, .035, .02, .006), HECHOS.acero, en(x, 1.395, -.005));
  frente(o, .42, .86, GRIS); for (let k = 0; k < 7; k++) o.pon(caja(.40, .018, .02, .006), HECHOS.aluminio, en(0, .50 + k * .045, -.012, .5));
  asa(o, 0, .82, -.016, .2);
  o.pon(new CylinderGeometry(.075, .075, .42, 20), HECHOS.aluminio, en(.04, .25, -.2, 0, 0, Math.PI / 2)); for (const x of [-.14, .2]) o.pon(new TorusGeometry(.078, .009, 4, 16), HECHOS.acero, en(x, .25, -.2, 0, Math.PI / 2));
  tubito(o, HECHOS.tela, .03, [[-.17, .25, -.2], [-.27, .27, -.2], [-.28, .9, -.2], [-.15, 1.10, -.19]]);
}
/** The tank of used water: squat, ribbed, of its own colour, so that nobody takes it for the clean one. */
function usada(o: Obra): void {
  const perfil: [number, number][] = [[0, .50], [.2, .51], [.27, .56]]; for (let k = 0; k < 6; k++) { const y = .60 + k * .165; perfil.push([.285, y], [.285, y + .10], [.255, y + .125], [.255, y + .145]); } perfil.push([.27, 1.60], [.2, 1.65], [0, 1.66]);
  o.pon(torno(perfil, 36), OCRE, en(.03, 0, -.33));
  o.pon(new CylinderGeometry(.06, .06, .05, 18), HECHOS.acero, en(.03, 1.68, -.33)); 
  for (const y of [.58, 1.56]) { o.pon(caja(RACK.ancho - .08, .055, .03, .012), HECHOS.acero, en(0, y, -.04)); for (const x of [-.3, .3]) perno(o, x, y, -.022, .012); }
  mirilla(o, -.25, .90, 1.52, .045, .030);
  tubito(o, HECHOS.acero, .010, [[-.25, .87, .045], [-.25, .80, .035], [-.25, .78, -.14], [-.12, .72, -.22]]);
  tubito(o, HECHOS.acero, .008, [[-.25, 1.55, .045], [-.25, 1.60, .02], [-.25, 1.61, -.14], [-.1, 1.62, -.25]]);
  for (const x of [-.26, .26]) o.pon(caja(.05, .50, .07, .012), GRIS, en(x, .28, -.2));
}
/** Filters, catalytic reactor and sensors, and low on its face the port where the hose goes. */
function agua(o: Obra): void {
  // Three filter beds, each one with its clamp and its handle: any of them can be changed.
  for (const [x, h] of [[-.22, BLANCO], [0, TAPA], [.22, BLANCO]] as const) {
    o.pon(tanque(.082, 1.08, 1.60, 20), h, en(x, 0, -.17));
    for (const y of [1.17, 1.50]) { o.pon(new TorusGeometry(.086, .010, 4, 16), HECHOS.acero, en(x, y, -.17, Math.PI / 2)); o.pon(caja(.04, .03, .04, .008), HECHOS.acero, en(x, y, -.075)); perno(o, x, y, -.055); }
    asa(o, x, 1.34, -.09, .06);
    o.pon(new CylinderGeometry(.018, .018, .05, 10), HECHOS.laton, en(x, 1.63, -.17));
  }
  tubito(o, HECHOS.acero, .012, [[-.22, 1.65, -.17], [-.22, 1.70, -.17], [0, 1.70, -.17], [0, 1.65, -.17]]); tubito(o, HECHOS.acero, .012, [[0, 1.08, -.17], [0, 1.03, -.17], [.22, 1.03, -.17], [.22, 1.08, -.17]]);
  // The reactor, wrapped in foil against the heat.
  o.pon(new CylinderGeometry(.085, .085, .34, 22), ORO, en(.14, .91, -.22, 0, 0, Math.PI / 2)); for (const x of [-.02, .06, .14, .22, .30]) o.pon(new TorusGeometry(.087, .006, 4, 16), HECHOS.acero, en(x, .91, -.22, 0, Math.PI / 2));
  tubito(o, HECHOS.acero, .012, [[.0, .97, -.22], [-.10, 1.0, -.2], [-.10, 1.06, -.17], [-.03, 1.10, -.17]]);
  // Sensor box.
  o.pon(caja(.15, .12, .10, .02), GRIS, en(-.24, .92, -.08)); for (const x of [-.27, -.21]) perno(o, x, .94, -.028, .012); tubito(o, HECHOS.goma, .008, [[-.24, .86, -.08], [-.24, .83, -.08], [-.02, .83, -.2]]);
  // Plate of the port, low and in front: the port itself is a bayonet ring with three notches, and an arrow that says which way it turns.
  const u = -.15, y = ENCHUFE.boca[1];
  frente(o, .56, .80, GRIS, .26, u, -.022); frente(o, .26, .50); asa(o, -.15, .38, -.016); asa(o, .17, .38, -.016);
  o.pon(torno([[.052, 0], [.052, .026], [.042, .030], [.033, .028], [.031, .002]], 32).rotateX(Math.PI / 2), HECHOS.laton, en(u, y, -.012));
  o.pon(new CylinderGeometry(.031, .031, .006, 24), FONDO, en(u, y, -.008, Math.PI / 2));
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + .5; o.pon(caja(.014, .010, .024, .003), HECHOS.acero, en(u + .048 * Math.cos(a), y + .048 * Math.sin(a), .010, 0, 0, a)); }
  o.pon(new TorusGeometry(.070, .005, 4, 14, 2.0), HECHOS.roja, en(u, y, -.006, 0, 0, .55)); o.pon(new CylinderGeometry(.0001, .012, .024, 8), HECHOS.roja, en(u + .070 * Math.cos(.55), y + .070 * Math.sin(.55), -.006, 0, 0, Math.PI + .55));
  // Behind the face, from the port up to the filters: what she sees of it is the clear riser.
  tubito(o, HECHOS.acero, .012, [[u, y, -.03], [u, y, -.09], [.17, y, -.09], [.17, .80, -.05]]);
  o.pon(caja(.06, .03, .08, .008), HECHOS.laton, en(.17, .80, -.035)); o.pon(caja(.06, .03, .08, .008), HECHOS.laton, en(.17, 1.0, -.035));
  o.pon(caja(.05, .19, .012, .004), FONDO, en(.17, .90, -.008));
  tubito(o, HECHOS.acero, .012, [[.17, 1.02, -.02], [.17, 1.05, -.06], [.22, 1.07, -.17]]);
  o.pon(new CylinderGeometry(.07, .08, .14, 20), HECHOS.oscuro, en(.22, .16, -.18)); tubito(o, HECHOS.acero, .012, [[.22, .24, -.18], [.30, .30, -.2], [.30, .84, -.22]]);
  // The hook where the loose plug waits, and the fixed union of the clear stretch.
  const [cz, cy, cf] = ENCHUFE.colgado, cu = EQUIPOS.agua.z - cz;
  o.pon(caja(.030, .012, cf + .03, .004), HECHOS.acero, en(cu, cy - .035, cf / 2 - .015)); o.pon(caja(.030, .045, .010, .003), HECHOS.agarre, en(cu, cy - .02, cf + .012));
  o.pon(caja(.05, .06, LINEA.f + .03, .008), HECHOS.acero, en(EQUIPOS.agua.z - LINEA.union, LINEA.y, (LINEA.f - .03) / 2));
}
/** The clean tank: a tall white capsule with blue bands and a wide gauge in front. */
function limpia(o: Obra): void {
  o.pon(tanque(.27, .20, 1.68, 36), BLANCO, en(0, 0, -.31));
  for (const y of [.36, 1.52]) o.pon(new TorusGeometry(.272, .022, 5, 30), HECHOS.azul, en(0, y, -.31, Math.PI / 2));
  for (const y of [.62, 1.30]) { o.pon(new TorusGeometry(.274, .009, 5, 30), HECHOS.acero, en(0, y, -.31, Math.PI / 2)); for (const x of [-.31, .31]) { o.pon(caja(.09, .035, .04, .008), HECHOS.acero, en(x, y, -.24)); perno(o, x * 1.05, y, -.215); } }
  mirilla(o, 0, .48, 1.46, .075, .038);
  for (const y of [.47, 1.47]) tubito(o, HECHOS.laton, .012, [[0, y, .06], [0, y, -.05]]);
  o.pon(new CylinderGeometry(.05, .05, .05, 16), HECHOS.acero, en(0, 1.70, -.31));
  for (const x of [-.18, .18]) o.pon(caja(.07, .18, .2, .015), GRIS, en(x, .13, -.28));
}
/** Cells in a stack, pressed between two end plates with long bolts: electricity splits the water. */
function oxigeno(o: Obra): void {
  for (let k = 0; k < 11; k++) o.pon(new CylinderGeometry(.19, .19, .028, 32), k % 2 ? HECHOS.laton : HECHOS.aluminio, en(.10 - .165 + k * .033, 1.08, -.24, 0, 0, Math.PI / 2));
  for (const x of [-.10, .30]) { o.pon(new CylinderGeometry(.215, .215, .04, 36), VERDE, en(x, 1.08, -.24, 0, 0, Math.PI / 2)); }
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; o.pon(new CylinderGeometry(.009, .009, .47, 8), HECHOS.acero, en(.10, 1.08 + .20 * Math.sin(a), -.24 + .20 * Math.cos(a), 0, 0, Math.PI / 2)); }
  // Water trap for the gas, and the window where the bubbles are seen.
  const { u, y0, y1, f } = VISOR_O2;
  o.pon(caja(.11, y1 - y0 + .09, .025, .012), VERDE, en(u, (y0 + y1) / 2, f - .045));
  o.pon(caja(.07, y1 - y0, .008, .003), FONDO, en(u, (y0 + y1) / 2, f - .029));
  for (const y of [y0 - .02, y1 + .02]) o.pon(new CylinderGeometry(.042, .042, .04, 20), HECHOS.laton, en(u, y, f - .012));
  for (const x of [-.033, .033]) o.pon(new CylinderGeometry(.004, .004, y1 - y0, 6), HECHOS.acero, en(u + x, (y0 + y1) / 2, f));
  tubito(o, HECHOS.acero, .014, [[u, y0 - .04, -.015], [u, .58, -.02], [.08, .58, -.2], [.08, .88, -.24]]);
  tubito(o, HECHOS.acero, .014, [[u, y1 + .04, -.015], [u, 1.45, -.04], [.02, 1.45, -.2], [.02, 1.28, -.24]]);
  o.pon(tanque(.09, 1.36, 1.68, 20), HECHOS.aluminio, en(.21, 0, -.2)); aro(o, HECHOS.acero, .093, .21, 1.50, -.2);
  frente(o, .26, .50, VERDE); asa(o, -.15, .38, -.016); asa(o, .15, .38, -.016);
  for (const x of [-.16, .16]) o.pon(caja(.04, .34, .06, .01), HECHOS.acero, en(x, .71, -.24));
}
/** Two beds of sieve that take turns: one takes CO2 while the other lets it go. */
function co2(o: Obra): void {
  for (const x of [-.17, .15]) {
    o.pon(tanque(.13, .86, 1.66, 24), HECHOS.aluminio, en(x, 0, -.22));
    for (const y of [1.0, 1.52]) aro(o, HECHOS.acero, .133, x, y, -.22);
    for (let k = 0; k < 3; k++) aro(o, GRIS, .131, x, 1.16 + k * .10, -.22, .006);
    o.pon(new CylinderGeometry(.03, .03, .05, 12), HECHOS.laton, en(x, 1.68, -.22));
  }
  tubito(o, HECHOS.acero, .018, [[-.17, 1.70, -.22], [-.17, 1.73, -.1], [.15, 1.73, -.1], [.15, 1.70, -.22]]); o.pon(caja(.08, .07, .06, .014), HECHOS.roja, en(-.01, 1.73, -.08));
  // Intake grille of the cabin air, with the filter cartridge beside it.
  frente(o, .30, .80, GRIS);
  o.pon(new TorusGeometry(.15, .016, 5, 25), HECHOS.aluminio, en(-.14, .55, -.012)); for (let k = -4; k <= 4; k++) o.pon(caja(2 * Math.sqrt(.15 ** 2 - (k * .032) ** 2), .009, .008, 0), HECHOS.oscuro, en(-.14, .55 + k * .032, -.013));
  o.pon(caja(.17, .27, .03, .012), HECHOS.aluminio, en(FILTRO_AIRE.u, FILTRO_AIRE.y, -.012)); o.pon(caja(.13, .21, .006, 0), FONDO, en(FILTRO_AIRE.u, FILTRO_AIRE.y, .004));
  asa(o, FILTRO_AIRE.u, FILTRO_AIRE.y + .16, -.014, .08, HECHOS.roja);
  o.pon(new CylinderGeometry(.09, .09, .16, 24), HECHOS.oscuro, en(.05, .15, -.24, 0, 0, Math.PI / 2));
  tubito(o, HECHOS.tela, .04, [[-.03, .15, -.24], [-.2, .18, -.24], [-.24, .45, -.3], [-.17, .9, -.22]]);
}
/** Charcoal bed, a small oven that burns what is left, and the fan that pushes the air through. */
function trazas(o: Obra): void {
  o.pon(new CylinderGeometry(.20, .20, .50, 32), HECHOS.oscuro, en(0, 1.30, -.25, 0, 0, Math.PI / 2)); for (const x of [-.24, .24]) { o.pon(new CylinderGeometry(.215, .215, .035, 32), HECHOS.aluminio, en(x, 1.30, -.25, 0, 0, Math.PI / 2)); }
  for (const x of [-.12, .12]) { o.pon(new TorusGeometry(.204, .012, 5, 22), HECHOS.acero, en(x, 1.30, -.25, 0, Math.PI / 2)); o.pon(caja(.035, .05, .04, .008), HECHOS.acero, en(x, 1.30, -.045)); perno(o, x, 1.30, -.022); }
  asa(o, 0, 1.30, -.05, .12);
  o.pon(new CylinderGeometry(.07, .07, .30, 18), ORO, en(-.14, .90, -.2, 0, 0, Math.PI / 2)); tubito(o, HECHOS.acero, .02, [[.0, .90, -.2], [.18, .90, -.2], [.18, 1.08, -.22]]);
  tubito(o, HECHOS.tela, .045, [[0, .66, -.14], [-.20, .76, -.2], [-.22, .90, -.2], [-.16, .90, -.2]]);
  // The fan, with its guard.
  frente(o, .24, .74, TAPA);
  o.pon(new TorusGeometry(.19, .025, 5, 28), HECHOS.oscuro, en(0, .49, -.008)); o.pon(new CylinderGeometry(.19, .19, .01, 32), FONDO, en(0, .49, -.018, Math.PI / 2));
  for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7; o.pon(caja(.15, .055, .008, .003), GRIS, en(.085 * Math.cos(a), .49 + .085 * Math.sin(a), -.008, .5, 0, a)); }
  for (const r of [.06, .11, .16]) o.pon(new TorusGeometry(r, .004, 5, 22), HECHOS.acero, en(0, .49, .016)); for (let k = 0; k < 4; k++) o.pon(caja(.37, .008, .006, 0), HECHOS.acero, en(0, .49, .018, 0, 0, k * Math.PI / 4));
  o.pon(new CylinderGeometry(.04, .04, .03, 16), HECHOS.acero, en(0, .49, .022, Math.PI / 2));
}
/** The power board: breakers in rows, each with its sign, and the cables tied below. */
function energia(o: Obra): void {
  frente(o, .72, 1.70, GRIS);
  const quien: Equipo[] = ["orina", "salmuera", "agua", "oxigeno", "co2", "trazas"];
  quien.forEach((e, i) => { const x = -.17 + (i % 2) * .30, y = 1.45 - Math.floor(i / 2) * .24; icono(o, e, x - .07, y, -.014); o.pon(caja(.06, .10, .025, .008), HECHOS.oscuro, en(x + .03, y, -.012)); o.pon(caja(.028, .045, .035, .008), HECHOS.roja, en(x + .03, y + .018, .008, -.35)); });
  for (let k = 0; k < 6; k++) tubito(o, HECHOS.goma, .008, [[-.2 + k * .08, .72, -.05], [-.2 + k * .08, .6 - k * .012, -.06], [-.3, .5 - k * .012, -.08], [-.24, .50 - k * .012, -.15], [-.08 + k * .02, .47, -.2], [-.08 + k * .02, .43, -.2]]);
  for (const y of [.2, .42]) o.pon(caja(.05, .022, .03, .006), HECHOS.agarre, en(-.3, y, -.09));
  o.pon(caja(.44, .36, .30, .05), HECHOS.blanca, en(.06, .27, -.2)); for (let k = 0; k < 6; k++) o.pon(caja(.30, .012, .012, .003), HECHOS.oscuro, en(.06, .17 + k * .04, -.046));
}
/** Spares, strapped down: filter cartridges, a brine bag folded, tools and two drawers. */
function repuestos(o: Obra): void {
  for (const y of [.56, .98, 1.38]) { o.pon(caja(RACK.ancho - .06, .022, .36, .008), HECHOS.aluminio, en(0, y, -.2)); tubito(o, HECHOS.aluminio, .009, [[-.372, y + .09, -.02], [.372, y + .09, -.02]]); }
  for (const x of [-.23, -.07, .09]) { o.pon(tanque(.068, .99, 1.31, 16), BLANCO, en(x, 0, -.18)); o.pon(new TorusGeometry(.07, .008, 4, 12), HECHOS.azul, en(x, 1.20, -.18, Math.PI / 2)); o.pon(new CylinderGeometry(.02, .02, .03, 10), HECHOS.laton, en(x, 1.33, -.18)); }
  o.pon(caja(.015, .31, .006, .002), tela("#c8a04a"), en(-.07, 1.15, -.105)); o.pon(caja(.40, .022, .006, .002), tela("#c8a04a"), en(-.07, 1.14, -.108));
  o.pon(caja(.20, .10, .22, .045), tela("#b9b3a2"), en(.22, 1.04, -.2, 0, .2));
  o.pon(caja(.34, .17, .24, .04), HECHOS.roja, en(-.13, .66, -.18)); asa(o, -.13, .70, -.06, .14, HECHOS.acero); for (const x of [-.24, -.02]) o.pon(caja(.04, .05, .02, .006), HECHOS.acero, en(x, .72, -.058));
  o.pon(new CylinderGeometry(.075, .075, .24, 20), tela("#d8d2bd"), en(.2, .66, -.18)); o.pon(new CylinderGeometry(.03, .03, .245, 12), FONDO, en(.2, .66, -.18));
  for (const y of [.19, .42]) { frente(o, y - .10, y + .10, TAPA); asa(o, 0, y, -.016, .18); icono(o, y > .3 ? "agua" : "co2", -.25, y, -.012); }
  o.pon(caja(.24, .20, .16, .06), tela("#6f8495"), en(-.1, 1.50, -.2)); o.pon(new SphereGeometry(.09, 18, 12), HECHOS.blanca, en(.18, 1.49, -.2));
}
const HACE: Record<Equipo, (o: Obra) => void> = { orina, salmuera, usada, agua, limpia, oxigeno, co2, trazas, energia, repuestos };
/** The box on the crown where the power comes in. */
function toma(o: Obra, e: Equipo): void {
  const y0 = RACK.alto - .012, alto = TOMA.y - y0;
  if (e === "energia") { const { u0, u1, f } = TOMA_TABLERO; o.pon(caja(u1 - u0, alto, .10, .008), HECHOS.oscuro, en((u0 + u1) / 2, y0 + alto / 2, f)); }
  else if (e in TOMA.u) o.pon(caja(.075, alto, .075, .008), HECHOS.oscuro, en(TOMA.u[e as keyof typeof TOMA.u], y0 + alto / 2, TOMA.f));
}
/** One machine in its place in the room, with its frame or without. */
export function maquina(e: Equipo, conArmazon = true): Obra {
  const uno = new Obra(), { lado, z } = EQUIPOS[e]; if (conArmazon) armazon(uno, e); HACE[e](uno); toma(uno, e);
  return new Obra().suma(uno, en(lado * RACK.frente, 0, z, 0, -lado * Math.PI / 2));
}
export function maquinas(o: Obra): void { for (const e of Object.keys(HACE) as Equipo[]) o.suma(maquina(e)); }
