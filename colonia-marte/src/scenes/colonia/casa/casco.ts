/** The shell seen from inside: quilted liner held by webbing straps, the deck, the capsule's back wall with its hatch, air duct, cables and lamps. Nothing here moves. */
import { BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, Path, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { cabeza, cara, disco, losa, piso } from "../entrada/forma";
import { en, HECHOS, Obra, tubo, type Hecho } from "../entrada/obra";
import { anchoEn, LECTURA, LLAVE, OJO, R, radio, REJILLA, VENTANA_EN, YE, Z0, Z1, ZF } from "./medidas";
import { caja } from "./formas";
import { BLANDOS } from "./pintura";

type P3 = [number, number, number];
const grados = Math.PI / 180;
/** A point of the shell: angle from the crown (positive to +x), place along the house, `dentro` metres in. */
export const enCasco = (th: number, z: number, dentro = 0): Vector3 => { const r = radio(z) - dentro; return new Vector3(r * Math.sin(th * grados), Math.max(-.02, YE + r * Math.cos(th * grados)), z); };
const p3 = (v: Vector3): P3 => [v.x, v.y, v.z];
/** Longitudinal straps, degrees from the crown, and hoops along the house. */
export const CORREAS = [-101, -80, -47, -26, 0, 26, 47, 80, 101] as const;
export const AROS = [Z0, 1.62, .88, .18, -.50, -1.20, -1.90, -2.50, -3.05] as const;
const FIN = Math.acos(-(YE + .03) / R) / grados;
/** Places along the house: even on the straight part, closer where the dome turns. */
const LARGOS = (() => {
  const z: number[] = [], tope = Math.acos((.30 / R) ** (1 / .8));
  const cortes = [...AROS.filter((a) => a >= Z1), Z1].filter((a, i, t) => t.indexOf(a) === i);
  for (let i = 0; i + 1 < cortes.length; i++) for (let k = 0; k < 9; k++) z.push(cortes[i]! + (cortes[i + 1]! - cortes[i]!) * k / 9);
  for (let k = 0; k <= 18; k++) z.push(Z1 - (Z1 - ZF) * Math.sin(tope * k / 18) ** .92);
  return z;
})();
export const FONDO_Z = LARGOS[LARGOS.length - 1]!;
const ojoEn = (lado: number) => new Vector3(lado * VENTANA_EN.x, VENTANA_EN.y, VENTANA_EN.z);
/** Between two straps the pressure pushes the cloth out: a soft cushion in each bay. */
function bulto(th: number, z: number): number {
  let i = 0; while (i < CORREAS.length - 2 && th > CORREAS[i + 1]!) i++; let j = 0; while (j < AROS.length - 2 && z < AROS[j + 1]!) j++;
  const u = Math.min(1, Math.max(0, (th - CORREAS[i]!) / (CORREAS[i + 1]! - CORREAS[i]!))), v = Math.min(1, Math.max(0, (AROS[j]! - z) / (AROS[j]! - AROS[j + 1]!)));
  return .05 * Math.pow(Math.abs(Math.sin(Math.PI * u) * Math.sin(Math.PI * v)), .4);
}
/** In the dome the body narrows: the same cloth has to go further round to reach the deck. */
const hasta = (z: number): number => Math.acos(Math.max(-1, -(YE + .02) / radio(z))) / grados;
const abrir = (th: number, z: number): number => th * hasta(z) / FIN;
function forro(o: Obra): void {
  const ang: number[] = [];
  const cortes = [-FIN, ...CORREAS, FIN]; for (let i = 0; i + 1 < cortes.length; i++) { const n = Math.max(2, Math.round((cortes[i + 1]! - cortes[i]!) / 4)); for (let k = 0; k < n; k++) ang.push(cortes[i]! + (cortes[i + 1]! - cortes[i]!) * k / n); } ang.push(FIN);
  const nz = LARGOS.length, na = ang.length, pos = new Float32Array(nz * na * 3), fuera = new Uint8Array(nz * na);
  LARGOS.forEach((z, j) => ang.forEach((th, i) => { th = abrir(th, z); const q = enCasco(th, z), cerca = Math.min(q.distanceTo(ojoEn(1)), q.distanceTo(ojoEn(-1))), p = enCasco(th, z, -bulto(th, z) * Math.min(1, Math.max(0, (cerca - .30) / .14)));
    // What falls inside the window is drawn back to a circle under its frame: a clean hole.
    const c = ojoEn(1), dista = p.distanceTo(c), dentro = dista < OJO + .045; if (dentro) p.sub(c).multiplyScalar((OJO + .045) / Math.max(dista, 1e-3)).add(c);
    fuera[j * na + i] = dentro ? 0 : 1; pos.set([p.x, p.y, p.z], (j * na + i) * 3); }));
  const ind: number[] = [], c = new Vector3(), en3 = (k: number) => new Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const tri = (a: number, b: number, d: number) => { c.copy(en3(a)).add(en3(b)).add(en3(d)).divideScalar(3); if (fuera[a] || fuera[b] || fuera[d]) ind.push(a, b, d); };
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < na; i++) { const a = j * na + i; tri(a, a + na, a + 1); tri(a + 1, a + na, a + na + 1); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  // The faces must look to the middle of the house.
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), k = Math.floor(na / 2); if (n.getX(k) * p.getX(k) + n.getY(k) * (p.getY(k) - YE) > 0) { for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2]!, ind[i + 1]!]; g.setIndex(ind); g.computeVertexNormals(); }
  o.pon(g, BLANDOS.forro);
}
/** A flat strap along these points of the shell, `ancho` wide, lifted off the cloth. */
function cinta(o: Obra, puntos: Vector3[], ancho: number, h: Hecho, dentro = .012): void {
  const pos: number[] = [], nor: number[] = [], ind: number[] = [];
  puntos.forEach((c, i) => {
    const d = puntos[Math.min(i + 1, puntos.length - 1)]!.clone().sub(puntos[Math.max(0, i - 1)]!).normalize(), n = new Vector3(-c.x, YE - c.y, c.z < Z1 ? (Z1 - c.z) : 0).normalize(), lado = new Vector3().crossVectors(d, n).normalize().multiplyScalar(ancho / 2);
    for (const s of [-1, 1]) { const q = c.clone().addScaledVector(n, dentro).addScaledVector(lado, s); pos.push(q.x, Math.max(.001, q.y), q.z); nor.push(n.x, n.y, n.z); }
    if (i) { const a = i * 2 - 2; ind.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  });
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(ind);
  // Turned if needed so that it faces the room.
  const a = new Vector3().fromArray(pos, 0), b = new Vector3().fromArray(pos, 3), c = new Vector3().fromArray(pos, 6), cara0 = b.sub(a).cross(c.sub(a));
  if (cara0.dot(new Vector3().fromArray(nor, 0)) < 0) { for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2]!, ind[i + 1]!]; g.setIndex(ind); }
  o.pon(g, h);
}
/** A buckle where two straps cross: a metal frame with its tongue. */
function hebilla(o: Obra, th: number, z: number): void {
  const p = enCasco(th, z, .022), giro = en(p.x, p.y, p.z, 0, 0, -th * grados);
  for (const s of [-1, 1]) { o.pon(caja(.078, .007, .010, .0), HECHOS.aluminio, giro.clone().multiply(en(0, 0, s * .030))); o.pon(caja(.008, .007, .070, .0), HECHOS.aluminio, giro.clone().multiply(en(s * .035, 0, 0))); }
  o.pon(caja(.040, .006, .050, 0), BLANDOS.correa, giro); o.pon(cabeza(cara(0, 1), 0, 0, 0, .006, .004), HECHOS.acero, giro.clone().multiply(en(0, -.006, 0, Math.PI / 2)));
}
function correas(o: Obra): void {
  const vano = (q: Vector3) => Math.min(q.distanceTo(ojoEn(1)), q.distanceTo(ojoEn(-1))) > .33;
  for (const th of CORREAS) cinta(o, LARGOS.map((z) => enCasco(abrir(th, z), z)).filter(vano), th === 0 ? .075 : .052, BLANDOS.correa);
  for (const z of AROS.slice(1)) cinta(o, Array.from({ length: 49 }, (_, i) => enCasco(abrir(-FIN + 2 * FIN * i / 48, z), z)), .052, BLANDOS.correa, .010);
  for (const th of [-80, -47, -26, 26, 47, 80]) for (const z of AROS.slice(1, 8)) if ((Math.abs(th) + Math.round(z * 10)) % 3 !== 0) hebilla(o, th, z);
  // The closed pole of the dome: a metal end plate.
  o.pon(disco(cara(FONDO_Z, 1, 0, YE), [[.36, -.02], [.34, .02], [.24, .03], [.22, .012], [0, .012]], 28), HECHOS.aluminio);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; o.pon(cabeza(cara(FONDO_Z, 1, 0, YE), .29 * Math.cos(a), .29 * Math.sin(a), .025), HECHOS.acero); }
}

