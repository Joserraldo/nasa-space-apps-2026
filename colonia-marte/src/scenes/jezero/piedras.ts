/**
 * Stones of the exterior, as around Perseverance (PIA24542): slabs, worn boulders, freshly split ones, vesicular basalt, ventifacts planed by
 * the wind and layered beds. Each shape is a ball cut by seeded planes, with worn edges, sunk between a quarter and a half, with sand
 * banked against it. Every shape keeps y = 0 at the ground and measures 1 across its widest half, as the collision does.
 */
import { BatchedMesh, BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import { mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { noise } from "../../environment/noise";
import { trazarLosas } from "./losas";
import type { Roca } from "./terreno";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
type Suelo = (x: number, z: number) => number;

/** Way the wind blows (towards +x, +z), the same that lays the ripples of the sand. */
const VIENTO = Math.atan2(.56, .83);
/** Turn that takes the lee side of a shape, its +x, downwind. */
export const A_SOTAVENTO = -VIENTO;

interface Molde {
  /** Scale of the ball before cutting. */
  eje: [number, number, number];
  /** Planes: how many, how near the centre, how far. */
  cortes: number; cerca: number; lejos: number;
  /** Width of the worn edge, as part of the radius. */
  gastado: number;
  /** Roughness of the broken face. */
  grano: number;
  /** Share of its height under the sand. */
  hundida: number;
  /** Fixed planes (normal and distance). */
  fijos?: [number, number, number, number][];
  /** Cracks across it, and steps where a piece has come off. */
  grietas?: number; escalones?: number;
  poros?: number; capas?: boolean; estrias?: boolean;
}
export const FORMAS: readonly Molde[] = [
  { eje: [1.3, .40, .95], cortes: 3, cerca: .72, lejos: .95, gastado: .03, grano: .035, hundida: .42, grietas: 1, fijos: [[0, 1, .07, .60], [0, -1, 0, .6], [1, 0, .2, .70], [-.8, 0, .6, .66], [-.5, 0, -.85, .72], [.6, 0, -.8, .64]] },   // slab
  { eje: [1.05, .82, .95], cortes: 13, cerca: .72, lejos: .96, gastado: .20, grano: .06, hundida: .45 },                                                  // worn boulder
  { eje: [1.0, .98, .85], cortes: 6, cerca: .50, lejos: .92, gastado: .018, grano: .04, hundida: .34, grietas: 1, escalones: 1, fijos: [[.78, .42, .1, .48], [-.3, .5, .82, .55]] },   // split, angular
  { eje: [1.2, .80, .85], cortes: 4, cerca: .70, lejos: .95, gastado: .035, grano: .045, hundida: .38, grietas: 2, escalones: 1, fijos: [[1, .3, .15, .66], [-1, -.05, .3, .72], [.2, .15, 1, .60], [-.15, .1, -1, .64], [.22, 1, -.1, .54]] },   // block
  { eje: [1.05, .80, .95], cortes: 11, cerca: .66, lejos: .94, gastado: .09, grano: .06, hundida: .40, poros: 38 },                                        // vesicular
  { eje: [1.5, .78, .72], cortes: 3, cerca: .78, lejos: .98, gastado: .016, grano: .025, hundida: .30, estrias: true, fijos: [[-.08, .70, .71, .42], [-.08, .70, -.71, .42], [-.80, .60, 0, .60], [.85, .5, .1, .66]] },   // ventifact
  { eje: [1.15, .85, .75], cortes: 5, cerca: .60, lejos: .92, gastado: .02, grano: .04, hundida: .34, grietas: 1, fijos: [[-.45, .89, .05, .38], [.1, -1, 0, .5], [.92, .38, 0, .55]] },   // wedge
  { eje: [1.2, .85, .95], cortes: 5, cerca: .68, lejos: .94, gastado: .025, grano: .03, hundida: .27, capas: true, fijos: [[.06, 1, 0, .58], [0, -1, 0, .6]] },        // layered beds
];

const azarDe = (semilla: number) => { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/** One shape, with `detalle` cuts on each edge of the ball. `aRoca` keeps the worn edge, the hollow and the height over the ground of each corner. */
export function tallar(f: number, detalle: number): BufferGeometry {
  const m = FORMAS[f]!, azar = azarDe(311 + f * 977), v = new Vector3();
  const planos = Array.from({ length: m.cortes }, (_, i) => {
    // Spread over the ball, so none of it is left round.
    const y = 1 - 2 * (i + .5) / m.cortes, a = i * 2.4 + azar() * 1.2, c = Math.sqrt(1 - y * y);
    return { n: new Vector3(Math.cos(a) * c + (azar() - .5) * .5, y * .8 + (azar() - .5) * .5, Math.sin(a) * c + (azar() - .5) * .5).normalize(), d: m.cerca + (m.lejos - m.cerca) * azar() };
  }).concat((m.fijos ?? []).map(([x, y, z, d]) => ({ n: new Vector3(x, y, z).normalize(), d })));
  const poros = Array.from({ length: m.poros ?? 0 }, () => ({ n: new Vector3(azar() - .5, azar() * .8 - .2, azar() - .5).normalize(), a: .11 + .09 * azar() ** 2 }));
  const corte = () => ({ n: new Vector3(azar() - .5, (azar() - .5) * .6, azar() - .5).normalize(), d: (azar() - .5) * .5 });
  const grietas = Array.from({ length: m.grietas ?? 0 }, corte), escalones = Array.from({ length: m.escalones ?? 0 }, corte);
  const base = new IcosahedronGeometry(1, m.capas && detalle > 8 ? detalle + 5 : detalle); base.deleteAttribute("uv"); base.deleteAttribute("normal");
  const g = mergeVertices(base), p = g.getAttribute("position"), dato = new Float32Array(p.count * 3);
  base.dispose();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1.08, otra = 9, menor = 9;
    for (const { n, d } of planos) {
      const c = v.dot(n); if (c <= .06) continue;
      const w = d / c, t = Math.max(0, m.gastado - Math.abs(k - w)) / m.gastado;
      if (w < menor) { otra = menor; menor = w; } else if (w < otra) otra = w;
      k = Math.min(k, w) - t * t * m.gastado * .25;                   // a smooth minimum: the edge is worn round
    }
    const borde = Math.max(0, 1 - (otra - menor) / (m.gastado * .8 + .035)), r3 = (e: number, s: number) => noise(v.x * e + v.y * e * .7 + 7, v.z * e - v.y * e * .6, s) - .5;
    let hueco = 0;
    // Broad swelling everywhere; fine roughness only in patches, so the broken faces stay smooth and flat.
    k += r3(2.3, f) * m.grano + r3(5.5, f + 20) * m.grano * .45 + r3(13, f + 40) * m.grano * .7 * Math.max(0, r3(1.7, f + 41) * 5);
    // Chips along the edges.
    k -= borde * Math.max(0, r3(8, f + 60)) * .10;
    for (const { n, d } of escalones) k -= .085 * Math.min(1, Math.max(0, (v.dot(n) - d) / .14 + .5));
    for (const { n, d } of grietas) {
      const t = Math.max(0, 1 - Math.abs(v.dot(n) - d + r3(3, f + 70) * .10) / .11);
      k -= t * .055; hueco = Math.max(hueco, t * t);
    }
    for (const { n, a } of poros) {
      const ang = Math.acos(Math.min(1, v.dot(n))); if (ang >= a * 1.25) continue;
      const t = Math.max(0, 1 - (ang / a) ** 2), labio = Math.max(0, 1 - Math.abs(ang / a - 1.05) * 5);
      k += labio * a * .03 - t * a * .22; hueco = Math.max(hueco, t);
    }
    if (m.estrias) {
      // Grooves that run along the wind, on the side that faces it.
      const barlovento = Math.min(1, Math.max(0, .35 - v.x)), onda = Math.abs(Math.sin((v.z * 13 + v.y * 4) + r3(3, 91) * 3));
      k -= barlovento * .025 * (1 - onda); hueco = Math.max(hueco, barlovento * (1 - onda) ** 3 * .3);
    }
    if (m.capas) {
      // Hard beds stick out as ledges and soft ones are eaten away.
      const onda = Math.max(-1, Math.min(1, Math.sin(v.y * k * m.eje[1] * 12 + v.x * .8 + r3(2, 97) * .8) * 1.7)), lados = 1 - Math.abs(v.y) ** 4;
      k += onda * .085 * lados; hueco = Math.max(hueco, Math.max(0, -onda) * .65 * lados);
    }
    p.setXYZ(i, v.x * k * m.eje[0], v.y * k * m.eje[1], v.z * k * m.eje[2]);
    dato[i * 3] = borde; dato[i * 3 + 1] = Math.min(1, hueco);
  }
  let bajo = Infinity, alto = -Infinity, ancho = 0;
  for (let i = 0; i < p.count; i++) { bajo = Math.min(bajo, p.getY(i)); alto = Math.max(alto, p.getY(i)); ancho = Math.max(ancho, Math.hypot(p.getX(i), p.getZ(i))); }
  const piso = bajo + (alto - bajo) * m.hundida;
  for (let i = 0; i < p.count; i++) {
    const y = (p.getY(i) - piso) / ancho;
    p.setXYZ(i, p.getX(i) / ancho, y, p.getZ(i) / ancho); dato[i * 3 + 2] = y;
  }
  g.setAttribute("aRoca", new BufferAttribute(dato, 3));
  const fina = toCreasedNormals(g, m.capas ? .85 : .52);
  g.dispose(); fina.computeBoundingSphere();
  return fina;
}

/** Top of a shape on a grid, so that the walk reads what is drawn, and how far it reaches at the height of the sand in each direction. */
export interface Perfil { alto: Float32Array; orilla: Float32Array; cima: number }
const N = 33, VUELTA = 24;
export function perfil(g: BufferGeometry): Perfil {
  const p = g.getAttribute("position"), alto = new Float32Array(N * N), orilla = new Float32Array(VUELTA), paso = 2 / (N - 1);
  let cima = 0;
  for (let t = 0; t + 2 < p.count; t += 3) {
    const ax = p.getX(t), az = p.getZ(t), ay = p.getY(t), bx = p.getX(t + 1) - ax, bz = p.getZ(t + 1) - az, cx = p.getX(t + 2) - ax, cz = p.getZ(t + 2) - az, det = bx * cz - cx * bz;
    cima = Math.max(cima, ay);
    for (let e = 0; e < 3; e++) {
      const x = p.getX(t + e), y = p.getY(t + e), z = p.getZ(t + e);
      if (y < .04 || y > .18) continue;
      const k = Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 1) * VUELTA) % VUELTA;
      orilla[k] = Math.max(orilla[k]!, Math.hypot(x, z));
    }
    if (Math.abs(det) < 1e-9) continue;
    const i0 = Math.ceil((ax + Math.min(0, bx, cx) + 1) / paso), i1 = Math.floor((ax + Math.max(0, bx, cx) + 1) / paso);
    const j0 = Math.ceil((az + Math.min(0, bz, cz) + 1) / paso), j1 = Math.floor((az + Math.max(0, bz, cz) + 1) / paso);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * paso - 1 - ax, z = j * paso - 1 - az, u = (x * cz - cx * z) / det, w = (bx * z - x * bz) / det;
      if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
      const y = ay + u * (p.getY(t + 1) - ay) + w * (p.getY(t + 2) - ay), k = j * N + i;
      alto[k] = Math.max(alto[k]!, y);
    }
  }
  for (let k = 0; k < VUELTA; k++) if (!orilla[k]) orilla[k] = Math.max(orilla[(k + 1) % VUELTA]!, orilla[(k + VUELTA - 1) % VUELTA]!, .6);
  // Sand does not follow every notch: from one direction to the next the reach changes little, or the bank would have walls.
  for (let vez = 0; vez < VUELTA; vez++) for (let k = 0; k < VUELTA; k++) orilla[k] = Math.max(orilla[k]!, orilla[(k + 1) % VUELTA]! - .1, orilla[(k + VUELTA - 1) % VUELTA]! - .1);
  const redonda = orilla.map((o, k) => (o * 2 + orilla[(k + 1) % VUELTA]! + orilla[(k + VUELTA - 1) % VUELTA]!) / 4);
  return { alto, orilla: redonda, cima };
}
/** Height of the top at a point of the shape, in its own measures; 0 outside it. */
export function arribaDe({ alto }: Perfil, x: number, z: number): number {
  const u = (x + 1) * (N - 1) / 2, v = (z + 1) * (N - 1) / 2;
  if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return 0;
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  return (alto[k]! * (1 - a) + alto[k + 1]! * a) * (1 - b) + (alto[k + N]! * (1 - a) + alto[k + N + 1]! * a) * b;
}
const orillaDe = ({ orilla }: Perfil, a: number) => {
  const u = (a / (Math.PI * 2) + 1) * VUELTA - .5, i = Math.floor(u), t = u - i;
  return orilla[i % VUELTA]! * (1 - t) + orilla[(i + 1) % VUELTA]! * t;
};

