/** How the pieces are built: many small parts gathered into one mesh, each with its colour, over a picture of wear; painted by the same hand as the ground. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, LatheGeometry, Matrix4, Mesh, MeshLambertMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, TubeGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLOR } from "../../jezero/acuarela";

export type Guardar = <T extends { dispose(): void }>(x: T) => T;
const Y = new Vector3(0, 1, 0);

/** Parts of many colours gathered in one mesh. The picture of wear is laid on each from the side it faces, so many metres show the same grain. */
const POLVO = new Color(COLOR.claro), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export class Obra {
  private piezas: BufferGeometry[] = [];
  constructor(/** Metres the picture covers. */ private cada = .55, /** Height of a place over the ground, for what stands on it: its foot is dustier. */ private alto: ((x: number, y: number, z: number) => number) | null = null) {}
  pon(g: BufferGeometry, color: string, m?: Matrix4): this {
    const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    q.morphAttributes = {}; q.clearGroups();
    if (!q.getAttribute("normal")) q.computeVertexNormals(); if (m) q.applyMatrix4(m);
    const p = q.getAttribute("position"), n = q.getAttribute("normal"), c = new Color(color), col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), desde = (this.piezas.length * .381) % 1;
    for (let i = 0; i < p.count; i++) {
      // Dust lies on what looks up, and round the foot of what stands on the ground.
      const pie = this.alto ? .62 * (1 - suave(this.alto(p.getX(i), p.getY(i), p.getZ(i)) / .20)) : 0, k = Math.max(pie, .34 * suave((n.getY(i) - .55) / .4));
      col.set([c.r + (POLVO.r - c.r) * k, c.g + (POLVO.g - c.g) * k, c.b + (POLVO.b - c.b) * k], i * 3);
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const u = ay >= ax && ay >= az ? p.getX(i) : ax >= az ? p.getZ(i) : p.getX(i), v = ay >= ax && ay >= az ? p.getZ(i) : p.getY(i);
      uv.set([u / this.cada + desde, v / this.cada + desde * .7], i * 2);
    }
    q.setAttribute("color", new BufferAttribute(col, 3)); q.setAttribute("uv", new BufferAttribute(uv, 2)); this.piezas.push(q); return this;
  }
  get triangulos(): number { return this.piezas.reduce((s, p) => s + p.getAttribute("position").count / 3, 0); }
  malla(material: MeshLambertMaterial, guardar: Guardar, sombra = true): Mesh {
    const g = guardar(mergeGeometries(this.piezas)!); g.computeBoundingSphere(); const m = new Mesh(g, material); m.castShadow = sombra; m.receiveShadow = true; this.piezas = []; return m;
  }
}

/** Parts that move as one, gathered in one mesh in the frame of the world: one draw instead of several. */
export function juntar(mallas: readonly Mesh[], guardar: Guardar): Mesh {
  const partes = mallas.map((m) => { m.updateWorldMatrix(true, false); return m.geometry.clone().applyMatrix4(m.matrixWorld); }), g = guardar(mergeGeometries(partes)!);
  const junta = new Mesh(g, mallas[0]!.material); junta.castShadow = junta.receiveShadow = true;
  for (const m of mallas) m.removeFromParent();
  for (const p of partes) p.dispose();
  return junta;
}

export const en = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Matrix4 => new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).setPosition(x, y, z);
/** Turns +y to point along `dir`, at `en`. */
export const hacia = (p: Vector3, dir: Vector3): Matrix4 => new Matrix4().compose(p, new Quaternion().setFromUnitVectors(Y, dir.clone().normalize()), new Vector3(1, 1, 1));
/** Box with worked edges: nothing real has a perfect corner. A part a finger thick keeps them sharp: rounding it costs triangles that nobody sees. */
export const caja = (x: number, y: number, z: number, canto = .006): BufferGeometry => Math.min(x, y, z) < .018 ? new BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, 1, Math.min(canto, x / 2.01, y / 2.01, z / 2.01));
export const bloque = (x: number, y: number, z: number): BufferGeometry => new BoxGeometry(x, y, z);
export const cil = (r: number, largo: number, lados = 16, r2 = r): BufferGeometry => new CylinderGeometry(r2, r, largo, lados);
export const torno = (perfil: readonly (readonly [number, number])[], lados = 28): BufferGeometry => new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), lados);
/** A rod or tube from one point to another. */
export const barra = (o: Obra, a: Vector3, b: Vector3, r: number, color: string, lados = 10): void => { const d = b.clone().sub(a); o.pon(new CylinderGeometry(r, r, d.length(), lados), color, hacia(a.clone().add(b).multiplyScalar(.5), d)); };
export const tubo = (puntos: readonly Vector3[], radio: number, lados = 8, paso = .045): BufferGeometry => { const c = new CatmullRomCurve3([...puntos], false, "catmullrom", .4); return new TubeGeometry(c, Math.max(4, Math.round(c.getLength() / paso)), radio, lados); };
/** Socket head screw, sticking out along +y. */
export const tornillo = (r = .008): BufferGeometry => torno([[0, -.002], [r, -.002], [r, r * .6], [r * .8, r * .85], [r * .48, r * .85], [r * .42, r * .3], [0, r * .3]], 8);

/** Colours of painted metal and cloth. */
export const C = {
  blanca: "#d9d2c4", aluminio: "#a8a6a4", acero: "#7d7c84", oscuro: "#48424c", goma: "#332d33",
  naranja: "#d87a2c", amarillo: "#d8a838", rojo: "#b4402e", azul: "#3f6a90", verde: "#5f8a68", tela: "#c9bda9", laton: "#b08a4a",
} as const;

