/** A neck that turns like a neck. The base stays with the chest; seven vertebrae share the movement, the first one takes about half of the turn
 *  (https://pubmed.ncbi.nlm.nih.gov/3686227/ and PMC8149863: roughly 50 to 70 %), the skin twists smoothly over them, and the muscle from behind the ear
 *  to the breastbone tightens on the side opposite to the turn. */
import { BufferAttribute, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
const N = 7, B = new Vector3(0, -.066, .032), A = new Vector3(0, .030, .046), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), liso = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export interface Pose { giro: number; cab: number; lado: number }
export class Cuello {
  readonly cabeza = new Matrix4(); private p0: Float32Array; private n0: Float32Array; private f: Float32Array; private R = Array.from({ length: N + 1 }, (_, i) => B.clone().lerp(A, i / N)); private P = this.R.map((v) => v.clone()); private Q = this.R.map(() => new Quaternion());
  constructor(private g: BufferGeometry) { this.p0 = Float32Array.from(g.getAttribute("position").array); this.n0 = Float32Array.from(g.getAttribute("normal").array); const a = g.getAttribute("_fila"); this.f = new Float32Array(a.count); for (let i = 0; i < a.count; i++) this.f[i] = a.getX(i); g.setAttribute("position", new BufferAttribute(this.p0.slice(), 3)); g.setAttribute("normal", new BufferAttribute(this.n0.slice(), 3)); }
  /** turn, nod and tilt relative to the chest, in radians */
  poner({ giro, cab, lado }: Pose) {
    const q = new Quaternion(), d = new Quaternion(), v = new Vector3(), c = new Vector3(), c0 = new Vector3(); let y = 0, x = 0, z = 0;
    for (let i = 0; i <= N; i++) { const alta = i === N; y += alta ? giro * .55 : giro * .45 / N; x += alta ? cab * .40 : cab * .60 / N; z += alta ? lado - giro * .05 : (giro * .05) / N; this.Q[i].setFromAxisAngle(Y, y).multiply(d.setFromAxisAngle(X, x)).multiply(d.setFromAxisAngle(Z, z)); if (i < N) this.P[i + 1].copy(this.R[i + 1]).sub(this.R[i]).applyQuaternion(this.Q[i]).add(this.P[i]); }
    const T = this.Q[N]; this.cabeza.makeRotationFromQuaternion(T).setPosition(v.copy(A).applyQuaternion(T).negate().add(this.P[N]));
    const p = this.g.getAttribute("position") as BufferAttribute, uno = new Quaternion();
    for (let i = 0; i < p.count; i++) {
      const f = this.f[i], t = Math.min(N - 1e-4, f * N), k = Math.floor(t); c0.copy(this.R[k]).lerp(this.R[k + 1], t - k); c.copy(this.P[k]).lerp(this.P[k + 1], t - k); q.copy(uno).slerp(T, .30 * f + .70 * liso(.12, .96, f));
      v.set(this.p0[i * 3], this.p0[i * 3 + 1], this.p0[i * 3 + 2]).sub(c0); const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z); let b = 0;
      for (const s of [-1, 1]) { const tension = .22 + 1.15 * Math.min(1, Math.max(0, -s * giro) / 1.05), eje = s * (.30 + 1.45 * f), e = (a - eje) / .20; b += .0021 * tension * Math.exp(-e * e) * Math.sin(Math.PI * Math.min(1, f * .92 + .04)); const h = (a - eje + s * .42) / .24; b -= .0010 * tension * Math.exp(-h * h) * Math.sin(Math.PI * f); }
      if (r > 1e-5) { v.x += v.x / r * b; v.z += v.z / r * b; } v.applyQuaternion(q).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true; this.g.computeVertexNormals(); const n = this.g.getAttribute("normal") as BufferAttribute, l = this.g.getAttribute("_luz") as BufferAttribute | undefined;
    for (let i = 0; i < n.count; i++) { const w = liso(.80, 1, this.f[i]); v.set(this.n0[i * 3], this.n0[i * 3 + 1], this.n0[i * 3 + 2]).applyQuaternion(T); c.fromBufferAttribute(n, i).lerp(v, w).normalize(); n.setXYZ(i, c.x, c.y, c.z); l?.setXYZ(i, c.x, c.y, c.z); } n.needsUpdate = true; if (l) l.needsUpdate = true;
  }
}
/** Mass on a spring: starts late, passes a little, settles. */
export class Resorte { v = 0; constructor(public x: number, private w: number, private z: number) {} paso(meta: number, dt: number) { this.v += (this.w * this.w * (meta - this.x) - 2 * this.z * this.w * this.v) * dt; this.x += this.v * dt; return this.x; } }
/** Eyes go first, the head follows, the chest arrives last. */
export class Mirar {
  ojos = new Resorte(0, 34, .9); cabeza = new Resorte(0, 9.5, .78); torso = new Resorte(0, 4.6, 1); baja = new Resorte(0, 9, .8); t = 0;
  constructor(a: number) { this.cabeza.x = a; this.torso.x = a * .32; }
  avanzar(hasta: number, meta: (t: number) => { giro: number; cab: number }) { const dt = 1 / 240; while (this.t < hasta) { this.t += dt; const m = meta(this.t), h = meta(this.t - .11), g = meta(this.t - .20); this.cabeza.paso(h.giro, dt); this.baja.paso(h.cab + Math.min(.10, Math.abs(this.cabeza.v) * .035), dt); this.torso.paso(g.giro * .32, dt); this.ojos.paso(Math.max(-.36, Math.min(.36, (m.giro - this.cabeza.x) * .75)), dt); } return { giro: this.cabeza.x - this.torso.x, cab: this.baja.x, lado: -this.cabeza.v * .022, torso: this.torso.x, ojos: this.ojos.x }; }
}
