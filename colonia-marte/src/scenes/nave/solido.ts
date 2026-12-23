/**
 * What is solid in the ship: a grid of distances to the nearest surface, measured on the real model (docs/capturas/volumen.py in the visual repo).
 * Bags, drops, the child and the camera all ask here, so nothing goes through a crate, a console or a wall.
 */
import { Quaternion, Vector3 } from "three";

export interface Volumen { dato: Uint8Array; paso: number; origen: readonly [number, number, number]; n: readonly [number, number, number]; tope: number }
/** Something that drifts. `puntos` are small balls, in its own frame, that together have its shape. */
export interface Suelta { pos: Vector3; vel: Vector3; giro: Quaternion; spin: Vector3; radio: number; puntos?: readonly Vector3[]; grosor?: number; masa?: number }
export interface Gota extends Suelta { /** Wobble of the drop: how flat it is and how fast that changes. */ onda: { x: number; v: number } }
/** A round opening that can be shut. */
export interface Paso { z: number; radio: number; cerrado: boolean }

const _p = new Vector3(), _n = new Vector3(), _r = new Vector3(), _v = new Vector3(), _c = new Vector3(), _q = new Quaternion();

/** Balls that fill a box of these half sizes. */
export function cajaDe(x: number, y: number, z: number, grosor: number): Vector3[] {
  const ejes = [x, y, z].map((m) => { const l = Math.max(0, m - grosor), k = Math.max(1, Math.ceil(l * 2 / (grosor * 1.5))); return l < grosor * .25 ? [0] : Array.from({ length: k + 1 }, (_, i) => -l + (2 * l * i) / k); });
  return ejes[0]!.flatMap((a) => ejes[1]!.flatMap((b) => ejes[2]!.map((c) => new Vector3(a, b, c))));
}

export class Solido {
  constructor(private readonly v: Volumen, readonly puerta: Paso | null = null) {}

  /** Metres to the nearest surface; negative inside something. */
  distancia(p: Vector3): number {
    const { dato, paso, origen: o, n, tope } = this.v, [X, Y, Z] = n;
    const f = (a: number, max: number) => Math.min(max - 1.001, Math.max(0, a));
    const x = f((p.x - o[0]) / paso, X), y = f((p.y - o[1]) / paso, Y), z = f((p.z - o[2]) / paso, Z), i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k;
    const g = (u: number, w: number, s: number) => dato[(s * Y + w) * X + u]!;
    const plano = (s: number) => (g(i, j, s) * (1 - a) + g(i + 1, j, s) * a) * (1 - b) + (g(i, j + 1, s) * (1 - a) + g(i + 1, j + 1, s) * a) * b;
    let d = ((plano(k) * (1 - c) + plano(k + 1) * c) / 255) * 2 * tope - tope;
    const q = this.puerta;
    if (q?.cerrado) d = Math.min(d, Math.max(Math.abs(p.z - q.z) - .06, Math.hypot(p.x, p.y - 1.12) - q.radio));
    return d;
  }
  /** Way out of the nearest surface. */
  normal(p: Vector3, salida = new Vector3()): Vector3 {
    const h = .05, d = (x: number, y: number, z: number) => this.distancia(_p.set(p.x + x, p.y + y, p.z + z));
    salida.set(d(h, 0, 0) - d(-h, 0, 0), d(0, h, 0) - d(0, -h, 0), d(0, 0, h) - d(0, 0, -h));
    return salida.lengthSq() < 1e-10 ? salida.set(-p.x, 1.12 - p.y, 0).normalize() : salida.normalize();
  }
  /** Keeps a ball out of what is solid and gives back part of its speed. Returns how hard it touched. */
  bola(pos: Vector3, vel: Vector3, radio: number, rebote = .4): number {
    const falta = radio - this.distancia(pos);
    if (falta <= 0) return 0;
    this.normal(pos, _n);
    pos.addScaledVector(_n, Math.min(falta, .25));
    const v = -vel.dot(_n);
    if (v <= 0) return 0;
    vel.addScaledVector(_n, (1 + rebote) * v);
    return v;
  }
  /** A thing with shape: it touches with a corner, and the touch makes it turn. */
  cuerpo(s: Suelta, rebote = .45): number {
    if (!s.puntos) return this.bola(s.pos, s.vel, s.radio, rebote);
    const g = s.grosor ?? .06, inercia = .4 * s.radio * s.radio;
    let golpe = 0;
    for (const p of s.puntos) {
      _r.copy(p).applyQuaternion(s.giro);
      _c.copy(s.pos).add(_r);
      const falta = g - this.distancia(_c);
      if (falta <= 0) continue;
      this.normal(_c, _n);
      s.pos.addScaledVector(_n, Math.min(falta, .12));
      _r.addScaledVector(_n, -g);
      _v.crossVectors(s.spin, _r).add(s.vel);
      const v = -_v.dot(_n);
      if (v <= 0) continue;
      const brazo = _p.crossVectors(_r, _n), j = (1 + rebote) * v / (1 + brazo.lengthSq() / inercia);
      s.vel.addScaledVector(_n, j);
      s.spin.addScaledVector(brazo, j / inercia).multiplyScalar(.985);
      golpe = Math.max(golpe, v);
    }
    const w = s.spin.length();
    if (w > 5) s.spin.multiplyScalar(5 / w);
    return golpe;
  }
  /** How far a ball can go from `a` towards `b` before touching, from 0 to 1. */
  camino(a: Vector3, b: Vector3, radio: number): number {
    const largo = _v.copy(b).sub(a).length();
    if (largo < 1e-4) return 1;
    for (let t = 0; t < largo;) {
      const d = this.distancia(_c.copy(a).addScaledVector(_v, t / largo)) - radio;
      if (d < .008 && t > .12) return t / largo;
      t += Math.max(.03, d);
    }
    return 1;
  }
}

