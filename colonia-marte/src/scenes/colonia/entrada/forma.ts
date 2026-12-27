/** Small shape helpers of the shell: worked slabs, turned rings and ribs laid on any surface (the curved wall, a flat face, the floor or the ceiling). */
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { R } from "./medidas";

/** A surface: the place of (u, v) lifted `w` metres towards who looks, and the direction it looks there. u and v are metres. */
export type Sobre = (u: number, v: number, w: number) => { p: Vector3; n: Vector3 };
/** The curved wall seen from inside, around angle `a0`: u goes to the right of who looks at it, v is the height over `y0`. */
export const muro = (a0 = 0, y0 = 0): Sobre => (u, v, w) => { const a = a0 - u / R, s = Math.sin(a), c = Math.cos(a); return { p: new Vector3((R - w) * s, y0 + v, (R - w) * c), n: new Vector3(-s, 0, -c) }; };
/** An upright flat face at `z`, looking to +z or -z. */
export const cara = (z: number, mira: 1 | -1, x0 = 0, y0 = 0): Sobre => (u, v, w) => ({ p: new Vector3(x0 + u * mira, y0 + v, z + w * mira), n: new Vector3(0, 0, mira) });
/** Lying at height `y`, looking up. */
export const piso = (y = 0, x0 = 0, z0 = 0): Sobre => (u, v, w) => ({ p: new Vector3(x0 + u, y + w, z0 - v), n: new Vector3(0, 1, 0) });

type P = [Vector3, Vector3];
export class Malla {
  private pos: number[] = []; private nor: number[] = [];
  /** One triangle; it is turned so that it faces the way its normals say. */
  tri(a: P, b: P, c: P): void {
    const g = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    if (g.dot(a[1].clone().add(b[1]).add(c[1])) < 0) [b, c] = [c, b];
    for (const [p, n] of [a, b, c]) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); }
  }
  cuad(a: P, b: P, c: P, d: P): void { this.tri(a, b, c); this.tri(a, c, d); }
  geo(): BufferGeometry { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3)); return g; }
}

/** A plate laid on a surface, its front at `w`, `g` thick, with a chamfer round it that catches the light and the wear. Its back is never seen. */
export function losa(S: Sobre, u0: number, u1: number, v0: number, v1: number, w: number, g = .012, bisel = .004, nu = 1, nv = 1): BufferGeometry {
  const m = new Malla(), b = Math.min(bisel, (u1 - u0) / 3, (v1 - v0) / 3);
  const de = (u: number, v: number, z: number): P => { const q = S(u, v, z); return [q.p, q.n]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const U = (k: number) => u0 + b + (u1 - u0 - 2 * b) * k / nu, V = (k: number) => v0 + b + (v1 - v0 - 2 * b) * k / nv;
    m.cuad(de(U(i), V(j), w), de(U(i + 1), V(j), w), de(U(i + 1), V(j + 1), w), de(U(i), V(j + 1), w));
  }
  // The four sides: chamfer from the front to the edge, then straight back.
  const lado = (n: number, dentro: (t: number) => [number, number], borde: (t: number) => [number, number], fuera: [number, number]) => {
    const lat = (u: number, v: number, z: number): P => { const q = S(u, v, z), o = S(u + fuera[0] * .001, v + fuera[1] * .001, z).p.sub(q.p).normalize(); return [q.p, o]; };
    for (let i = 0; i < n; i++) {
      const a = i / n, c = (i + 1) / n;
      m.cuad(de(...dentro(a), w), de(...dentro(c), w), lat(...borde(c), w - b), lat(...borde(a), w - b));
      if (g > b) m.cuad(lat(...borde(a), w - b), lat(...borde(c), w - b), lat(...borde(c), w - g), lat(...borde(a), w - g));
    }
  };
  const iu = (t: number) => u0 + b + (u1 - u0 - 2 * b) * t, iv = (t: number) => v0 + b + (v1 - v0 - 2 * b) * t, ou = (t: number) => u0 + (u1 - u0) * t, ov = (t: number) => v0 + (v1 - v0) * t;
  lado(nu, (t) => [iu(t), v0 + b], (t) => [ou(t), v0], [0, -1]); lado(nu, (t) => [iu(t), v1 - b], (t) => [ou(t), v1], [0, 1]);
  lado(nv, (t) => [u0 + b, iv(t)], (t) => [u0, ov(t)], [-1, 0]); lado(nv, (t) => [u1 - b, iv(t)], (t) => [u1, ov(t)], [1, 0]);
  return m.geo();
}

/** Turned about the point (0, 0) of a surface, from its outline [radius, w] going from outside to the middle. */
export function disco(S: Sobre, perfil: readonly (readonly [number, number])[], lados = 40): BufferGeometry {
  const m = new Malla();
  for (let j = 0; j + 1 < perfil.length; j++) {
    const [r0, w0] = perfil[j]!, [r1, w1] = perfil[j + 1]!, l = Math.hypot(r1 - r0, w1 - w0) || 1, nr = (w1 - w0) / l, nw = (r0 - r1) / l;
    const de = (r: number, w: number, k: number): P => { const t = k / lados * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = S(r * c, r * s, w), radial = S(r * c + c * .001, r * s + s * .001, w).p.sub(q.p).normalize(); return [q.p, radial.multiplyScalar(nr).addScaledVector(q.n, nw).normalize()]; };
    for (let k = 0; k < lados; k++) { if (r1 === 0) m.tri(de(r0, w0, k), de(r0, w0, k + 1), de(0, w1, k)); else m.cuad(de(r0, w0, k), de(r0, w0, k + 1), de(r1, w1, k + 1), de(r1, w1, k)); }
  }
  return m.geo();
}

/** A rib between two points of a surface: flat top `ancho` wide, `alto` over `w`, with sloped flanks. */
export function nervio(S: Sobre, a: readonly [number, number], b: readonly [number, number], w: number, ancho: number, alto: number, paso = .2): BufferGeometry {
  const m = new Malla(), du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv), eu = -dv / l, ev = du / l, n = Math.max(1, Math.ceil(l / paso));
  const de = (t: number, k: number, z: number, inclina: number): P => { const u = a[0] + du * t + eu * k, v = a[1] + dv * t + ev * k, q = S(u, v, z), o = S(u + eu * .001, v + ev * .001, z).p.sub(q.p).normalize(); return [q.p, q.n.clone().addScaledVector(o, inclina).normalize()]; };
  const h = ancho / 2, H = h * 1.7;
  for (let i = 0; i < n; i++) {
    const t = i / n, s = (i + 1) / n;
    m.cuad(de(t, -h, w + alto, -.3), de(s, -h, w + alto, -.3), de(s, h, w + alto, .3), de(t, h, w + alto, .3));
    for (const k of [-1, 1]) m.cuad(de(t, k * h, w + alto, k), de(s, k * h, w + alto, k), de(s, k * H, w, k * 2), de(t, k * H, w, k * 2));
  }
  return m.geo();
}

/** A screw head on a surface at (u, v): hexagon, chamfered. */
export function cabeza(S: Sobre, u: number, v: number, w: number, r = .009, alto = .006, lados = 6): BufferGeometry {
  return disco((x, y, z) => S(u + x, v + y, z), [[r, w - .001], [r * .8, w + alto], [0, w + alto]], lados);
}
/** A small domed head: six triangles. */
export function remache(S: Sobre, u: number, v: number, w: number, r = .01, alto = .005): BufferGeometry {
  return disco((x, y, z) => S(u + x, v + y, z), [[r, w], [0, w + alto]], 6);
}
