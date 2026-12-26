import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Matrix4, MeshBasicMaterial, Vector3, type InstancedMesh } from "three";
import { Arena, GRAVEDAD, levantar, lugar, queCae } from "../../src/scenes/jezero/arena";
import { losas, SALE, sobreLosas, trazarLosas } from "../../src/scenes/jezero/losas";
import { CAMPO, hondura, leer, quebradas, rejilla } from "../../src/scenes/jezero/terreno";

const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z);
const azarDe = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

describe("Jezero landscape", () => {
  it("lets the sand fall with the gravity of the walk", () => {
    expect(readFileSync("src/scenes/personas/andar.ts", "utf8")).toContain(String(GRAVEDAD));
    for (const g of levantar(0, 0, 0, 0, azarDe(3))) {
      const alto = lugar({ ...g, t: g.cae / 2 }).y;
      expect(alto).toBeCloseTo(g.vy ** 2 / (2 * GRAVEDAD), 6);
      expect(alto).toBeLessThan(.13);                                    // under her knee
      expect(lugar({ ...g, t: g.cae }).y).toBeCloseTo(0, 6);
      expect(lugar({ ...g, t: 9 })).toEqual(lugar({ ...g, t: g.cae }));  // it stays where it lands
    }
  });
  it("leaves nothing in the air a moment after the last step", () => {
    const arena = new Arena(new MeshBasicMaterial(), suelo, (x) => x), m: InstancedMesh = arena.malla;
    expect(m.visible).toBe(false);
    for (let i = 0; i < 9; i++) { arena.pisar(1, suelo(1, 1), 1, 0); for (let k = 0; k < 20; k++) arena.paso(1 / 60); }
    expect(m.visible).toBe(true);
    for (let k = 0; k < 60; k++) arena.paso(1 / 60);
    expect(m.visible).toBe(false);
  });
  it("lands every grain on the ground or the stone it has below, also downhill", () => {
    const piso = sobreLosas(suelo), m4 = new Matrix4(), p = new Vector3();
    for (const [x, z] of [[6, 46], [14, -14], [5.5, 36], [0, 0]] as const) {
      const arena = new Arena(new MeshBasicMaterial(), piso, (o) => o), antes = new Map<number, Vector3>();
      arena.pisar(x, suelo(x, z), z, 0);
      let quietos = 0;
      for (let k = 0; k < 120; k++) {
        arena.paso(1 / 60);
        for (let i = 0; i < arena.malla.count; i++) {
          arena.malla.getMatrixAt(i, m4);
          if (m4.elements[0] === 0) { antes.delete(i); continue; }
          p.setFromMatrixPosition(m4);
          const a = antes.get(i);
          expect(p.y - piso(p.x, p.z)).toBeGreaterThan(-1e-3);
          // Still means landed: at the top of its arc a grain still moves sideways.
          if (a && a.distanceTo(p) < 1e-5) { quietos++; expect(p.y - piso(p.x, p.z), `${x}, ${z}`).toBeLessThan(2e-3); }
          antes.set(i, p.clone());
        }
      }
      expect(quietos).toBeGreaterThan(100);
      expect(arena.malla.visible).toBe(false);
    }
  });
  it("throws the sand from the foot that lands, left or right", () => {
    const i = { vuela: false }, d = { vuela: false };
    expect(queCae([true, false], [i, d])).toBe(i);
    expect(queCae([false, true], [i, d])).toBe(d);
    expect(queCae([true, true], [{ vuela: true }, d])).toBe(d);
    expect(queCae([false, false], [i, d])).toBeUndefined();
  });
  it("paves the plain with uneven stones that hardly stand out and do not overlap", () => {
    const l = trazarLosas(), p = losas(suelo, new MeshBasicMaterial(), (x) => x).geometry.getAttribute("position");
    expect(l.length).toBeGreaterThan(60);
    let alto = -1;
    for (let i = 0; i < p.count; i++) alto = Math.max(alto, p.getY(i) - suelo(p.getX(i), p.getZ(i)));
    expect(alto).toBeLessThanOrEqual(SALE + 1e-4);
    const area = l.map(({ borde: b }) => Math.abs(b.reduce((s, q, i) => { const r = b[(i + 1) % b.length]!; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2);
    expect(Math.max(...area) / Math.min(...area)).toBeGreaterThan(3);
    const dentro = (x: number, z: number, b: (typeof l)[number]["borde"]) => b.reduce((c, q, i) => { const r = b[(i + 1) % b.length]!; return (q[1] > z) !== (r[1] > z) && x < (r[0] - q[0]) * (z - q[1]) / (r[1] - q[1]) + q[0] ? !c : c; }, false);
    for (const a of l) for (const b of l) if (a !== b) for (const [x, z] of a.borde) expect(dentro(x, z, b.borde)).toBe(false);
  });
  it("gathers dust in the hollows, not on the crests", () => {
    const h = hondura(y), { nx, x0, z0, paso } = CAMPO, en = (x: number, z: number) => h[Math.round((z - z0) / paso) * nx + Math.round((x - x0) / paso)]!;
    expect(Math.min(...h)).toBe(0);
    expect(h.filter((v) => v > .5).length / h.length).toBeGreaterThan(.03);
    expect(h.filter((v) => v > .5).length / h.length).toBeLessThan(.35);
    expect(en(0, 0)).toBeLessThan(.2);                                   // the clearing is flat
  });
  it("cuts gullies in the rim without a seam, small beside the real skyline and none near the plain", () => {
    for (let d = 60; d <= 620; d += 20) {
      expect(quebradas(0, d)).toBeCloseTo(quebradas(Math.PI * 2 - 1e-9, d), 4);
      for (let a = 0; a < 6.28; a += .05) expect(Math.abs(quebradas(a, d)) / d).toBeLessThan(.02);
    }
    expect(Math.abs(quebradas(2, 100))).toBe(0);
  });
});