const PANEL: Hecho = { color: "#b9b3a6", gasto: .9, brillo: .25 }, POZO: Hecho = { color: "#77716a" }, ROCE: Hecho = { color: "#8a8076" };
function suelo(o: Obra): void {
  const borde = (z: number) => z > Z1 ? anchoEn(0, z) + .02 : Math.sqrt(Math.max(.05, radio(z) ** 2 - YE * YE)) + .02;
  // Dark under the joints.
  const s = new Shape(), Z = Array.from({ length: 30 }, (_, i) => Z0 - (Z0 - FONDO_Z) * i / 29);
  Z.forEach((z, i) => s[i ? "lineTo" : "moveTo"](borde(z), -z)); for (let i = Z.length - 1; i >= 0; i--) s.lineTo(-borde(Z[i]!), -Z[i]!);
  o.pon(new ShapeGeometry(s), POZO, en(0, -.012, 0, -Math.PI / 2));
  const S = piso(0);
  const xs = [-1.75, -1.08, -.42, .42, 1.08, 1.75], zs = [Z0, 1.62, .88, .18, -.50, -1.20, -1.90, -2.50, -3.05];
  for (let j = 0; j + 1 < zs.length; j++) {
    const z1 = zs[j]! - .004, z0 = zs[j + 1]! + .004, lim = Math.min(borde(z0), borde(z1)) - .02;
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = Math.max(-lim, xs[i]!) + .004, x1 = Math.min(lim, xs[i + 1]!) - .004; if (x1 - x0 < .08) continue;
      const centro = i === 2;
      o.pon(losa(S, x0, x1, -z1, -z0, 0, .012, .004), centro ? BLANDOS.estera : PANEL);
      if (!centro) { for (const [x, z] of [[x0 + .03, z0 + .03], [x1 - .03, z0 + .03], [x0 + .03, z1 - .03], [x1 - .03, z1 - .03]] as const) o.pon(cabeza(S, x, -z, -.001, .008, .003), HECHOS.acero); }
      // A ring to lift the panel: under the floor go the stores.
      if ((i === 1 || i === 3) && j % 2 === 0) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; o.pon(disco(piso(0, x, z), [[.040, .0012], [0, .0012]], 14), HECHOS.oscuro); o.pon(new TorusGeometry(.026, .005, 5, 14), HECHOS.acero, en(x, .005, z, Math.PI / 2)); }
    }
    // Stitched runner on the walkway: two bands of webbing.
    for (const x of [-.36, .36]) o.pon(losa(S, x - .02, x + .02, -z1, -z0, .0025, .002, .001), BLANDOS.correa);
    for (let k = 0; k < 3; k++) { const x = -.3 + .6 * ((j * .37 + k * .41) % 1), z = z0 + (z1 - z0) * ((j * .63 + k * .29) % 1); o.pon(losa(S, x, x + .06, -z - .008, -z, .0012, .001, 0), ROCE); }
  }
}

