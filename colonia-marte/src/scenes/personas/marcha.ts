/**
 * How people go: whole steps made by an animator or recorded from people, turned to the proportions of her skeleton (pasos.json says who and with what licence). A step begins when
 * the right foot touches, and both sides of it are alike, so the left is the right half a step later. Nothing here knows of ground, size or gravity: piernas.ts fits
 * the legs to those, and andar.ts puts the rest of the body on them.
 */
import { Quaternion, Vector3 } from "three";
import datos from "./pasos.json";

export type Paso = "andar" | "trotar" | "atras" | "subir" | "bajar";
/** How much of each way of going there is in a step. They add up to one. */
export type Modo = Record<Paso, number>;
export interface Pierna { muslo: number; rodilla: number; pie: number; tobillo: number }
type Central = "cadera" | "cintura" | "pecho" | "cabeza"; type Par = "hombro" | "brazo" | "ante" | "mano"; export type Hueso = Central | Par;
interface Grabado { apoyo: number; muslo: number[]; rodilla: number[]; tobillo: number[]; pie: number[]; cuerpo: number[][]; giro: Record<string, Quaternion[]>; medio: Record<string, Quaternion> }

const N = datos.muestras, G = Math.PI / 180, PASOS = ["andar", "trotar", "atras", "subir", "bajar"] as const;
export const GRABADO = Object.fromEntries(PASOS.map((k) => {
  const p = datos.pasos[k], giro: Record<string, Quaternion[]> = {}, medio: Record<string, Quaternion> = {};
  for (const [h, v] of Object.entries(p.giro)) {
    const q = giro[h] = Array.from({ length: N }, (_, i) => new Quaternion(v[i * 4]!, v[i * 4 + 1]!, v[i * 4 + 2]!, v[i * 4 + 3]!).normalize()), s = [0, 0, 0, 0];
    for (const x of q) { const g = x.dot(q[0]!) < 0 ? -1 : 1; s[0]! += g * x.x; s[1]! += g * x.y; s[2]! += g * x.z; s[3]! += g * x.w; } medio[h] = new Quaternion(...(s as [number, number, number, number])).normalize();
  }
  return [k, { ...p, giro, medio }];
})) as unknown as Record<Paso, Grabado>;

/** Value of a curve at any moment of the step, smooth through its samples. */
export function en(c: readonly number[], f: number): number {
  const n = c.length, x = ((f % 1) + 1) % 1 * n, i = Math.floor(x), t = x - i, a = c[(i + n - 1) % n]!, b = c[i % n]!, d = c[(i + 1) % n]!, e = c[(i + 2) % n]!;
  return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
}
/** The leg at a moment told as `u`, share of the time down or of the time in the air: each way of going keeps its own proportion between both. */
export function pierna(m: Modo, abajo: boolean, u: number): Pierna {
  const r = { muslo: 0, rodilla: 0, pie: 0, tobillo: 0 }, v = Math.min(.9999, Math.max(0, u));
  for (const k of PASOS) { const w = m[k]; if (w <= .001) continue; const c = GRABADO[k], f = abajo ? v * c.apoyo : c.apoyo + v * (1 - c.apoyo); r.muslo += w * en(c.muslo, f) * G; r.rodilla += w * en(c.rodilla, f) * G; r.pie += w * en(c.pie, f) * G; r.tobillo += w * en(c.tobillo, f) * G; }
  return r;
}
/** How much of its way from behind to ahead the foot has done in the air, told by the angle of the line from hip to ankle. Each way of going is asked on its own: forwards and backwards do not cancel. */
export function parte(m: Modo, u: number): number {
  let r = 0, suma = 0; const v = Math.min(.9999, Math.max(0, u));
  for (const k of PASOS) { const w = m[k]; if (w <= .001) continue; const c = GRABADO[k], en1 = (x: number) => { const f = c.apoyo + x * (1 - c.apoyo), a = en(c.muslo, f) * G, b = a - en(c.rodilla, f) * G; return Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)); }, a = en1(0); r += w * (en1(v) - a) / (en1(.9999) - a); suma += w; }
  return suma > 0 ? r / suma : u;
}
const _a = new Quaternion(), _b = new Quaternion(), _m = new Quaternion(), UNO = new Quaternion();
/**
 * Turn of a bone of the trunk or of an arm at a moment of the step. `brio` makes the movement wider or smaller round its own middle, as going faster or slower does,
 * and `postura` says how much of the stance of those people is kept, for hers is her own.
 */
export function gesto(m: Modo, hueso: Hueso, lado: "I" | "D" | "", fase: number, brio: number, postura: number, salida: Quaternion): Quaternion {
  const izq = lado === "I", x = (((fase + (izq ? .5 : 0)) % 1) + 1) % 1 * N, i = Math.floor(x) % N, t = x - Math.floor(x), h = lado ? `${hueso}D` : hueso; let suma = 0; salida.identity();
  for (const k of PASOS) {
    const w = m[k]; if (w <= .001) continue; const c = GRABADO[k], q = c.giro[h]!; _a.copy(q[i]!).slerp(q[(i + 1) % N]!, t);
    _m.copy(c.medio[h]!).invert().premultiply(_a);                                    // what it does now, away from its middle
    if (_m.w < 0) _m.set(-_m.x, -_m.y, -_m.z, -_m.w); const an = 2 * Math.acos(Math.min(1, _m.w)), s = Math.sqrt(1 - Math.min(1, _m.w ** 2)); if (s > 1e-5) _m.setFromAxisAngle(_v.set(_m.x / s, _m.y / s, _m.z / s), an * brio);
    _b.copy(UNO).slerp(c.medio[h]!, postura).premultiply(_m); suma += w; salida.slerp(_b, w / suma);
  }
  if (izq) salida.set(salida.x, -salida.y, -salida.z, salida.w);
  return salida;
}
/** Where the hips are away from their even way: to the right, up and ahead, as shares of the leg. */
export function vaiven(m: Modo, fase: number, salida: Vector3): Vector3 {
  salida.set(0, 0, 0); const x = ((fase % 1) + 1) % 1 * N, i = Math.floor(x) % N, t = x - Math.floor(x);
  for (const k of PASOS) { const w = m[k]; if (w <= .001) continue; const a = GRABADO[k].cuerpo[i]!, b = GRABADO[k].cuerpo[(i + 1) % N]!; salida.x += w * (a[0]! + (b[0]! - a[0]!) * t); salida.y += w * (a[1]! + (b[1]! - a[1]!) * t); salida.z += w * (a[2]! + (b[2]! - a[2]!) * t); }
  return salida;
}
const _v = new Vector3();
