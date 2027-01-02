import { describe, expect, it } from "vitest";
import { hastaEscalones } from "../../src/scenes/jezero/camino";

/** The house, and the steps with their rails: nobody walks through either. */
const pared = (x: number, z: number) => (Math.abs(x) < 1.95 && z > -3.3 && z < 3.3) || (Math.abs(x) < .69 && z >= 3.3 && z < 6.4);
describe("the ring over the door of the house", () => {
  it("takes her to the foot of the steps from anywhere, in straight lines that cross neither house nor rail", () => {
    for (let x0 = -9; x0 <= 9; x0 += .5) for (let z0 = -9; z0 <= 12; z0 += .5) {
      if (pared(x0, z0) || (Math.abs(x0) < .7 && z0 > 2.4 && z0 < 6.4)) continue;
      let x = x0, z = z0, pasos = 0, en = hastaEscalones(x, z);
      for (; en && pasos < 1200; pasos++, en = hastaEscalones(x, z)) {
        const l = Math.hypot(en.x - x, en.z - z); if (l < .05) break; x += (en.x - x) / l * .04; z += (en.z - z) / l * .04;
        if (pared(x, z)) throw new Error(`from ${x0} ${z0} she runs into something at ${x.toFixed(2)} ${z.toFixed(2)}`);
      }
      expect(Math.abs(x), `${x0} ${z0}`).toBeLessThan(.75); expect(z).toBeGreaterThan(6.3);
    }
  });
});
