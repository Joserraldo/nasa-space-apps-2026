/**
 * Rock of the south wall, after the scarps of the delta of Jezero (PIA24815): beds of uneven thickness, hard ones that stand out
 * over soft ones, joints that cut them into blocks, pieces fallen away, and angular boulders at the foot. A height field cannot
 * hang over itself, so this is its own surface in front of the ground of terreno.ts. All seeded.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noise } from "../../environment/noise";
import { aSenda, SITIOS, type Redondo } from "./recorrido";
import { altura, borde, CAMPO, frente, lados, PARED } from "./terreno";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
const SEMILLA = 4815;
const azarDe = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const n = (a: number, b: number, k: number) => noise(a, b, SEMILLA + k) * 2 - 1;
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** A bed: from `y` up to the next one; `sale` metres it stands out, `tono` from 0 to 1, `cae` metres of dip per metre of x. */
export interface Capa { y: number; sale: number; tono: number; cae: number; inclinada: boolean }
export const CAPAS: readonly Capa[] = (() => {
  const azar = azarDe(SEMILLA), r: Capa[] = [];
  for (let y = -.6, i = 0; y < 19; i++) {
    const dura = i % 2 === 0, grueso = dura ? .3 + 1.7 * azar() ** 1.7 : .12 + .5 * azar();
    r.push({ y, sale: dura ? .2 + .55 * azar() : -.34 + .22 * azar(), tono: azar(), cae: (azar() - .5) * .012, inclinada: i === 6 || i === 10 });
    y += grueso;
  }
  return r;
})();
// Each boundary wanders on its own, so a bed swells, thins and at times dies out.
const cota = (k: number, x: number) => { const c = CAPAS[k]!; return c.y + c.cae * (x - 5) + .42 * n(x / 7, k * 3.7, 1) + .12 * n(x / 1.9, k * 5.3, 19) + (c.inclinada ? .085 * (x - 5) * suave(1 - Math.abs(x - 5) / 22) : 0); };
const dado = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A joint: where it is at the foot of its bed, how it leans, which part of the bed it cuts (from 0 to 1) and how wide it gapes. */
interface Junta { x: number; ladeo: number; de: number; a: number; ancho: number }
/** Joints of each bed, very unevenly apart: some stretches have none for metres, others break into small blocks. */
const JUNTAS: readonly (readonly Junta[])[] = CAPAS.map((_, k) => {
  const azar = azarDe(SEMILLA + 101 + k * 37), r: Junta[] = [];
  for (let x = -50 + azar() * 3; x < 60; x += .35 + 7 * azar() ** 2.2) {
    const parte = azar(), corte = .3 + .5 * azar();
    r.push({ x, ladeo: (azar() - .5) * .9, de: parte < .25 ? corte : -.1, a: parte > .7 ? corte : 1.1, ancho: .07 + .16 * azar() ** 2 });
  }
  return r;
});
/** The great cracks cross several beds, each over its own height. */
const RAJAS = (() => {
  const azar = azarDe(SEMILLA + 61), r: { x: number; ladeo: number; y: number; alto: number; ancho: number }[] = [];
  for (let x = -48; x < 56; x += 1.8 + 6 * azar()) r.push({ x, ladeo: (azar() - .5) * .7, y: azar() * 13, alto: 1.2 + 4 * azar(), ancho: .12 + .22 * azar() });
  return r;
})();
function rajadura(x: number, y: number): number {
  let h = 0;
  for (const c of RAJAS) {
    const d = Math.abs(x - c.x - (y - c.y) * c.ladeo - n(y / .6, c.x, 16) * .18);
    if (d < c.ancho) h = Math.max(h, (1 - suave(d / c.ancho)) * suave((c.alto - Math.abs(y - c.y)) / .8));
  }
  return h;
}
/** The block of bed `k` at `x`, `f` of the way up: which one, and the distance to the nearest joint that cuts there. */
function bloqueDe(x: number, k: number, f: number): { cual: number; a: number; ancho: number } {
  let cual = 0, a = 9, ancho = .1;
  for (const j of JUNTAS[k]!) {
    if (f < j.de || f > j.a) continue;
    const d = x - j.x - (f - .5) * j.ladeo - n(f * 2.3, j.x, 2) * .12;
    if (d >= 0) cual++;
    if (Math.abs(d) < a) { a = Math.abs(d); ancho = j.ancho; }
  }
  return { cual, a, ancho };
}

/** Columns along x: close where she can come near. */
function columnas(fino: number): number[] {
  const r: number[] = [];
  for (let x = -47; x < 56;) { r.push(x); x += fino * (x > -9 && x < 21 ? 1 : x > -22 && x < 32 ? 2.2 : 4.2); }
  r.push(56);
  return r;
}

