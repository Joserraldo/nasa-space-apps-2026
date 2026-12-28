import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { chocar, type Suelta } from "../../src/scenes/nave/solido";
import { Mirada } from "../../src/scenes/personas/mirada";
import { Seguidora, vuelta } from "../../src/scenes/personas/seguir";

const DT = 1 / 60, hacia = (grados: number) => new Vector3(-Math.sin(grados * Math.PI / 180), 0, -Math.cos(grados * Math.PI / 180));

describe("where the head turns", () => {
  it("faces ahead when what calls the eyes is behind", () => {
    const m = new Mirada();
    for (let i = 0; i < 120; i++) m.seguir(DT, hacia(40));
    expect(m.y).toBeGreaterThan(.6);
    for (let i = 0; i < 120; i++) m.seguir(DT, hacia(170));
    expect(Math.abs(m.y)).toBeLessThan(.02);
  });
  it("never snaps from one shoulder to the other while something goes round", () => {
    const m = new Mirada();
    let previa = 0, salto = 0;
    for (let g = -400; g < 400; g += 1.5) { m.seguir(DT, hacia(g)); salto = Math.max(salto, Math.abs(m.y - previa)); previa = m.y; }
    expect(salto / DT).toBeLessThan(3.5);
    expect(Math.abs(m.y)).toBeLessThan(53 * Math.PI / 180);
  });
});

describe("the camera that goes behind", () => {
  it("keeps the way while the stick is held, and ends at her back", () => {
    const c = new Seguidora();
    let persona = 0;
    for (let i = 0; i < 360; i++) {
      const d = c.leer(0, -1), quiere = Math.atan2(-d.x, d.y);
      expect(d.x).toBeCloseTo(0, 5);
      expect(d.y).toBeCloseTo(-1, 5);
      persona += Math.max(-2 * DT, Math.min(2 * DT, vuelta(quiere, persona)));
      c.seguir(DT, persona, true);
    }
    expect(Math.abs(vuelta(c.rumbo, Math.PI))).toBeLessThan(.12);
    c.leer(0, 0);
    // The key for "ahead" now means away from the camera, toward the stern.
    expect(c.leer(0, 1).y).toBeLessThan(-.98);
  });
  it("a short step toward the camera leaves the view in front of her face", () => {
    const c = new Seguidora();
    for (let i = 0; i < 24; i++) { c.leer(0, -1); c.seguir(DT, Math.PI, true); }
    for (let i = 0; i < 120; i++) { c.leer(0, 0); c.seguir(DT, Math.PI, false); }
    expect(Math.abs(c.rumbo)).toBeLessThan(.02);
  });
  it("turns softly", () => {
    const c = new Seguidora();
    let previa = 0, rapida = 0;
    for (let i = 0; i < 400; i++) { c.leer(0, -1); c.seguir(DT, Math.PI, true); rapida = Math.max(rapida, Math.abs(vuelta(c.rumbo, previa)) / DT); previa = c.rumbo; }
    expect(rapida).toBeLessThan(2.6);
  });
});

describe("loose things", () => {
  it("two things that meet push apart, keep the momentum and do not go through each other", () => {
    const s = (x: number, vx: number, radio: number): Suelta => ({ pos: new Vector3(x, 0, 0), vel: new Vector3(vx, 0, 0), giro: new Quaternion(), spin: new Vector3(), radio });
    const a = s(0, .3, .1), b = s(.15, 0, .08), p0 = a.radio ** 3 * a.vel.x + b.radio ** 3 * b.vel.x;
    expect(chocar(a, b)).toBeGreaterThan(0);
    expect(b.pos.distanceTo(a.pos)).toBeCloseTo(.18, 5);
    expect(b.vel.x).toBeGreaterThan(a.vel.x);
    expect(a.radio ** 3 * a.vel.x + b.radio ** 3 * b.vel.x).toBeCloseTo(p0, 9);
  });
});
