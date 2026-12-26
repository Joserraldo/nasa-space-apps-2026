/** The shell of the entrance: ribbed wall, parting wall with its opening, floor with the grate, ceiling with its lamps. Nothing here moves. Pipes, handrails and blind mouths are in `tuberia.ts`. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, Path, Shape, ShapeGeometry, Vector3, type Material } from "three";
import { cabeza, cara, disco, losa, Malla, muro, nervio, piso, type Sobre } from "./forma";
import { ALTO, MAMPARO, PASO, R, REJILLA } from "./medidas";
import { caja, en, HECHOS, Obra, type Hecho } from "./obra";
import { instalaciones } from "./tuberia";
export { cajas } from "./tuberia";
type Guardar = <T extends { dispose(): void }>(x: T) => T;

/** Tray under the grate, where the dust ends up. Half sizes; `y` is its bottom. */
export const BANDEJA = { x: REJILLA.x, z: REJILLA.z, medioX: REJILLA.medioX - .04, medioZ: REJILLA.medioZ - .04, y: -.10 } as const;
/** Half width of the flat neck round the outer hatch, and the angle where the curved wall meets it. */
export const CUELLO = { z: 1.98, medio: .93, a: Math.asin(.93 / R) } as const;
const HUECO = PASO.radio + .10;
/** The bare hull stands this far behind the panels: room for ribs and pipes. */
const FONDO = -.05;
const PANEL_BAJO: Hecho = { color: "#aa9f92", gasto: 1, brillo: .2 }, CASCO: Hecho = { color: "#7d7b80", metal: .75, gasto: .5, brillo: .35 }, ROCE: Hecho = { color: "#877b70", gasto: .2 }, POZO: Hecho = { color: "#2b2628", metal: .2, gasto: .1 }, PIEDRA: Hecho = { color: "#5c3f3a" }, POLVO: Hecho = { color: "#8a5a47" }, TECHO: Hecho = { color: "#e6e4de", gasto: .3, brillo: .15 };
const grados = Math.PI / 180;
/** Upright frames, in degrees round the wall. Those at 100.5 and 259.5 are inside the parting wall. */
const CUADERNAS = [CUELLO.a / grados, 50, 75, 100.5, 125, 150, 180, 210, 235, 259.5, 285, 310, 360 - CUELLO.a / grados];
/** Stretches left without their middle panels: ribbed hull and pipes show. The first one is in the airlock. */
export const ABIERTOS = [[CUELLO.a / grados, 50], [125, 150], [310, 360 - CUELLO.a / grados]] as const;
const FILAS = [[.075, .535], [.575, 1.29], [1.31, 2.02], [2.06, 2.54]] as const;
/** Height of the ceiling over (x, z): a shallow dome. */
export const techoY = (x: number, z: number): number => ALTO + .12 * Math.max(0, 1 - (x * x + z * z) / (R * R));

