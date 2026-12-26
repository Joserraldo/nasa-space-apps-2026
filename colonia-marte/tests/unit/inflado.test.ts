import { describe, expect, it } from "vitest";
import { cargas, Inflado, TRABAJO } from "../../src/scenes/jezero/inflado";
import { NS, NU, Tela } from "../../src/scenes/jezero/tela";

const dt = 1 / 60;
describe("the cloth of the house", () => {
  it("full, it holds about fifty cubic metres and stays as it was drawn", () => {
    const t = new Tela(); expect(t.cabe).toBeGreaterThan(45); expect(t.cabe).toBeLessThan(55);
    const p0 = t.pos.slice(); t.aire = t.cabe * 1.05; t.rigidez = 1; for (let i = 0; i < 90; i++) t.paso(dt);
    let lejos = 0; for (let i = 0; i < p0.length; i += 3) lejos = Math.max(lejos, Math.hypot(t.pos[i]! - p0[i]!, t.pos[i + 1]! - p0[i + 1]!, t.pos[i + 2]! - p0[i + 2]!)); expect(lejos).toBeLessThan(.12);
  });
  it("comes folded, waits for the air, is lifted by it, gets its shape and only then is filled to live in", () => {
    const h = new Inflado().preparar(), t = h.tela, m0 = t.medidas(), v0 = t.volumen; expect(m0.fondo).toBeGreaterThan(-1); expect(v0).toBeLessThan(t.cabe * .3);
    for (let i = 0; i < 60; i++) h.paso(dt, false); expect(Math.abs(t.medidas().fondo - m0.fondo)).toBeLessThan(.4);
    let s = 0, trabas = 0, antes = false, tendida = 0, sube = 0; while (!h.llena && s < 90) { h.paso(dt, h.tendida || s % 2.4 < 1.5); s += dt; if (h.trabada && !antes) trabas++; antes = h.trabada; if (!h.tendida) { tendida = s; expect(h.vida).toBe(0); } if (Math.abs(s - 5) < .01) sube = t.volumen; }
    expect(sube).toBeGreaterThan(v0 * 1.6); expect(h.vida).toBe(TRABAJO); expect(s).toBeGreaterThan(18); expect(s).toBeLessThan(60); expect(s - tendida).toBeGreaterThan(4); expect(t.medidas().fondo).toBeLessThan(-3); expect(trabas).toBeLessThan(4);
    for (let k = 0; k < NU * NS * 3; k++) expect(Number.isFinite(t.pos[k]!)).toBe(true);
  }, 60000);
  it("the straps it is drawn with would hold it four times over, as NASA asks of cloth", () => {
    // Vectran of 6,000 and 12,500 pounds for each inch of width, along the house and round it (Valle, Litteken and Jones, 2019).
    const c = cargas(TRABAJO), pulgada = .0254, libra = 4.448; expect(c.tapa / 9807).toBeGreaterThan(50); expect(6000 * libra * (.060 / pulgada) / c.larga).toBeGreaterThan(4); expect(12500 * libra * (.062 / pulgada) / c.aro).toBeGreaterThan(4);
  });
});
