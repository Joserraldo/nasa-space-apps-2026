import { describe, expect, it } from "vitest";
import { alzar, EXPRESIONES, Gestos, type Animo } from "../../src/scenes/personas/expresion";

const TODAS = Object.keys(EXPRESIONES) as Animo[], DT = 1 / 60;

describe("a face that moves as one", () => {
  it("keeps both brows as one line: their inner ends never part", () => {
    for (const a of TODAS) { const { izquierda, derecha } = EXPRESIONES[a]; expect(Math.abs(izquierda[0] - derecha[0]), a).toBeLessThanOrEqual(.3); }
  });
  it("never smiles with the mouth alone", () => {
    for (const a of TODAS) { const c = EXPRESIONES[a]; if (c.sonrie > .5) expect(c.izquierda[1], a).toBeGreaterThan(.3); }
  });
  it("tells one mood from another by the brows", () => {
    const { preocupada: p, concentrada: c, sorprendida: s } = EXPRESIONES;
    expect(p.izquierda[0]).toBeGreaterThan(p.izquierda[2] + .8);
    expect(c.izquierda[0]).toBeLessThan(-.5);
    expect(Math.min(...s.izquierda)).toBeGreaterThan(.6);
  });
  it.each(TODAS)("arrives in half a second, without jumps and with only a little to spare (%s)", (a) => {
    const g = new Gestos();
    g.poner(a);
    let antes = g.izquierda[0], salto = 0, lejos = 0;
    const meta = EXPRESIONES[a].izquierda[0];
    for (let i = 0; i < 40; i++) { g.paso(DT); const y = g.izquierda[0]; salto = Math.max(salto, Math.abs(y - antes)); if (meta) lejos = Math.max(lejos, y / meta); antes = y; }
    expect(Math.abs(antes - meta)).toBeLessThan(.03);
    expect(salto).toBeLessThan(.13);
    expect(lejos).toBeLessThan(1.08);
  });
  it("never breaks a brow into a peak, whatever she feels and says at once", () => {
    for (const a of TODAS) for (const c of [EXPRESIONES[a].izquierda, EXPRESIONES[a].derecha]) for (const alza of [0, .5, 1]) {
      const [x, m, y] = alzar(c, alza);
      expect(m - (x + y) / 2, a).toBeLessThanOrEqual(.341);
      expect(Math.max(x, m, y), a).toBeLessThan(1.2);
    }
  });
  it("the brows go before the mouth", () => {
    const g = new Gestos();
    g.poner("sorprendida");
    for (let i = 0; i < 6; i++) g.paso(DT);
    expect(g.izquierda[0] / EXPRESIONES.sorprendida.izquierda[0]).toBeGreaterThan(g.abre / EXPRESIONES.sorprendida.abre + .1);
  });
  it("a slow picture does not make it shake", () => {
    const g = new Gestos();
    g.poner("risa");
    for (let i = 0; i < 12; i++) g.paso(.1);
    expect(g.sonrie).toBeCloseTo(EXPRESIONES.risa.sonrie, 1);
  });
});
