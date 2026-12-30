/** The place where the first house stands: a levelled clearing, the house, and the sand that Iris has piled against it so far. */
import { cargarLamina } from "../lamina";
import { BufferAttribute, BufferGeometry, Color, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, SRGBColorSpace, Vector3, type Material, type MeshLambertMaterial } from "three";
import { noise } from "../../environment/noise";
export const OBRA = { x: -9.5, z: 5, rumbo: .62 } as const;              // the door looks towards -z, turned by `rumbo`
const TALUD = Math.tan(33 * Math.PI / 180), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const aLaCasa = (x: number, z: number): [number, number] => { const a = x - OBRA.x, b = z - OBRA.z, c = Math.cos(OBRA.rumbo), s = Math.sin(OBRA.rumbo); return [a * c - b * s, a * s + b * c]; };
export const alMundo = (u: number, w: number): [number, number] => { const c = Math.cos(OBRA.rumbo), s = Math.sin(OBRA.rumbo); return [OBRA.x + u * c + w * s, OBRA.z - u * s + w * c]; };
/** Sand rests at 33 degrees, whatever its height: the pile is a row of cones that lean on the cloth. Heights in metres, u across the house and w along it. */
const CONOS = [[-1.72, -1.9, .95], [-1.78, -.9, 1.75], [-1.75, .1, 2.05], [-1.76, 1.1, 1.90], [-1.72, 2.1, 1.65], [-1.2, 3.3, 1.35], [0, 3.6, 1.30], [1.2, 3.3, 1.45], [1.74, 2.0, 1.70], [1.76, 1.0, 1.35], [1.74, .0, .85], [1.95, -1.0, .40]] as const;
export function arena(u: number, w: number): number {
  let h = 0; for (const [a, b, c] of CONOS) { const d = Math.hypot(u - a, w - b); h = Math.max(h, c - Math.max(0, Math.sqrt(d * d + .05) - .22) * TALUD); }
  if (h <= 0) return 0;
  // Small slides and clods; nothing under the soft body.
  h += (noise(u * 2.3, w * 2.3, 5) - .5) * .13 * Math.min(1, h * 2) + (noise(u * 7, w * 7, 6) - .5) * .045 * Math.min(1, h * 4);
  return Math.max(0, h);
}
/** Trenches where the drums have bitten. */
const ZANJAS = [[3.9, -1.2, .10, 2.6], [4.7, -.4, .25, 2.2], [-4.6, .8, -.2, 2.8]] as const;
function zanja(u: number, w: number): number { let h = 0; for (const [a, b, g, l] of ZANJAS) { const c = Math.cos(g), s = Math.sin(g), x = (u - a) * c + (w - b) * s, y = -(u - a) * s + (w - b) * c, m = suave((.42 - Math.abs(x)) / .12) * suave((l / 2 - Math.abs(y)) / .35); h -= m * (.085 + .02 * Math.sin(x * 26) + .02 * noise(u * 5, w * 5, 3)); h += .05 * suave((.62 - Math.abs(x)) / .12) * (1 - suave((.46 - Math.abs(x)) / .08)) * suave((l / 2 + .1 - Math.abs(y)) / .3); } return h; }
const PISO = .12;
/** The ground of the plain, levelled round the house, with the sand on it. */
export function conObra(suelo: (x: number, z: number) => number): (x: number, z: number) => number {
  const en = suelo(OBRA.x, OBRA.z) + PISO;
  return (x, z) => { const [u, w] = aLaCasa(x, z), d = Math.hypot(u, w * .85), g = suelo(x, z); if (d > 11) return g; const k = suave((10.5 - d) / 5); return g + (en - g) * k + (.012 * (noise(x * 1.7, z * 1.7, 8) - .5) + zanja(u, w) + arena(u, w)) * suave((10.5 - d) / 2); };
}
export const alturaObra = (suelo: (x: number, z: number) => number): number => suelo(OBRA.x, OBRA.z) + PISO;
/** A fine patch of ground over the coarse one: 9 cm between points. */
export function parche(suelo: (x: number, z: number) => number, material: Material): Mesh {
  const L = 11, P = .09, n = Math.round(2 * L / P), p = new Float32Array((n + 1) ** 2 * 3), ho = new Float32Array((n + 1) ** 2), ix: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = OBRA.x - L + i * P, z = OBRA.z - L + j * P, k = j * (n + 1) + i, o = Math.min(i, j, n - i, n - j) * P; p.set([x, suelo(x, z) + .006 - .05 * (1 - Math.min(1, o / .4)), z], k * 3); ho[k] = .2; if (i < n && j < n) ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("aHondo", new BufferAttribute(ho, 1)); g.setIndex(ix); g.computeVertexNormals();
  const m = new Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}
