import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { noise } from "../../src/environment/noise";
import { EJES, ejes, HUNDE, monton, Perseverance, posar, RUEDA } from "../../src/scenes/jezero/perseverance";
import { CAJA_BRAZO, chocar, ROVER } from "../../src/scenes/jezero/recorrido";
import { bajoRueda, camino, LARGO, TACO, tacos } from "../../src/scenes/jezero/rodada";
import { sobre } from "../../src/scenes/jezero/rover";
import { borde, leer, rejilla, rocas } from "../../src/scenes/jezero/terreno";

const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z), [X, Z] = ROVER.en;
/** Metres between each wheel and what it has below, across its whole width. */
const aire = (s: typeof suelo) => {
  const c = Math.cos(ROVER.rumbo), d = Math.sin(ROVER.rumbo);
  return ejes(posar(s, X, Z, ROVER.rumbo), X, Z, ROVER.rumbo).map((r) => r.y + HUNDE - Math.max(...[-.13, 0, .13].map((l) => sobre(s, r.x + l * c, r.z - l * d, -d, -c, RUEDA))));
};

describe("Perseverance", () => {
  it("stands on its six wheels", () => { for (const a of aire(suelo)) expect(Math.abs(a)).toBeLessThan(1e-3); });
  it("stands on its six wheels on rough ground too, with stones of up to 25 cm", () => {
    for (let k = 0; k < 20; k++) {
      const s = (x: number, z: number) => suelo(x, z) + .25 * noise(x * 1.3, z * 1.3, 50 + k), q = posar(s, X, Z, ROVER.rumbo);
      for (const a of aire(s)) expect(Math.abs(a), `ground ${k}`).toBeLessThan(2e-3);
      expect(Math.max(...[q.barra, ...q.bogies].map(Math.abs))).toBeLessThan(.5);
    }
  });
  it("has sand against its wheels, never steeper than sand can be", () => {
    const r = ejes(posar(suelo, X, Z, ROVER.rumbo), X, Z, ROVER.rumbo), e = .01; let alto = 0, pende = 0;
    for (let x = X - 2; x < X + 2; x += .02) for (let z = Z - 2; z < Z + 2; z += .02) {
      const h = monton(x, z, r, ROVER.rumbo); alto = Math.max(alto, h);
      pende = Math.max(pende, Math.hypot(monton(x + e, z, r, ROVER.rumbo) - h, monton(x, z + e, r, ROVER.rumbo) - h) / e);
    }
    expect(alto).toBeGreaterThan(.03); expect(alto).toBeLessThan(.12);
    expect(Math.atan(pende) * 180 / Math.PI).toBeLessThan(34);
  });
  it("came by ground she can walk, with two bends, and pressed no big rock", () => {
    const c = camino(.1), gira = c.slice(1).map((p, i) => Math.sign(Math.round((p.rumbo - c[i]!.rumbo) * 1e4))).filter((s) => s);
    expect(gira.filter((s, i) => i && s !== gira[i - 1]).length).toBe(1);        // one way and then the other
    for (const p of c) expect(borde(p.x, p.z)).toBeLessThan(-1);
    expect(c.at(-1)!.s).toBeGreaterThan(LARGO - .2);
    expect(rocas().filter((r) => r.choca && bajoRueda(r.x, r.z)).length).toBeLessThan(5);  // those are taken away
  });
  it("leaves the marks of 48 treads for each turn of a wheel, starting under the wheels", () => {
    expect(Math.PI * RUEDA * 2 / TACO).toBeCloseTo(48, 6);
    const l = tacos(), c = Math.cos(ROVER.rumbo), s = Math.sin(ROVER.rumbo);
    expect(l.length).toBeGreaterThan(2000);
    for (const [a, , b] of EJES) for (const lado of [-1, 1]) { const x = X + lado * a * c + b * s, z = Z - lado * a * s + b * c; expect(Math.min(...l.map((o) => Math.hypot(o.x - x, o.z - z)))).toBeLessThan(TACO * 1.5); }
  });
  it("turns its head to her slowly, and no further than its neck lets it", () => {
    const r = new Perseverance(suelo), ella = { x: X + 4, y: suelo(X + 4, Z + 2), z: Z + 2 }; let antes = r.mira.giro, rapido = 0;
    for (let i = 0; i < 60 * 14; i++) { r.paso(1 / 60, ella); rapido = Math.max(rapido, Math.abs(r.mira.giro - antes) * 60); antes = r.mira.giro; }
    expect(rapido).toBeGreaterThan(.1); expect(rapido).toBeLessThan(.4);
    const meta = Math.atan2(-(ella.x - X), -(ella.z - Z)) - ROVER.rumbo;
    expect(Math.abs(Math.atan2(Math.sin(r.mira.giro - meta), Math.cos(r.mira.giro - meta)))).toBeLessThan(.25);
    expect(r.mira.alza).toBeLessThan(-.05);                                       // she is shorter
  });
  it("does not let her through its arm", () => {
    for (let a = 0; a < 6.28; a += .1) {
      const p = { x: CAJA_BRAZO.x + Math.cos(a) * .1, z: CAJA_BRAZO.z + Math.sin(a) * .1 }; chocar(p, [], borde);
      const dx = p.x - CAJA_BRAZO.x, dz = p.z - CAJA_BRAZO.z, c = Math.cos(CAJA_BRAZO.rumbo), s = Math.sin(CAJA_BRAZO.rumbo);
      expect(Math.abs(dx * c - dz * s) >= CAJA_BRAZO.medioX || Math.abs(dx * s + dz * c) >= CAJA_BRAZO.medioZ).toBe(true);
    }
  });
  it("is light enough for a phone, and its wheel is the one the code expects", () => {
    const base = "public/models/jezero/perseverance", b = readFileSync(`${base}.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name: string; mesh?: number; translation?: number[] }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] };
    let t = 0; for (const n of j.nodes) if (n.mesh !== undefined) t += j.meshes[n.mesh]!.primitives.reduce((s, p) => s + j.accessors[p.indices]!.count / 3, 0) * (n.name === "rueda" ? 6 : 1);
    expect(t).toBeLessThan(100_000);
    expect(statSync(`${base}-color.webp`).size).toBeLessThan(3e6);
    const r = j.nodes.find((n) => n.name === "rueda")!.translation!;
    EJES[0].forEach((v, i) => expect(Math.abs(r[i]!)).toBeCloseTo(Math.abs(v), 2));
  });
});
