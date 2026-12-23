/**
 * A camera that goes behind the person. The stick is read from what the camera shows, and that reading is kept while the stick is held:
 * the person goes where it was asked, and the camera comes round behind without bending the way.
 */
const TAU = Math.PI * 2;
/** Shortest turn from b to a. */
export const vuelta = (a: number, b: number): number => { const d = (a - b) % TAU; return d > Math.PI ? d - TAU : d <= -Math.PI ? d + TAU : d; };

/** How much the view must rise and look at the person herself, when walls leave it only `hay` metres of the `quiere` it wants. */
export const encima = (hay: number, quiere: number): number => { const t = Math.min(1, Math.max(0, (quiere - hay) / (quiere - .7))); return t * t * (3 - 2 * t); };

export class Seguidora {
  /** Heading of the view; 0 looks to -z and left is positive, as for the person. */
  rumbo = 0;
  private vel = 0;
  private lectura = 0;
  private angulo: number | null = null;
  private sostenido = 0;
  private extremo = 0;

  /** What the stick asks for, as a direction of the place: `x` to +x and `y` to -z. */
  leer(x: number, y: number): { x: number; y: number } {
    if (Math.hypot(x, y) < .12) { this.angulo = null; return { x: 0, y: 0 }; }
    const a = Math.atan2(x, y);
    if (this.angulo === null || Math.abs(vuelta(a, this.angulo)) > .6) { this.lectura = this.rumbo; this.angulo = a; }
    const c = Math.cos(this.lectura), s = Math.sin(this.lectura);
    return { x: x * c - y * s, y: x * s + y * c };
  }
  /** `pasillo` keeps the view near the axis of a corridor, where there is no room to look across. */
  seguir(dt: number, persona: number, anda: boolean, pasillo = true): void {
    this.sostenido = anda ? this.sostenido + dt : 0;
    let meta = this.rumbo;
    // A short step toward the camera shows her face; only a walk that goes on brings the camera round.
    if (this.sostenido > .45) {
      if (pasillo) {
        if (Math.abs(vuelta(persona, this.extremo)) > 1.9) this.extremo = this.extremo === 0 ? Math.PI : 0;
        meta = this.extremo + .40 * vuelta(persona, this.extremo);
      } else meta = persona;
    }
    let d = vuelta(meta, this.rumbo);
    if (Math.abs(d) > 2.7 && this.vel * d < 0) d -= Math.sign(d) * TAU;       // half a turn: keep going the way it began
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel += (7.5 * Math.max(-1.6, Math.min(1.6, d)) - 5.2 * this.vel) * h;
      this.rumbo += this.vel * h;
      d -= this.vel * h;
    }
    this.rumbo = vuelta(this.rumbo, 0);
  }
  /** Comes home to look along the corridor. */
  volver(dt: number): void { this.extremo = 0; this.sostenido = 0; this.vel = 0; this.rumbo -= this.rumbo * Math.min(1, dt * 2.2); }
  /** Speed of the turn, radians per second. */
  get velocidad(): number { return this.vel; }
  /** At once, without a turn. */
  poner(rumbo: number): void { this.rumbo = rumbo; this.vel = 0; this.angulo = null; this.sostenido = 0; this.extremo = Math.abs(vuelta(rumbo, 0)) > Math.PI / 2 ? Math.PI : 0; }
}
