/**
 * Rock of the south wall, after the scarps of the delta of Jezero (PIA24815): beds of uneven thickness, hard ones that stand out
 * over soft ones, joints that cut them into blocks, pieces fallen away, and angular boulders at the foot. A height field cannot
 * hang over itself, so this is its own surface in front of the ground of terreno.ts. All seeded.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noise } from "../../environment/noise";
import { aSenda, SITIOS, type Redondo } from "./recorrido";
import { altura, borde, frente, lados, PARED } from "./terreno";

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
const cota = (k: number, x: number) => { const c = CAPAS[k]!; return c.y + c.cae * (x - 5) + .14 * n(x / 6, k * 3.7, 1) + (c.inclinada ? .085 * (x - 5) * suave(1 - Math.abs(x - 5) / 22) : 0); };

/** Joints of one bed: far apart and of very uneven blocks. Returns which block, and how far the nearest joint is. */
function junta(x: number, k: number): { cual: number; a: number } {
  const ancho = 1.3 + 3.4 * noise(k * 2.3, .5, SEMILLA), u = x / ancho + n(x / 2.1, k, 2) * .9 + k * .37, i = Math.floor(u);
  return { cual: i, a: Math.min(u - i, i + 1 - u) * ancho };
}
/** The great cracks cross every bed, a little aslant. */
const rajadura = (x: number, y: number) => { const u = (x + y * .16 + n(x / 5, y / 3, 15) * 1.3 + n(y / .7, x / 9, 16) * .12) / 3.7; return Math.abs(u - Math.round(u)) * 3.7; };
const dado = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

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
      const capa = CAPAS[c]!, y0 = Math.max(piso, cota(c, x)), y1 = Math.max(y0 + .05, c + 1 < CAPAS.length ? cota(c + 1, x) : y0 + 1), e = y1 - y0;
      piso = y1;
      const { cual, a } = junta(x, c), suerte = dado(cual, c), rota = capa.sale > 0 && suerte > .88;
      // Each block stands out its own amount; some have fallen; the joint between two is a slot.
      const sale = (rota ? -.25 : capa.sale + (dado(c, cual) - .5) * .22) + n(x / 2.6, c * 5.1, 5) * .22, grieta = capa.sale > 0 && dado(cual, c + 40) > .35 ? .2 * (1 - suave(a / .16)) : 0;
      const t = capa.tono, sombra = Math.max(0, debajo - sale) * 1.2 + grieta * 2 + (capa.sale < 0 ? .3 : 0) + (rota ? .25 : 0);
      [[0, .10, .45], [.1, .01, .1], [.36, 0, 0], [.64, 0, 0], [.9, .02, 0], [1, .12, 0]].forEach(([f, mete, extra]) => {
        const y = y0 + e * f! + (f === 1 ? -.02 : 0) + n(x / .9, c * 7 + f!, 6) * Math.min(.06, e * .15);
        const rugoso = n(x / .55, y / .4, 7) * .11 + n(x / 1.6, y / .9, 8) * .17 + n(x / .2, y / .17, 9) * .03;
        // Where a great piece came away there is a hollow, and what is above it hangs.
        const hueco = suave((n(x / 3.3, y / 1.9, 17) + n(x / .9, y / .6, 18) * .25 - .28) / .09), raja = 1 - suave(rajadura(x, y) / .24);
        pon(y, -sale + grieta + mete! + rugoso + hueco * .85 + raja * .55, t, sombra + extra! * (capa.sale < 0 ? 1 : .3) + hueco * .3 + raja * .8);
      });
      // The ledge on top of this bed, broken at its back.
      const otra = c + 1 < CAPAS.length ? CAPAS[c + 1]!.sale : 0, medio = -(sale + otra) / 2 + .1 + n(x / .7, c, 10) * .12;
      pon(y1 - .012, medio, t, otra > sale ? .9 : 0);
      pon(y1 - .006, -Math.min(otra, sale) * .5 - otra * .5 + .12, t, otra > sale ? 1 : .25);
      debajo = otra;
    }
    pon(cima, .1, .5, 0); pon(cima + .02, .9, .5, 0); pon(cima - .25, 1.6, .5, 0); pon(cima - 1, 2.8, .5, .3);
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

/** Where each boulder rests: a quarter to half of it under the sand. */
export const asiento = (b: Bloque, suelo: (x: number, z: number) => number) =>
  Math.min(suelo(b.x, b.z), (suelo(b.x - b.r * .6, b.z) + suelo(b.x + b.r * .6, b.z)) / 2, (suelo(b.x, b.z - b.r * .6) + suelo(b.x, b.z + b.r * .6)) / 2) + b.r * b.chato * .16;

/** Sand banked against each large boulder, a little higher on the side of the wall, where it slides from. */
function arrimos(lista: readonly Bloque[], suelo: (x: number, z: number) => number, material: Material, guardar: Guardar): Mesh {
  const p: number[] = [], hondo: number[] = [], indices: number[] = [], lados_ = 18;
  for (const b of lista) {
    if (b.r < .3) continue;
    const de = p.length / 3, anillos = [[.6, .07], [.9, .03], [1.15, .006], [1.4, -.05]] as const;
    anillos.forEach(([d, h], a) => {
      for (let i = 0; i < lados_; i++) {
        const t = i / lados_ * Math.PI * 2, largo = b.r * d * (1 + .22 * n(i * .9, b.x, 14)), x = b.x + Math.cos(t) * largo, z = b.z + Math.sin(t) * largo;
        p.push(x, suelo(x, z) + h * b.r, z);
        hondo.push(0);
        if (a < anillos.length - 1) { const k = de + a * lados_ + i, q = de + a * lados_ + (i + 1) % lados_; indices.push(k, q, k + lados_, k + lados_, q, q + lados_); }
      }
    });
  }
  const g = guardar(new BufferGeometry());
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("aHondo", new BufferAttribute(new Float32Array(hondo), 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new Mesh(g, material);
  m.receiveShadow = true;
  return m;
}

/** The whole wall: two scarps, the fallen boulders and the sand against them. */
export function crearPared(suelo: (x: number, z: number) => number, roca: Material, arena: Material, guardar: Guardar): Group {
  const grupo = new Group(), lista = bloques(), m4 = new Matrix4(), giro = new Quaternion(), e = new Euler(), v = new Vector3(), talla = new Vector3();
  roca.shadowSide = DoubleSide;                                              // it is a sheet, open behind
  grupo.add(...mallas(escarpe(0, .2), 4, roca, guardar), ...mallas(escarpe(PARED.repisa, .55), 2, roca, guardar), arrimos(lista, suelo, arena, guardar));
  // All the boulders in two meshes. Small ones are simpler and throw no shadow: it would cost more than it shows.
  for (const grande of [true, false]) {
    const formas = rotas(grande ? 6 : 3), puestos = lista.filter((b) => b.choca === grande).map((b) => {
      const g = formas[b.forma]!.clone();
      g.setAttribute("aCapa", new BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(b.tono), 1));
      return g.applyMatrix4(m4.compose(v.set(b.x, asiento(b, suelo), b.z), giro.setFromEuler(e.set(b.vuelco, b.giro, b.vuelco * .6, "YXZ")), talla.set(b.r, b.r * b.chato, b.r)));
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
