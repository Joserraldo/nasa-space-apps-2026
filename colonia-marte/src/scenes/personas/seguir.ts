/**
 * A camera that goes behind the person. The stick is read from what the camera shows, and that reading is kept while the stick is held:
 * the person goes where it was asked, and the camera comes round behind without bending the way.
 */
const TAU = Math.PI * 2;
/** Shortest turn from b to a. */
export const vuelta = (a: number, b: number): number => { const d = (a - b) % TAU; return d > Math.PI ? d - TAU : d <= -Math.PI ? d + TAU : d; };

/** Metres behind her that make a calm picture. */
const AMPLIO = 1.45, ESTRECHO = 1.0;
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
  /** Heading with room that is being held, and the side it is reached by. */
  private busca: number | null = null;
  private rodeo = 0;

  /** What the stick asks for, as a direction of the place: `x` to +x and `y` to -z. */
  leer(x: number, y: number): { x: number; y: number } {
    if (Math.hypot(x, y) < .12) { this.angulo = null; return { x: 0, y: 0 }; }
    const a = Math.atan2(x, y);
    if (this.angulo === null || Math.abs(vuelta(a, this.angulo)) > .6) { this.lectura = this.rumbo; this.angulo = a; }
    const c = Math.cos(this.lectura), s = Math.sin(this.lectura);
    return { x: x * c - y * s, y: x * s + y * c };
  }
  /**
   * `pasillo` keeps the view near the axis of a corridor, where there is no room to look across.
   * `hay` tells how many metres are free behind her for a given heading. With a wall there the view does not shrink onto her: it goes round to where there is room.
   */
  seguir(dt: number, persona: number, anda: boolean, pasillo = true, hay?: (rumbo: number) => number): void {
    this.sostenido = anda ? this.sostenido + dt : 0;
    let meta = this.rumbo;
    // A short step toward the camera shows her face; only a walk that goes on brings the camera round.
    if (this.sostenido > .45) {
      if (pasillo) {
        if (Math.abs(vuelta(persona, this.extremo)) > 1.9) this.extremo = this.extremo === 0 ? Math.PI : 0;
        meta = this.extremo + .40 * vuelta(persona, this.extremo);
      } else meta = persona;
    }
    if (hay) meta = this.despejar(meta, hay);
    let d = vuelta(meta, this.rumbo);
    let empuje = 0;
    if (hay) {
      // Of the two ways round, the one that is open. It does not change its mind for a small difference.
      if (Math.abs(d) > .5) {
        const paso = (giro: number) => { let m = Infinity; for (let k = 1; k <= 7; k++) m = Math.min(m, hay(this.rumbo + giro * k / 7)); return Math.min(m, ESTRECHO); };
        const corto = Math.sign(d), a = paso(d), b = a < ESTRECHO ? paso(d - corto * TAU) : 0, sigue = this.rodeo || corto;
        this.rodeo = (sigue === corto ? b > a + .25 : a < b + .15) ? -corto : corto;
        if (this.rodeo * d < 0) d += this.rodeo * TAU;
      } else this.rodeo = 0;
      // Walls push the view away, the more the nearer they are.
      const falta = Math.max(0, ESTRECHO - hay(this.rumbo));
      if (falta > 0) empuje = 26 * falta * Math.max(-1, Math.min(1, (hay(this.rumbo + .4) - hay(this.rumbo - .4)) / .5));
    }
    if (!hay && Math.abs(d) > 2.7 && this.vel * d < 0) d -= Math.sign(d) * TAU;       // half a turn: keep going the way it began
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vel += (7.5 * Math.max(-1.6, Math.min(1.6, d)) + empuje - 5.2 * this.vel) * h;
      this.rumbo += this.vel * h;
      d -= this.vel * h;
    }
    this.rumbo = vuelta(this.rumbo, 0);
  }
  /** The wished heading if there is room for it; if not, the nearest one that has. */
  private despejar(meta: number, hay: (rumbo: number) => number): number {
    if (hay(meta) >= AMPLIO) { this.busca = null; return meta; }
    const nota = (r: number) => 1.5 * Math.min(AMPLIO + .1, hay(r)) - .20 * Math.abs(vuelta(r, meta)) - .16 * Math.abs(vuelta(r, this.rumbo));
    let mejor = this.busca ?? this.rumbo, n = nota(mejor) + (this.busca === null ? 0 : .30);
    for (let k = -8; k <= 9; k++) { const r = meta + k * (Math.PI / 9), m = nota(r); if (m > n) { n = m; mejor = r; } }
    return (this.busca = mejor);
  }
  /** Comes home to look along the corridor. */
  volver(dt: number): void { this.busca = null; this.rodeo = 0; this.extremo = 0; this.sostenido = 0; this.vel = 0; this.rumbo -= this.rumbo * Math.min(1, dt * 2.2); }
  /** Speed of the turn, radians per second. */
  get velocidad(): number { return this.vel; }
  /** At once, without a turn. */
  poner(rumbo: number): void { this.busca = null; this.rodeo = 0; this.rumbo = rumbo; this.vel = 0; this.angulo = null; this.sostenido = 0; this.extremo = Math.abs(vuelta(rumbo, 0)) > Math.PI / 2 ? Math.PI : 0; }
}
