/**
 * The face as one thing. Nothing in it moves alone: brows, lids, cheeks and mouth go together, each at its own pace.
 * After the breakdown that Julien Kaspar made of the expressions of Rain (Blender Studio, Stylized Character Workflow): a brow has three sections, each with its muscle, and both brows
 * are one line, so their inner ends always go together.
 */
export type Animo = "neutra" | "alegre" | "risa" | "sorprendida" | "preocupada" | "concentrada" | "curiosa";
/** Heights of a brow, from -1 to 1: next to the nose, the middle and the end. */
export type Ceja = readonly [number, number, number];
export interface Cara { izquierda: Ceja; derecha: Ceja; /** The brows come together. */ frunce: number; /** Below zero the corners go down. */ sonrie: number; /** An `o`: a tall oval, without a smile. */ redonda: number; /** The whole face of a surprise. It comes with the jaw at 1.75 times it: they are one shape. */ asombro: number; abre: number; /** The upper lid: above zero it comes down, below it opens wide. */ parpado: number }

const igual = (c: Ceja, resto: Omit<Cara, "izquierda" | "derecha">): Cara => ({ izquierda: c, derecha: c, ...resto });
export const EXPRESIONES: Record<Animo, Cara> = {
  neutra: { izquierda: [0, .14, .12], derecha: [0, 0, 0], frunce: 0, sonrie: .12, redonda: 0, asombro: 0, abre: 0, parpado: .08 },
  alegre: igual([.32, .46, .30], { frunce: 0, sonrie: .78, redonda: 0, asombro: 0, abre: .10, parpado: 0 }),
  risa: igual([.42, .56, .38], { frunce: 0, sonrie: 1.10, redonda: 0, asombro: 0, abre: .72, parpado: .06 }),
  sorprendida: igual([.98, 1.12, .92], { frunce: 0, sonrie: 0, redonda: 0, asombro: .92, abre: 1.61, parpado: -.20 }),
  preocupada: igual([.72, .26, -.38], { frunce: .55, sonrie: -.85, redonda: 0, asombro: 0, abre: .20, parpado: .02 }),
  concentrada: igual([-.70, -.30, .18], { frunce: .80, sonrie: -.32, redonda: 0, asombro: 0, abre: 0, parpado: .18 }),
  curiosa: { izquierda: [.18, .62, .60], derecha: [-.06, -.34, -.10], frunce: .15, sonrie: .38, redonda: 0, asombro: 0, abre: 0, parpado: .05 },
};

/** How much the middle of a brow may stand over the line between its ends: more, and it breaks into a peak. */
const ARCO = .34;
/** A word lifts the brows only as far as there is room: what the mood has already raised is not raised twice. */
export function alzar(c: Ceja, alza: number): [number, number, number] {
  const sube = (x: number, k: number) => x + alza * k * (1 - Math.max(0, Math.min(1, x))), a = sube(c[0], .55), b = sube(c[2], .50);
  return [a, Math.min(sube(c[1], .75), (a + b) / 2 + ARCO), b];
}

const CANALES = 12;
/** Radians for each second of each channel: brows and lids go first, the mouth comes after them. */
const PASO = [15, 15, 13, 15, 15, 13, 13, 9.5, 10.5, 10.5, 10.5, 17], FRENO = .74;
const lista = (c: Cara): number[] => [...c.izquierda, ...c.derecha, c.frunce, c.sonrie, c.redonda, c.asombro, c.abre, c.parpado];

/** Goes from one expression to the next like flesh: it starts soft, passes a little beyond and settles. */
export class Gestos {
  private readonly x = new Float64Array(CANALES);
  private readonly v = new Float64Array(CANALES);
  private meta: number[] = lista(EXPRESIONES.neutra);
  private nombre: Animo = "neutra";
  constructor() { this.x.set(this.meta); }
  get ahora(): Animo { return this.nombre; }
  poner(a: Animo, yaMismo = false): void {
    this.nombre = a;
    this.meta = lista(EXPRESIONES[a]);
    if (yaMismo) { this.x.set(this.meta); this.v.fill(0); }
  }
  paso(dt: number): void {
    // Short steps: a slow picture must not make the springs jump.
    for (let resta = Math.min(dt, .1); resta > 0; resta -= 1 / 120) {
      const h = Math.min(resta, 1 / 120);
      for (let i = 0; i < CANALES; i++) { const w = PASO[i]!; this.v[i]! += (w * w * (this.meta[i]! - this.x[i]!) - 2 * FRENO * w * this.v[i]!) * h; this.x[i]! += this.v[i]! * h; }
    }
  }
  get izquierda(): Ceja { return [this.x[0]!, this.x[1]!, this.x[2]!]; }
  get derecha(): Ceja { return [this.x[3]!, this.x[4]!, this.x[5]!]; }
  get frunce(): number { return this.x[6]!; }
  get sonrie(): number { return this.x[7]!; }
  get redonda(): number { return Math.max(0, this.x[8]!); }
  get asombro(): number { return Math.max(0, this.x[9]!); }
  get abre(): number { return Math.max(0, this.x[10]!); }
  get parpado(): number { return this.x[11]!; }
}