/** Back wall of the capsule: the cloth is clamped to its ring. The hatch to the airlock of the capsule is shut. */
export const PUERTA = { y: .68, r: .62 } as const;
function mamparo(o: Obra): void {
  const s = new Shape(), a = Math.asin(-(YE) / (R + .02));
  s.absarc(0, YE, R + .02, a, Math.PI - a, false); s.closePath();
  s.holes.push(new Path().absarc(0, PUERTA.y, PUERTA.r, 0, Math.PI * 2, true));
  o.pon(new ShapeGeometry(s, 48), { color: "#b9bcc0", metal: .5, gasto: .5, brillo: .4 }, en(0, 0, Z0, 0, Math.PI));
  const S = cara(Z0, -1);
  // Clamp ring of the cloth, with its bolts.
  o.pon(new TorusGeometry(R - .06, .045, 8, 90, Math.PI - 2 * a), HECHOS.acero, en(0, YE, Z0 - .03, 0, 0, a));
  for (let i = 0; i < 34; i++) { const t = a + (Math.PI - 2 * a) * (i + .5) / 34; o.pon(cabeza(S, -(R - .06) * Math.cos(t), YE + (R - .06) * Math.sin(t), .045, .018, .012), HECHOS.aluminio); }
  // The hatch: seat, leaf, wheel and hinges.
  const H = cara(Z0, -1, 0, PUERTA.y);
  o.pon(disco(H, [[PUERTA.r + .09, 0], [PUERTA.r + .07, .05], [PUERTA.r, .055], [PUERTA.r - .02, .01], [PUERTA.r - .09, .018], [.40, .03], [.38, .045], [.16, .05], [0, .05]], 48), HECHOS.blanca);
  o.pon(new CircleGeometry(PUERTA.r, 48), HECHOS.blanca, en(0, PUERTA.y, Z0 - .005, 0, Math.PI));
  for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8 + .2; o.pon(cabeza(H, (PUERTA.r + .035) * Math.cos(t), (PUERTA.r + .035) * Math.sin(t), .056), HECHOS.acero); }
  o.pon(new TorusGeometry(.17, .018, 8, 32), HECHOS.roja, en(0, PUERTA.y, Z0 - .13));
  for (let k = 0; k < 3; k++) o.pon(new CylinderGeometry(.012, .012, .33, 8), HECHOS.roja, en(0, PUERTA.y, Z0 - .13, 0, 0, k * Math.PI / 3));
  o.pon(new CylinderGeometry(.045, .05, .09, 16), HECHOS.acero, en(0, PUERTA.y, Z0 - .085, Math.PI / 2));
  for (const y of [-.28, .28]) o.pon(losa(H, .50, .72, y - .05, y + .05, .075, .03, .01), HECHOS.aluminio);
  o.pon(losa(piso(0, 0, 0), -.66, .66, -Z0, -Z0 + .09, .045, .05, .008), HECHOS.acero);
}
/** Breaker box, fan box and return grille on the back wall: where cables and the duct begin. */
export const TABLERO: P3 = [.98, 1.52, Z0 - .07], VENTILADOR: P3 = [-.96, 1.50, Z0 - .10];
function cajas(o: Obra): void {
  const [tx, ty, tz] = TABLERO, T = cara(tz - .05, -1, tx, ty);
  o.pon(caja(.30, .36, .11, .015), HECHOS.aluminio, en(tx, ty, tz));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) o.pon(caja(.035, .055, .02, .006), j ? HECHOS.roja : HECHOS.goma, en(tx - .09 + i * .06, ty - .07 + j * .13, tz - .065, j * .3));
  for (const u of [-.125, .125]) for (const v of [-.155, .155]) o.pon(cabeza(T, u, v, .006), HECHOS.acero);
  const [vx, vy, vz] = VENTILADOR;
  o.pon(caja(.38, .38, .18, .05), HECHOS.blanca, en(vx, vy, vz));
  o.pon(disco(cara(vz - .09, -1, vx, vy), [[.15, 0], [.14, .03], [.125, .02], [.12, -.02], [0, -.02]], 30), HECHOS.aluminio);
  for (let k = 0; k < 5; k++) o.pon(caja(.035, .11, .006, .002), HECHOS.oscuro, en(vx + .055 * Math.sin(k * 1.257), vy + .055 * Math.cos(k * 1.257), vz - .085, 0, .35, -k * 1.257));
  for (let i = -2; i <= 2; i++) o.pon(new CylinderGeometry(.004, .004, .29, 6), HECHOS.acero, en(vx, vy + i * .055, vz - .125, 0, 0, Math.PI / 2));
  // Return of the air, low at the other side of the hatch.
  o.pon(caja(.36, .26, .05, .01), HECHOS.aluminio, en(-.99, .30, Z0 - .04));
  for (let i = 0; i < 6; i++) o.pon(caja(.30, .018, .02, .004), HECHOS.oscuro, en(-.99, .21 + i * .036, Z0 - .07, .5));
}

