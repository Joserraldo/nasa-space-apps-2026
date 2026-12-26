import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { aire, borde, cajaHoja, camino, deFrente, enHoja, MUROS, piso } from "../../src/scenes/colonia/entrada/lugar";
import { ESCOTILLA, MAMPARO, PASO } from "../../src/scenes/colonia/entrada/medidas";
import { chocar, CUERPO } from "../../src/scenes/jezero/recorrido";

const v = new Vector3();
describe("where things are in the entrance", () => {
  it("shut, the middle of each leaf is the middle of its opening; open, its edge has gone to the side it opens to", () => {
    for (const c of ["afuera", "adentro"] as const) {
      enHoja(c, 0, Math.abs(ESCOTILLA[c].gozne), 0, 1, v); expect(v.x).toBeCloseTo(0); expect(v.z).toBeCloseTo(ESCOTILLA[c].z);
      enHoja(c, 1, 1.68, 0, 1, v); expect(v.z).toBeLessThan(ESCOTILLA[c].z - 1.4); expect(Math.sign(v.x)).toBe(Math.sign(ESCOTILLA[c].gozne));
      const k = cajaHoja(c, 0); expect(k.x).toBeCloseTo(0); expect(Math.abs(Math.sin(k.rumbo))).toBeCloseTo(0);
    }
  });
  it("she looks at the leaf she works on", () => {
    expect(Math.cos(deFrente("afuera", 0))).toBeCloseTo(-1); expect(Math.cos(deFrente("adentro", 0))).toBeCloseTo(-1); expect(Math.cos(deFrente("adentro", 0, true))).toBeCloseTo(1);
  });
  const andar = (hojas: ("afuera" | "adentro")[], x: number, abre = 0) => { const p = { x, z: .6 }; for (let i = 0; i < 400; i++) { p.z -= .01; chocar(p, [], borde, [...MUROS, ...hojas.map((h) => cajaHoja(h, abre))]); } return p; };
  it("the shut leaf and the parting wall stop her; through the open one she goes", () => {
    expect(andar(["adentro"], 0).z).toBeGreaterThan(MAMPARO.z + CUERPO - .02); expect(andar([], 1.2).z).toBeGreaterThan(MAMPARO.z + CUERPO); expect(andar(["adentro"], 0, 1).z).toBeLessThan(-1);
  });
  it("nobody leaves through the round wall", () => { for (let a = 0; a < 6.3; a += .1) { const p = { x: 3 * Math.sin(a), z: 3 * Math.cos(a) }; chocar(p, [], borde, []); expect(Math.hypot(p.x, p.z)).toBeLessThan(2.2); } });
  it("the camera passes by the opening and not through the wall", () => {
    const m = (p: Vector3) => aire(p, [], []);
    expect(camino(new Vector3(0, 1, .6), new Vector3(0, 1, -1.2), .1, m)).toBe(1);
    expect(camino(new Vector3(1.4, 1, .6), new Vector3(1.4, 1, -1.2), .1, m)).toBeLessThan(.6);
    expect(m(new Vector3(0, PASO.centro, MAMPARO.z))).toBeGreaterThan(.5); expect(m(new Vector3(0, 2.6, 0))).toBeLessThan(0);
  });
  it("the sill is low, and only under the openings", () => { expect(piso(0, MAMPARO.z)).toBeLessThanOrEqual(.03); expect(piso(0, .8)).toBe(0); expect(piso(1.3, MAMPARO.z)).toBe(0); });
});