export interface Perfil { p: Float32Array; tono: Float32Array; hondo: Float32Array; filas: number }
/**
 * One scarp as columns of points that climb every bed: face, lip, ledge, and the underside of whatever hangs over the one below.
 * `dz` moves it back from the foot of the lower one.
 */
export function escarpe(dz: number, fino: number): Perfil & { xs: number[] } {
  const xs = columnas(fino), filas = CAPAS.length * 8 + 4, total = xs.length * filas;
  const p = new Float32Array(total * 3), tono = new Float32Array(total), hondo = new Float32Array(total);
  xs.forEach((x, i) => {
    const pie = frente(x) + dz + (dz ? n(x / 7, 3, 3) * 1.6 : 0), abajo = altura(x, pie - .3) - .9;
    // The top is the ground that waits behind, a little higher.
    const cima = Math.max(abajo, altura(x, frente(x) + dz + 5.2) + .3 + .25 * n(x / 1.7, 9, 4)), alto = cima - abajo, hay = suave((alto - .8) / 2.5) * suave(lados(x) * 3);
    let j = 0;
    const pon = (y: number, atras: number, t: number, h: number) => {
      const yy = Math.min(cima, Math.max(abajo, y)), k = i * filas + j++;
      // Set back as it climbs, about 70 degrees on the whole.
      p.set([x, yy, pie + 3.2 * (yy - abajo) / Math.max(1, alto) + atras * hay + (1 - hay) * 1.5], k * 3);
      tono[k] = t; hondo[k] = Math.min(1, Math.max(0, h));
    };
    let debajo = 0, piso = -99;
    for (let c = 0; c < CAPAS.length; c++) {
      const capa = CAPAS[c]!, y0 = Math.max(piso, cota(c, x)), y1 = Math.max(y0 + .03, c + 1 < CAPAS.length ? cota(c + 1, x) : y0 + 1), e = y1 - y0;
      piso = y1;
      // The far scarp and the high beds are calmer: fine steps there only turn into a tangle of lines.
      const calma = dz ? .45 : 1 - .35 * suave((y0 - 5) / 3), blanda = capa.sale < 0, t = capa.tono;
      let sale = 0;
      [[0, .10, .45], [.1, .01, .1], [.36, 0, 0], [.64, 0, 0], [.9, .02, 0], [1, .12, 0]].forEach(([f, mete, extra]) => {
        const { cual, a, ancho } = bloqueDe(x, c, f!), rota = !blanda && dado(cual, c) > .9;
        // Each block stands out its own amount; some have fallen. Soft beds are eaten back, unevenly.
        const fuera = (rota ? -.2 : capa.sale * (.55 + .45 * noise(x / 4.5, c * 2.9, SEMILLA + 20) * 2) + (dado(c, cual) - .5) * .3) + n(x / 2.6, c * 5.1, 5) * .22 - (blanda ? Math.max(0, n(x / .8, c * 9.1, 21)) * .45 + n(x / .23, y0 * 7, 22) * .07 : 0);
        sale = fuera * calma;
        const grieta = blanda || dz ? 0 : .22 * (1 - suave(a / ancho));
        // Some corners have dropped off.
        const esquina = !blanda && f! > .55 && a < .7 && dado(cual, c + 71) > .55 ? (1 - a / .7) * suave((f! - .55) / .4) : 0;
        const y = y0 + e * f! - esquina * e * .35 + (f === 1 ? -.02 : 0) + n(x / .9, c * 7 + f!, 6) * Math.min(.06, e * .15);
        const rugoso = (n(x / .55, y / .4, 7) * .11 + n(x / 1.6, y / .9, 8) * .17 + n(x / .2, y / .17, 9) * .03) * calma;
        // Where a great piece came away there is a hollow, and what is above it hangs.
        const hueco = suave((n(x / 3.3, y / 1.9, 17) + n(x / .9, y / .6, 18) * .25 - .28) / .09), raja = rajadura(x, y) * calma;
        const sombra = Math.max(0, debajo - sale) * 1.2 + grieta * 2 + (blanda ? .3 : 0) + (rota ? .25 : 0);
        pon(y, -sale + grieta + mete! + esquina * .3 + rugoso + hueco * .85 * calma + raja * .55, t, sombra + extra! * (blanda ? 1 : .3) + hueco * .3 + raja * .8);
      });
      // The ledge on top of this bed, broken at its back.
      const otra = (c + 1 < CAPAS.length ? CAPAS[c + 1]!.sale : 0) * calma, medio = -(sale + otra) / 2 + .1 + n(x / .7, c, 10) * .12;
      pon(y1 - .012, medio, t, otra > sale ? .9 : 0);
      pon(y1 - .006, -Math.min(otra, sale) * .5 - otra * .5 + .12, t, otra > sale ? 1 : .25);
      debajo = otra;
    }
    pon(cima, .1 + n(x / .9, 3, 23) * .3, .9, 0); pon(cima + .02, .9, .9, 0); pon(cima - .25, 1.6, .9, 0); pon(cima - 1, 2.8, .5, .3);
  });
  return { p, tono, hondo, filas, xs };
}

