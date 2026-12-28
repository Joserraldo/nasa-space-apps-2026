/**
 * What is solid in the ship: a grid of distances to the nearest surface, measured on the real model (docs/capturas/volumen.py in the visual repo).
 * Bags, drops, the child and the camera all ask here, so nothing goes through a crate, a console or a wall.
 */
import { Quaternion, Vector3 } from "three";

export interface Volumen { dato: Uint8Array; paso: number; origen: readonly [number, number, number]; n: readonly [number, number, number]; tope: number }
/** Something that drifts. `puntos` are small balls, in its own frame, that together have its shape. */
export interface Suelta { pos: Vector3; vel: Vector3; giro: Quaternion; spin: Vector3; radio: number; puntos?: readonly Vector3[]; grosor?: number; masa?: number }
export interface Gota extends Suelta { /** Wobble of the drop: how flat it is and how fast that changes. */ onda: { x: number; v: number } }
/** A door on a hinge above the opening: it swings away from the crew, towards +z, and rests under the ceiling. */
export interface Batiente { /** Height of the hinge. */ y: number; largo: number; /** Half its width. */ ancho: number; /** Turn once open, in radians. */ giro: number; /** From 0 (shut) to 1 (open). */ abre: number; /** The wheel on its near side: along the door, half its size and how far it stands out. */ rueda: { a: number; medio: number; sale: number } }
/** A round opening that can be shut. */
export interface Paso { z: number; radio: number; cerrado: boolean; hoja?: Batiente }
const GRUESO = .07;
/**
 * The door is solid while it swings, and so is all it has ahead: what floats there is moved out into the room before the door arrives. A plain slab
 * under the ceiling left a pocket above it, and a bag caught there was pushed through the ceiling. Negative inside.
 */
function batiente(h: Batiente, z: number, p: Vector3): number {
  if (h.abre <= 0) return Infinity;
  const g = h.giro * h.abre, c = Math.cos(g), s = Math.sin(g), dz = p.z - z, dy = p.y - h.y, delante = dz * c + dy * s, largo = dz * s - dy * c, x = Math.abs(p.x);
  const barre = Math.max(Math.hypot(dz, dy) - h.largo * Math.min(1, h.abre / .45), x - h.ancho, -(delante + GRUESO));
  const { a, medio, sale } = h.rueda, rueda = Math.max(Math.abs(largo - a) - medio, x - medio, -(delante + GRUESO + sale), delante);
  return Math.min(barre, rueda);
}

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
    if (q?.hoja) d = Math.min(d, batiente(q.hoja, q.z, p));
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
/** A part of the body: a capsule between two joints, each with its own speed, so a leg that kicks pushes more than one that rests. */
export interface Parte { a: Vector3; b: Vector3; radio: number; va: Vector3; vb: Vector3 }
const _t = new Vector3(), _w = new Vector3(), _k = new Vector3(), _g = new Quaternion();

/**
 * A part of the body and a thing push each other, the same on both sides: the thing leaves, and `ella` (the speed of the body, of mass `masa`) loses
 * what the thing took. Returns how hard; `n` tells from where to where.
 */
