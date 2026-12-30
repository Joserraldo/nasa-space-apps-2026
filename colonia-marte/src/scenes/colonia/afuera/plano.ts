/**
 * Where the pieces of outside stand at each of the three places, in metres from the middle of the clearing of the house. The house looks another way in each, and there
 * are other rocks, the old rover or the scarp: so each has its own plan. The panels are always in a row across the Sun, on the side the Sun comes from.
 */
import type { SitioId } from "../../jezero/recorrido";
import type { Punto } from "./fisica";
import { ANTENA, CENTRAL, CUERDA, DE_PANEL, PANELES, RECORRIDOS } from "./medidas";

export interface Plano {
  paneles: readonly { en: Punto; mando: Punto; de: number }[]; antena: { en: Punto; mando: Punto }; central: Punto; cuerda: readonly Punto[];
  /** Cables: from the hub to the house, from each panel to the hub, and from the dish to the hub. */
  aCasa: readonly Punto[]; dePanel: readonly (readonly Punto[])[]; deAntena: readonly Punto[];
}
type P2 = readonly [number, number];
const P = (l: readonly P2[]): Punto[] => l.map(([x, z]) => ({ x, z }));
/** The row of the plain, with its middle at `medio` and `entre` metres from one to the next. */
const fila = ([x, z]: P2, entre: number): Plano["paneles"] => PANELES.map((p, i) => {
  const m = PANELES[1]!, k = entre / Math.hypot(PANELES[2]!.en.x - m.en.x, PANELES[2]!.en.z - m.en.z), en = i === 1 ? { x, z } : { x: x + (p.en.x - m.en.x) * k, z: z + (p.en.z - m.en.z) * k };
  return { en, mando: { x: en.x + p.mando.x - p.en.x, z: en.z + p.mando.z - p.en.z }, de: p.de };
});
const plato = ([x, z]: P2): Plano["antena"] => ({ en: { x, z }, mando: { x: x + ANTENA.mando.x - ANTENA.en.x, z: z + ANTENA.mando.z - ANTENA.en.z } });

const PLANOS: Record<SitioId, Plano> = {
  "llanura-central": { paneles: PANELES, antena: ANTENA, central: CENTRAL, cuerda: CUERDA, aCasa: RECORRIDOS.casa, dePanel: DE_PANEL, deAntena: RECORRIDOS.antena },
  // Between the house, the old rover and the scarp: the row is closer together, and the dish goes to the open ground on the other side of the steps.
  "cerca-de-perseverance": {
    paneles: fila([-7.75, -1], 2.25), antena: plato([-1.5, -6.5]), central: { x: -5.9, z: .6 },
    cuerda: P([[-5.05, -2.26], [-5.2, -1], [-4.75, .1], [-4.7, 1.45], [-5.4, 2.4], [-6.6, 2.9]]), aCasa: P([[-4.9, .75], [-4, 1.25], [-3.3, 1.35]]),
    dePanel: [P([[-6.5, -3.1], [-6.5, -.1]]), P([[-7, -1.5], [-6.6, .1]]), P([[-7.5, .4], [-6.9, .55]])], deAntena: P([[-2, -7], [-3.2, -5.5], [-5.3, -4.2], [-5.95, -2.2]]),
  },
  "pie-de-la-pared-sur": {
    paneles: fila([-6, -5], 3.1), antena: plato([-.8, -7.8]), central: { x: -4.5, z: -2.3 },
    cuerda: P([[-3.24, -4.48], [-3.7, -3.6], [-3.45, -2.6], [-3.5, -1.2], [-4.2, -.5], [-5.3, -.1]]), aCasa: P([[-3.75, -2.1], [-3.2, -1.2]]),
    dePanel: [P([[-4.5, -8.1], [-4.6, -6], [-5, -3.6]]), P([[-5.3, -5.4], [-5.1, -3.1]]), P([[-6, -2.7], [-5.4, -2.2]])], deAntena: P([[-1.3, -8.4], [-2.6, -7.6], [-4, -6.2], [-4.4, -3.9]]),
  },
};
/** The plan of a place, on its ground. */
export function planoDe(id: SitioId, claro: Punto): Plano {
  const q = PLANOS[id], a = (p: Punto): Punto => ({ x: p.x + claro.x, z: p.z + claro.z });
  return { paneles: q.paneles.map((p) => ({ en: a(p.en), mando: a(p.mando), de: p.de })), antena: { en: a(q.antena.en), mando: a(q.antena.mando) }, central: a(q.central), cuerda: q.cuerda.map(a), aCasa: q.aCasa.map(a), dePanel: q.dePanel.map((r) => r.map(a)), deAntena: q.deAntena.map(a) };
}
