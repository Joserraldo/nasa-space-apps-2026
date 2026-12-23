import { describe, expect, it } from "vitest";
import { caida, GRAVEDAD, mover, pendulo, resorte, type Grano } from "../../src/scenes/llegada/fisica";

const grano = (d: Partial<Grano> = {}): Grano => ({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, vida: 60, talla: 0, agua: false, ...d });

describe("arrival physics", () => {
  it("lands a drop when Martian gravity says so, later than on Earth", () => {
    const g = grano({ agua: true });
    let t = 0;
    while (!mover(g, 0, 1 / 240)) t += 1 / 240;
    expect(t).toBeCloseTo(caida(1), 1);
    expect(caida(1) / caida(1, 9.81)).toBeCloseTo(1.63, 2);
  });

  it("brings a thrown crumb to rest on the soil", () => {
    const g = grano({ vx: .5, vy: 1, talla: .02 });
    for (let i = 0; i < 1200; i++) mover(g, 0, 1 / 60);
    expect(g.y).toBeCloseTo(.02);
    expect(g.vy).toBe(0);
  });

  it("swings the lamp with the period of its cable on Mars", () => {
    const r = { x: .1, v: 0 }, largo = .84;
    let t = 0, cruces = 0, previo = r.x;
    while (cruces < 2) { pendulo(r, largo, 1 / 120, 0); t += 1 / 120; if (previo * r.x < 0) cruces++; previo = r.x; }
    expect(t).toBeCloseTo(.75 * 2 * Math.PI * Math.sqrt(largo / GRAVEDAD), 1);
  });

  it("lets the stem settle even after a late frame", () => {
    const r = { x: 0, v: 3 };
    for (let i = 0; i < 200; i++) resorte(r, 0, 60, 3, .05);
    expect(Math.abs(r.x)).toBeLessThan(.001);
  });
});
