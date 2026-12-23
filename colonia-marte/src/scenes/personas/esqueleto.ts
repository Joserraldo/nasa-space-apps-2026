/**
 * A body as joints. Every turn is written in the frame of the person (x right, y up, -z ahead), measured from the rest pose,
 * so a pose reads like a description: "the thigh points there, the palm looks left".
 */
import { Matrix4, Quaternion, Vector3 } from "three";

export type Lado = "I" | "D";
export interface Hueso { nombre: string; padre: string | null; reposo: Vector3 }
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _m = new Matrix4(), _q = new Quaternion();

/** Turn that carries one pair of directions to another: `u` exactly, `h` as closely as it can. */
export function orientar(u0: Vector3, h0: Vector3, u: Vector3, h: Vector3, salida = new Quaternion()): Quaternion {
  const base = (d: Vector3, k: Vector3) => {
    _a.copy(d).normalize();
    _b.copy(k).addScaledVector(_a, -k.dot(_a)).normalize();
    _c.crossVectors(_a, _b);
    return new Quaternion().setFromRotationMatrix(_m.makeBasis(_a, _b, _c));
  };
  const q0 = base(u0, h0), q1 = base(u, h);
  return salida.copy(q1).multiply(q0.invert());
}

export class Esqueleto {
  readonly nombres: string[];
  readonly padre: Int16Array;
  readonly reposo: Vector3[];
  /** Turn from rest and present place of each joint, in the frame of the person. */
  readonly giro: Quaternion[];
  readonly lugar: Vector3[];
  readonly base = new Vector3();
  private readonly indice: Map<string, number>;

  constructor(huesos: readonly Hueso[]) {
    this.nombres = huesos.map((h) => h.nombre);
    this.indice = new Map(this.nombres.map((n, i) => [n, i]));
    this.padre = Int16Array.from(huesos, (h) => (h.padre === null ? -1 : this.indice.get(h.padre) ?? -1));
    this.reposo = huesos.map((h) => h.reposo.clone());
    this.giro = huesos.map(() => new Quaternion());
    this.lugar = huesos.map((h) => h.reposo.clone());
  }
  i(nombre: string): number {
    const k = this.indice.get(nombre);
    if (k === undefined) throw new Error(`skeleton without joint ${nombre}`);
    return k;
  }
  R(nombre: string): Vector3 { return this.reposo[this.i(nombre)]!; }
  P(nombre: string): Vector3 { return this.lugar[this.i(nombre)]!; }
  Q(nombre: string): Quaternion { return this.giro[this.i(nombre)]!; }
  largo(a: string, b: string): number { return this.R(a).distanceTo(this.R(b)); }
  /** Places one joint from its parent; parents always come first. */
  colocar(k: number): void {
    const p = this.padre[k]!;
    if (p < 0) this.lugar[k]!.copy(this.reposo[k]!).add(this.base);
    else this.lugar[k]!.copy(this.reposo[k]!).sub(this.reposo[p]!).applyQuaternion(this.giro[p]!).add(this.lugar[p]!);
  }
  todo(): void { for (let k = 0; k < this.nombres.length; k++) this.colocar(k); }

  /**
   * Two bones that must end at `meta`. `polo` says to which side the middle joint points.
   * The bones never stretch: a target out of reach leaves the limb straight toward it. Returns how far it fell short.
   */
  alcanzar(sup: string, inf: string, fin: string, meta: Vector3, polo: Vector3, polo0: Vector3): number {
    const s = this.i(sup), i = this.i(inf);
    this.colocar(s);
    const A = this.lugar[s]!, a = this.largo(sup, inf), b = this.largo(inf, fin);
    const hacia = _d.copy(meta).sub(A), l0 = hacia.length(), l = Math.min(Math.max(l0, Math.abs(a - b) + 1e-4), (a + b) * .9995);
    hacia.divideScalar(Math.max(l0, 1e-6));
    const x = (a * a - b * b + l * l) / (2 * l), alto = Math.sqrt(Math.max(0, a * a - x * x));
    const lado = new Vector3().copy(polo).addScaledVector(hacia, -polo.dot(hacia)).normalize();
    const u = new Vector3().copy(hacia).multiplyScalar(x).addScaledVector(lado, alto).normalize();
    const f = new Vector3().copy(hacia).multiplyScalar(l).addScaledVector(u, -a).normalize();
    const h = new Vector3().crossVectors(hacia, lado).normalize();
    const u0 = new Vector3().copy(this.R(inf)).sub(this.R(sup)).normalize(), f0 = new Vector3().copy(this.R(fin)).sub(this.R(inf)).normalize();
    const h0 = new Vector3().crossVectors(u0, polo0).normalize();
    orientar(u0, h0, u, h, this.giro[s]!);
    this.colocar(i);
    orientar(f0, h0, f, h, this.giro[i]!);
    this.colocar(this.i(fin));
    return Math.max(0, l0 - l);
  }
}

/** Directions of a hand at rest: along the fingers, toward the thumb, and out of the palm. */
export interface Palma { dedos: Vector3; pulgar: Vector3; palma: Vector3 }
export function palmaDe(e: Esqueleto, l: Lado): Palma {
  const dedos = e.R(`d10${l}`).clone().sub(e.R(`mano${l}`)).normalize(), pulgar = e.R(`d00${l}`).clone().sub(e.R(`d30${l}`));
  pulgar.addScaledVector(dedos, -pulgar.dot(dedos)).normalize();
  const palma = new Vector3().crossVectors(dedos, pulgar);
  if (palma.x * (l === "D" ? 1 : -1) > 0) palma.negate();
  return { dedos, pulgar, palma };
}
/** How each finger closes, 0 open and 1 fist; the thumb closes across the palm. */
export function cerrarDedos(e: Esqueleto, l: Lado, r: Palma, cierre: readonly [number, number, number, number], pulgar: number): void {
  const mano = e.Q(`mano${l}`), eje = new Vector3().crossVectors(r.dedos, r.palma).normalize(), opone = new Vector3().crossVectors(r.pulgar, r.palma).normalize();
  for (let d = 0; d < 4; d++) {
    let suma = 0;
    for (let k = 0; k < 3; k++) {
      suma += cierre[d]! * [1.25, 1.55, 1.05][k]!;
      e.Q(`d${d}${k}${l}`).copy(mano).multiply(_q.setFromAxisAngle(eje, suma));
    }
  }
  let suma = 0;
  for (let k = 0; k < 3; k++) {
    suma += pulgar * [.55, .60, .70][k]!;
    e.Q(`p${k}${l}`).copy(mano).multiply(_q.setFromAxisAngle(opone, suma * .8)).multiply(_q.setFromAxisAngle(eje, suma * .45));
  }
}
