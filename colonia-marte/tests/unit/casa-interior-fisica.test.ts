import { describe, expect, it } from "vitest";
import { Cinta } from "../../src/scenes/colonia/casa/cinta";
import { ancho, HOLGURA, PLIEGUES, pliegue } from "../../src/scenes/colonia/casa/cortina";
import { avanzar, borde, crearEstado } from "../../src/scenes/colonia/casa/estado";
import { LITERAS } from "../../src/scenes/colonia/casa/medidas";

/** Length of the cloth as drawn, along the rail and across it. */
function largoDeTela(a: number, riel: number): number {
  let l = 0, x = 0, z = 0; const n = 2000;
  for (let i = 1; i <= n; i++) { const u = i / n, nx = pliegue(u, a, riel), nz = ancho(a, riel) * u; l += Math.hypot(nx - x, nz - z); x = nx; z = nz; }
  return l;
}
describe("cortina", () => {
  it("se pliega sin estirarse: la tela mide casi lo mismo abierta que cerrada", () => {
    for (const a of [0, .3, .7, 1]) expect(largoDeTela(a, 1.68) / (1.68 * HOLGURA), `abierta ${a}`).toBeGreaterThan(.93);
    for (const a of [0, .5, 1]) expect(largoDeTela(a, 1.68) / (1.68 * HOLGURA), `abierta ${a}`).toBeLessThan(1.03);
    expect(PLIEGUES).toBeGreaterThan(5);
  });
  it("recogida deja ver casi toda la litera", () => {
    for (const l of LITERAS) expect(Math.abs(borde(l, 1) - borde(l, 0))).toBeGreaterThan((l.z1 - l.z0) * .8);
  });
});
describe("cinta de la rejilla", () => {
  const correr = (c: Cinta, f: number, s: number) => { for (let i = 0; i < s * 60; i++) c.paso(1 / 60, f); };
  it("con aire se levanta y sin aire cuelga", () => {
    const c = new Cinta(0, 1, 0);
    correr(c, 1, 4); expect(c.caida()).toBeLessThan(35); expect(c.p[c.p.length - 1]!).toBeGreaterThan(.12);
    correr(c, 0, 6); expect(c.caida()).toBeGreaterThan(75);
  });
  it("no se estira", () => {
    const c = new Cinta(0, 1, 0, .34); correr(c, 1, 3); let l = 0;
    for (let i = 3; i < c.p.length; i += 3) l += Math.hypot(c.p[i]! - c.p[i - 3]!, c.p[i + 1]! - c.p[i - 2]!, c.p[i + 2]! - c.p[i - 1]!);
    expect(l).toBeCloseTo(.34, 2);
  });
});
describe("lo que se mueve", () => {
  it("llega a donde se lo deja y se queda", () => {
    const e = crearEstado(); e.tapa.meta = 0; e.luz.meta = 1; for (let i = 0; i < 300; i++) avanzar(e, 1 / 60);
    expect(e.tapa.v).toBe(0); expect(e.luz.v).toBe(1);
  });
});
