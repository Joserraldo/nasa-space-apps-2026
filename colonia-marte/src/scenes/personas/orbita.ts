/**
 * Where the camera stands round a person: an angle, a height and a distance, each one eased by itself. The place is always built again from the three,
 * so a turn goes round her; easing the place itself draws a straight line, and that line went through her head.
 */
import { Vector3 } from "three";

/** From `a` towards `b`, how far a ball of this radius can go, from 0 to 1. */
export type Camino = (a: Vector3, b: Vector3, radio: number) => number;
/** Heights to choose from, as angles: behind the shoulders, over them, high, and from a little below. */
const ALTURAS = [.16, .42, .72, 1.0, -.18] as const, REPOSO = .16, BOLA = .12;
const _b = new Vector3();

export class Orbita {
  dist = 1.4;
  /** Angle over the horizon. */
  alto = REPOSO;
  private meta = REPOSO;
  private readonly centro = new Vector3();
  private nueva = true;

  /** `aire`: metres from a place to the nearest thing, below zero inside it. */
  constructor(private readonly camino: Camino, private readonly aire: (p: Vector3) => number, readonly techo = 1.98) {}
  private en(c: Vector3, rumbo: number, alto: number, d: number, salida: Vector3): Vector3 {
    const h = Math.cos(alto) * d;
    salida.set(c.x + Math.sin(rumbo) * h, c.y + Math.sin(alto) * d, c.z + Math.cos(rumbo) * h);
    return salida;
  }
  /** Metres free from `c` in that direction, up to `largo`. */
  libre(c: Vector3, rumbo: number, alto: number, largo: number): number {
    const techo = alto > 0 ? (this.techo - c.y) / Math.sin(alto) : Infinity, l = Math.min(largo, Math.max(.2, techo));
    return l * this.camino(c, this.en(c, rumbo, alto, l, _b).clone(), BOLA);
  }
  /** The best that can be had at this heading, whatever the height: what a wall leaves free. */
  hay(c: Vector3, rumbo: number, largo: number): number { return Math.max(this.libre(c, rumbo, REPOSO, largo), .92 * this.libre(c, rumbo, .72, largo)); }
  /** The next frame starts from the place itself, without a travel. */
  cortar(): void { this.nueva = true; }
  /** `corta` can shorten the distance for what is not a wall. Writes the place in `salida` and returns how near it had to come, from 0 to 1. */
  paso(dt: number, persona: Vector3, rumbo: number, giro: number, largo: number, salida: Vector3, corta?: (de: Vector3, a: Vector3) => number): number {
    const c = this.centro;
    if (this.nueva || c.distanceTo(persona) > 1.2) c.copy(persona); else c.lerp(persona, 1 - Math.exp(-dt * 9));
    // She is inside the room, and so is the middle of the orbit.
    let nota = -Infinity, mejor = this.meta;
    for (const a of ALTURAS) {
      const n = Math.min(1.5, this.libre(c, rumbo, a, largo), .08 + this.libre(c, rumbo + Math.sign(giro) * .30, a, largo)) - .34 * Math.abs(a - REPOSO) + (a === this.meta ? .14 : 0);
      if (n > nota) { nota = n; mejor = a; }
    }
    this.meta = mejor;
    this.alto += (this.meta - this.alto) * (this.nueva ? 1 : 1 - Math.exp(-dt * 4.5));
    // A little ahead of the turn too, so a corner is met by coming closer and not by a jump.
    const aqui = this.libre(c, rumbo, this.alto, largo), luego = this.libre(c, rumbo + giro * .16, this.alto, largo);
    let quiere = Math.min(aqui, luego);
    if (corta) quiere *= corta(c, this.en(c, rumbo, this.alto, Math.max(.3, quiere), _b).clone());
    this.dist += (quiere - this.dist) * (this.nueva ? 1 : 1 - Math.exp(-dt * (quiere < this.dist ? 6.5 : 2.6)));
    // Something thin may cross between them for a moment: that is let be. Being inside something is not.
    if (this.dist > aqui && this.aire(this.en(c, rumbo, this.alto, this.dist, _b)) < .09) this.dist = aqui;
    this.nueva = false;
    this.en(c, rumbo, this.alto, this.dist, salida);
    return 1 - Math.min(1, Math.max(0, (this.dist - .75) / .75));
  }
}