function pared(o: Obra): void {
  const S = muro(), U = (deg: number) => -deg * grados * R;
  // Hull: all round but the neck.
  o.pon(losa(S, U(360) + CUELLO.a * R - .06, -CUELLO.a * R + .06, 0, ALTO + .02, FONDO, 0, 0, 96, 1), CASCO);
  // Frames and hoops.
  for (const d of CUADERNAS) {
    o.pon(losa(S, U(d) - .028, U(d) + .028, 0, ALTO, .022, .07, .006), HECHOS.aluminio);
    for (let y = .18; y < 2.5; y += .57) o.pon(cabeza(S, U(d), y, .022), HECHOS.acero);
  }
  for (const [y0, y1, w, h] of [[0, .075, .019, HECHOS.oscuro], [.532, .578, .016, HECHOS.aluminio], [2.018, 2.062, .016, HECHOS.aluminio], [2.54, ALTO + .02, .019, HECHOS.aluminio]] as const)
    o.pon(losa(S, U(360) + CUELLO.a * R, -CUELLO.a * R, y0, y1, w, .04, .006, 50, 1), h);
  // Panels between them; the lowest row is the kicked one.
  for (let i = 0; i + 1 < CUADERNAS.length; i++) {
    const d0 = CUADERNAS[i]!, d1 = CUADERNAS[i + 1]!, ua = U(d1) + .032, ub = U(d0) - .032, abierto = ABIERTOS.some(([a, b]) => Math.abs(a - d0) < 1 && Math.abs(b - d1) < 1);
    FILAS.forEach(([v0, v1], f) => {
      if (abierto && (f === 1 || f === 2)) return;
      o.pon(losa(S, ua, ub, v0, v1, .008, .016, .007, Math.max(3, Math.round((ub - ua) / .21)), 1), f === 0 ? PANEL_BAJO : HECHOS.blanca);
      for (const u of [ua + .035, ub - .035]) for (const v of [v0 + .035, v1 - .035]) o.pon(cabeza(S, u, v, .008, .009, .006, 5), HECHOS.acero);
      // Scuffs of boots on the low row: short dark strokes, the same every time.
      if (f === 0) for (let k = 0; k < 2; k++) { const u = ua + .08 + (ub - ua - .2) * ((i * .37 + k * .29) % 1), v = .11 + .17 * ((i * .61 + k * .43) % 1); o.pon(nervio(S, [u, v], [u + .03 + .02 * (k % 2), v + .012 - .008 * k], .008, .006, .0008), ROCE); }
    });
    if (abierto) isogrid(o, ua, ub, FILAS[1][0], FILAS[2][1]);
  }
}
/** Triangle ribs milled in the hull, at 0, 60 and 120 degrees. */
function isogrid(o: Obra, u0: number, u1: number, v0: number, v1: number): void {
  const S = muro(), lado = .3, alto = lado * Math.sqrt(3) / 2, ancho = u1 - u0;
  for (let k = 0; v0 + k * alto <= v1; k++) o.pon(nervio(S, [u0, v0 + k * alto], [u1, v0 + k * alto], FONDO, .012, .018, .21), CASCO);
  for (const s of [1, -1]) {
    const m = s * Math.sqrt(3);
    for (let c = -Math.ceil((v1 - v0) / (lado * Math.sqrt(3))) - 1; c * lado <= ancho + (v1 - v0) / Math.sqrt(3) + lado; c++) {
      // Line v = v0 + m (u - u0 - c lado), cut to the rectangle.
      const x = [(0) / m + c * lado, (v1 - v0) / m + c * lado].sort((a, b) => a - b), a = Math.max(0, x[0]!), b = Math.min(ancho, x[1]!);
      if (b - a > .03) o.pon(nervio(S, [u0 + a, v0 + m * (a - c * lado)], [u0 + b, v0 + m * (b - c * lado)], FONDO, .012, .017, .21), CASCO);
    }
  }
}

/** Outline of a wall across the room with its round opening, that reaches under the floor and so is cut by it. */
function conHueco(medio: number, arriba: (x: number) => number): Shape {
  const s = new Shape(), a = Math.asin(PASO.centro / HUECO), x0 = HUECO * Math.cos(a);
  s.moveTo(-x0, 0); s.lineTo(-medio, 0); for (let i = 0; i <= 16; i++) { const x = -medio + 2 * medio * i / 16; s.lineTo(x, arriba(x)); }
  s.lineTo(medio, 0); s.lineTo(x0, 0); s.absarc(0, PASO.centro, HUECO, -a, Math.PI + a, false); s.closePath(); return s;
}
/** Screws on a circle round the opening, on a flat face. */
function corona(o: Obra, S: Sobre, r: number, n: number, medio: number): void {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .1, x = r * Math.cos(a), y = PASO.centro + r * Math.sin(a); if (y > .1 && Math.abs(x) < medio - .012) o.pon(cabeza(S, x, y, 0, .011, .007), HECHOS.acero); }
}
function cuello(o: Obra): void {
  const g = new ShapeGeometry(conHueco(CUELLO.medio + .01, () => ALTO + .03), 24);
  o.pon(g, HECHOS.aluminio, en(0, 0, CUELLO.z, 0, Math.PI));
  const S = cara(CUELLO.z, -1);
  corona(o, S, .895, 18, CUELLO.medio);
  // A doubler plate over the opening.
  o.pon(losa(S, -.62, .62, 1.74, 2.3, .006, .008), HECHOS.blanca);
  for (const x of [-.57, -.19, .19, .57]) for (const y of [1.79, 2.25]) o.pon(cabeza(S, x, y, .006), HECHOS.acero);
  for (const x of [-.31, .31]) o.pon(losa(S, x - .022, x + .022, 1.78, 2.26, .02, .016), HECHOS.aluminio);
}