function mallas(s: ReturnType<typeof escarpe>, trozos: number, material: Material, guardar: Guardar): Mesh[] {
  const { p, tono, hondo, filas, xs } = s, trozo = Math.ceil(xs.length / trozos), r: Mesh[] = [];
  for (let de = 0; de < xs.length - 1; de += trozo) {
    const cols = Math.min(trozo + 1, xs.length - de), a = de * filas, b = a + cols * filas, indices: number[] = [];
    for (let i = 0; i < cols - 1; i++) for (let j = 0; j < filas - 1; j++) {
      const k = i * filas + j, q = k + filas;
      // Beds cut off by the ground or by the top have no area: they are not drawn.
      if (j < filas - 5 && p[(a + k) * 3 + 1] === p[(a + k + 1) * 3 + 1] && p[(a + q) * 3 + 1] === p[(a + q + 1) * 3 + 1]) continue;
      indices.push(k, k + 1, q, q, k + 1, q + 1);
    }
    const g = guardar(new BufferGeometry());
    g.setAttribute("position", new BufferAttribute(p.slice(a * 3, b * 3), 3));
    g.setAttribute("aCapa", new BufferAttribute(tono.slice(a, b), 1));
    g.setAttribute("aOculto", new BufferAttribute(hondo.slice(a, b), 1));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    r.push(m);
  }
  return r;
}

export interface Bloque extends Redondo { forma: number; giro: number; vuelco: number; chato: number; choca: boolean; tono: number }
/** Boulders fallen from the beds: in heaps, many small and few large (up to 1.5 m), at the foot and never on the clearing nor the ways. */
export function bloques(): Bloque[] {
  const azar = azarDe(SEMILLA + 11), r: Bloque[] = [], claro = SITIOS["pie-de-la-pared-sur"];
  const poner = (x: number, z: number, talla: number) => {
    const choca = talla > .14, f = frente(x);
    if (z > f - .25 - talla * .4) z = f - .25 - talla * .4 - azar() * .4;
    if (lados(x) < .25 || Math.hypot(x - claro.en[0], z - claro.en[1]) < claro.claro + talla + .6) return;
    if (choca && (aSenda(x, z) < 1.4 + talla || r.some((o) => o.choca && Math.hypot(o.x - x, o.z - z) < (o.r + talla) * .85))) return;
    r.push({ x, z, r: talla, forma: Math.floor(azar() * 7), giro: azar() * Math.PI * 2, vuelco: (azar() - .5) * .55, chato: .6 + azar() * .45, choca, tono: azar() });
  };
  // The great ones, where she can see them whole: fallen pieces of the hard beds, up to 1.5 m.
  for (const [x, atras, talla] of [[.6, 2.6, .75], [10.2, 3.1, .68], [-5.5, 2.2, .6], [14.5, 2, .72], [-14, 2.4, .7], [22, 2.8, .62]] as const) poner(x, frente(x) - atras, talla);
  for (let x = -38; x < 44; x += 1.8 + azar() * 2.8) {
    const cerca = x > -12 && x < 24, z = frente(x) - .8 - azar() * 2.6, grande = .45 + .3 * azar();
    poner(x, z, grande);
    for (let i = 0, cuantos = cerca ? 14 : 6; i < cuantos; i++) {
      const a = azar() * Math.PI * 2, d = grande + azar() ** 1.6 * 2.2;
      poner(x + Math.cos(a) * d * 1.3, z + Math.sin(a) * d * .8, .05 + (grande * .6) * azar() ** 2.6);
    }
  }
  return r;
}