/** Stones of the size of a fist to a football: broken planes worn at the corners, no two alike in the hand, half sunk, with sand against them. */
export function piedras(suelo: (x: number, z: number) => number, material: Material, libre: (x: number, z: number) => boolean): InstancedMesh[] {
  let s = 77; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, F = 7, listas: Matrix4[][] = Array.from({ length: F }, () => []), tonos: Color[][] = Array.from({ length: F }, () => []);
  const q = new Quaternion(), e = new Vector3(), t = new Vector3(), v = new Vector3();
  for (let i = 0; i < 1500; i++) {
    const a = azar() * 6.283, d = 24 * Math.sqrt(azar()), x = OBRA.x + Math.cos(a) * d, z = OBRA.z + Math.sin(a) * d; if (noise(x * .35, z * .35, 21) < .40 + .25 * azar() || !libre(x, z)) { azar(); continue; }
    const r = .022 + .16 * azar() ** 5 + .03 * azar(), f = Math.floor(azar() * F); q.setFromAxisAngle(e.set(azar() - .5, 3, azar() - .5).normalize(), azar() * 6.283); t.set(r * (.8 + .5 * azar()), r * (.55 + .35 * azar()), r * (.8 + .5 * azar()));
    listas[f]!.push(new Matrix4().compose(v.set(x, suelo(x, z) + t.y * (.05 + .25 * azar()), z), q, t)); tonos[f]!.push(new Color().setHSL(.02 + .03 * azar(), .16 + .22 * azar(), .20 + .26 * azar() ** 1.5));
  }
  return listas.map((l, f) => {
    const g = new IcosahedronGeometry(1, 5), p = g.getAttribute("position"), planos = Array.from({ length: 9 + f }, () => ({ n: new Vector3(azar() - .5, (azar() - .5) * .9, azar() - .5).normalize(), d: .52 + .36 * azar() }));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 1.05; for (const { n, d } of planos) { const c = v.dot(n); if (c > .05) { const w = d / c; k = Math.min(k, w) - Math.max(0, .06 - Math.abs(k - w)) * .35; } } k += (noise(v.x * 5 + 3, v.y * 5 + v.z * 4, f) - .5) * .09 + (noise(v.x * 13, v.z * 13 + v.y * 9, f + 9) - .5) * .035; p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
    g.computeVertexNormals(); const m = new InstancedMesh(g, material, l.length); l.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, tonos[f]![i]!); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
  });
}
/** A thing painted in Blender: its colour, wear and dust are in the picture, and the light is the one of the place. */
export async function conFoto(m: MeshLambertMaterial, base: string): Promise<MeshLambertMaterial> {
  const [a, b] = await Promise.all([cargarLamina(`${base}-color.webp`), cargarLamina(`${base}-relieve.webp`)]); a.colorSpace = SRGBColorSpace; a.flipY = b.flipY = false; a.anisotropy = 8; m.map = a; m.normalMap = b; m.normalScale.set(1, -1); m.side = DoubleSide; m.needsUpdate = true; return m;
}
export { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
