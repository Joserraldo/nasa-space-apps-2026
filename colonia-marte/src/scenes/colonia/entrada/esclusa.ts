/** The airlock as a machine: the air, the needle that reads it, the valve, the two plug leaves and their dogs. No scene: the pieces read this state and draw it. */
import { PASO, PRESION, type Cual } from "./medidas";

export type Suceso = "silba" | "calla" | "iguala" | "cede" | "tope" | "suelta" | "traba" | "abre" | "cierra";
export type Orden = -1 | 0 | 1;
export type Puerta = {
  /** Turn of the hand wheel in radians: 0 with the dogs holding, GIRO_PUERTA with them free. Positive is the way that frees. */
  giro: number;
  /** 1 holding, 0 free. */
  seguros: number;
  /** 0 shut, 1 lying open. */
  abre: number;
};

/**
 * How much faster than real the air moves. NASA-STD-3001 (V2 6007) allows 93 kPa/min at most, so from vacuum to 70 kPa takes no less than 45 s;
 * here the whole way takes LLENADO seconds, this many times quicker.
 */
export const REAL_MINIMO = 45, LLENADO = 7.5, ACELERA_AIRE = REAL_MINIMO / LLENADO;
/** Orifice law, dp/dt = K sqrt(Δp), with K set so that the whole way takes LLENADO: quick at first, gentle at the end, and it does end. */
export const K_AIRE = 2 * Math.sqrt(PRESION.casa - PRESION.marte) / LLENADO;
/** Kilopascals across a shut leaf over which neither the wheel nor the child can move it. */
export const UMBRAL = 1;
/** Wheel of a leaf, from holding to free: a turn and a quarter, and how long the child takes. */
export const GIRO_PUERTA = 2.5 * Math.PI, TIEMPO_SEGUROS = 1.6;
/** What a stopped wheel gives before it stops dead, as a part of its whole travel. */
export const HOLGURA = .06;
/** Wheel of the valve: from shut to full in half a second; `GIRO_VALVULA` radians to each side. */
export const GIRO_VALVULA = .75 * Math.PI;
const VEL_VALVULA = 2;
/** The leaf is heavy (about 60 kg [S]): top speed and pick up, in openings per second. */
const HOJA_VEL = .30, HOJA_ACEL = .9, HOJA_FRENO = .85;
/** Needle of the gauge: a damped spring behind the true pressure. */
const AGUJA_W = 9, AGUJA_AMORTIGUA = .3;
/** The flow dies so gently that the needle would not bounce: the valve gives it this tap, kPa/s, as the two sides meet [D]. */
const AGUJA_GOLPE = 6;
const FIJO = 1 / 240;
/**
 * Which way she turns the valve: the air goes the way she does, in or out, however much there is by now. Only with nothing left to do that way is it the other one.
 * One rule for her hand, for what the key says and for what comes next.
 */
export const haciaDonde = (presion: number, saliendo: boolean): 1 | -1 => (saliendo ? (presion - PRESION.marte > UMBRAL ? -1 : 1) : PRESION.casa - presion > UMBRAL ? 1 : -1);
const otra = (c: Cual): Cual => (c === "afuera" ? "adentro" : "afuera");

type Hoja = Puerta & { meta: 0 | 1; vel: number; girando: boolean; topado: boolean; vuelve: number; salio: boolean };
const hoja = (seguros: 0 | 1, abre: 0 | 1): Hoja => ({ giro: (1 - seguros) * GIRO_PUERTA, seguros, abre, meta: abre, vel: 0, girando: false, topado: false, vuelve: -1, salio: false });