/** Seven broken stones: a box cut by planes, with worn edges. The widest point measures 1, as the collision does. */
function rotas(trozos: number): BufferGeometry[] {
  const azar = azarDe(SEMILLA + 23), v = new Vector3(), corte = new Vector3();
  return Array.from({ length: 7 }, (_, f) => {
    const g = new BoxGeometry(2, 1.3, 1.7, trozos, trozos - 1, trozos), p = g.getAttribute("position"), cortes = Array.from({ length: 9 }, () => ({ n: new Vector3(azar() - .5, azar() - .35, azar() - .5).normalize(), d: .62 + azar() * .32 }));
    let ancho = 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (const c of cortes) { const sobra = v.dot(c.n) - c.d; if (sobra > 0) v.addScaledVector(corte.copy(c.n), -sobra); }
      // Thin beds of the stone itself, and small chips.
      const lecho = 1 + .07 * n(v.y * 7, f * 9, 12) + .06 * n((v.x + v.y) * 3.1, (v.z - v.y) * 3.1 + f * 5, 13);
      v.x *= lecho; v.z *= lecho;
      ancho = Math.max(ancho, Math.hypot(v.x, v.z));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.scale(1 / ancho, 1 / ancho, 1 / ancho);
    g.computeVertexNormals();
    g.setAttribute("aOculto", new BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => .55 * suave((-p.getY(i) + .05) * 2.6)), 1));
    return g;
  });
}

/** Where each boulder rests and how it leans: along the slope, about a third of it under the sand. */
export function asiento(b: Bloque, suelo: (x: number, z: number) => number): { y: number; normal: Vector3 } {
  const e = Math.max(.25, b.r * .8), gx = (suelo(b.x + e, b.z) - suelo(b.x - e, b.z)) / (2 * e), gz = (suelo(b.x, b.z + e) - suelo(b.x, b.z - e)) / (2 * e);
  return { y: suelo(b.x, b.z) - b.r * b.chato * .03, normal: new Vector3(-gx, 1, -gz).normalize() };
}

/**
 * Banks sand against the large boulders, in the ground grid itself (more on the side of the wall, where it slides from):
 * it fades to nothing with no edge, and she walks on what is seen.
 */
export function arrimar(y: Float32Array): Float32Array {
  const { x0, z0, paso, nx, nz } = CAMPO, claro = SITIOS["pie-de-la-pared-sur"], sube = new Float32Array(y.length);
  for (const b of bloques()) {
    if (b.r < .25) continue;
    const radio = b.r * 2.2;
    for (let j = Math.max(0, Math.ceil((b.z - radio - z0) / paso)); j < nz && z0 + j * paso <= b.z + radio; j++) for (let i = Math.max(0, Math.ceil((b.x - radio - x0) / paso)); i < nx && x0 + i * paso <= b.x + radio; i++) {
      const x = x0 + i * paso, z = z0 + j * paso, d = Math.hypot(x - b.x, z - b.z) / radio, fuera = suave((Math.hypot(x - claro.en[0], z - claro.en[1]) - claro.claro) / 1.5);
      if (d < 1) sube[j * nx + i] = Math.max(sube[j * nx + i]!, b.r * .24 * (1 - d * d) ** 2 * (z > b.z ? 1.35 : 1) * fuera);
    }
  }
  sube.forEach((h, k) => { y[k]! += h; });
  return y;
}

/** The whole wall: two scarps, the fallen boulders and the sand against them. */
export function crearPared(suelo: (x: number, z: number) => number, roca: Material, guardar: Guardar): Group {
  const grupo = new Group(), lista = bloques(), m4 = new Matrix4(), giro = new Quaternion(), e = new Euler(), ladera = new Quaternion(), arriba = new Vector3(0, 1, 0), v = new Vector3(), talla = new Vector3();
  roca.shadowSide = DoubleSide;                                              // it is a sheet, open behind
  grupo.add(...mallas(escarpe(0, .2), 4, roca, guardar), ...mallas(escarpe(PARED.repisa, .55), 2, roca, guardar));
  // All the boulders in two meshes. Small ones are simpler and throw no shadow: it would cost more than it shows.
  for (const grande of [true, false]) {
    const formas = rotas(grande ? 6 : 3), puestos = lista.filter((b) => b.choca === grande).map((b) => {
      const g = formas[b.forma]!.clone();
      g.setAttribute("aCapa", new BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(b.tono), 1));
      const { y, normal } = asiento(b, suelo);
      giro.setFromEuler(e.set(b.vuelco * .5, b.giro, b.vuelco * .3, "YXZ")).premultiply(ladera.setFromUnitVectors(arriba, normal));
      return g.applyMatrix4(m4.compose(v.set(b.x, y, b.z), giro, talla.set(b.r, b.r * b.chato, b.r)));
    });
    const malla = new Mesh(guardar(mergeGeometries(puestos)!), roca);
    malla.castShadow = grande;
    malla.receiveShadow = true;
    grupo.add(malla);
    for (const g of [...formas, ...puestos]) g.dispose();
  }
  return grupo;
}
/** Blocks of the wall she cannot walk through. */
export const solidosPared = (): Bloque[] => bloques().filter((b) => b.choca && borde(b.x, b.z) < b.r + 1);