/** Suit port covers, centres in x on the airlock face. */
export const TAPAS = { x: [-1.23, -1.84], ancho: .58, y0: .28, y1: 1.33 } as const;
function mamparo(o: Obra): void {
  const z0 = MAMPARO.z - MAMPARO.grueso / 2, g = new ExtrudeGeometry(conHueco(2.19, (x) => techoY(x, MAMPARO.z) + .02), { depth: MAMPARO.grueso, bevelEnabled: false, curveSegments: 24 });
  o.pon(g, HECHOS.blanca, en(0, 0, z0));
  for (const s of [1, -1] as const) {
    const z = s > 0 ? MAMPARO.z + MAMPARO.grueso / 2 : z0, S = cara(z, s), X = (x: number) => x * s;
    // Flange round the opening and its screws.
    const a = Math.asin(PASO.centro / HUECO);
    for (let i = 0; i < 28; i++) { const t0 = -a + (Math.PI + 2 * a) * i / 28, t1 = -a + (Math.PI + 2 * a) * (i + 1) / 28; o.pon(nervio(S, [.858 * Math.cos(t0), PASO.centro + .858 * Math.sin(t0)], [.858 * Math.cos(t1), PASO.centro + .858 * Math.sin(t1)], 0, .036, .012), HECHOS.acero); }
    corona(o, S, .905, 20, 2);
    // Upright stiffeners, where nothing else is mounted.
    const rectos: [number, number, number][] = s > 0 ? [[-.45, 1.68, 2.66], [0, 1.68, 2.68], [.45, 1.68, 2.66], [1.56, .08, 2.5], [1.98, .08, 2.45]] : [[-.45, 1.68, 2.66], [0, 1.68, 2.68], [.45, 1.68, 2.66], [1.12, .08, 2.55], [1.66, .08, 2.45], [-1.12, .08, 2.55], [-1.9, .08, 2.4]];
    for (const [x, y0, y1] of rectos) {
      o.pon(losa(S, X(x) - .027, X(x) + .027, y0, y1, .022, .022, .007), HECHOS.aluminio);
      for (let y = y0 + .06; y < y1; y += .34) o.pon(cabeza(S, X(x), y, .022), HECHOS.acero);
    }
    for (const [x0, x1] of [[-2.15, -.95], [.95, 2.15]] as const) o.pon(losa(S, x0, x1, 0, .07, .012, .012), HECHOS.oscuro);
  }
  // Blind covers where the suit ports will go.
  const S = cara(MAMPARO.z + MAMPARO.grueso / 2, 1);
  for (const x of TAPAS.x) {
    const h = TAPAS.ancho / 2;
    o.pon(losa(S, x - h, x + h, TAPAS.y0, TAPAS.y1, .018, .018, .009), HECHOS.aluminio);
    o.pon(losa(S, x - h + .075, x + h - .075, TAPAS.y0 + .075, TAPAS.y1 - .075, .032, .016, .012), PANEL_BAJO);
    for (const u of [x - h + .035, x, x + h - .035]) for (const v of [TAPAS.y0 + .035, TAPAS.y1 - .035]) o.pon(cabeza(S, u, v, .018, .012, .008), HECHOS.acero);
    for (const v of [.56, .805, 1.05]) for (const u of [x - h + .035, x + h - .035]) o.pon(cabeza(S, u, v, .018, .012, .008), HECHOS.acero);
    // Where the backpack will latch: a lever across two keepers.
    for (const u of [x - .11, x + .11]) { o.pon(losa(S, u - .024, u + .024, 1.09, 1.17, .05, .02, .006), HECHOS.acero); o.pon(cabeza(S, u, 1.13, .05), HECHOS.laton); }
    o.pon(new CylinderGeometry(.012, .012, .3, 8), HECHOS.roja, en(x, 1.13, MAMPARO.z + MAMPARO.grueso / 2 + .07, 0, 0, Math.PI / 2));
  }
}

