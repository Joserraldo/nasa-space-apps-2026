import { describe, expect, it } from "vitest";
import { ALIVIO, FRENTE, Inflado, PASO, PLIEGUES } from "../../src/scenes/jezero/inflado";

/** Plays the valve: `mano` says whether the lever is down. Seconds until it is full. */
function llenar(mano: (h: Inflado, t: number) => boolean): { h: Inflado; t: number; maxima: number; soplidos: number } {
  const h = new Inflado(); let t = 0, maxima = 0, soplidos = 0, antes = false;
  while (!h.llena && t < 240) { h.paso(1 / 60, mano(h, t)); t += 1 / 60; maxima = Math.max(maxima, h.presion); if (h.sopla && !antes) soplidos++; antes = h.sopla; }
  return { h, t, maxima, soplidos };
}
describe("filling the first house", () => {
  it("arrives folded to less than half and ends at its full length", () => {
    const h = new Inflado(); expect(h.largo).toBeLessThan(PLIEGUES * PASO * .45);
    const r = llenar((x) => x.aguja < .72); expect(r.h.largo).toBeCloseTo(PLIEGUES * PASO, 5); expect(r.h.aros()[PLIEGUES]).toBeCloseTo(-FRENTE, 5);
  });
  it("takes between twenty seconds and a minute with short bursts, and never blows", () => {
    const r = llenar((x, t) => t % 2.6 < 1.3 && x.aguja < .75); expect(r.t).toBeGreaterThan(18); expect(r.t).toBeLessThan(60); expect(r.soplidos).toBe(0);
  });
  it("whoever never lets go hears the relief valve, and still gets there, later", () => {
    const bien = llenar((x) => x.aguja < .70), mal = llenar(() => true); expect(mal.soplidos).toBeGreaterThan(1); expect(mal.t).toBeLessThan(150); expect(mal.maxima).toBeLessThan(ALIVIO + .02);
  });
  it("the pressure falls by itself when the folds open", () => {
    const h = new Inflado(); for (let i = 0; i < 400 && h.aguja < .6; i++) h.paso(1 / 60, true); const p = h.presion; for (let i = 0; i < 120; i++) h.paso(1 / 60, false); expect(h.presion).toBeLessThan(p);
  });
  it("never shrinks", () => { const h = new Inflado(); let l = h.largo; for (let i = 0; i < 3000; i++) { h.paso(1 / 60, i % 90 < 50); expect(h.largo).toBeGreaterThanOrEqual(l - 1e-9); l = h.largo; } });
});
