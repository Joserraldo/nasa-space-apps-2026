/** One verb for everything: get near, look at it, hold. Chooses what is at hand and counts how long it has been held. Pure rules. */
import { Vector3 } from "three";

export interface Uso {
  id: string;
  /** Text of the action: `nave.uso.<clave>`. */
  clave: string;
  pos: Vector3;
  /** How near the chest must be. */
  radio: number;
  /** Seconds it must be held. */
  dura: number;
  /** It can be reached without facing it: she turns to it by herself. */
  alrededor?: boolean;
}
const _d = new Vector3();

/** The nearest thing that is in front; what is right beside her counts too. The one already in use keeps the turn. */
export function elegir(usos: readonly Uso[], pecho: Vector3, delante: Vector3, previo: string | null): Uso | null {
  let mejor: Uso | null = null, nota = Infinity;
  for (const u of usos) {
    const d = _d.copy(u.pos).sub(pecho).length(), frente = d < 1e-3 ? 1 : _d.divideScalar(d).dot(delante);
    if (d > u.radio * (u.id === previo ? 1.15 : 1) || (!u.alrededor && frente < .05 && d > .45)) continue;
    const n = d * (1.45 - .45 * frente) - (u.id === previo ? .12 : 0);
    if (n < nota) { nota = n; mejor = u; }
  }
  return mejor;
}

export class Mano {
  avance = 0;
  private id: string | null = null;
  private gastado = false;
  /** `apretada`: the key or the finger is down. Returns the action that has just been completed. */
  paso(dt: number, uso: Uso | null, apretada: boolean): Uso | null {
    if (!apretada) this.gastado = false;
    if (uso?.id !== this.id) { this.id = uso?.id ?? null; this.avance = 0; }
    if (!uso || !apretada || this.gastado) { this.avance = Math.max(0, this.avance - dt * 2.5); return null; }
    this.avance = Math.min(1, this.avance + dt / uso.dura);
    if (this.avance < 1) return null;
    this.avance = 0;
    this.gastado = true;      // one press, one action
    return uso;
  }
}