/** Two loose things, each with its shape. Speed is shared by mass and the touch makes both turn. Returns how hard. */
export function chocar(a: Suelta, b: Suelta, rebote = .4): number {
  if (a.pos.distanceTo(b.pos) > a.radio + b.radio + .12) return 0;
  const ma = a.masa ?? a.radio ** 3, mb = b.masa ?? b.radio ** 3, m = ma + mb, ga = a.puntos ? a.grosor ?? .06 : a.radio, gb = b.puntos ? b.grosor ?? .06 : b.radio, cero = [new Vector3()], ia = .4 * a.radio * a.radio, ib = .4 * b.radio * b.radio;
  let golpe = 0;
  for (const p of a.puntos ?? cero) for (const q of b.puntos ?? cero) {
    const ra = p.clone().applyQuaternion(a.giro), rb = q.clone().applyQuaternion(b.giro);
    _n.copy(b.pos).add(rb).sub(a.pos).sub(ra);
    const d = _n.length(), falta = ga + gb - d;
    if (falta <= 0 || d < 1e-6) continue;
    _n.divideScalar(d);
    a.pos.addScaledVector(_n, -falta * mb / m);
    b.pos.addScaledVector(_n, falta * ma / m);
    ra.addScaledVector(_n, ga);
    rb.addScaledVector(_n, -gb);
    _v.crossVectors(b.spin, rb).add(b.vel).sub(_c.crossVectors(a.spin, ra)).sub(a.vel);
    const v = -_v.dot(_n);
    if (v <= 0) continue;
    const ka = ra.cross(_n), kb = rb.cross(_n), j = (1 + rebote) * v / (1 / ma + 1 / mb + ka.lengthSq() / (ma * ia) + kb.lengthSq() / (mb * ib));
    a.vel.addScaledVector(_n, -j / ma);
    b.vel.addScaledVector(_n, j / mb);
    a.spin.addScaledVector(ka, -j / (ma * ia));
    b.spin.addScaledVector(kb, j / (mb * ib));
    golpe = Math.max(golpe, v);
  }
  return golpe;
}
/** A part of the body (a ball that moves at `vel`) pushes a thing away. Returns the push. */
export function empujar(s: Suelta, centro: Vector3, radio: number, vel: Vector3): number {
  const g = s.puntos ? s.grosor ?? .06 : s.radio, inercia = .4 * s.radio * s.radio;
  let golpe = 0;
  for (const p of s.puntos ?? [new Vector3()]) {
    _r.copy(p).applyQuaternion(s.giro);
    _n.copy(s.pos).add(_r).sub(centro);
    const d = _n.length(), falta = g + radio - d;
    if (falta <= 0 || d < 1e-6) continue;
    _n.divideScalar(d);
    s.pos.addScaledVector(_n, Math.min(falta, .08));
    const v = vel.dot(_n) - s.vel.dot(_n);
    if (v <= 0) continue;
    const brazo = _p.crossVectors(_r, _n), j = v * 1.25 / (1 + brazo.lengthSq() / inercia);
    s.vel.addScaledVector(_n, j);
    s.spin.addScaledVector(brazo, j / inercia);
    golpe = Math.max(golpe, v);
  }
  return golpe;
}
/** With nothing pushing, speed and spin stay as they are: only the cabin air takes a little. */
export function derivar(s: Suelta, dt: number, aire = .05): void {
  s.vel.multiplyScalar(Math.exp(-aire * dt));
  s.pos.addScaledVector(s.vel, dt);
  const w = s.spin.length();
  if (w > 1e-5) s.giro.premultiply(_q.setFromAxisAngle(_n.copy(s.spin).divideScalar(w), w * dt)).normalize();
}

/** The grid travels as a grey picture, one tile for each slice. */
export async function cargarVolumen(raiz = "/models/llegada/nave-volumen"): Promise<Volumen> {
  const [info, foto] = await Promise.all([
    fetch(`${raiz}.json`).then((r) => r.json() as Promise<{ paso: number; origen: [number, number, number]; n: [number, number, number]; columnas: number; tope: number }>),
    fetch(`${raiz}.png`).then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: "none" })),
  ]);
  const c = document.createElement("canvas"), [X, Y, Z] = info.n;
  c.width = foto.width; c.height = foto.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(foto, 0, 0);
  foto.close();
  const px = g.getImageData(0, 0, c.width, c.height).data, dato = new Uint8Array(X * Y * Z);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) dato[(k * Y + j) * X + i] = px[((Math.floor(k / info.columnas) * Y + j) * c.width + (k % info.columnas) * X + i) * 4]!;
  return { dato, paso: info.paso, origen: info.origen, n: info.n, tope: info.tope };
}
