/** Height of the floor of the ship, read from its own model: where a sole rests, with its low plates and covers. */
import { Vector3, type BufferGeometry, type Matrix4 } from "three";

const CELDA = .035, X0 = -1.26, Z0 = -1.6, NX = 73, NZ = 500;
/** Higher than this it is furniture, not floor. */
const TOPE = .20;

export class Piso {
  private readonly alto_ = new Float32Array(NX * NZ).fill(-Infinity);
  /** The level most of it has. */
  base = 0;

  /** Every face that looks up, drawn on a map seen from above; the highest one stays. */
  sumar(g: BufferGeometry, m: Matrix4): void {
    const p = g.getAttribute("position"), idx = g.index, n = idx ? idx.count : p.count, v = [new Vector3(), new Vector3(), new Vector3()] as const, nor = new Vector3(), w = new Vector3();
    for (let t = 0; t < n; t += 3) {
      for (let k = 0; k < 3; k++) v[k]!.fromBufferAttribute(p, idx ? idx.getX(t + k) : t + k).applyMatrix4(m);
      nor.copy(v[1]).sub(v[0]).cross(w.copy(v[2]).sub(v[0]));
      const l = nor.length();
      if (l < 1e-9 || Math.abs(nor.y) / l < .75 || Math.max(v[0].y, v[1].y, v[2].y) > TOPE) continue;
      const [a, b, c] = v, det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(det) < 1e-12) continue;
      const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - X0) / CELDA)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a.x, b.x, c.x) - X0) / CELDA)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - Z0) / CELDA)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a.z, b.z, c.z) - Z0) / CELDA));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X0 + i * CELDA, z = Z0 + j * CELDA, r = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det, s = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det;
        if (r < -.02 || s < -.02 || r + s > 1.02) continue;
        const k = j * NX + i;
        this.alto_[k] = Math.max(this.alto_[k]!, r * a.y + s * b.y + (1 - r - s) * c.y);
      }
    }
    const hay = [...this.alto_].filter(Number.isFinite).sort((a, b) => a - b);
    this.base = hay[hay.length >> 1] ?? 0;
  }
  /** Where a foot rests at this place. */
  alto(x: number, z: number): number {
    const i = Math.min(NX - 1, Math.max(0, Math.round((x - X0) / CELDA))), j = Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / CELDA))), h = this.alto_[j * NX + i]!;
    return Number.isFinite(h) ? h : this.base;
  }
}
