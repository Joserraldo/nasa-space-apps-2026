import { describe, expect, it } from "vitest";
import { CUERDA_HUECO, PANEL } from "../../src/scenes/colonia/afuera/medidas";
import { planoDe } from "../../src/scenes/colonia/afuera/plano";
import { SOL } from "../../src/scenes/jezero/acuarela";
import { CAJA_BRAZO, CAJA_ROVER, SITIO_IDS, SITIOS, type Caja } from "../../src/scenes/jezero/recorrido";
import { ATRAS, lugarDeCasa } from "../../src/scenes/jezero/solar";
import { altura, borde, rocas } from "../../src/scenes/jezero/terreno";

type P = { x: number; z: number };
const lejos = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
const deCaja = (p: P, c: Caja) => { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), dx = p.x - c.x, dz = p.z - c.z; return Math.hypot(Math.max(0, Math.abs(dx * k - dz * s) - c.medioX), Math.max(0, Math.abs(dx * s + dz * k) - c.medioZ)); };
const linea = (l: readonly P[]) => l.slice(1).flatMap((b, i) => { const a = l[i]!, n = Math.ceil(lejos(a, b) / .2); return Array.from({ length: n + 1 }, (_, k) => ({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n })); });
const piedras = rocas().filter((r) => r.choca), h = Math.hypot(SOL.x, SOL.z), sx = SOL.x / h, sz = SOL.z / h;

describe.each(SITIO_IDS)("the colony outside at %s", (id) => {
  const claro = lugarDeCasa(SITIOS[id].en, piedras), q = planoDe(id, claro), cc = Math.cos(claro.rumbo), ss = Math.sin(claro.rumbo);
  const enCasa = (p: P) => { const dx = p.x - claro.x, dz = p.z - claro.z; return { u: dx * cc - dz * ss, w: dx * ss + dz * cc + ATRAS }; };
  /** Metres to what was there before: rocks, the rover and the edge. */
  const libre = (p: P) => Math.min(-borde(p.x, p.z), deCaja(p, CAJA_ROVER), deCaja(p, CAJA_BRAZO), ...piedras.map((r) => lejos(r, p) - r.r));
  it("each thing has room round it, for her too", () => {
    for (const p of q.paneles) { expect(libre(p.en)).toBeGreaterThan(PANEL.barrido + .4); expect(libre(p.mando)).toBeGreaterThan(.6); }
    expect(libre(q.antena.en)).toBeGreaterThan(1.22 + .4); expect(libre(q.central)).toBeGreaterThan(.8); for (const p of linea(q.cuerda)) expect(libre(p)).toBeGreaterThan(.6);
  });
  it("nothing stands in the house or in the way to its steps", () => {
    for (const p of [...q.paneles.flatMap((x) => [x.en, x.mando]), q.antena.en, q.antena.mando, q.central, ...linea(q.cuerda)]) { const { u, w } = enCasa(p); expect(Math.abs(u) > 2.6 || w > 3.3 || w < -4).toBe(true); expect(Math.abs(u) > .5 || w > 7.6 || w < 0).toBe(true); }
  });
  it("things do not touch as they turn, and no panel shades another", () => {
    for (const a of q.paneles) for (const b of q.paneles) if (a !== b) { expect(Math.abs((b.en.x - a.en.x) * -sz + (b.en.z - a.en.z) * sx)).toBeGreaterThan(2 * PANEL.barrido); expect(lejos(a.mando, b.en)).toBeGreaterThan(PANEL.barrido + .4); }
    for (const p of q.paneles) { expect(lejos(p.en, q.antena.en)).toBeGreaterThan(PANEL.barrido + 1.22); expect(lejos(p.en, q.central)).toBeGreaterThan(PANEL.barrido + .5); for (const r of linea(q.cuerda)) expect(lejos(p.en, r)).toBeGreaterThan(PANEL.barrido + .3); }
  });
  it("the Sun reaches every panel: neither the house nor the rover is before it", () => {
    for (const p of q.paneles) for (let t = 1; t < 13; t += .25) { const r = { x: p.en.x + sx * t, z: p.en.z + sz * t }, { u, w } = enCasa(r); expect(Math.abs(u) < 2.1 && w > -3.4 && w < 3).toBe(false); if (t < 11) expect(deCaja(r, CAJA_ROVER)).toBeGreaterThan(.05); }
  });
  it("the ground does not hide the Sun from the face of any panel", () => {
    const sube = SOL.y / h;
    for (const p of q.paneles) { const y0 = altura(p.en.x, p.en.z) + PANEL.eje; for (let s = -40; s <= 40; s += 40) for (let t = 1; t < 40; t += .5) { const y = y0 + s / 100 + t * sube; expect(altura(p.en.x + sx * t, p.en.z + sz * t), `${id} ${t}`).toBeLessThan(y); } }
  });
  it("the rope ends clear of where she turns to go up the steps, she fits through its opening, and the ground hardly slopes where she works", () => {
    for (const p of linea(q.cuerda)) { const { u, w } = enCasa(p); expect(Math.abs(u) > 1.1 || w > 8.1).toBe(true); }
    expect(lejos(q.cuerda[CUERDA_HUECO]!, q.cuerda[CUERDA_HUECO + 1]!)).toBeGreaterThan(1);
    for (const p of q.paneles) expect(Math.abs(altura(p.en.x, p.en.z) - altura(p.mando.x, p.mando.z))).toBeLessThan(.2);
  });
});