/** Round duct from the fan, along the ceiling on the -x side, down the dome to the grille. */
export const DUCTO_TH = -37;
function ducto(o: Obra): void {
  const [vx, vy, vz] = VENTILADOR, via: P3[] = [[vx, vy + .18, vz], [vx, vy + .30, vz - .06]];
  for (const z of [1.85, 1.2, .55, -.1, -.8, -1.5, -2.0, -2.5]) via.push(p3(enCasco(DUCTO_TH, z, .13)));
  via.push([-.30, 1.55, -2.92], [0, REJILLA.y + .36, REJILLA.z - .05], [0, REJILLA.y + .15, REJILLA.z - .02]);
  o.pon(tubo(via, .062, 12, .3), HECHOS.aluminio);
  // Clamped to the hoops.
  for (const z of [1.62, .88, .18, -.50, -1.20, -1.90]) { const a = enCasco(DUCTO_TH, z, .13); o.pon(new TorusGeometry(.066, .009, 5, 18), HECHOS.acero, en(a.x, a.y, a.z)); o.pon(caja(.03, .085, .025, .004), HECHOS.oscuro, en(...p3(enCasco(DUCTO_TH, z, .04)), 0, 0, -DUCTO_TH * grados)); }
}
export const LAMPARAS = [{ z: .98 }, { z: -1.20 }] as const;
export const altoLampara = YE + R - .09;
function lamparas(o: Obra): void {
  for (const { z } of LAMPARAS) {
    o.pon(caja(.22, .035, .66, .012), HECHOS.aluminio, en(0, altoLampara + .035, z));
    for (const s of [-1, 1]) o.pon(caja(.22, .07, .035, .012), HECHOS.blanca, en(0, altoLampara + .008, z + s * .31));
    for (const x of [-.06, 0, .06]) o.pon(new CylinderGeometry(.0035, .0035, .60, 5), HECHOS.acero, en(x, altoLampara - .045, z, Math.PI / 2));
  }
}
const CABLE: Hecho = { color: "#3b3f4a", brillo: .25 }, CABLE_AZUL: Hecho = { color: "#3d6a94", brillo: .25 }, CABLE_OCRE: Hecho = { color: "#c08a35", brillo: .25 };
/** A cable through these points, with a clip at each inner one and a tag of tape near its start. */
function cable(o: Obra, via: P3[], h: Hecho): void {
  o.pon(tubo(via, .0095, 6, .25), h);
  for (let i = 2; i < via.length - 1; i++) o.pon(new TorusGeometry(.014, .005, 4, 8), HECHOS.aluminio, en(...via[i]!, Math.PI / 2 * (i % 2)));
  const a = via[0]!, b = via[1]!; o.pon(new SphereGeometry(.018, 6, 4), HECHOS.agarre, en((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
}
function cables(o: Obra): void {
  const [tx, ty, tz] = TABLERO, arriba = (th: number, z: number) => p3(enCasco(th, z, .045));
  // To the two ceiling lamps.
  cable(o, [[tx - .05, ty + .18, tz], arriba(27, 2.22), arriba(8, 1.9), arriba(5, 1.55), [0, altoLampara + .04, 1.31]], CABLE);
  cable(o, [[tx - .10, ty + .18, tz], arriba(25, 2.2), arriba(5.5, 1.85), arriba(10, 1.0), arriba(10, .0), arriba(8, -.7), [0, altoLampara + .04, -.87]], CABLE_OCRE);
  // To the fan, over the hatch.
  cable(o, [[tx - .15, ty + .05, tz], [.45, 1.52, Z0 - .03], [.2, 1.46, Z0 - .03], [-.45, 1.50, Z0 - .03], [VENTILADOR[0] + .19, VENTILADOR[1], VENTILADOR[2]]], CABLE);
  // Down the back wall and under the deck to the post of the light knob.
  cable(o, [[tx + .10, ty - .18, tz], [1.16, 1.0, Z0 - .03], [1.20, .35, Z0 - .03], [1.20, -.04, Z0 - .05]], CABLE_AZUL);
  cable(o, [[LLAVE.x + .02, -.03, LLAVE.z - .16], [LLAVE.x + .03, .03, LLAVE.z - .10], [LLAVE.x + .02, .12, LLAVE.z - .055]], CABLE_AZUL);
  // To her reading lamp, along the end of her bunk.
  cable(o, [[tx + .14, ty, tz], [1.30, 1.40, Z0 - .05], [1.36, 1.05, 2.10], [1.30, .80, 2.07], [LECTURA.x + .10, LECTURA.y + .10, 2.0]], CABLE_OCRE);
}
export function casco(o: Obra): void { forro(o); correas(o); suelo(o); mamparo(o); cajas(o); ducto(o); lamparas(o); cables(o); }
