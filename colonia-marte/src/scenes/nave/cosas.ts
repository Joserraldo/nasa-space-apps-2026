/** Loose things in a cabin with no weight: they drift, turn, bounce softly, and water pulls itself into spheres. Pure rules, testable without drawing. */
import { Quaternion, Vector3 } from "three";

/** The room, as an eight-sided tube along z: half width, height of its axis, half diagonal, and its two ends. */
export interface Tubo { medio: number; eje: number; diagonal: number; z: readonly [number, number] }
export interface Suelta { pos: Vector3; vel: Vector3; giro: Quaternion; spin: Vector3; radio: number }
export interface Gota extends Suelta { /** Wobble of the drop: how flat it is and how fast that changes. */ onda: { x: number; v: number } }

const _n = new Vector3(), _q = new Quaternion();
/** Keeps a thing inside the tube; returns how hard it touched. */
export function dentroDe(t: Tubo, pos: Vector3, vel: Vector3, radio: number, rebote = .55): number {
  let golpe = 0;
  const pared = (x: number, y: number, z: number, lejos: number) => {
    _n.set(x, y, z);
    const d = pos.x * x + (pos.y - t.eje) * y + pos.z * z + radio - lejos;
    if (d <= 0) return;
    pos.addScaledVector(_n, -d);
    const v = vel.dot(_n);
    if (v > 0) { vel.addScaledVector(_n, -(1 + rebote) * v); golpe = Math.max(golpe, v); }
  };
  const c = Math.SQRT1_2;
  for (const s of [1, -1]) { pared(s, 0, 0, t.medio); pared(0, s, 0, t.medio); pared(s * c, c, 0, t.diagonal); pared(s * c, -c, 0, t.diagonal); }
  pared(0, 0, 1, t.z[1]);
  pared(0, 0, -1, -t.z[0]);
  return golpe;
}
/** With nothing pushing, speed and spin stay as they are: only the cabin air takes a little. */
export function derivar(s: Suelta, dt: number, aire = .05): void {
  s.vel.multiplyScalar(Math.exp(-aire * dt));
  s.pos.addScaledVector(s.vel, dt);
  const w = s.spin.length();
  if (w > 1e-5) s.giro.premultiply(_q.setFromAxisAngle(_n.copy(s.spin).divideScalar(w), w * dt)).normalize();
}
/** A round body pushes a thing away. Returns the push. */
export function empujar(s: Suelta, centro: Vector3, radio: number, vel: Vector3): number {
  _n.copy(s.pos).sub(centro);
  const d = _n.length(), falta = s.radio + radio - d;
  if (falta <= 0 || d < 1e-6) return 0;
  _n.divideScalar(d);
  s.pos.addScaledVector(_n, falta);
  const v = vel.dot(_n) - s.vel.dot(_n);
  if (v <= 0) return 0;
  s.vel.addScaledVector(_n, v * 1.35);
  s.spin.add(new Vector3().crossVectors(_n, vel).multiplyScalar(1.8));
  return v;
}
const _c = new Vector3(), _w = new Vector3();
/** Two loose things that meet push each other apart: speed is shared by their masses, and the rub sets them spinning. Returns how hard. */
export function chocar(a: Suelta, b: Suelta, rebote = .5): number {
  _n.copy(b.pos).sub(a.pos);
  const d = _n.length(), falta = a.radio + b.radio - d;
  if (falta <= 0 || d < 1e-6) return 0;
  _n.divideScalar(d);
  const ma = a.radio ** 3, mb = b.radio ** 3, m = ma + mb;
  a.pos.addScaledVector(_n, -falta * mb / m);
  b.pos.addScaledVector(_n, falta * ma / m);
  _c.copy(b.vel).sub(a.vel);
  const v = _c.dot(_n);
  if (v >= 0) return 0;
  const j = -(1 + rebote) * v / m;
  a.vel.addScaledVector(_n, -j * mb);
  b.vel.addScaledVector(_n, j * ma);
  _w.crossVectors(_n, _c).multiplyScalar(1.2);
  a.spin.addScaledVector(_w, mb / m);
  b.spin.addScaledVector(_w, ma / m);
  return -v;
}
/** Two drops that touch become one: water and movement are kept. */
export function juntar(gotas: Gota[]): boolean {
  for (let i = 0; i < gotas.length; i++) for (let j = i + 1; j < gotas.length; j++) {
    const a = gotas[i]!, b = gotas[j]!;
    if (a.pos.distanceTo(b.pos) > (a.radio + b.radio) * .96) continue;
    const ma = a.radio ** 3, mb = b.radio ** 3, m = ma + mb;
    a.pos.multiplyScalar(ma).addScaledVector(b.pos, mb).divideScalar(m);
    a.vel.multiplyScalar(ma).addScaledVector(b.vel, mb).divideScalar(m);
    a.radio = Math.cbrt(m);
    a.onda.v += 5 * Math.min(1, mb / ma);
    gotas.splice(j, 1);
    return true;
  }
  return false;
}
/** Surface tension: small drops tremble faster than big ones (Rayleigh, frequency goes with radius to the -3/2). */
export function temblar(g: Gota, dt: number): void {
  const w = Math.min(26, 7 * (.03 / g.radio) ** 1.5), n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
  for (let i = 0; i < n; i++) { g.onda.v += (-w * w * g.onda.x - .9 * g.onda.v) * h; g.onda.x += g.onda.v * h; }
}
