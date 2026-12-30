/**
 * Perseverance, parked. The model is NASA's (tools/perseverance.py); what is here is how it stands and what is alive in it.
 * Its suspension is the real one: on each side a rocker holds the front wheel and a bogie with the other two, and a bar across the deck
 * makes one rocker go up as much as the other goes down. That is six freedoms (height, pitch, roll, the bar and two bogies) for six wheels,
 * so there is just one way to stand with all of them on the ground, and `posar` finds it. The front looks to -z.
 */
import { cargarLamina } from "../lamina";
import { BufferAttribute, BufferGeometry, Euler, Group, Mesh, SRGBColorSpace, Vector3, type Material, type MeshLambertMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { conNiveles } from "./niveles";
import { noise } from "../../environment/noise";
import { ROVER } from "./recorrido";
import { sobre } from "./rover";

type Suelo = (x: number, z: number) => number;
/** Metres. NASA gives wheels of 52.5 cm; the places are the ones of its model. The left is x < 0. */
export const RUEDA = .2625, HUNDE = .018;
const ANCHO = .168, BALANCIN = [.72, .885, -.21] as const, BOGIE = [.90, .665, .54] as const, CUELLO = [.545, 1.69, -.71] as const;
/** Front, middle and rear axle: across, up and along. */
export const EJES = [[1.0625, .2635, -1.095], [1.185, .2635, .09], [1.0625, .2635, 1.165]] as const;
export interface Postura { alto: number; cabeceo: number; rola: number; barra: number; bogies: [number, number] }
export interface Rueda { x: number; y: number; z: number }

/** A point of one side turned by its rocker and, past the bogie, by the bogie too. */
function deLado(p: Vector3, balancin: number, bogie: number, enBogie: boolean): Vector3 {
  if (enBogie) gira(p, BOGIE, bogie);
  return gira(p, BALANCIN, balancin);
}
function gira(p: Vector3, eje: readonly [number, number, number], a: number): Vector3 {
  const y = p.y - eje[1], z = p.z - eje[2], c = Math.cos(a), s = Math.sin(a);
  return p.set(p.x, eje[1] + y * c - z * s, eje[2] + y * s + z * c);
}
/** Where the six axles are in that posture: left and right of the front, of the middle and of the rear. */
export function ejes(q: Postura, x: number, z: number, rumbo: number): Rueda[] {
  const e = new Euler(q.cabeceo, rumbo, q.rola, "YXZ");
  return [0, 1, 2].flatMap((fila) => [-1, 1].map((lado) => {
    const [a, b, c] = EJES[fila]!, p = deLado(new Vector3(lado * a, b, c), -lado * q.barra, q.bogies[lado < 0 ? 0 : 1], fila > 0).applyEuler(e);
    return { x: x + p.x, y: q.alto + p.y, z: z + p.z };
  }));
}
/** Height of an axle over what the whole width of its wheel has below, a little sunk: it weighs a ton. */
const apoyo = (suelo: Suelo, r: Rueda, rumbo: number): number => {
  const s = Math.sin(rumbo), c = Math.cos(rumbo);
  return Math.max(...[-.13, 0, .13].map((l) => sobre(suelo, r.x + l * c, r.z - l * s, -s, -c, RUEDA))) - HUNDE;
};
export function posar(suelo: Suelo, x: number, z: number, rumbo: number): Postura {
  const v = [suelo(x, z), 0, 0, 0, 0, 0], lee = (a: readonly number[]): Postura => ({ alto: a[0]!, cabeceo: a[1]!, rola: a[2]!, barra: a[3]!, bogies: [a[4]!, a[5]!] });
  const falta = (a: readonly number[]) => ejes(lee(a), x, z, rumbo).map((r) => r.y - apoyo(suelo, r, rumbo));
  // Newton: how much each freedom moves each wheel, and the six equations solved at once.
  for (let vez = 0; vez < 12; vez++) {
    const f = falta(v);
    if (Math.max(...f.map(Math.abs)) < 1e-5) break;
    const m = f.map((d) => [0, 0, 0, 0, 0, 0, -d]), e = 1e-3;
    for (let k = 0; k < 6; k++) { const w = [...v]; w[k]! += e; falta(w).forEach((d, i) => { m[i]![k] = (d - f[i]!) / e; }); }
    for (let k = 0; k < 6; k++) {
      let p = k; for (let i = k + 1; i < 6; i++) if (Math.abs(m[i]![k]!) > Math.abs(m[p]![k]!)) p = i;
      [m[k], m[p]] = [m[p]!, m[k]!];
      for (let i = 0; i < 6; i++) if (i !== k) { const t = m[i]![k]! / m[k]![k]!; for (let j = k; j < 7; j++) m[i]![j]! -= t * m[k]![j]!; }
    }
    for (let k = 0; k < 6; k++) v[k]! += Math.max(-.2, Math.min(.2, m[k]![6]! / m[k]![k]!));
  }
  return lee(v);
}

/** Sand the wind has left against each wheel, over the ground: more behind than in front, and never steeper than sand can be (33 degrees). */
export function monton(x: number, z: number, ruedas: readonly Rueda[], rumbo: number): number {
  const s = Math.sin(rumbo), c = Math.cos(rumbo); let h = 0;
  for (const r of ruedas) {
    const dx = x - r.x, dz = z - r.z, u = dx * c - dz * s, w = dx * s + dz * c, lado = Math.max(0, Math.abs(u) - ANCHO), d = Math.hypot(lado, Math.max(0, Math.abs(w) - .10));
    // The wheel is open at its sides: there the sand is low, or it would fill it.
    if (d < .24) h = Math.max(h, (.050 + .017 * Math.tanh(w * 6)) * Math.min(1, .18 + Math.max(0, Math.abs(w) - .07) * 5.5) * (.75 + .5 * noise(x * 6, z * 6, 31)) * (1 - d / .24) ** 1.6);
  }
  return h;
}
/** Fine ground under the rover, laid over the coarse one, with that sand on it. */
export function lecho(suelo: Suelo, ruedas: readonly Rueda[], material: Material): Mesh {
  const [cx, cz] = ROVER.en, s = Math.sin(ROVER.rumbo), c = Math.cos(ROVER.rumbo), P = .04, nx = 84, nz = 92, p = new Float32Array((nx + 1) * (nz + 1) * 3), n = new Float32Array(p.length), v = new Vector3(), ix: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = (i - nx / 2) * P, w = (j - nz / 2) * P + .03, x = cx + u * c + w * s, z = cz - u * s + w * c, k = j * (nx + 1) + i, orilla = Math.min(1, Math.min(i, j, nx - i, nz - j) * P / .12);
    p.set([x, suelo(x, z) + .004 - .02 * (1 - orilla) + monton(x, z, ruedas, ROVER.rumbo), z], k * 3);
    // Lit as the ground around it, so nothing tells where one ends and the other begins.
    const m = (a: number, b: number) => monton(a, b, ruedas, ROVER.rumbo), e = .02;
    v.set(-(suelo(x + .4, z) - suelo(x - .4, z)) / .8 - (m(x + e, z) - m(x - e, z)) / (2 * e), 1, -(suelo(x, z + .4) - suelo(x, z - .4)) / .8 - (m(x, z + e) - m(x, z - e)) / (2 * e)).normalize().toArray(n, k * 3);
    if (i < nx && j < nz) ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("aHondo", new BufferAttribute(new Float32Array(p.length / 3), 1)); g.setAttribute("normal", new BufferAttribute(n, 3)); g.setIndex(ix);
  const m = new Mesh(g, material); m.receiveShadow = true; return m;
}

/** It notices her from here (metres), and turns its head no faster than this (radians per second). */
const NOTA = 9, GIRA = .38;
const corto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Perseverance {
  readonly raiz = new Group();
  readonly postura: Postura;
  readonly ruedas: Rueda[];
  private cuello = new Group(); private cabeza = new Group(); private vg = 0; private vi = 0; private espera = 4; private vuelta = 0; private meta = .35;
  private geos: BufferGeometry[] = []; private p = new Vector3();
  constructor(suelo: Suelo, private quieta = false) {
    const [x, z] = ROVER.en;
    this.postura = posar(suelo, x, z, ROVER.rumbo); this.ruedas = ejes(this.postura, x, z, ROVER.rumbo);
    this.raiz.position.set(x, this.postura.alto, z); this.raiz.rotation.set(this.postura.cabeceo, ROVER.rumbo, this.postura.rola, "YXZ");
    this.cuello.position.set(...CUELLO); this.cabeza.position.y = .15; this.cuello.add(this.cabeza); this.raiz.add(this.cuello);
  }
  async cargar(base: string, material: MeshLambertMaterial): Promise<this> {
    const [g, foto] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}perseverance.glb`), cargarLamina(`${base}perseverance-color.webp`)]);
    foto.colorSpace = SRGBColorSpace; foto.flipY = false; foto.anisotropy = 8; material.map = foto; material.needsUpdate = true;
    const malla = (n: string) => { const o = g.scene.getObjectByName(n) as Mesh, m = conNiveles(new Mesh(o.geometry, material), o); this.geos.push(o.geometry); m.name = n; m.castShadow = m.receiveShadow = true; return m; };
    const en = (h: Group, de: readonly number[], a: readonly number[], lado: number, m?: Mesh) => { h.position.set(lado * (a[0]! - de[0]!), a[1]! - de[1]!, a[2]! - de[2]!); if (m) h.add(m); return h; };
    this.raiz.add(malla("cuerpo"));
    const nada = [0, 0, 0];
    [-1, 1].forEach((lado, i) => {
      const n = lado < 0 ? "_i" : "_d", balancin = en(new Group(), nada, BALANCIN, lado, malla(`balancin${n}`)), bogie = en(new Group(), BALANCIN, BOGIE, lado, malla(`bogie${n}`));
      balancin.rotation.x = -lado * this.postura.barra; bogie.rotation.x = this.postura.bogies[i]!; balancin.add(bogie); this.raiz.add(balancin);
      EJES.forEach((e, fila) => {
        const r = malla("rueda"), h = en(new Group(), fila ? BOGIE : BALANCIN, e, lado, r);
        // One wheel for all: the ones on the right are its image in a mirror. Each stopped at a turn of its own.
        r.scale.x = -lado; r.rotation.x = 1.7 * fila + 2.3 * i; (fila ? bogie : balancin).add(h);
      });
    });
    this.cuello.add(malla("cuello")); this.cabeza.add(malla("cabeza"));
    return this;
  }
  /** Turn and tilt of its head, for the tests. */
  get mira(): { giro: number; alza: number } { return { giro: this.cuello.rotation.y, alza: this.cabeza.rotation.x }; }
  /** With her near, it looks at her face. Alone, it looks at one thing for a while and then at another. */
  paso(dt: number, ella: { x: number; y: number; z: number }): void {
    const p = this.raiz.worldToLocal(this.p.set(ella.x, ella.y + 1.15, ella.z)).sub(this.cuello.position), d = Math.hypot(p.x, p.z), cerca = d < NOTA;
    if (!cerca && !this.quieta && (this.espera -= dt) < 0) { this.vuelta++; this.espera = 7 + 5 * noise(this.vuelta * 1.7, 0, 3); this.meta = 2.6 * (noise(this.vuelta * 2.3, 9, 4) - .5) * 2; }
    const giro = cerca ? Math.max(-2.7, Math.min(2.7, corto(Math.atan2(-p.x, -p.z)))) : this.meta, alza = cerca ? Math.max(-.55, Math.min(.3, Math.atan2(p.y - .25, d))) : -.06;
    // Motors with little strength: it takes time to start, keeps one pace, and slows down before it gets there.
    const va = (h: number, v: number, a: number, m: number) => { const quiere = Math.max(-m, Math.min(m, (h - a) * 1.4)); return v + Math.max(-dt * .5, Math.min(dt * .5, quiere - v)); };
    this.vg = va(giro, this.vg, this.cuello.rotation.y, GIRA); this.vi = va(alza, this.vi, this.cabeza.rotation.x, GIRA * .5);
    this.cuello.rotation.y += this.vg * dt; this.cabeza.rotation.x += this.vi * dt;
  }
  dispose(): void { for (const g of this.geos) g.dispose(); }
}
