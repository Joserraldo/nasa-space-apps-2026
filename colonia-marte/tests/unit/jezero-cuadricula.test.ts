import { describe, expect, it } from "vitest";
import { cuadricula } from "../../src/scenes/jezero/cuadricula";
import { sobreLosas, trazarLosas } from "../../src/scenes/jezero/losas";
import { rocas } from "../../src/scenes/jezero/terreno";

const azar = (semilla: number) => () => (semilla = semilla * 48271 % 2147483647) / 2147483647;
describe("floor of squares", () => {
  it("finds the same rocks as looking at every one, in the same order", () => {
    const l = rocas().filter((r) => r.choca), cerca = cuadricula(l, (o) => o), a = azar(5); let mira = 0;
    for (let i = 0; i < 20000; i++) { const x = (a() - .5) * 90, z = (a() - .5) * 90, toca = (o: typeof l[number]) => Math.hypot(x - o.x, z - o.z) < o.r * .9, c = cerca(x, z); mira += c.length; expect(c.filter(toca)).toEqual(l.filter(toca)); }
    expect(mira / 20000).toBeLessThan(3);
  });
  it("the ground with slabs is the same, and does not take longer with four times as many things", () => {
    const losas = trazarLosas(), a = azar(9), piso = sobreLosas(() => 0); let encima = 0;
    // Written apart: every slab, one by one, by the sum of the angles round the point.
    const dentro = (b: readonly (readonly [number, number])[], x: number, z: number) => { let s = 0; b.forEach((q, i) => { const r = b[(i + 1) % b.length]!; let d = Math.atan2(r[1] - z, r[0] - x) - Math.atan2(q[1] - z, q[0] - x); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; s += d; }); return Math.abs(s) > 3; };
    for (let i = 0; i < 6000; i++) { const x = (a() - .5) * 60, z = (a() - .5) * 60, hay = losas.some((o) => dentro(o.borde, x, z)); if (hay) encima++; else expect(piso(x, z)).toBe(0); }
    expect(encima).toBeGreaterThan(50);
    const punto = (n: number) => { const c = cuadricula(Array.from({ length: n }, () => ({ x: a() * Math.sqrt(n), z: a() * Math.sqrt(n), r: .3 })), (o) => o); let s = 0; for (let i = 0; i < 2000; i++) s += c(a() * Math.sqrt(n), a() * Math.sqrt(n)).length; return s / 2000; };
    expect(punto(4000)).toBeLessThan(punto(1000) * 1.3);
  });
});
