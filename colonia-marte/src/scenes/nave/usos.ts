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
/** Metres of advantage of what the line on the picture asks for, when there are other things at hand. */
const PEDIDO = .8;

/** The nearest thing that is in front; what is right beside her counts too. Up and down count less: she rises or goes down by herself. The one already in use keeps the turn. */
export function elegir(usos: readonly Uso[], pecho: Vector3, delante: Vector3, previo: string | null, pedido: (id: string) => boolean = () => false): Uso | null {
  let mejor: Uso | null = null, nota = Infinity;
  for (const u of usos) {
    const d = _d.copy(u.pos).sub(pecho).setY((u.pos.y - pecho.y) * .6).length(), frente = d < 1e-3 ? 1 : _d.divideScalar(d).dot(delante);
    if (d > u.radio * (u.id === previo ? 1.15 : 1) || (!u.alrededor && frente < .05 && d > .45)) continue;
    const n = d * (1.45 - .45 * frente) - (u.id === previo ? .12 : 0) - (pedido(u.id) ? PEDIDO : 0);
    if (n < nota) { nota = n; mejor = u; }
  }
  return mejor;
}

export class Mano {
  avance = 0;
  /** She is on it: going there, reaching or already doing. */
  activo = false;
  /** Seconds since she set out for it. */
  va = 0;
  private id: string | null = null;
  private gastado = false;
  private antes = false;
  /** Short actions need one tap: she finishes them alone unless she is sent somewhere else. */
  private fijo = false;
  private andaba = false;
  /** `apretada`: the key or the finger is down. `llega`: the hands are already there; until then nothing happens at a distance. Returns the action that has just been completed. */
  paso(dt: number, uso: Uso | null, apretada: boolean, llega = true, mueve = false): Uso | null {
    const nueva = apretada && !this.antes;
    this.antes = apretada;
    if (!apretada) this.gastado = false;
    if (uso?.id !== this.id) { this.id = uso?.id ?? null; this.avance = 0; this.va = 0; this.fijo = false; }
    if (uso && nueva && uso.dura <= .6) this.fijo = true;
    // Only a new push calls it off: whoever taps while still flying ahead meant it.
    if (mueve && !this.andaba && !apretada) this.fijo = false;
    this.andaba = mueve;
    this.activo = Boolean(uso) && !this.gastado && (apretada || this.fijo);
    if (!uso || !this.activo) { this.avance = Math.max(0, this.avance - dt * 2.5); this.va = 0; return null; }
    this.va += dt;
    if (llega) this.avance = Math.min(1, this.avance + dt / uso.dura);
    if (this.avance < 1) return null;
    this.avance = this.va = 0;
    this.fijo = this.activo = false;
    this.gastado = apretada;      // one press, one action
    return uso;
  }
}
