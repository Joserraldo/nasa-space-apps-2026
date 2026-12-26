/**
 * Stones of the exterior, as around Perseverance (PIA24542): slabs, worn boulders, freshly split ones, vesicular basalt, ventifacts planed by
 * the wind and layered beds. Each shape is a ball cut by seeded planes, with worn edges, sunk between a quarter and a half, with sand
 * banked against it. Every shape keeps y = 0 at the ground and measures 1 across its widest half, as the collision does.
 */
import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import { mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { noise } from "../../environment/noise";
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
  poros?: number; capas?: boolean; estrias?: boolean;
}
export const FORMAS: readonly Molde[] = [
  { eje: [1.15, .55, .85], cortes: 7, cerca: .62, lejos: .95, gastado: .05, grano: .10, hundida: .38, fijos: [[0, 1, .08, .62], [0, -1, 0, .6]] },   // slab
  { eje: [1.05, .82, .95], cortes: 14, cerca: .72, lejos: .98, gastado: .22, grano: .10, hundida: .45 },                                            // worn boulder
  { eje: [1.0, .95, .85], cortes: 9, cerca: .48, lejos: .95, gastado: .025, grano: .09, hundida: .36, fijos: [[.78, .42, .1, .5]] },                 // split, angular
  { eje: [1.2, .78, .85], cortes: 8, cerca: .66, lejos: .94, gastado: .045, grano: .12, hundida: .40, fijos: [[1, .3, .15, .68], [-1, -.05, .3, .72], [.2, .15, 1, .62], [-.15, .1, -1, .66], [.25, 1, -.1, .56]] },   // block
  { eje: [1.05, .80, .95], cortes: 11, cerca: .66, lejos: .94, gastado: .09, grano: .09, hundida: .41, poros: 64 },                                 // vesicular
  { eje: [1.25, .70, .80], cortes: 5, cerca: .7, lejos: .98, gastado: .03, grano: .06, hundida: .34, estrias: true, fijos: [[-.62, .66, .42, .50], [-.62, .66, -.42, .50], [-.2, .98, 0, .60]] },   // ventifact
  { eje: [1.1, .80, .75], cortes: 8, cerca: .55, lejos: .92, gastado: .03, grano: .09, hundida: .37, fijos: [[-.45, .89, .05, .40], [.1, -1, 0, .5]] },   // wedge
  { eje: [1.15, .72, .90], cortes: 9, cerca: .66, lejos: .96, gastado: .035, grano: .07, hundida: .37, capas: true, fijos: [[0, 1, 0, .6]] },        // layered bed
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
  const poros = Array.from({ length: m.poros ?? 0 }, () => ({ n: new Vector3(azar() - .5, azar() * .8 - .2, azar() - .5).normalize(), a: .08 + .13 * azar() ** 2 }));
  const base = new IcosahedronGeometry(1, detalle); base.deleteAttribute("uv"); base.deleteAttribute("normal");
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
    k += r3(2.3, f) * m.grano * 1.5 + r3(5.5, f + 20) * m.grano * .8 + r3(12, f + 40) * m.grano * .3 - Math.max(0, .12 - Math.abs(r3(4, f + 80))) * m.grano * 1.6;
    // Chips along the edges.
    k -= borde * Math.max(0, r3(8, f + 60)) * .10;
    for (const { n, a } of poros) {
      const ang = Math.acos(Math.min(1, v.dot(n))); if (ang >= a * 1.25) continue;
      const t = Math.max(0, 1 - (ang / a) ** 2), labio = Math.max(0, 1 - Math.abs(ang / a - 1.05) * 5);
      k += labio * a * .06 - t * a * .42; hueco = Math.max(hueco, t);
    }
    if (m.estrias) {
      // Grooves that run along the wind, on the side that faces it.
      const barlovento = Math.min(1, Math.max(0, .35 - v.x)), onda = Math.abs(Math.sin((v.z * 11 + v.y * 5) + r3(3, 91) * 7));
      k -= barlovento * .03 * (1 - onda); hueco = Math.max(hueco, barlovento * (1 - onda) ** 3 * .35);
    }
    if (m.capas) {
      // Hard beds stick out and soft ones are eaten away.
      const h = v.y * k * m.eje[1] * 9.5 + r3(2.5, 97) * 1.6 + v.x * .9, onda = Math.sin(h) + .5 * Math.sin(h * 2.3 + 1), lados = 1 - Math.abs(v.y) ** 3;
      k += Math.tanh(onda * 2.5) * .055 * lados; hueco = Math.max(hueco, Math.max(0, -onda - .3) * .8 * lados);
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
  const fina = toCreasedNormals(g, .66);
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

/** Sand banked against one stone: `h` high where they touch, gone `largo` further out. It never falls steeper than 33 degrees. */
export interface Banco { x: number; z: number; r: number; giro: number; h: number; largo: number; p: Perfil }
/** Where the bank begins to fall, as part of the reach of the stone. */
const INICIA = .86;
/** Longest tail downwind, as a multiple of the width of the bank. */
const COLA = 1.7;
const vuelve = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function arena(b: Banco, x: number, z: number): number {
  const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
  if (d > b.r * 1.1 + b.largo * (1 + COLA)) return 0;
  const a = Math.atan2(dz, dx), sigue = Math.max(0, Math.cos(vuelve(a - VIENTO))) ** 3, contra = Math.max(0, -Math.cos(vuelve(a - VIENTO))) ** 2;
  // The turn of an instance takes local angles to the world ones minus it. It starts to fall a little under the stone, so no shelf shows.
  const fuera = Math.max(0, d - orillaDe(b.p, a + b.giro) * b.r * INICIA), t = fuera / (b.largo * (1 + COLA * sigue));
  // Higher on the side the wind hits; that fades under the stone, where every direction meets.
  return t >= 1 ? 0 : b.h * (1 + .35 * contra * Math.min(1, d / (b.r * .6))) * (1 - t) ** 1.6;
}

interface Puesta { r: Roca; m: Matrix4; tono: Color; y: number; banco: Banco | null }
/** Levels of detail: cuts on each edge and how far each one is used (metres). */
const NIVELES = [{ detalle: 11, hasta: 9 }, { detalle: 6, hasta: 24 }, { detalle: 3, hasta: Infinity }] as const;
/** Stones she steps over are only drawn this near. */
const CHICAS = 28;
const CUADRO = 2;

export class Pedregal {
  readonly grupo = new Group();
  private mallas: InstancedMesh[] = []; private puestas: Puesta[]; private cuadros = new Map<string, Puesta[]>(); private perfiles: Perfil[] = [];
  private x = NaN; private z = NaN;
  constructor(lista: readonly Roca[], private suelo: Suelo, material: Material, arenaMaterial: Material, guardar: Guardar) {
    const geos = FORMAS.map((_, f) => NIVELES.map((n) => guardar(tallar(f, n.detalle))));
    this.perfiles = geos.map((g) => perfil(g[1]!));
    const azar = azarDe(4099), q = new Quaternion(), qn = new Quaternion(), eje = new Vector3(0, 1, 0), arribaV = new Vector3(), v = new Vector3(), t = new Vector3();
    this.puestas = lista.map((r) => {
      const p = this.perfiles[r.forma]!, e = Math.max(.25, r.r);
      arribaV.set(suelo(r.x - e, r.z) - suelo(r.x + e, r.z), 2 * e, suelo(r.x, r.z - e) - suelo(r.x, r.z + e)).normalize();
      // Small ones lie on the slope; big ones only lean with it, and sink a little to hide their low side.
      qn.setFromUnitVectors(eje, arribaV); if (r.choca) qn.slerp(new Quaternion(), .3);
      q.setFromAxisAngle(eje, r.giro).premultiply(qn);
      // Where the ground falls away, a big one sinks until its low side is buried; sand does not stay on a steep slope.
      let y = suelo(r.x, r.z);
      if (r.choca) {
        v.set(0, 1, 0).applyQuaternion(qn);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.cos(a) * r.r * .8, dz = Math.sin(a) * r.r * .8; y = Math.min(y, suelo(r.x + dx, r.z + dz) + (dx * v.x + dz * v.z) / v.y + r.r * r.chata * .08); }
        y -= r.r * .04;
      }
      const llano = Math.min(1, Math.max(0, (arribaV.y - .9) / .07));
      const banco: Banco | null = r.r > .085 && llano > 0 ? { x: r.x, z: r.z, r: r.r, giro: r.giro, p, h: llano * Math.min(.13, r.r * r.chata * p.cima * (.19 + .12 * azar())), largo: 0 } : null;
      if (banco) banco.largo = Math.max(.07, banco.h * 3.5);
      return { r, y, banco, tono: tono(azar(), azar()), m: new Matrix4().compose(v.set(r.x, y, r.z), q, t.set(r.r, r.r * r.chata, r.r)) };
    });
    for (const o of this.puestas) {
      const alcance = o.banco ? o.r.r * 1.1 + o.banco.largo * (1 + COLA) : o.r.r;
      for (let i = Math.floor((o.r.x - alcance) / CUADRO); i <= Math.floor((o.r.x + alcance) / CUADRO); i++)
        for (let j = Math.floor((o.r.z - alcance) / CUADRO); j <= Math.floor((o.r.z + alcance) / CUADRO); j++) {
          const k = `${i},${j}`, l = this.cuadros.get(k); if (l) l.push(o); else this.cuadros.set(k, [o]);
        }
    }
    FORMAS.forEach((_, f) => NIVELES.forEach((_n, n) => {
      const cuantas = this.puestas.filter((o) => o.r.forma === f).length, malla = guardar(new InstancedMesh(geos[f]![n]!, material, Math.max(1, cuantas)));
      malla.setColorAt(0, new Color()); malla.count = 0; malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false;
      this.mallas.push(malla); this.grupo.add(malla);
    }));
    this.faldas(arenaMaterial, guardar);
  }
  /** The banks of sand, over the ground, in squares so that what is out of sight is not drawn. */
  private faldas(material: Material, guardar: Guardar): void {
    const trozos = new Map<string, Banco[]>(), PASO = .4, suelo = this.suelo;
    for (const { banco: b } of this.puestas) if (b) { const k = `${Math.floor(b.x / 24)},${Math.floor(b.z / 24)}`; const l = trozos.get(k); if (l) l.push(b); else trozos.set(k, [b]); }
    for (const lista of trozos.values()) {
      const pos: number[] = [], nor: number[] = [], rincon: number[] = [], hondo: number[] = [], indices: number[] = [];
      for (const b of lista) {
        const lados = b.r > .3 ? 40 : 20, inicio = pos.length / 3;
        // Rings: under the stone, its foot, and out to where the sand ends.
        const ANILLOS = [-1, 0, .12, .32, .58, 1];
        for (let i = 0; i < lados; i++) {
          const a = i / lados * Math.PI * 2, orilla = orillaDe(b.p, a + b.giro) * b.r * INICIA, largo = b.largo * (1 + COLA * Math.max(0, Math.cos(vuelve(a - VIENTO))) ** 3);
          ANILLOS.forEach((t, j) => {
            const d = t < 0 ? orilla * .6 : orilla + largo * t * (1 + .7 * (noise(i * .45, b.x * 3, 71) - .5) * (j > 2 ? 1 : 0)), x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
            pos.push(x, suelo(x, z) + (j === ANILLOS.length - 1 ? -.006 : .004 + arena(b, x, z)), z);
            const e = .025, gx = (suelo(x + PASO, z) - suelo(x - PASO, z)) / (2 * PASO) + (t > 0 && t < 1 ? (arena(b, x + e, z) - arena(b, x - e, z)) / (2 * e) : 0);
            const gz = (suelo(x, z + PASO) - suelo(x, z - PASO)) / (2 * PASO) + (t > 0 && t < 1 ? (arena(b, x, z + e) - arena(b, x, z - e)) / (2 * e) : 0), l = Math.hypot(gx, 1, gz);
            nor.push(-gx / l, 1 / l, -gz / l);
            rincon.push(j < 2 ? 1 : j === 2 ? .35 : 0);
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
      g.setAttribute("aHondo", new BufferAttribute(new Float32Array(hondo), 1)); g.setAttribute("aRincon", new BufferAttribute(new Float32Array(rincon), 1));
      g.setIndex(indices); g.computeBoundingSphere();
      const malla = new Mesh(g, material); malla.receiveShadow = true; this.grupo.add(malla);
    }
  }
  /** Each stone takes the detail its distance to her asks for. */
  seguir(x: number, z: number): void {
    if (Math.hypot(x - this.x, z - this.z) < 1.5) return;
    this.x = x; this.z = z;
    const n = this.mallas.map(() => 0);
    for (const o of this.puestas) {
      const d = Math.hypot(o.r.x - x, o.r.z - z);
      if (!o.r.choca && d > CHICAS) continue;
      // A small one needs fewer cuts than a big one seen from the same place.
      const visto = d / Math.min(1, .35 + o.r.r * 1.8), k = o.r.forma * NIVELES.length + NIVELES.findIndex((l) => visto < l.hasta), i = n[k]!++;
      this.mallas[k]!.setMatrixAt(i, o.m); this.mallas[k]!.setColorAt(i, o.tono);
    }
    this.mallas.forEach((m, k) => { m.count = n[k]!; m.visible = n[k]! > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; });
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