export class Esclusa {
  /** Kilopascals in the airlock. */
  presion: number = PRESION.marte;
  /** What the gauge shows, in kPa: it follows with some weight and stays within 0 to PRESION.tope. */
  aguja: number = PRESION.marte;
  /** What the valve was told: -1 let out, 0 shut, 1 let in. */
  valvula: Orden = 0;
  /** Where its wheel really is, -1 to 1. */
  volante = 0;
  /** Air running through the valve now. */
  silbando = false;
  /** How fast whoever moves a leaf can follow it, 0 to 1: its top speed is this much of its own. */
  ritmo = 1;
  ocurre: ((s: Suceso, cual?: Cual) => void) | undefined;
  readonly puertas: Readonly<Record<Cual, Readonly<Puerta>>>;
  private readonly hojas: Record<Cual, Hoja>;
  private velAguja = 0;
  private igual = true;

  /** She comes in from outside: the outer leaf open, the inner one dogged and the airlock without air. */
  constructor() { this.puertas = this.hojas = { afuera: hoja(0, 1), adentro: hoja(1, 0) }; }

  /** As it was left another day: at most one leaf open, and the air that goes with it. */
  dejar(presion: number, afuera: boolean, adentro: boolean): void {
    this.hojas.afuera = hoja(afuera ? 0 : 1, afuera ? 1 : 0); this.hojas.adentro = hoja(adentro ? 0 : 1, adentro ? 1 : 0);
    this.presion = this.aguja = afuera ? PRESION.marte : adentro ? PRESION.casa : Math.min(PRESION.casa, Math.max(PRESION.marte, presion)); this.valvula = 0; this.volante = this.velAguja = 0;
  }
  /** Kilopascals that push a leaf onto its seal. */
  diferencia(cual: Cual): number { return cual === "afuera" ? this.presion - PRESION.marte : PRESION.casa - this.presion; }
  /** Newtons with which the air holds a leaf shut. */
  fuerza(cual: Cual): number { return this.diferencia(cual) * 1000 * Math.PI * PASO.radio * PASO.radio; }

  girarValvula(hacia: Orden): void { this.valvula = hacia; }

  /** Call every frame while her hands move the wheel: `sentido` 1 dogs the leaf, -1 frees it. */
  girar(cual: Cual, sentido: -1 | 1, dt: number): void {
    const p = this.hojas[cual], o = this.hojas[otra(cual)];
    if (!(dt > 0)) return;
    p.girando = true;
    const antes = p.seguros;
    // Stops: dogs cannot go out on an open leaf; they cannot come back with the other leaf free (mechanical interlock) or with air on the leaf.
    const trabada = sentido > 0 ? p.abre > 0 : o.seguros < 1 - HOLGURA - 1e-9 || (p.abre === 0 && this.diferencia(cual) > UMBRAL);
    let s = antes + sentido * dt / TIEMPO_SEGUROS;
    if (trabada) {
      const tope = sentido > 0 ? Math.max(antes, HOLGURA) : Math.min(antes, 1 - HOLGURA);
      if (sentido > 0 ? antes < HOLGURA : antes > 1 - HOLGURA) p.vuelve = sentido > 0 ? 0 : 1;
      if (sentido > 0 ? s >= tope : s <= tope) { s = tope; if (!p.topado) { p.topado = true; this.ocurre?.("tope", cual); } }
    } else p.vuelve = -1;
    s = Math.min(1, Math.max(0, s));
    this.poner(p, s);
    if (trabada) return;
    if (s > HOLGURA && s < 1 - HOLGURA) p.salio = true;
    if (s === 0 && antes > 0) { p.salio = false; this.ocurre?.("suelta", cual); }
    if (s === 1 && antes < 1 && p.salio) { p.salio = false; this.ocurre?.("traba", cual); }
  }

  /** Push a leaf open. False if the dogs still hold it or the air does. */
  empujar(cual: Cual): boolean {
    const p = this.hojas[cual];
    if (p.abre === 0 && (p.seguros > 0 || this.diferencia(cual) > UMBRAL)) { this.ocurre?.("tope", cual); return false; }
    if (p.abre === 0 && p.meta === 0) this.ocurre?.("cede", cual);
    p.meta = 1;
    return true;
  }
  /** Pull or push a leaf back onto its seal. False if it is already shut. */
  cerrar(cual: Cual): boolean {
    const p = this.hojas[cual];
    if (p.abre === 0 && p.meta === 0) return false;
    p.meta = 0;
    return true;
  }

