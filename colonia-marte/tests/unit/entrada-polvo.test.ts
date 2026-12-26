import { describe, expect, it } from "vitest";
import { PRESION, REJILLA } from "../../src/scenes/colonia/entrada/medidas";
import { ALCANCE, BANDEJA, CAPACIDAD, LLEGA, MAX_GRANOS, Polvo, ZONAS, type Punto } from "../../src/scenes/colonia/entrada/polvo";

const TOTAL = ZONAS.reduce((t, z) => t + CAPACIDAD[z] * LLEGA[z], 0);
const sobre: Punto = { x: REJILLA.x, y: .5, z: REJILLA.z }, fuera: Punto = { x: 1.4, y: .5, z: .2 }, dir = { x: 0, y: -1, z: 0 };
const correr = (p: Polvo, s: number, presion: number = PRESION.casa, dt = 1 / 60) => { for (let t = 0; t < s - 1e-9; t += dt) p.paso(dt, presion); };
function limpiar(p: Polvo, pos = sobre, presion: number = PRESION.casa, dt = 1 / 60) {
  p.paso(dt, presion);
  for (const z of ZONAS) for (let t = 0; t < 5; t += dt) { p.cepillar(z, dt, pos, dir); p.paso(dt, presion); }
}
/** Seconds for a grain let go at 1 m to reach the floor, away from the grate. */
function caida(presion: number, dt: number) {
  const p = new Polvo(); p.soltar(1.4, 1, 0, 0, 0, 0, .1);
  let t = 0;
  while (p.resumen().piso === 0 && t < 5) { p.paso(dt, presion); t += dt; }
  return t;
}

describe("the dust", () => {
  it("falls like on Mars: 0.73 s from a metre in vacuum, slower in the air", () => {
    expect(caida(0, 1 / 1000)).toBeCloseTo(.734, 2);
    expect(Math.abs(caida(PRESION.marte, 1 / 1000) - .737)).toBeLessThan(.005);
    expect(caida(PRESION.casa, 1 / 120)).toBeGreaterThan(1.5);
  });

  it("goes from the suit through the grate to the tray, and no gram is lost", () => {
    const p = new Polvo();
    expect(p.resumen().total).toBeCloseTo(TOTAL, 9);
    expect(p.limpio()).toBe(0);
    limpiar(p);
    expect(p.limpio()).toBe(1);
    for (const z of ZONAS) expect(p.nivel(z)).toBe(0);
    correr(p, 200);
    const r = p.resumen();
    expect(r.total).toBeCloseTo(TOTAL, 8);
    expect(r.bandeja).toBeCloseTo(TOTAL, 3);
    expect(Math.max(...p.alturas)).toBeGreaterThan(.1);
    expect(p.tamanos.every((t) => t === 0)).toBe(true);
    expect(p.posiciones.length).toBe(MAX_GRANOS * 3);
  });

  it("lies on the floor outside the grate, even with more clumps than room, until the vacuum passes", () => {
    const p = new Polvo();
    limpiar(p, fuera, PRESION.marte);
    for (let i = 0; i < 300; i++) expect(p.soltar(1.4, .3, .2, 0, 0, 0, .1)).toBe(true);
    correr(p, 2, PRESION.marte);
    const total = TOTAL + 30;
    expect(p.resumen().total).toBeCloseTo(total, 8);
    expect(p.resumen().piso).toBeGreaterThan(30);
    for (let x = 1; x <= 1.85; x += .1) for (let z = -.2; z <= .6; z += .1) for (let i = 0; i < 20; i++) { p.aspirar({ x, y: .05, z }, 1 / 60); p.paso(1 / 60, PRESION.marte); }
    expect(p.resumen().piso).toBeLessThan(.5);
    expect(p.resumen().total).toBeCloseTo(total, 8);
  });

  it("the vacuum empties the tray near it and only near it", () => {
    const p = new Polvo(); limpiar(p); correr(p, 100);
    const antes = p.resumen().bandeja;
    p.aspirar({ x: REJILLA.x, y: ALCANCE + .1, z: REJILLA.z }, 1);
    expect(p.resumen().bandeja).toBe(antes);
    for (let i = 0; i < 600; i++) p.aspirar({ x: REJILLA.x, y: BANDEJA.y + .08, z: REJILLA.z }, 1 / 60);
    expect(p.resumen().bandeja).toBeLessThan(antes - 1);
    expect(p.resumen().total).toBeCloseTo(TOTAL, 8);
  });

  it("is the same with the same seed and nearly the same at any step", () => {
    const uno = new Polvo(7), dos = new Polvo(7);
    limpiar(uno); limpiar(dos);
    expect(uno.posiciones).toEqual(dos.posiciones);
    for (const dt of [1 / 120, 1 / 20]) {
      const p = new Polvo(); limpiar(p, sobre, PRESION.casa, dt); correr(p, 200, PRESION.casa, dt);
      expect(p.limpio()).toBe(1);
      expect(p.resumen().bandeja).toBeCloseTo(TOTAL, 1);
    }
    const nivel = (dt: number) => { const p = new Polvo(); for (let i = 0; i < Math.round(1 / dt); i++) p.cepillar("botas", dt, sobre, dir); return p.nivel("botas"); };
    expect(nivel(1 / 20)).toBeCloseTo(nivel(1 / 120), 6);
  });
});