/** Convex polygon cut to what lies inside the circle of the floor and before the neck. */
function recorta(p: [number, number][]): [number, number][] {
  const planos: [number, number, number][] = [[0, 1, CUELLO.z + .02]];
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; planos.push([Math.sin(a), Math.cos(a), R + .03]); }
  for (const [nx, nz, d] of planos) {
    const q: [number, number][] = [];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]!, fa = a[0] * nx + a[1] * nz - d, fb = b[0] * nx + b[1] * nz - d; if (fa <= 0) q.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    p = q; if (!p.length) break;
  }
  return p;
}
function suelo(o: Obra): void {
  const rx0 = REJILLA.x - REJILLA.medioX, rx1 = REJILLA.x + REJILLA.medioX, rz0 = REJILLA.z - REJILLA.medioZ, rz1 = REJILLA.z + REJILLA.medioZ;
  const xs = [-2.3, -1.55, -.96, rx0 - .045, rx1 + .045, 1.5, 2.3], zs = [-2.3, -1.66, -1.02, -.40, rz0 - .045, rz1 + .045, CUELLO.z + .02];
  // What shows in the joints: a dark sheet under the plates, open over the pit.
  const fondo = new Shape(recorta([[-2.3, -2.3], [2.3, -2.3], [2.3, 2.3], [-2.3, 2.3]]).map(([x, z]) => new Path().moveTo(x, -z).currentPoint.clone()));
  fondo.holes.push(new Path().moveTo(rx0, -rz0).lineTo(rx1, -rz0).lineTo(rx1, -rz1).lineTo(rx0, -rz1).closePath());
  o.pon(new ShapeGeometry(fondo), POZO, en(0, -.012, 0, -Math.PI / 2));
  const arriba = new Vector3(0, 1, 0), m = new Malla(), huellas = new Malla(), dentro = (x: number, z: number) => Math.hypot(x, z) < R - .09 && z < CUELLO.z - .05;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    if (i === 3 && j === 4) continue;
    const x0 = xs[i]! + .004, x1 = xs[i + 1]! - .004, z0 = zs[j]! + .004, z1 = zs[j + 1]! - .004, p = recorta([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    if (p.length < 3) continue;
    const V = (x: number, y: number, z: number): [Vector3, Vector3] => [new Vector3(x, y, z), arriba];
    for (let k = 1; k + 1 < p.length; k++) m.tri(V(p[0]![0], -.003, p[0]![1]), V(p[k]![0], -.003, p[k]![1]), V(p[k + 1]![0], -.003, p[k + 1]![1]));
    // Chequer plate: short bars turned one way and the other, their tops on the walking level.
    const paso = .195;
    for (let a = 0, x = x0 + .065; x < x1 - .045; x += paso, a++) for (let b = 0, z = z0 + .065; z < z1 - .045; z += paso, b++) {
      if (!dentro(x, z)) continue;
      const s = (a + b) % 2 ? 1 : -1, c = Math.SQRT1_2, E = (u: number, v: number, y: number): [Vector3, Vector3] => V(x + (u - v * s) * c, y, z + (u * s + v) * c);
      const L = .048, h = .010, t = [E(-L + h, -h * .4, 0), E(L - h, -h * .4, 0), E(L - h, h * .4, 0), E(-L + h, h * .4, 0)] as const, q = [E(-L, -h, -.003), E(L, -h, -.003), E(L, h, -.003), E(-L, h, -.003)] as const;
      huellas.cuad(...t);
      for (let k = 0; k < 4; k++) { const n = q[k]![0].clone().add(q[(k + 1) % 4]![0]).multiplyScalar(.5).sub(new Vector3(x, -.003, z)).setY(0).normalize().setY(.8).normalize(); huellas.cuad([t[k]![0], n], [t[(k + 1) % 4]![0], n], [q[(k + 1) % 4]![0], n], [q[k]![0], n]); }
    }
    // Sunk screws at the corners: a dark countersink and the head inside it.
    for (const [x, z] of [[x0 + .028, z0 + .028], [x1 - .028, z1 - .028]] as const) if (dentro(x, z)) {
      o.pon(disco(piso(0, x, z), [[.016, -.0022], [0, -.0022]], 6), HECHOS.oscuro);
      o.pon(disco(piso(0, x, z), [[.009, -.0022], [0, -.001]], 6), HECHOS.acero);
    }
  }
  o.pon(m.geo(), HECHOS.aluminio).pon(huellas.geo(), HECHOS.acero);
  // The grate: frame, bearing bars and the rods that tie them.
  const S = piso(0, 0, 0);
  for (const [a, b, c, d] of [[rx0 - .045, rx1 + .045, rz0 - .045, rz0], [rx0 - .045, rx1 + .045, rz1, rz1 + .045], [rx0 - .045, rx0, rz0, rz1], [rx1, rx1 + .045, rz0, rz1]] as const)
    o.pon(losa(S, a, b, -d, -c, 0, .03, .003), HECHOS.aluminio);
  const n = 26, dx = (rx1 - rx0) / n;
  for (let i = 1; i < n; i++) o.pon(losa(S, rx0 + i * dx - .0045, rx0 + i * dx + .0045, -rz1, -rz0, 0, .026, .0015), HECHOS.acero);
  for (let i = 1; i < 6; i++) { const z = rz0 + (rz1 - rz0) * i / 6; o.pon(losa(S, rx0, rx1, -z - .004, -z + .004, -.004, .008, .001), HECHOS.acero); }
  // The pit and its tray.
  for (const [s, medio] of [[cara(rz0, 1), rx0], [cara(rz1, -1), -rx1]] as const) o.pon(losa(s, medio, medio + rx1 - rx0, -.115, -.012, 0, 0, 0), POZO);
  for (const [x, giro] of [[rx0, Math.PI / 2], [rx1, -Math.PI / 2]] as const) { const q = new ShapeGeometry(new Shape().moveTo(-REJILLA.medioZ, -.115).lineTo(REJILLA.medioZ, -.115).lineTo(REJILLA.medioZ, -.012).lineTo(-REJILLA.medioZ, -.012)); o.pon(q, POZO, en(x, 0, REJILLA.z, 0, giro)); }
  const B = BANDEJA, T = piso(B.y, B.x, B.z);
  // The pit has a bottom: the tray is narrower, and round it one would see out of the room.
  o.pon(losa(piso(-.115, B.x, B.z), -REJILLA.medioX, REJILLA.medioX, -REJILLA.medioZ, REJILLA.medioZ, 0, 0, 0), POZO);
  o.pon(losa(T, -B.medioX, B.medioX, -B.medioZ, B.medioZ, 0, .012, 0), HECHOS.aluminio);
  for (const s of [-1, 1]) { o.pon(losa(T, -B.medioX, B.medioX, s * B.medioZ - .01, s * B.medioZ + .01, .035, .035, .004), HECHOS.aluminio); o.pon(losa(T, s * B.medioX - .01, s * B.medioX + .01, -B.medioZ, B.medioZ, .036, .036, .004), HECHOS.aluminio); }
  // Dust heaped under the grate: thicker towards the hatch she comes in by.
  const polvo = new Malla(), N = 13, M = 11, punto = (i: number, j: number): [Vector3, Vector3] => {
    const u = i / N, v = j / M, borde = Math.min(1, 6 * Math.min(u, 1 - u, v, 1 - v)), alto = (q: number, r: number) => borde * (.003 + .034 * Math.max(0, Math.sin(q * 9.3 + r * 4.1) * Math.sin(r * 7.7 - q * 3.2))) * (.4 + .9 * r);
    return [new Vector3(B.x + (u - .5) * 2 * (B.medioX - .02), B.y + .001 + alto(u, v), B.z + (v - .5) * 2 * (B.medioZ - .02)), new Vector3((alto(u - .03, v) - alto(u + .03, v)) * 9, 1, (alto(u, v - .03) - alto(u, v + .03)) * 9).normalize()];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) polvo.cuad(punto(i, j), punto(i + 1, j), punto(i + 1, j + 1), punto(i, j + 1));
  o.pon(polvo.geo(), POLVO);
  // Clods and pebbles that came off her boots.
  for (let k = 0; k < 26; k++) { const u = (k * .618) % 1, v = Math.sqrt((k * .414 + .3) % 1), r = .009 + .012 * ((k * .733) % 1); o.pon(new IcosahedronGeometry(r, 0), k % 3 ? PIEDRA : POLVO, en(B.x + (u - .5) * 2 * (B.medioX - .04), B.y + .008 + r * .5, B.z + (v - .5) * 2 * (B.medioZ - .04), k, k * 2.1, 0)); }
}

/** Ceiling lamps: where the lights of the scene are. */
const LAMPARAS = [{ x: .2, z: .9 }, { x: 0, z: -1.2 }] as const;
function techo(o: Obra): void {
  const bajo = new Vector3(0, -1, 0), m = new Malla(), N = 48, M = 4;
  const P = (i: number, j: number): [Vector3, Vector3] => { const a = i / N * Math.PI * 2, r = (R + .08) * j / M, x = r * Math.sin(a), z = r * Math.cos(a), k = .24 / (R * R); return [new Vector3(x, techoY(x, z), z), j === M ? bajo : new Vector3(-k * x, -1, -k * z).normalize()]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { if (j) m.cuad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)); else m.tri(P(i, 0), P(i + 1, 1), P(i, 1)); }
  o.pon(m.geo(), TECHO);
  // Radial ribs from a hub to the wall.
  const abajo = (a: number): Sobre => (u, v, w) => { const x = u * Math.sin(a) + v * Math.cos(a), z = u * Math.cos(a) - v * Math.sin(a); return { p: new Vector3(x, techoY(x, z) - w, z), n: bajo.clone() }; };
  for (let k = 0; k < 12; k++) {
    const a = (k * 30 + 15) * grados, S = abajo(a);
    o.pon(nervio(S, [.2, 0], [R, 0], 0, .034, .03, .7), HECHOS.aluminio);
    for (let r = .42; r < 2.1; r += .42) o.pon(cabeza(S, r, 0, .03), HECHOS.acero);
  }
  o.pon(disco(abajo(0), [[.25, -.002], [.23, .034], [.1, .04], [.09, .055], [0, .057]], 24), HECHOS.aluminio);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o.pon(cabeza(abajo(0), .17 * Math.cos(a), .17 * Math.sin(a), .037), HECHOS.acero); }
  // The two lamps: a mounting plate, two posts, the oval body and its wire guard. All of it stays over the point the light leaves from.
  for (const { x, z } of LAMPARAS) {
    const arriba = techoY(x, z), ovalo = (l: number, a: number, alto: number) => { const s = new Shape().moveTo(-l, -a).lineTo(l, -a).absarc(l, 0, a, -Math.PI / 2, Math.PI / 2, false).lineTo(-l, a).absarc(-l, 0, a, Math.PI / 2, Math.PI * 1.5, false); return new ExtrudeGeometry(s, { depth: alto, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 6 }).rotateX(-Math.PI / 2); };
    o.pon(ovalo(.14, .12, .028), HECHOS.aluminio, en(x, 2.524, z));
    o.pon(ovalo(.09, .065, .012), HECHOS.oscuro, en(x, arriba - .026, z));
    for (const s of [-1, 1]) o.pon(new CylinderGeometry(.016, .016, arriba - 2.56, 10), HECHOS.acero, en(x + s * .11, (arriba + 2.54) / 2, z));
    for (const s of [-1, 1]) for (const t of [-1, 1]) o.pon(new CylinderGeometry(.008, .008, .012, 6), HECHOS.acero, en(x + s * .205, 2.513, z + t * .062));
    for (const t of [-.055, 0, .055]) o.pon(new CylinderGeometry(.0035, .0035, .41, 5), HECHOS.acero, en(x, 2.478, z + t, 0, 0, Math.PI / 2));
    for (const s of [-.205, .205]) o.pon(caja(.008, .04, .13, 0), HECHOS.acero, en(x + s, 2.496, z));
  }
}
/** The two tubes of each lamp, that shine by themselves. */
function difusores(): BufferGeometry {
  const pos: number[] = [], ind: number[] = [];
  for (const { x, z } of LAMPARAS) for (const t of [-.048, .048]) {
    const g = new CylinderGeometry(.03, .03, .36, 10, 1, false).rotateZ(Math.PI / 2).translate(x, 2.508, z + t), base = pos.length / 3;
    pos.push(...g.getAttribute("position").array); ind.push(...Array.from(g.index!.array, (i) => i + base)); g.dispose();
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ind); return g;
}

export class Estructura {
  readonly raiz = new Group();
  constructor(material: Material, guardar: Guardar) {
    const o = new Obra();
    pared(o); cuello(o); mamparo(o); suelo(o); techo(o); instalaciones(o);
    const luz = new Mesh(guardar(difusores()), guardar(new MeshBasicMaterial({ color: "#fff0cf" })));
    this.raiz.add(o.malla(material, guardar), luz);
  }
}
