import { describe, expect, it } from "vitest";
import { ALTO_AGARRE, anguloLlave, ARO, CAIDA, FIN_GIRO, llaveMano, LLEGA_LLAVE, plantarMano, SUELTA, TOCA, type Gesto, type V3 } from "../../src/scenes/llegada/brazo";
import { caida } from "../../src/scenes/llegada/fisica";

const d = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const LLEVA: V3 = [.14, .62, -.22], HUECO: V3 = [.205, .488, -.34], RUEDA: V3 = [.105, .98, -.38];
const plantar = (t: number) => plantarMano(t, LLEVA, HUECO), llave = (t: number) => llaveMano(t, RUEDA);

describe("the right hand in the greenhouse", () => {
  it("never jumps while it obeys: the palm moves less than 5 cm between frames", () => {
    for (const gesto of [plantar, llave]) for (let t = 0; t < 4; t += 1 / 60) {
      const a: Gesto = gesto(t), b: Gesto = gesto(t + 1 / 60);
      expect(d(a.palma, b.palma) * Math.min(a.peso, b.peso)).toBeLessThan(.05);
      expect(Math.abs(a.peso - b.peso)).toBeLessThan(.06);
      expect(Math.abs(a.cierre - b.cierre)).toBeLessThan(.13);
    }
  });
  it("lets go of the tin right over its place, and gravity does the last centimetres", () => {
    const p = plantar(SUELTA - .001);
    expect(p.cierre).toBeCloseTo(.5, 1);
    expect(p.palma[0]).toBeCloseTo(HUECO[0], 2);
    expect(p.palma[2]).toBeCloseTo(HUECO[2], 2);
    expect(p.palma[1] - ALTO_AGARRE - HUECO[1]).toBeCloseTo(CAIDA, 2);
    expect(TOCA - SUELTA).toBeCloseTo(caida(CAIDA), 5);
    expect(plantar(SUELTA + .3).cierre).toBeLessThan(.15);
  });
  it("turns the wheel only while the hand holds its rim", () => {
    expect(anguloLlave(LLEGA_LLAVE)).toBeCloseTo(0);
    for (let t = LLEGA_LLAVE; t <= FIN_GIRO; t += .05) {
      expect(llave(t).cierre).toBeGreaterThan(.55);
      expect(llave(t).peso).toBe(1);
      expect(d(llave(t).palma, RUEDA)).toBeCloseTo(ARO, 4);
    }
    expect(anguloLlave(FIN_GIRO + 1)).toBeCloseTo(anguloLlave(FIN_GIRO));
  });
  it("ends with the arm hanging free", () => { for (const g of [plantar(4), llave(4)]) { expect(g.peso).toBe(0); expect(g.inclina).toBeCloseTo(0); } });
});
