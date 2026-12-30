/**
 * The field of panels as `src/game/energia-solar.ts` sees it. What her hands do to the drawn panels (open, turn, sweep) goes in; watts
 * and needles come out. No number of energy is decided here: only which hour the painted Sun stands for, and how fast dust is shown.
 */
import { barrerPanel, crearEnergia, crearPanel, desplegarPanel, girarPanel, LATITUD_JEZERO, POLVO_MAXIMO, polvoDespues, potenciaPosibleW, vistaEnergia, type Energia, type VistaEnergia } from "../../../game/energia-solar";
import { azDe, elDe, type Capa, type Vec3 } from "./fisica";
import { PANEL } from "./medidas";

const G = 180 / Math.PI, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Our angles go from south (+z) towards east (+x); the game's, from north and clockwise. */
export const rumboDe = (az: number): number => (180 - az * G + 360) % 360;

/** The hour and the season in which the Sun of Jezero stands where the painter put it: `direccionDelSol` turned round. */
export function momentoDe(sol: Vec3): { horaDelDia: number; declinacionGrados: number } {
  const lat = LATITUD_JEZERO / G, el = elDe(sol), az = rumboDe(azDe(sol)) / G;
  const sd = Math.sin(lat) * Math.sin(el) + Math.cos(lat) * Math.cos(el) * Math.cos(az), dec = Math.asin(sd);
  const H = Math.acos(clamp((Math.sin(el) - Math.sin(lat) * sd) / (Math.cos(lat) * Math.cos(dec)), -1, 1)) * (Math.sin(az) > 0 ? -1 : 1);
  return { horaDelDia: 12 + H * G / 15, declinacionGrados: dec * G };
}

/** Dust is shown faster than it falls, so that there is something to sweep: sols that go by each second. [D] */
export const SOLES_POR_SEGUNDO = .18;
/** What the field needs to know of a drawn panel. */
export interface Hoja { abre: number; az: number; capa: Capa }

export class Campo {
  estado: Energia; vista: VistaEnergia;
  /** Watts now over the most they could be with all of them clean, open and facing the Sun. */
  parte = 0;
  private espera = 0;
  constructor(sol: Vec3, readonly hojas: readonly Hoja[]) {
    this.estado = crearEnergia({ ...momentoDe(sol), paneles: hojas.map((h) => crearPanel({
      areaM2: (PANEL.centro + 2 * PANEL.ala) * PANEL.alto, inclinacionGrados: 90 - PANEL.alza * G, azimutGrados: rumboDe(h.az), desplegado: h.abre, polvo: h.capa.media() * POLVO_MAXIMO })) });
    this.vista = vistaEnergia(this.estado); this.mira();
  }
  /** Share of the dust that a stroke of the brush took off panel `i`. */
  barrido(i: number, antes: number): void { const queda = this.hojas[i]!.capa.media(); if (antes > 1e-6 && queda < antes) this.estado = barrerPanel(this.estado, i, 1 - queda / antes); }
  /** Some sols go by, and dust settles on what is open. */
  soles(n: number): void {
    this.hojas.forEach((h, i) => {
      const p = this.estado.paneles[i]!; if (h.abre < 1) return;
      h.capa.junta((polvoDespues(p.polvo, n * 24, this.estado.tau) - p.polvo) / POLVO_MAXIMO); p.polvo = h.capa.media() * POLVO_MAXIMO;
    });
  }
  avanzar(dt: number): void {
    this.espera += dt; if (this.espera >= .25) { this.soles(this.espera * SOLES_POR_SEGUNDO); this.espera = 0; }
    this.hojas.forEach((h, i) => {
      const p = this.estado.paneles[i]!;
      if (p.desplegado !== h.abre) this.estado = desplegarPanel(this.estado, i, h.abre);
      if (Math.abs(p.azimutGrados - rumboDe(h.az)) > .01) this.estado = girarPanel(this.estado, i, rumboDe(h.az));
    });
    this.mira();
  }
  private mira(): void {
    this.vista = vistaEnergia(this.estado);
    const tope = this.hojas.reduce((t, _, i) => t + potenciaPosibleW(this.estado, i), 0); this.parte = tope > 0 ? this.vista.wattsTotales / tope : 0;
  }
}
