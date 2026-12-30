/**
 * How a cable lies: an elastic rod with its own weight, held by its two plugs, resting on the ground.
 * It leaves each plug in the direction of the plug, bends as little as its stiffness lets it, and lies down.
 * Solved once, when the place is built.
 */
import { CatmullRomCurve3, Vector3 } from "three";
import { GRAVEDAD } from "../../../game/fisica-marte";

const G = GRAVEDAD;
/** Copper and rubber together, kg/m3, and how much the strands resist bending, Pa. Our own values [D]: chosen so a hanging cable never bends tighter than five times its thickness. */
const DENSIDAD = 2500, FLEXION = 5e6;
/** Between nodes of the rod, in metres. */
const CADA = .04;

export interface Punta { p: Vector3; n: Vector3 }

/** Seen from above: straight out of each plug, then softly by the places it has to pass. */
function planta(de: Punta, a: Punta, por: readonly { x: number; z: number }[], sale: number): Vector3[] {
  const plano = (v: Vector3) => new Vector3(v.x, 0, v.z), p = plano(de.p), q = plano(a.p), l = p.distanceTo(q), s = por.length ? sale : Math.min(sale, l * .3);
  const c = new CatmullRomCurve3([p, plano(de.n).setLength(s).add(p), ...por.map((k) => new Vector3(k.x, 0, k.z)), plano(a.n).setLength(s).add(q), q], false, "centripetal");
  return c.getSpacedPoints(Math.max(6, Math.round(c.getLength() / CADA)));
}

export function tender(de: Punta, a: Punta, por: readonly { x: number; z: number }[], radio: number, suelo: (x: number, z: number) => number): Vector3[] {
  const peso = DENSIDAD * Math.PI * radio * radio, rigidez = FLEXION * Math.PI * radio ** 4 / 4, L3 = rigidez / (peso * G);
  const alto = (e: Punta) => Math.max(.02, e.p.y - suelo(e.p.x, e.p.z)), baja = (e: Punta) => (72 * alto(e) * L3) ** .25;
  const via = planta(de, a, por, .25), N = via.length, dif = new Float64Array(N);
  for (let i = 1; i < N; i++) dif[i] = dif[i - 1]! + via[i]!.distanceTo(via[i - 1]!);
  const total = dif[N - 1]!, suave = (t: number) => { const k = Math.min(1, Math.max(0, t)); return 1 - k * k * (3 - 2 * k); };
  // First guess: down from one plug, along the ground, up to the other. A short one stays in the air.
  via.forEach((v, i) => {
    const s = dif[i]!, x = baja(de), y = baja(a), g = suelo(v.x, v.z) + radio, r = Math.max(1, (x + y) / total), t = s / total;
    v.y = r > 1 ? Math.max(g, de.p.y + (a.p.y - de.p.y) * t - .10 * Math.min(1, total) * Math.sin(Math.PI * t) ** 2) : g + (alto(de) - radio) * suave(s / x) + (alto(a) - radio) * suave((total - s) / y);
  });
  via[0]!.copy(de.p); via[N - 1]!.copy(a.p); via[1]!.copy(de.p).addScaledVector(de.n, CADA); via[N - 2]!.copy(a.p).addScaledVector(a.n, CADA);

  const x = new Float64Array(N * 3), v = new Float64Array(N * 3), antes = new Float64Array(N * 3), l = new Float64Array(N - 1);
  via.forEach((p, i) => p.toArray(x, i * 3));
  // Nobody leaves a short cable tight: it is a little longer than the way it covers.
  const holgura = 1 + .10 * Math.max(0, 1 - total / 1.2);
  for (let i = 0; i < N - 1; i++) l[i] = via[i]!.distanceTo(via[i + 1]!) * (i && i < N - 2 ? holgura : 1);
  const H = 1 / 600, m = peso * CADA, w = (i: number) => i < 2 || i > N - 3 ? 0 : 1 / m, blando = CADA ** 3 / rigidez / (H * H);
  for (let paso = 0; paso < 1200; paso++) {
    antes.set(x);
    for (let i = 2; i < N - 2; i++) { v[i * 3 + 1]! -= G * H; for (let k = 0; k < 3; k++) x[i * 3 + k]! += v[i * 3 + k]! * H; }
    const atras = paso & 1;
    for (let j = 1; j < N - 1; j++) {
      const i = atras ? N - 1 - j : j, wa = w(i - 1), wb = w(i), wc = w(i + 1), W = wa + 4 * wb + wc; if (!W) continue;
      for (let k = 0; k < 3; k++) { const A = (i - 1) * 3 + k, B = i * 3 + k, D = (i + 1) * 3 + k, f = -(x[A]! - 2 * x[B]! + x[D]!) / (W + blando); x[A]! += wa * f; x[B]! -= 2 * wb * f; x[D]! += wc * f; }
    }
    for (let j = 0; j < N - 1; j++) {
      const i = atras ? N - 2 - j : j, A = i * 3, B = A + 3, wa = w(i), wb = w(i + 1); if (!(wa + wb)) continue;
      const dx = x[B]! - x[A]!, dy = x[B + 1]! - x[A + 1]!, dz = x[B + 2]! - x[A + 2]!, d = Math.hypot(dx, dy, dz) || 1e-9, f = (d - l[i]!) / d / (wa + wb);
      x[A]! += dx * f * wa; x[A + 1]! += dy * f * wa; x[A + 2]! += dz * f * wa; x[B]! -= dx * f * wb; x[B + 1]! -= dy * f * wb; x[B + 2]! -= dz * f * wb;
    }
    for (let i = 2; i < N - 2; i++) {
      const o = i * 3, piso = suelo(x[o]!, x[o + 2]!) + radio;
      // On the sand it hardly slides.
      if (x[o + 1]! < piso) { x[o + 1] = piso; x[o] = antes[o]! + (x[o]! - antes[o]!) * .2; x[o + 2] = antes[o + 2]! + (x[o + 2]! - antes[o + 2]!) * .2; }
      for (let k = 0; k < 3; k++) v[o + k] = (x[o + k]! - antes[o + k]!) / H * .97;
    }
  }
  return via.map((p, i) => p.fromArray(x, i * 3));
}
