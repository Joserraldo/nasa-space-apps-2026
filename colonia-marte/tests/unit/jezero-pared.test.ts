import { describe, expect, it } from "vitest";
import { arrimar, asiento, bloques, CAPAS, escarpe, solidosPared } from "../../src/scenes/jezero/pared";
import { chocar, SITIOS } from "../../src/scenes/jezero/recorrido";
import { borde, frente, leer, PARED, rejilla, rocas } from "../../src/scenes/jezero/terreno";

const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z);
const rocaBaja = escarpe(0, .2);

describe("Jezero south wall", () => {
  it("never puts rock where she walks", () => {
    const { p } = rocaBaja;
    for (let i = 0; i < p.length; i += 3) if (p[i + 1]! > suelo(p[i]!, p[i + 2]!)) expect(borde(p[i]!, p[i + 2]!), `${p[i]}, ${p[i + 2]}`).toBeGreaterThan(0);
  });
  it("has beds of uneven thickness that hang over each other", () => {
    const gruesos = CAPAS.slice(1).map((c, i) => c.y - CAPAS[i]!.y);
    expect(Math.max(...gruesos) / Math.min(...gruesos)).toBeGreaterThan(4);
    // A height field cannot do this: going up a column, the face comes forward again.
    const { p, filas, xs } = rocaBaja;
    let voladizos = 0;
    xs.forEach((x, i) => {
      if (x < -8 || x > 20) return;
      for (let j = 0; j < filas - 4; j++) {
        const a = (i * filas + j) * 3;
        if (p[a + 2]! - p[a + 5]! > .35 && p[a + 4]! - p[a + 1]! < .05 && p[a + 1]! > suelo(x, p[a + 2]!)) voladizos++;
      }
    });
    expect(voladizos).toBeGreaterThan(150);
  });
  it("drops angular blocks of up to 1.5 m at the foot, half buried and off the clearing", () => {
    const l = bloques(), claro = SITIOS["pie-de-la-pared-sur"];
    expect(l.length).toBeGreaterThan(150);
    expect(Math.max(...l.map((b) => b.r)) * 2).toBeLessThanOrEqual(1.5);
    expect(l.filter((b) => b.r > .5).length).toBeGreaterThan(10);
    for (const b of l) {
      expect(b.z).toBeLessThan(frente(b.x));
      expect(Math.hypot(b.x - claro.en[0], b.z - claro.en[1])).toBeGreaterThan(claro.claro + b.r);
      expect(asiento(b, suelo).y).toBeLessThan(suelo(b.x, b.z) + b.r * b.chato * .1);
    }
  });
  it("banks sand against them in the ground she walks on, and none on the clearing", () => {
    const con = arrimar(rejilla()), claro = SITIOS["pie-de-la-pared-sur"];
    let alto = 0;
    for (let i = 0; i < y.length; i++) alto = Math.max(alto, con[i]! - y[i]!);
    expect(alto).toBeGreaterThan(.08);
    expect(alto).toBeLessThan(.25);
    for (let a = 0; a < 6.28; a += .3) for (let d = 0; d < claro.claro; d += .5) {
      const x = claro.en[0] + Math.cos(a) * d, z = claro.en[1] + Math.sin(a) * d;
      expect(leer(con, x, z)).toBeCloseTo(suelo(x, z), 3);
    }
  });
  it("stops her before the rock and before each block", () => {
    const solidos = [...rocas().filter((r) => r.choca), ...solidosPared()];
    for (let x = -12; x <= 24; x += .7) {
      const p = { x, z: 36 };
      for (let k = 0; k < 900; k++) { p.z += .03; chocar(p, solidos, borde); }
      expect(p.z).toBeLessThan(frente(p.x) - .8);
      for (const b of solidosPared()) expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeGreaterThan(b.r);
    }
  });
  it("leaves the upper scarp behind the lower one", () => {
    const alta = escarpe(PARED.repisa, .55);
    for (let i = 0; i < alta.p.length; i += 3) expect(alta.p[i + 2]! - frente(alta.p[i]!)).toBeGreaterThan(6);
  });
});