  paso(dt: number): void {
    if (!(dt > 0)) return;
    for (const c of ["afuera", "adentro"] as const) {
      const p = this.hojas[c];
      // Let go of a stopped wheel: what it gave comes back.
      if (!p.girando) {
        p.topado = false;
        if (p.vuelve >= 0) {
          const d = dt * .5, s = p.vuelve > p.seguros ? Math.min(p.vuelve, p.seguros + d) : Math.max(p.vuelve, p.seguros - d);
          this.poner(p, s);
          if (s === p.vuelve) p.vuelve = -1;
        }
      }
      p.girando = false;
    }
    const n = Math.max(1, Math.ceil(dt / FIJO - 1e-6)), h = dt / n;
    for (let i = 0; i < n; i++) this.trozo(h);
  }

  private poner(p: Hoja, seguros: number) { p.seguros = seguros; p.giro = (1 - seguros) * GIRO_PUERTA; }

  private trozo(h: number) {
    const dv = this.valvula - this.volante, mv = VEL_VALVULA * h;
    this.volante = Math.abs(dv) <= mv ? this.valvula : this.volante + Math.sign(dv) * mv;

    for (const c of ["afuera", "adentro"] as const) this.mover(c, h);

    // An open leaf sets the pressure to that of its side; with both shut the valve does.
    const { afuera, adentro } = this.hojas, abierta = afuera.abre > 0 || adentro.abre > 0;
    let silba = false;
    if (abierta) {
      this.presion = afuera.abre > 0 ? PRESION.marte : PRESION.casa;
      if (!this.igual) { this.igual = true; this.ocurre?.("iguala"); }
    } else if (Math.abs(this.volante) > .02) {
      const meta = this.volante > 0 ? PRESION.casa : PRESION.marte, falta = meta - this.presion;
      if (falta !== 0) {
        const r = Math.max(0, Math.sqrt(Math.abs(falta)) - K_AIRE * Math.abs(this.volante) * h / 2);
        this.presion = meta - Math.sign(falta) * r * r;
        silba = r > 0;
        this.igual = !silba;
        if (!silba) { this.velAguja += Math.sign(falta) * AGUJA_GOLPE; this.ocurre?.("iguala"); }
      }
    }
    if (silba !== this.silbando) { this.silbando = silba; this.ocurre?.(silba ? "silba" : "calla"); }

    this.velAguja += (AGUJA_W * AGUJA_W * (this.presion - this.aguja) - 2 * AGUJA_AMORTIGUA * AGUJA_W * this.velAguja) * h;
    this.aguja += this.velAguja * h;
    if (this.aguja < 0 || this.aguja > PRESION.tope) { this.aguja = Math.min(PRESION.tope, Math.max(0, this.aguja)); this.velAguja = 0; }
  }

  private mover(c: Cual, h: number) {
    const p = this.hojas[c];
    if (p.abre === p.meta && p.vel === 0) return;
    const d = p.meta - p.abre, quiere = Math.sign(d) * Math.min(HOJA_VEL * this.ritmo, Math.sqrt(2 * HOJA_FRENO * Math.abs(d)));
    const mv = HOJA_ACEL * h;
    p.vel += Math.min(mv, Math.max(-mv, quiere - p.vel));
    p.abre = Math.min(1, Math.max(0, p.abre + p.vel * h));
    if (Math.abs(p.meta - p.abre) < 3e-4 && Math.abs(p.vel) < .05) {
      p.abre = p.meta; p.vel = 0;
      this.ocurre?.(p.meta ? "abre" : "cierra", c);
    }
  }
}
