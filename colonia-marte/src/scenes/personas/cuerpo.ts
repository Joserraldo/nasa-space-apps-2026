/**
 * How the body carries skin and cloth. Each point follows its bones with dual quaternions, which keep the volume of a bent elbow or a turned
 * shoulder (Kavan and others, 2007). On top of that go the folds the cloth made when it was left to fall in five poses, and the small delay of loose cloth.
 */
import { Matrix4, Quaternion, Vector2, Vector3, type Bone, type Skeleton } from "three";
import type { Esqueleto } from "./esqueleto";
import { resorte, type Resorte } from "../llegada/fisica";

export const MAX_HUESOS = 72;
export interface Cuerpo {
  uDQ: { value: Float32Array };
  uReposo: { value: Matrix4 };
  /** Share of each kept pose, left and right: arm up, arm ahead, bent elbow; bent knee, raised thigh. */
  uBrazoI: { value: Vector3 }; uBrazoD: { value: Vector3 }; uPiernaI: { value: Vector2 }; uPiernaD: { value: Vector2 };
  /** How far loose cloth is left behind: trunk, arms, legs. */
  uAtras: { value: Vector3[] };
}
export const crearCuerpo = (): Cuerpo => ({
  uDQ: { value: new Float32Array(MAX_HUESOS * 8) }, uReposo: { value: new Matrix4() }, uBrazoI: { value: new Vector3() }, uBrazoD: { value: new Vector3() }, uPiernaI: { value: new Vector2() }, uPiernaD: { value: new Vector2() },
  uAtras: { value: Array.from({ length: 5 }, () => new Vector3()) },
});

/** Declarations and body of the vertex stage: leaves `cP` and `cN`, place and normal in the frame of the person. */
export const DEFORMA = {
  pars: /* glsl */`
uniform vec4 uDQ[${MAX_HUESOS * 2}]; uniform mat4 uReposo; uniform vec3 uBrazoI, uBrazoD; uniform vec2 uPiernaI, uPiernaD; uniform vec3 uAtras[5];
#ifdef PLIEGUES
attribute vec3 _da, _db, _dc, _na, _nb, _nc; attribute float _suelto;
#endif
vec3 gira(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`,
  cuerpo: /* glsl */`
  vec3 cP = (uReposo * vec4(position, 1.0)).xyz, cN = normalize(mat3(uReposo) * normal), cL = vec3(0.0);
  #ifdef PLIEGUES
    bool izq = cP.x < 0.0, pierna = cP.y < 0.575 && abs(cP.x) < 0.15;   // hanging sleeves reach down beside the hips
   
    vec3 k = pierna ? vec3(izq ? uPiernaI : uPiernaD, 0.0) : (izq ? uBrazoI : uBrazoD);
    cP += _da * k.x + _db * k.y + _dc * k.z; cN = normalize(cN + _na * k.x + _nb * k.y + _nc * k.z);
    cL = abs(_suelto) * (pierna ? uAtras[izq ? 3 : 4] : _suelto < 0.0 ? uAtras[izq ? 1 : 2] : uAtras[0]);
  #endif
  ivec4 h = ivec4(skinIndex + 0.5) * 2; vec4 a0 = uDQ[h.x], w = skinWeight;
  vec4 qr = a0 * w.x + uDQ[h.y] * w.y + uDQ[h.z] * w.z + uDQ[h.w] * w.w, qd = uDQ[h.x + 1] * w.x + uDQ[h.y + 1] * w.y + uDQ[h.z + 1] * w.z + uDQ[h.w + 1] * w.w;
  float cl = 1.0 / length(qr); qr *= cl; qd *= cl;
  cP = gira(qr, cP) + 2.0 * (qr.w * qd.xyz - qd.w * qr.xyz + cross(qr.xyz, qd.xyz)) + cL; cN = gira(qr, cN);`,
};

