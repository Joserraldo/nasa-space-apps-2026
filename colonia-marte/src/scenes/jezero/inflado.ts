/**
 * How the house is filled, in two parts, as the engineers do it.
 *
 * First the body is opened out with almost no pressure: a few hundred pascals lift cloth that weighs little here and undo its folds. It was packed for months and sticks to
 * itself, so air that goes in faster than it gives way only raises the pressure. That happened to NASA with BEAM on 26 May 2016; they stopped, let it relax, and two
 * days later opened the valve 25 times in short bursts. Here the regulator shuts by itself and she waits.
 *
 * Then, once it has its shape, it is filled to live in: 56.5 kPa, the 8.2 psi NASA studies for houses on other worlds. It is some 30 kg of air, and it would push
 * the mouth of the capsule away from the far end with 54 tonnes: that is what the straps are for.
 */
import { Tela } from "./tela";
/** Pascals: where the regulator shuts and where it opens again. */
export const CORTE = 430, SIGUE = 150;
/** Kilopascals the house is lived in at, and what the dial goes up to. */
export const TRABAJO = 56.5, ESFERA = 80;
/** Cubic metres each second with the lever down; and, with the tanks open at the end, kilopascals. */
const CAUDAL = 4.4, LLENADO = 11.5, AMARILLO = .26;

export class Inflado {
  readonly tela = new Tela(); /** Pressure to live in, once the body has its shape. */ vida = 0; tendida = false; trabada = false; soplos = 0; private antes = false;
  preparar(): this { this.tela.plegar(1.75); this.tela.aire = this.tela.volumen; return this; }
  get estirada(): number { return Math.min(1, this.tela.volumen / this.tela.cabe); }
  get llena(): boolean { return this.vida >= TRABAJO; }
  /** Where the needle points, 0 to 1: the first quarter of the dial is for opening the cloth, the rest for the pressure to live in. */
  get aguja(): number { return this.tendida ? AMARILLO + this.vida / ESFERA * (1 - AMARILLO) : Math.min(.36, this.tela.empuje / CORTE * AMARILLO); }
  /** One moment with the lever down or up. Tells how many folds have just come unstuck. */
  paso(dt: number, palanca: boolean): number {
    const t = this.tela, pasa = palanca && !this.trabada && !this.llena; if (pasa && !this.antes) this.soplos++; this.antes = pasa;
    if (!this.tendida) {
      if (pasa) t.aire = Math.min(t.cabe * 1.05, t.aire + CAUDAL * dt);
      const listo = t.volumen > t.cabe * .965; if (t.empuje > CORTE && !listo) this.trabada = true; else if (t.empuje < SIGUE) this.trabada = false;
      if (listo) { this.tendida = true; this.trabada = false; }
    } else { t.aire = Math.min(t.cabe * 1.09, t.aire + dt * .6); if (pasa) this.vida = Math.min(TRABAJO, this.vida + LLENADO * dt); t.rigidez = (this.vida / TRABAJO) ** 1.7; }
    let sueltos = 0; const n = dt > .022 ? 2 : 1; for (let i = 0; i < n && dt > 0; i++) { t.paso(dt / n); sueltos += t.sueltos; } return sueltos;
  }
  /** It is full at once, for tests and pictures. */
  llenar(): void { this.tendida = true; this.vida = TRABAJO; this.tela.rigidez = 1; }
}
/** What the straps carry, to check the drawing against: newtons on each end, on each strap along the house and on each hoop, at a pressure in kPa. */
export function cargas(kPa: number, radio = 1.72, largas = 34, entreAros = .285): { tapa: number; larga: number; aro: number } { const p = kPa * 1000, tapa = p * Math.PI * radio * radio; return { tapa, larga: tapa / largas, aro: p * radio * entreAros }; }