const azarDe = (semilla: number) => { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function lienzo(w: number, h: number, guardar: Guardar, pinta: (g: CanvasRenderingContext2D, azar: () => number) => void, semilla = 31): CanvasTexture {
  const c = document.createElement("canvas"); c.width = w; c.height = h; pinta(c.getContext("2d")!, azarDe(semilla));
  const t = guardar(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; return t;
}
/** Wear: clouds of grime, fine grain, scratches and chips. Light, so that it only darkens the colour under it a little. */
export const gastado = (guardar: Guardar): CanvasTexture => lienzo(512, 512, guardar, (g, azar) => {
  g.fillStyle = "#e9e6e2"; g.fillRect(0, 0, 512, 512);
  const mancha = (x: number, y: number, r: number, c: string) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); d.addColorStop(0, c); d.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = d; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } };
  for (let i = 0; i < 90; i++) mancha(azar() * 512, azar() * 512, 14 + 70 * azar() ** 2, azar() < .6 ? "rgba(110,70,55,0.16)" : "rgba(255,255,255,0.28)");
  for (let i = 0; i < 2600; i++) { g.fillStyle = azar() < .5 ? "rgba(70,50,48,0.20)" : "rgba(255,255,255,0.30)"; g.fillRect(azar() * 512, azar() * 512, 1 + azar() * 2, 1 + azar() * 2); }
  g.lineCap = "round";
  for (let i = 0; i < 170; i++) { const x = azar() * 512, y = azar() * 512, a = azar() * 6.3, l = 4 + azar() * 36; g.strokeStyle = azar() < .55 ? "rgba(255,255,255,0.55)" : "rgba(60,44,46,0.35)"; g.lineWidth = .6 + azar(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
/** The face of a leaf: cells with their corners cut, each a slightly different blue, with their fine silver lines. `col` cells across by `fil` up. */
export const celdas = (col: number, fil: number, guardar: Guardar, semilla: number): CanvasTexture => lienzo(col * 80, fil * 80, guardar, (g, azar) => {
  g.fillStyle = "#8f8a86"; g.fillRect(0, 0, col * 80, fil * 80);
  for (let i = 0; i < col; i++) for (let j = 0; j < fil; j++) {
    const x = i * 80 + 3, y = j * 80 + 3, l = 74, c = 11, tono = azar();
    g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + l - c, y); g.lineTo(x + l, y + c); g.lineTo(x + l, y + l - c); g.lineTo(x + l - c, y + l); g.lineTo(x + c, y + l); g.lineTo(x, y + l - c); g.lineTo(x, y + c); g.closePath();
    const d = g.createLinearGradient(x, y, x + l, y + l); d.addColorStop(0, `hsl(${222 + tono * 14}, 52%, ${19 + tono * 8}%)`); d.addColorStop(1, `hsl(${236 + tono * 10}, 46%, ${11 + tono * 5}%)`); g.fillStyle = d; g.fill();
    g.strokeStyle = "rgba(190,196,214,0.28)"; g.lineWidth = 1; for (let k = 8; k < l; k += 7) { g.beginPath(); g.moveTo(x + 2, y + k); g.lineTo(x + l - 2, y + k); g.stroke(); }
    g.strokeStyle = "rgba(222,222,230,0.85)"; g.lineWidth = 2.4; for (const k of [l * .3, l * .7]) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + l); g.stroke(); }
  }
}, semilla);
/** Woven cloth with a hem, for the flags. */
export const trama = (guardar: Guardar): CanvasTexture => lienzo(128, 128, guardar, (g, azar) => {
  g.fillStyle = "#eee8de"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) { g.fillStyle = `rgba(90,60,50,${.10 + azar() * .14})`; g.fillRect(i, 0, 1, 128); g.fillStyle = `rgba(255,255,255,${.2 + azar() * .3})`; g.fillRect(0, i + 1, 128, 1); }
});

/** Paint of the place with vertex colours and a picture. `brilla` adds the sky and the low Sun mirrored in it, for glass and cells. */
export function preparar(m: MeshLambertMaterial, mapa: CanvasTexture | null, colores = true, brilla = 0): MeshLambertMaterial {
  m.map = mapa; m.vertexColors = colores;
  if (brilla > 0) {
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r);
      s.fragmentShader = s.fragmentShader.replace("uniform vec3 uPolvo", "uniform vec3 uHaciaSolG; uniform vec3 uPolvo").replace("#include <opaque_fragment>", `{ vec3 nB = inverseTransformDirection(normal, viewMatrix), vB = normalize(vMundo - cameraPosition), rB = reflect(vB, nB); float f = 0.10 + 0.90 * pow(1.0 - max(dot(nB, -vB), 0.0), 4.0), s0 = max(dot(rB, uHaciaSolG), 0.0);
        vec3 cie = mix(vec3(0.62, 0.40, 0.28), vec3(0.30, 0.22, 0.30), smoothstep(0.0, 0.6, rB.y)); cie = mix(vec3(0.22, 0.11, 0.08), cie, smoothstep(-0.08, 0.06, rB.y));
        outgoingLight = mix(outgoingLight, cie, f * ${brilla.toFixed(2)}) + vec3(1.0, 0.86, 0.66) * (1.3 * pow(s0, 120.0) + 0.07 * pow(s0, 12.0)) * ${brilla.toFixed(2)}; }\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `${clave()}-brillo${brilla}`;
  }
  return m;
}