/** Tones of the stones: dark basalt, grey mauve, rusty, tan sandstone and pale. */
const TONOS = ["#4e3e46", "#6b575b", "#7e4c3d", "#926a50", "#a37a60"];
export function tono(a: number, b: number): Color {
  return new Color(TONOS[Math.floor(a * TONOS.length) % TONOS.length]!).multiplyScalar(.88 + .22 * b);
}

/** Sand banked against one stone: `h` high where they touch, gone about `largo` further out. It never falls steeper than 33 degrees. */
export interface Banco { x: number; z: number; r: number; giro: number; h: number; largo: number; fase: number; p: Perfil }
/** Where the bank begins to fall, as part of the reach of the stone. */
const INICIA = .86;
/** Furthest the sand gets, as a multiple of `largo`, with its tail downwind. */
const ALARGA = 3.8;
const vuelve = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far the sand runs in each direction: short where the wind hits, a long tail behind, and never a clean circle. */
function corre(b: Banco, a: number): number {
  const c = Math.cos(vuelve(a - VIENTO));
  return b.largo * (1 - .4 * Math.max(0, -c) ** 2) * (1 + 1.8 * Math.max(0, c) ** 4) * (1 + .2 * Math.sin(3 * a + b.fase) + .12 * Math.sin(5 * a + b.fase * 2.3));
}
export function arena(b: Banco, x: number, z: number): number {
  const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
  if (d > b.r * 1.1 + b.largo * ALARGA) return 0;
  const a = Math.atan2(dz, dx);
  // The turn of an instance takes local angles to the world ones minus it. It starts to fall a little under the stone, so no shelf shows.
  const fuera = Math.max(0, d - orillaDe(b.p, a + b.giro) * b.r * INICIA), t = fuera / corre(b, a);
  return t >= 1 ? 0 : b.h * (1 - t) ** 2;
}

