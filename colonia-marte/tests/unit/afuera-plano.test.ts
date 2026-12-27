import { describe, expect, it } from "vitest";
import { SOL } from "../../src/scenes/jezero/acuarela";
import { borde, rocas } from "../../src/scenes/jezero/terreno";
import { PANEL, PANELES } from "../../src/scenes/colonia/afuera/medidas";

const sitios = [...PANELES.flatMap((p) => [p.en, p.mando])];

describe("plano de afuera", () => {
  it("todo está en suelo caminable y sin roca debajo", () => {
    const solidas = rocas().filter((r) => r.choca);
    for (const s of sitios) {
      expect(borde(s.x, s.z)).toBeLessThan(-1);
      for (const r of solidas) expect(Math.hypot(r.x - s.x, r.z - s.z)).toBeGreaterThan(r.r + .4);
    }
  });
  it("los paneles no se hacen sombra entre ellos ni se tocan al girar", () => {
    const h = Math.hypot(SOL.x, SOL.z), sx = SOL.x / h, sz = SOL.z / h;
    for (const a of PANELES) for (const b of PANELES) if (a !== b) {
      const dx = b.en.x - a.en.x, dz = b.en.z - a.en.z;
      expect(Math.abs(dx * -sz + dz * sx)).toBeGreaterThan(2 * PANEL.barrido);
    }
  });
  it("el mando queda fuera de lo que barre cualquier panel", () => {
    for (const p of PANELES) for (const q of PANELES) expect(Math.hypot(p.mando.x - q.en.x, p.mando.z - q.en.z)).toBeGreaterThan(PANEL.barrido + .4);
  });
});
