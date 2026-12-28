import { describe, expect, it } from "vitest";
import { ARCO, Hoja, TIRONES, tiron } from "../../src/scenes/nave/volante";

describe("opening the hatch by hand", () => {
  it("always keeps at least one hand closed on the wheel, and the wheel never turns back", () => {
    let antes = 0;
    for (let i = 0; i <= 400; i++) {
      const t = tiron(i / 400);
      expect(Math.min(t.sueltaD, t.sueltaI)).toBeLessThan(.35);
      expect(t.giro).toBeGreaterThanOrEqual(antes - 1e-9);
      expect(Math.abs(t.derecha)).toBeLessThanOrEqual(ARCO + 1e-9);
      antes = t.giro;
    }
    expect(tiron(1).giro).toBeCloseTo(2 * 2 * ARCO, 1);
    expect(TIRONES % 1).toBeGreaterThan(.55);                      // it ends with both hands on it, ready to push
    expect(tiron(1).sueltaD).toBeLessThan(.2);
  });
  it("the door stays shut until it is pushed, goes on alone afterwards and stops open", () => {
    const h = new Hoja(false);
    for (let i = 0; i < 60; i++) h.paso(1 / 60, false);
    expect(h.x).toBe(0);
    for (let i = 0; i < 57; i++) h.paso(1 / 60, true);
    const suelta = h.x;
    expect(suelta).toBeGreaterThan(.15);
    expect(suelta).toBeLessThan(.6);
    for (let i = 0; i < 240; i++) h.paso(1 / 60, false);
    expect(h.x).toBe(1);
  });
});