interface Puesta { r: Roca; m: Matrix4; tono: Color; y: number; banco: Banco | null; i: number }
/** Levels of detail: cuts on each edge and how far each one is used (metres). Stones she steps over skip the first. */
const NIVELES = [{ detalle: 11, hasta: 9 }, { detalle: 6, hasta: 24 }, { detalle: 3, hasta: Infinity }] as const;
/** Stones she steps over are only drawn this near. */
const CHICAS = 28;
const CUADRO = 2;

/** Many stones of several shapes drawn in one call. Returns the mesh and the number of each shape in it. */
export function lote(geos: readonly BufferGeometry[], cuantas: number, material: Material, guardar: Guardar): { malla: BatchedMesh; ids: number[] } {
  const malla = guardar(new BatchedMesh(Math.max(1, cuantas), geos.reduce((s, g) => s + g.getAttribute("position").count, 0), 0, material));
  const ids = geos.map((g) => malla.addGeometry(g));
  malla.sortObjects = false; malla.frustumCulled = false; malla.receiveShadow = true;
  return { malla, ids };
}

export class Pedregal {
  readonly grupo = new Group();
  private lotes: { malla: BatchedMesh; ids: number[] }[]; private puestas: Puesta[]; private cuadros = new Map<string, Puesta[]>(); private perfiles: Perfil[] = [];
  private x = NaN; private z = NaN;
  constructor(lista: readonly Roca[], private suelo: Suelo, material: Material, arenaMaterial: Material, guardar: Guardar) {
    const geos = FORMAS.map((_, f) => NIVELES.map((n) => tallar(f, n.detalle)));
    this.perfiles = geos.map((g) => perfil(g[1]!));
    const azar = azarDe(4099), q = new Quaternion(), qn = new Quaternion(), eje = new Vector3(0, 1, 0), arribaV = new Vector3(), v = new Vector3(), t = new Vector3();
    const enLosa = trazarLosas().flatMap((o) => [o.centro, ...o.borde]);
    this.puestas = lista.map((r) => {
      const p = this.perfiles[r.forma]!, e = Math.max(.25, r.r);
      arribaV.set(suelo(r.x - e, r.z) - suelo(r.x + e, r.z), 2 * e, suelo(r.x, r.z - e) - suelo(r.x, r.z + e)).normalize();
      // Small ones lie on the slope; big ones only lean with it.
      qn.setFromUnitVectors(eje, arribaV); if (r.choca) qn.slerp(new Quaternion(), .3);
      q.setFromAxisAngle(eje, r.giro).premultiply(qn);
      // Where the ground falls away, a big one sinks until its low side is buried; sand does not stay on a steep slope.
      let y = suelo(r.x, r.z);
      if (r.choca) {
        v.set(0, 1, 0).applyQuaternion(qn);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.cos(a) * r.r * .8, dz = Math.sin(a) * r.r * .8; y = Math.min(y, suelo(r.x + dx, r.z + dz) + (dx * v.x + dz * v.z) / v.y + r.r * r.chata * .08); }
        y -= r.r * .04;
      }
      const llano = Math.min(1, Math.max(0, (arribaV.y - .9) / .07)), h = llano * Math.min(.09, r.r * r.chata * p.cima * (.11 + .04 * azar()));
      const banco: Banco | null = r.r > .085 && h > .004 ? { x: r.x, z: r.z, r: r.r, giro: r.giro, p, h, largo: Math.max(.1, h * 10), fase: azar() * 6.283 } : null;
      // None on the paving: sand and slabs would cut through each other.
      const alcance = banco ? r.r * 1.1 + banco.largo * ALARGA : 0, limpio = !banco || !enLosa.some(([x, z]) => Math.hypot(x - r.x, z - r.z) < alcance);
      return { r, y, banco: limpio ? banco : null, i: 0, tono: tono(azar(), azar()), m: new Matrix4().compose(v.set(r.x, y, r.z), q, t.set(r.r, r.r * r.chata, r.r)) };
    });
    for (const o of this.puestas) {
      const alcance = o.banco ? o.r.r * 1.1 + o.banco.largo * ALARGA : o.r.r;
      for (let i = Math.floor((o.r.x - alcance) / CUADRO); i <= Math.floor((o.r.x + alcance) / CUADRO); i++)
        for (let j = Math.floor((o.r.z - alcance) / CUADRO); j <= Math.floor((o.r.z + alcance) / CUADRO); j++) {
          const k = `${i},${j}`, l = this.cuadros.get(k); if (l) l.push(o); else this.cuadros.set(k, [o]);
        }
    }
    // Two calls in all: the ones that stop her, which throw shadows, and the ones she steps over.
    this.lotes = [true, false].map((grande) => {
      const suyas = this.puestas.filter((o) => o.r.choca === grande), l = lote(geos.flatMap((g) => grande ? g : g.slice(1)), suyas.length, material, guardar);
      for (const o of suyas) { o.i = l.malla.addInstance(l.ids[o.r.forma * (grande ? 3 : 2)]!); l.malla.setMatrixAt(o.i, o.m); l.malla.setColorAt(o.i, o.tono); }
      l.malla.castShadow = grande; this.grupo.add(l.malla);
      return l;
    });
    geos.flat().forEach((g) => g.dispose());
    this.faldas(arenaMaterial, guardar);
  }
  /** The banks of sand, over the ground and in its own paint, in squares so that what is out of sight is not drawn. */
  private faldas(material: Material, guardar: Guardar): void {
    const trozos = new Map<string, Banco[]>(), PASO = .5, suelo = this.suelo;
    for (const { banco: b } of this.puestas) if (b) { const k = `${Math.floor(b.x / 32)},${Math.floor(b.z / 32)}`; const l = trozos.get(k); if (l) l.push(b); else trozos.set(k, [b]); }
    for (const lista of trozos.values()) {
      const pos: number[] = [], nor: number[] = [], hondo: number[] = [], indices: number[] = [];
      for (const b of lista) {
        const lados = b.r > .3 ? 40 : 20, inicio = pos.length / 3;
        // Rings: under the stone, its foot, and out to where the sand ends.
        const ANILLOS = [-1, 0, .2, .45, .72, 1];
        for (let i = 0; i < lados; i++) {
          const a = i / lados * Math.PI * 2, orilla = orillaDe(b.p, a + b.giro) * b.r * INICIA, largo = corre(b, a);
          ANILLOS.forEach((t, j) => {
            const d = t < 0 ? orilla * .6 : orilla + largo * t, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
            pos.push(x, suelo(x, z) + (j === ANILLOS.length - 1 ? -.006 : .003 + arena(b, x, z)), z);
            // Lit almost as the ground round it: at this low Sun the whole slope would show as a pale disc.
            const e = .03, gx = (suelo(x + PASO, z) - suelo(x - PASO, z)) / (2 * PASO) + .5 * (t > 0 && t < 1 ? (arena(b, x + e, z) - arena(b, x - e, z)) / (2 * e) : 0);
            const gz = (suelo(x, z + PASO) - suelo(x, z - PASO)) / (2 * PASO) + .5 * (t > 0 && t < 1 ? (arena(b, x, z + e) - arena(b, x, z - e)) / (2 * e) : 0), l = Math.hypot(gx, 1, gz);
            nor.push(-gx / l, 1 / l, -gz / l);
            // How sunken the ground is here, as `hondura` tells the ground: so that both take the same dust.
            const alrededor = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].reduce((s, [u, w]) => s + suelo(x + u!, z + w!), 0) / 8;
            hondo.push(Math.min(1, Math.max(0, (alrededor - suelo(x, z)) / .16)));
          });
        }
        const n = ANILLOS.length;
        for (let i = 0; i < lados; i++) for (let j = 0; j < n - 1; j++) {
          const a = inicio + i * n + j, c = inicio + (i + 1) % lados * n + j;
          indices.push(a, c, a + 1, a + 1, c, c + 1);
        }
      }
      const g = guardar(new BufferGeometry());
      g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute("aHondo", new BufferAttribute(new Float32Array(hondo), 1));
      g.setIndex(indices); g.computeBoundingSphere();
      const malla = new Mesh(g, material); malla.receiveShadow = true; this.grupo.add(malla);
    }
  }
  /** Each stone takes the detail its distance to her asks for. */
  seguir(x: number, z: number): void {
    if (Math.hypot(x - this.x, z - this.z) < 1.5) return;
    this.x = x; this.z = z;
    for (const o of this.puestas) {
      const grande = o.r.choca, { malla, ids } = this.lotes[grande ? 0 : 1]!, d = Math.hypot(o.r.x - x, o.r.z - z);
      if (!grande) { const se = d < CHICAS; malla.setVisibleAt(o.i, se); if (!se) continue; }
      // A small one needs fewer cuts than a big one seen from the same place.
      const visto = d / Math.min(1, .35 + o.r.r * 1.8), n = NIVELES.findIndex((l) => visto < l.hasta);
      malla.setGeometryIdAt(o.i, ids[grande ? o.r.forma * 3 + n : o.r.forma * 2 + Math.max(0, n - 1)]!);
    }
  }
  /** How much higher than the bare ground one stands here: on a bank of sand, or on a stone small enough to step on. */
  encima = (x: number, z: number): number => {
    const l = this.cuadros.get(`${Math.floor(x / CUADRO)},${Math.floor(z / CUADRO)}`);
    let h = 0;
    if (l) for (const { r, banco, y } of l) {
      if (banco) h = Math.max(h, arena(banco, x, z));
      if (r.choca) continue;
      const dx = x - r.x, dz = z - r.z;
      if (dx * dx + dz * dz >= r.r * r.r) continue;
      const c = Math.cos(r.giro), s = Math.sin(r.giro), top = arribaDe(this.perfiles[r.forma]!, (dx * c - dz * s) / r.r, (dx * s + dz * c) / r.r);
      if (top > 0) h = Math.max(h, y - this.suelo(r.x, r.z) + top * r.r * r.chata);
    }
    return h;
  };
}
