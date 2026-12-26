import { describe, expect, it } from "vitest";
import { CICLO, PRIMERO, remolinoEn, VIDA } from "../../src/scenes/jezero/remolino";
import { corrido, rafaga, VIENTO, velocidad } from "../../src/scenes/jezero/viento";

describe("Jezero, what moves by itself", () => {
  it("has one wind that never turns back, with gusts that depend only on the time", () => {
    expect(Math.hypot(VIENTO.x, VIENTO.z)).toBeCloseTo(1);
    for (let t = 0; t < 400; t += .25) {
      expect(velocidad(t)).toBeGreaterThan(0);
      expect((corrido(t + .001) - corrido(t)) / .001).toBeCloseTo(velocidad(t), 1);
      expect(rafaga(t)).toBeGreaterThanOrEqual(0);
      expect(rafaga(t)).toBeLessThanOrEqual(1);
    }
  });
  it("raises a dust devil in the first seconds, far off, and leaves spells without any", () => {
    expect(PRIMERO).toBeLessThan(15);
    expect(remolinoEn(0)).toBeNull();
    expect(remolinoEn(PRIMERO + 30)!.fuerza).toBeCloseTo(1);
    expect(remolinoEn(PRIMERO + VIDA + 5)).toBeNull();
    expect(remolinoEn(PRIMERO + CICLO + 30)).not.toBeNull();
    for (let t = 0; t < CICLO * 12; t += 1) {
      const r = remolinoEn(t);
      if (!r) continue;
      expect(r).toEqual(remolinoEn(t));
      expect(Math.hypot(r.x, r.z)).toBeGreaterThan(100);
      expect(Math.hypot(r.x, r.z)).toBeLessThan(400);
      expect(r.x).toBeLessThan(0);   // west, where she looks
    }
  });
  it("fades in and out instead of popping", () => {
    let antes = 0;
    for (let t = 0; t < CICLO * 3; t += .1) {
      const f = remolinoEn(t)?.fuerza ?? 0;
      expect(Math.abs(f - antes)).toBeLessThan(.05);
      antes = f;
    }
  });
});
