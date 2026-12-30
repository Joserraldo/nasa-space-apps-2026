/**
 * Turning a wheel by hand, as a person filmed doing it: one hand pulls down while the other pushes up; at the end of the pull the hands let go one at a
 * time and go back for more, so the wheel is always held. Pure rules, testable without drawing.
 */
export interface Tiron {
  /** Angle of each hand on the rim, from its own side of the wheel: positive is down for the right hand and up for the left one. */
  derecha: number;
  izquierda: number;
  /** How far each hand is off the rim on its way back, from 0 (closed on it) to 1. */
  sueltaD: number;
  sueltaI: number;
  /** Turn of the wheel since the beginning. */
  giro: number;
  /** Lean of the shoulders with the pull, from -1 to 1. */
  hombros: number;
}
/** Half of the arc of one pull, and how many pulls open the hatch. The last one ends holding the wheel, ready to push. */
export const ARCO = .74, TIRONES = 1.6;
const suave = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

/** `avance` goes from 0 to 1 while the key is held. */
export function tiron(avance: number): Tiron {
  const x = Math.min(1, Math.max(0, avance)) * TIRONES, n = Math.min(Math.floor(TIRONES), Math.floor(x)), u = x - n;
  const tira = suave(0, .58, u), a = -ARCO + 2 * ARCO * tira, vD = suave(.58, .80, u), vI = suave(.78, 1, u);
  return {
    derecha: a + (-ARCO - a) * vD, izquierda: a + (-ARCO - a) * vI, sueltaD: Math.sin(Math.PI * vD), sueltaI: Math.sin(Math.PI * vI),
    giro: (n + tira) * 2 * ARCO, hombros: Math.sin(Math.PI * Math.min(1, u / .58)) * .75 + a / ARCO * .35 * (1 - vD),
  };
}

/** The door: heavy, it only moves while it is pushed; then it goes on alone, slower and slower, until it rests under the ceiling. */
export class Hoja {
  /** From 0 (shut) to 1 (open). */
  x: number;
  v = 0;
  constructor(abierta: boolean) { this.x = abierta ? 1 : 0; }
  paso(dt: number, empuja: boolean): void {
    if (empuja) this.v += (.62 - this.v) * Math.min(1, dt * 2.6);
    else if (this.x > .02 && this.x < 1) this.v += (Math.max(.10, 1.05 * (1 - this.x)) - this.v) * Math.min(1, dt * 1.8);
    else this.v = 0;
    this.x = Math.min(1, this.x + this.v * dt);
  }
}
