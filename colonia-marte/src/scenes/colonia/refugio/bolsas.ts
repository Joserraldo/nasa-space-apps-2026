/** The columns of bags: three cushions that swell with water, the lowest one rolled up until she pulls it down. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, type Material } from "three";
import { caja } from "../comun/formas";
import { tela } from "../comun/pintura";
import { en, HECHOS, Obra, type Hecho } from "../entrada/obra";
import { VIDRIO } from "./cuarto";
import { celda, type Columna } from "./estado";
import { ARRIBA, BARRA, BOLSA, CELDAS, COLUMNAS, enColumna, LLAVE } from "./medidas";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
const CORREA = tela("#c8b48a");
/** Clear film with a welded edge, as the water bags of the space station (NASA iss021e010366): empty it is pale and creased; with water behind it is darker, bluer and it shines. */
const PLASTICO: Hecho = { color: "#b3bab8", brillo: .55 }, LLENO: Hecho = { color: "#4f8cae", brillo: .9 }, RIBETE: Hecho = { color: "#7d9096", brillo: .4 }, ETIQUETA: Hecho = { color: "#e4e0d4", brillo: .1 };
/** How far the film stands out at (u, v), both from -1 to 1. Empty it hangs with soft folds; full it is round and heavier below. */
export function bulto(u: number, v: number, lleno: number): number {
  const c = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))), pliegue = (.006 * Math.sin(u * 13 + v * 1.7) + .005 * Math.abs(Math.sin(u * 9 - v * 6)) + .003 * Math.sin(u * 21 + v * 11)) * c, arruga = .006 * Math.cos(u * 22) * Math.abs(v) ** 3 * (1 - u ** 4);
  return (1 - lleno) * (.010 + pliegue) + lleno * (BOLSA.grueso / 2 * c * (1 - .10 * v) + arruga);
}
/** A piece of the face of a cushion between these u and v, `sobre` metres over it; its top edge is at y = 0. */
export function cojin(lleno: number, u0 = -1, u1 = 1, v0 = -1, v1 = 1, NU = 26, NV = 16, sobre = 0): BufferGeometry {
  const pos: number[] = [], ind: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = u0 + (u1 - u0) * i / NU, v = v0 + (v1 - v0) * j / NV; pos.push(u * BOLSA.ancho / 2, (v - 1) * BOLSA.alto / 2, bulto(u, v, lleno) + sobre); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; ind.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
function pieza(lleno: number): Obra {
  const o = new Obra(), { ancho, alto } = BOLSA; o.pon(cojin(lleno), lleno ? LLENO : PLASTICO);
  for (const y of [-.008, -alto + .008]) o.pon(caja(ancho, .018, .012, 0), RIBETE, en(0, y, .013)); for (const x of [-1, 1]) o.pon(caja(.018, alto - .036, .012, 0), RIBETE, en(x * (ancho / 2 - .008), -alto / 2, .013));
  // A label where the real ones have it, lying on the film.
  o.pon(cojin(lleno, -.64, -.38, .10, .42, 8, 5, .003), ETIQUETA);
  return o;
}
export function crearBolsas(material: Material, agua: Material, guardar: Guardar) {
  // One shape for all: empty, with full as its other end.
  const vacia = pieza(0).malla(material, guardar).geometry, llena = guardar(pieza(1).malla(material, guardar).geometry);
  vacia.morphAttributes.position = [llena.getAttribute("position") as BufferAttribute]; vacia.morphAttributes.normal = [llena.getAttribute("normal") as BufferAttribute];
  vacia.morphAttributes.color = [llena.getAttribute("color") as BufferAttribute];
  vacia.boundingSphere!.radius = .6;
  const barra = new Obra(); barra.pon(new CylinderGeometry(.012, .012, BOLSA.ancho - .04, 12), HECHOS.agarre, en(0, 0, 0, 0, 0, Math.PI / 2)); for (const x of [-1, 1]) barra.pon(new TorusGeometry(.020, .005, 6, 14), HECHOS.acero, en(x * .42, -.012, 0));
  for (const x of [-.32, .32]) barra.pon(caja(.03, .035, .028, .006), CORREA, en(x, .012, 0));
  const gBarra = barra.malla(material, guardar).geometry, rollo = guardar(new Obra().pon(new CylinderGeometry(1, 1, BOLSA.ancho - .05, 20), PLASTICO, en(0, 0, 0, 0, 0, Math.PI / 2)).malla(material, guardar).geometry);
  const mango = guardar(new Obra().pon(caja(.020, LLAVE.largo, .014, .006), HECHOS.roja, en(0, LLAVE.largo / 2 - .01, 0)).pon(new CylinderGeometry(.012, .012, .05, 10), HECHOS.acero, en(0, 0, -.02, Math.PI / 2)).malla(material, guardar).geometry);
  const nivel = guardar(new CylinderGeometry(.0095, .0095, 1, 8).translate(0, .5, 0));
  const malla = (g: BufferGeometry, m: Material = material) => { const x = new Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
  return COLUMNAS.map((a, i) => {
    const raiz = new Group(); raiz.position.set(...enColumna(i, 0, 0, 0)); raiz.rotation.y = a + Math.PI;
    const celdas = Array.from({ length: CELDAS }, (_, k) => { const m = malla(vacia); m.position.y = BOLSA.base + BOLSA.alto * (k + 1); m.updateMorphTargets(); raiz.add(m); return m; });
    const b = malla(gBarra), r = malla(rollo), ll = malla(mango), n = malla(nivel, agua); n.castShadow = false; ll.position.set(LLAVE.x, LLAVE.y, LLAVE.fuera); n.position.set(VIDRIO, BOLSA.base, .01); raiz.add(b, r, ll, n);
    return { raiz, poner(c: Columna) {
      const y = BARRA.arriba + (BARRA.abajo - BARRA.arriba) * c.baja, tapa = BOLSA.base + BOLSA.alto;
      celdas.forEach((m, k) => { m.morphTargetInfluences![0] = celda(c.agua, k); }); celdas[0]!.scale.y = Math.max(.02, (tapa - y) / BOLSA.alto);
      b.position.set(0, y, BARRA.fuera); const radio = Math.sqrt(.014 ** 2 + .0011 * (1 - c.baja)); r.visible = c.baja < .995; r.position.set(0, y + radio * .8, .006); r.scale.set(1, radio, radio);
      ll.rotation.z = Math.PI / 2 * (1 - c.llave); n.scale.y = Math.max(.001, (ARRIBA - BOLSA.base) * c.agua / CELDAS); n.visible = c.agua > .01;
    } };
  });
}