export function tropezar(s: Suelta, parte: Parte, masa: number, ella: Vector3, n = new Vector3()): number {
  const g = s.puntos ? s.grosor ?? .06 : s.radio, m = s.masa ?? s.radio ** 3, inercia = .4 * s.radio * s.radio;
  _t.copy(parte.b).sub(parte.a);
  const largo = _t.lengthSq();
  // Far away in one look: most things are.
  if (_w.copy(s.pos).sub(parte.a).lengthSq() > (Math.sqrt(largo) + parte.radio + s.radio + g + .1) ** 2) return 0;
  let golpe = 0;
  for (const p of s.puntos ?? [_k.set(0, 0, 0)]) {
    _r.copy(p).applyQuaternion(s.giro);
    _c.copy(s.pos).add(_r).sub(parte.a);
    const t = largo < 1e-9 ? 0 : Math.min(1, Math.max(0, _c.dot(_t) / largo));
    _n.copy(_c).addScaledVector(_t, -t);
    const d = _n.length(), falta = g + parte.radio - d;
    if (falta <= 0 || d < 1e-6) continue;
    _n.divideScalar(d);
    s.pos.addScaledVector(_n, Math.min(falta, .06));
    _r.addScaledVector(_n, -g);
    const v = _w.copy(parte.va).lerp(parte.vb, t).dot(_n) - _v.crossVectors(s.spin, _r).add(s.vel).dot(_n);
    if (v <= 0) continue;
    _p.crossVectors(_r, _n);
    const j = 1.2 * v / (1 / m + 1 / masa + _p.lengthSq() / (m * inercia));
    s.vel.addScaledVector(_n, j / m);
    s.spin.addScaledVector(_p, j / (m * inercia));
    ella.addScaledVector(_n, -j / masa);
    if (v > golpe) { golpe = v; n.copy(_n); }
  }
  return golpe;
}
/**
 * Arms that hold: a spring takes the thing to `meta`, and what it costs is taken from `ella`. A heavy thing starts late and keeps going when she stops.
 * `w` is how firm the arms are, `alcance` how far they give before they are fully stretched.
 */
export function sostener(s: Suelta, meta: Vector3, vMeta: Vector3, giro: Quaternion, giroV: number, dt: number, masa = Infinity, ella: Vector3 | null = null, w = 11, alcance = Infinity): void {
  const pasos = Math.max(1, Math.ceil(dt / .008)), h = dt / pasos, m = s.masa ?? s.radio ** 3, wg = Math.min(9, w);
  for (let i = 0; i < pasos; i++) {
    _t.copy(meta).addScaledVector(vMeta, -h * (pasos - 1 - i)).sub(s.pos).multiplyScalar(w * w).addScaledVector(_w.copy(vMeta).sub(s.vel), 1.7 * w).multiplyScalar(h);
    s.vel.add(_t);
    ella?.addScaledVector(_t, -m / masa);
    s.pos.addScaledVector(s.vel, h);
    _g.copy(s.giro).invert().premultiply(giro);
    if (_g.w < 0) _g.set(-_g.x, -_g.y, -_g.z, -_g.w);
    s.spin.addScaledVector(_k.set(_g.x, _g.y, _g.z), 2 * wg * wg * h).addScaledVector(_w.set(0, giroV, 0).sub(s.spin), Math.min(1, 1.9 * wg * h));
    const v = s.spin.length();
    if (v > 1e-5) s.giro.premultiply(_q.setFromAxisAngle(_n.copy(s.spin).divideScalar(v), v * h)).normalize();
  }
  _t.copy(s.pos).sub(meta);
  const lejos = _t.length();
  if (lejos <= alcance) return;
  _t.divideScalar(lejos);
  s.pos.addScaledVector(_t, alcance - lejos);
  const huye = _w.copy(s.vel).sub(vMeta).dot(_t);
  if (huye > 0) { const j = huye / (1 / m + 1 / masa); s.vel.addScaledVector(_t, -j / m); ella?.addScaledVector(_t, j / masa); }
}
/** A cord from `ancla` to a point of the thing (`nudo`, in its own frame): it does nothing until it is tight. */
export function atar(s: Suelta, nudo: Vector3, ancla: Vector3, vAncla: Vector3, largo: number): boolean {
  _r.copy(nudo).applyQuaternion(s.giro);
  _n.copy(s.pos).add(_r).sub(ancla);
  const d = _n.length();
  if (d <= largo) return false;
  _n.divideScalar(d);
  s.pos.addScaledVector(_n, largo - d);
  const v = _v.crossVectors(s.spin, _r).add(s.vel).sub(vAncla).dot(_n);
  if (v > 0) {
    const inercia = .4 * s.radio * s.radio, brazo = _p.crossVectors(_r, _n), j = -v / (1 + brazo.lengthSq() / inercia);
    s.vel.addScaledVector(_n, j);
    s.spin.addScaledVector(brazo, j / inercia);
  }
  return true;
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