const suave = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** The poses in which the cloth was left to fall (pose_tela.py), as directions of the upper arm, and as angles. */
const POSE = { arriba: [.60, .74, -.30], delante: [.16, .08, -.98] } as const, CODO = 95 * Math.PI / 180, RODILLA = 100 * Math.PI / 180, CADERA = 80 * Math.PI / 180;

export class Ropa {
  readonly u = crearCuerpo();
  private readonly orden: number[];
  private readonly atras = Array.from({ length: 5 }, () => [0, 1, 2].map((): Resorte => ({ x: 0, v: 0 })));
  private readonly antes = Array.from({ length: 5 }, () => ({ p: new Vector3(), v: new Vector3(), hay: 0 }));
  private readonly bolsa: [Resorte, Resorte] = [{ x: 0, v: 0 }, { x: 0, v: 0 }];

  constructor(private readonly e: Esqueleto, esqueleto: Skeleton, private readonly pos: Vector3, private readonly rumbo: () => number) {
    if (esqueleto.bones.length > MAX_HUESOS) throw new Error(`person with ${esqueleto.bones.length} bones`);
    this.orden = esqueleto.bones.map((b: Bone) => e.i(b.name));
    // At rest every bone takes a stored point to the same place: that is the real size of the model.
    this.u.uReposo.value.multiplyMatrices(esqueleto.bones[0]!.matrixWorld, esqueleto.boneInverses[0]!);
  }
  private readonly tiene = (n: string) => this.e.nombres.includes(n);

