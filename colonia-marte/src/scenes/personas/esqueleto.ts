/**
 * A body as joints. Every turn is written in the frame of the person (x right, y up, -z ahead), measured from the rest pose,
 * so a pose reads like a description: "the thigh points there, the palm looks left".
 */
import { Matrix4, Quaternion, Vector3 } from "three";

export type Lado = "I" | "D";
export interface Hueso { nombre: string; padre: string | null; reposo: Vector3 }
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _m = new Matrix4(), _q = new Quaternion(), _t = new Quaternion();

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
/** Turn of each phalanx, three for each finger; and of the thumb, across the palm and towards the fingers. */
export interface Cenido { dedos: readonly (readonly [number, number, number])[]; pulgar: readonly [number, number] }
/** The hand of the model rests with its fingers open like a fan, thirty-six degrees from first to last. A living one keeps them nearer: this is the share that is left. */
const ABANICO = .42;
/** A closed fist, joint by joint: knuckle 85 degrees, middle 100, tip 60. */
const GIROS = [1.48, 1.75, 1.05] as const;
/** The thumb of a fist: where each bone points (along the fingers, to the thumb side, out of the palm) and where its pad looks. It comes out of the palm, turns and lies across the first two fingers. */
const PULGAR = [[[22, -2, 22], [0, -.8, -1]], [[13, -10, 13], [0, -.2, -1]], [[2, -20, -3], [0, 0, -1]]] as const;
interface Ejes { eje: Vector3; opone: Vector3; /** Each finger bends in its own plane. */ propio: readonly Vector3[]; /** What each one comes back towards the middle, open and closed: in a fist they lie side by side. */ lado: readonly number[]; junto: readonly number[]; puno: readonly Quaternion[] }
const ejes = new WeakMap<Palma, Ejes>();
function ejesDe(e: Esqueleto, l: Lado, r: Palma): Ejes {
  let v = ejes.get(r);
  if (v) return v;
  const eje = new Vector3().crossVectors(r.dedos, r.palma).normalize(), opone = new Vector3().crossVectors(r.pulgar, r.palma).normalize(), abre = [0, 1, 2, 3].map((d) => { const u = e.R(`d${d}1${l}`).clone().sub(e.R(`d${d}0${l}`)); return Math.atan2(u.dot(r.pulgar), u.dot(r.dedos)); }), medio = (abre[1]! + abre[2]!) / 2;
  // Which way round the palm takes the fingers to the thumb.
  const signo = Math.sign(new Vector3().crossVectors(r.dedos, r.pulgar).dot(r.palma));
  const en = ([a, b, c]: readonly [number, number, number]) => new Vector3().addScaledVector(r.dedos, a).addScaledVector(r.pulgar, b).addScaledVector(r.palma, c).normalize();
  const hueso = [0, 1].map((k) => e.R(`p${k + 1}${l}`).clone().sub(e.R(`p${k}${l}`)).normalize()), yema0 = r.pulgar.clone().negate();
  const puno = PULGAR.map(([va, mira], k) => orientar(hueso[Math.min(k, 1)]!, yema0, en(va), en(mira)));
  const propio = abre.map((a) => new Vector3().crossVectors(new Vector3().addScaledVector(r.dedos, Math.cos(a)).addScaledVector(r.pulgar, Math.sin(a)), r.palma).normalize());
  v = { eje, opone, puno, propio, lado: abre.map((a) => -signo * (a - medio) * (1 - ABANICO)), junto: abre.map((a) => -signo * (a - medio) * 1.08) };
  ejes.set(r, v);
  return v;
}
/** How each finger closes, 0 open and 1 fist; the thumb closes across the palm. `cenido` says instead the turn of every phalanx, as `peso` goes to 1. */
export function cerrarDedos(e: Esqueleto, l: Lado, r: Palma, cierre: readonly [number, number, number, number], pulgar: number, cenido: Cenido | null = null, peso = 1): void {
  const mano = e.Q(`mano${l}`), { eje, opone, propio, lado, junto, puno } = ejesDe(e, l, r);
  for (let d = 0; d < 4; d++) {
    let suma = 0;
    const cerrado = Math.min(1, (cenido?.dedos[d]?.[0] ?? cierre[d]! * GIROS[0]) / GIROS[0]), al = lado[d]! + (junto[d]! - lado[d]!) * cerrado;
    for (let k = 0; k < 3; k++) {
      const suelto = cierre[d]! * GIROS[k]!, justo = cenido?.dedos[d]?.[k];
      suma += justo === undefined ? suelto : suelto + (justo - suelto) * peso;
      e.Q(`d${d}${k}${l}`).copy(mano).multiply(_q.setFromAxisAngle(r.palma, al)).multiply(_q.setFromAxisAngle(propio[d]!, suma));
    }
  }
  let suma = 0;
  for (let k = 0; k < 3; k++) {
    suma += FALANGES[k]!;
    const q = e.Q(`p${k}${l}`).identity().slerp(puno[k]!, Math.min(1, Math.max(0, pulgar)));
    if (cenido) q.slerp(_t.setFromAxisAngle(opone, suma * cenido.pulgar[0]).multiply(_q.setFromAxisAngle(eje, suma * cenido.pulgar[1])), peso);
    q.premultiply(mano);
  }
}
const FALANGES = [.55, .60, .70] as const;
/** Where the axis of a round thing rests in the hand, from the wrist: at the root of the fingers, its skin against the palm. */
export const enLaMano = (r: Palma, radio: number, salida = new Vector3()): Vector3 => salida.copy(r.dedos).multiplyScalar(.054).addScaledVector(r.palma, radio + CARNE);
/** Half the thickness of the palm and of a finger. */
const CARNE = .0135, YEMA = .0080;
/** Closes a hand round a cylinder that lies along the thumb side: each phalanx turns until it touches, and no further. */
export function cenir(e: Esqueleto, l: Lado, r: Palma, radio: number): Cenido {
  const { eje, propio, lado } = ejesDe(e, l, r), c = enLaMano(r, radio), m = e.R(`mano${l}`), lejos = (p: Vector3) => { const v = p.clone().sub(c); return v.addScaledVector(r.pulgar, -v.dot(r.pulgar)).length(); };
  const dedos = [0, 1, 2, 3].map((d) => {
    const nudo = [0, 1, 2].map((k) => e.R(`d${d}${k}${l}`)), giros: [number, number, number] = [0, 0, 0], p = nudo[0]!.clone().sub(m);
    let suma = 0;
    for (let k = 0; k < 3; k++) {
      const hueso = k < 2 ? nudo[k + 1]!.clone().sub(nudo[k]!) : nudo[2]!.clone().sub(nudo[1]!).multiplyScalar(.95), tope = [1.35, 1.65, 1.10][k]!, fin = (a: number) => hueso.clone().applyAxisAngle(propio[d]!, suma + a).applyAxisAngle(r.palma, lado[d]!).add(p);
      let a = 0;
      while (a < tope && lejos(fin(a + .02)) > radio + YEMA) a += .02;
      giros[k] = a;
      suma += a;
      p.copy(fin(0));
    }
    return giros;
  });
  // The thumb goes round the other side: of all its postures, the one that touches with the tip, crosses the most, and has no bone inside the thing.
  const { opone } = ejesDe(e, l, r), t = [0, 1, 2].map((k) => e.R(`p${k}${l}`)), tramos = [t[1]!.clone().sub(t[0]!), t[2]!.clone().sub(t[1]!), t[2]!.clone().sub(t[1]!).multiplyScalar(.9)], alto = c.dot(r.palma);
  let pulgar: [number, number] = [0, 0], nota = -Infinity;
  for (let a = -1.2; a <= 1.6; a += .1) for (let b = -.8; b <= 1.2; b += .1) {
    const p = t[0]!.clone().sub(m);
    let suma = 0, hondo = 0, d = 0;
    for (let k = 0; k < 3; k++) {
      suma += FALANGES[k]!;
      const h = tramos[k]!.clone().applyAxisAngle(eje, suma * b).applyAxisAngle(opone, suma * a);
      for (const u of [.5, 1]) { d = lejos(_c.copy(p).addScaledVector(h, u).clone()) - radio - YEMA; hondo = Math.max(hondo, -d); }
      p.add(h);
    }
    const n = -hondo * 400 - Math.abs(d) * 130 + Math.min(1.6, p.dot(r.palma) / alto) * .9 - .10 * (a * a + b * b);
    if (n > nota) { nota = n; pulgar = [a, b]; }
  }
  return { dedos, pulgar };
}