  /** Bones that follow others: the forearm shares the turn of the wrist, the pack swings from its straps. Call after the pose. */
  seguir(dt: number): void {
    const e = this.e;
    for (const l of ["I", "D"]) {
      if (!this.tiene(`giro${l}`)) continue;
      _d.copy(e.R(`mano${l}`)).sub(e.R(`ante${l}`)).normalize();
      _q.copy(e.Q(`ante${l}`)).invert().multiply(e.Q(`mano${l}`));
      let g = 2 * Math.atan2(_d.x * _q.x + _d.y * _q.y + _d.z * _q.z, _q.w);
      g = Math.atan2(Math.sin(g), Math.cos(g));
      // Dual quaternions share the angle evenly from the elbow, where nothing turns, to the wrist.
      e.Q(`giro${l}`).copy(e.Q(`ante${l}`)).multiply(_q.setFromAxisAngle(_d, g));
      e.colocar(e.i(`giro${l}`));
    }
    const zonas = [e.P("pecho"), e.P("anteI"), e.P("anteD"), e.P("piernaI"), e.P("piernaD")], r = this.rumbo(), h = Math.max(dt, 1 / 240);
    zonas.forEach((z, i) => {
      const a = this.antes[i]!;
      _p.copy(z).applyAxisAngle(ARRIBA, r).add(this.pos);
      _v.copy(_p).sub(a.p).divideScalar(h);
      _a.copy(_v).sub(a.v).divideScalar(h).applyAxisAngle(ARRIBA, -r);
      // Two frames are needed to know a speed, three for how it changes; a jump of place is not a movement.
      const vale = dt > 0 && a.hay > 1 && _v.length() < 9;
      a.p.copy(_p); a.v.copy(_v); a.hay = _v.length() < 9 ? a.hay + 1 : 0;
      const s = this.atras[i]!, u = this.u.uAtras.value[i]!, tira = [_a.x, _a.y, _a.z];
      s.forEach((x, k) => resorte(x, vale ? -Math.max(-45, Math.min(45, tira[k]!)) : 0, 1100, 30, dt));
      u.set(s[0]!.x, s[1]!.x, s[2]!.x);
      const l = u.length();
      if (l > 1e-5) u.multiplyScalar(.014 * Math.tanh(l / .014) / l);
      if (i === 0 && this.tiene("mochila")) {
        resorte(this.bolsa[0], vale ? -Math.max(-12, Math.min(12, _a.y)) * 1.4 : 0, 150, 11, dt);
        resorte(this.bolsa[1], vale ? Math.max(-12, Math.min(12, _a.x)) * 1.0 : 0, 150, 11, dt);
        const m = e.Q("mochila").copy(e.Q("pecho"));
        m.multiply(_q.setFromAxisAngle(EJE_X, Math.max(-.02, Math.min(.10, this.bolsa[0].x)))).multiply(_q.setFromAxisAngle(EJE_Z, Math.max(-.07, Math.min(.07, this.bolsa[1].x))));
        e.colocar(e.i("mochila"));
      }
    });
    this.pliegues();
    this.huesos();
  }
  private pliegues(): void {
    const e = this.e, pecho = _q.copy(e.Q("pecho")).invert(), cadera = _r.copy(e.Q("cadera")).invert();
    for (const [l, s, brazo, pierna] of [["I", -1, this.u.uBrazoI.value, this.u.uPiernaI.value], ["D", 1, this.u.uBrazoD.value, this.u.uPiernaD.value]] as const) {
      const u0 = _d.copy(e.R(`ante${l}`)).sub(e.R(`brazo${l}`)).normalize(), u = _v.copy(e.P(`ante${l}`)).sub(e.P(`brazo${l}`)).normalize(), f = _p.copy(e.P(`mano${l}`)).sub(e.P(`ante${l}`)).normalize();
      const codo0 = _a.copy(e.R(`mano${l}`)).sub(e.R(`ante${l}`)).normalize().angleTo(u0), codo = f.angleTo(u);
      u.applyQuaternion(pecho);
      const cerca = (d: readonly [number, number, number]) => { _a.set(d[0] * s, d[1], d[2]).normalize(); return suave(1 - u.angleTo(_a) / Math.max(.2, u0.angleTo(_a))); };
      const x = cerca(POSE.arriba), y = cerca(POSE.delante), t = Math.max(1, x + y);
      brazo.set(x / t, y / t, suave((codo - codo0) / (CODO - codo0)));
      const m0 = _d.copy(e.R(`pierna${l}`)).sub(e.R(`muslo${l}`)).normalize(), m = _v.copy(e.P(`pierna${l}`)).sub(e.P(`muslo${l}`)).normalize(), k = _p.copy(e.P(`pie${l}`)).sub(e.P(`pierna${l}`)).normalize(), rodilla = k.angleTo(m);
      m.applyQuaternion(cadera);
      pierna.set(suave(rodilla / RODILLA), m.z < m0.z ? suave(m.angleTo(m0) / CADERA) : 0);
    }
  }
  private huesos(): void {
    const e = this.e, b = this.u.uDQ.value;
    // A turn has two names, q and -q. Each bone takes the one nearest to its parent, so a limb never blends the long way round.
    for (let i = 0; i < e.giro.length; i++) { const p = e.padre[i]!, q = e.giro[i]!; if (p >= 0 && q.dot(e.giro[p]!) < 0) q.set(-q.x, -q.y, -q.z, -q.w); }
    this.orden.forEach((i, k) => {
      const q = e.giro[i]!, t = _p.copy(e.reposo[i]!).applyQuaternion(q).negate().add(e.lugar[i]!), o = k * 8;
      b[o] = q.x; b[o + 1] = q.y; b[o + 2] = q.z; b[o + 3] = q.w;
      b[o + 4] = .5 * (t.x * q.w + t.y * q.z - t.z * q.y); b[o + 5] = .5 * (-t.x * q.z + t.y * q.w + t.z * q.x); b[o + 6] = .5 * (t.x * q.y - t.y * q.x + t.z * q.w); b[o + 7] = -.5 * (t.x * q.x + t.y * q.y + t.z * q.z);
    });
  }
}
const _p = new Vector3(), _v = new Vector3(), _a = new Vector3(), _d = new Vector3(), _q = new Quaternion(), _r = new Quaternion(), ARRIBA = new Vector3(0, 1, 0), EJE_X = new Vector3(1, 0, 0), EJE_Z = new Vector3(0, 0, 1);
