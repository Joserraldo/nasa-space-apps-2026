import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { dentroDe, derivar, empujar, juntar, temblar, type Gota, type Suelta } from "../../src/scenes/nave/cosas";
import { avanzarNave, vuelaEn, type PasoNave } from "../../src/scenes/nave/recorrido";
import { arrastre } from "../../src/ui/organisms/mando";

const cosa = (x = 0, v = 0): Suelta => ({ pos: new Vector3(x, 1.12, 2), vel: new Vector3(v, 0, 0), giro: new Quaternion(), spin: new Vector3(), radio: .1 });
const gota = (x: number, r: number, v = 0): Gota => ({ ...cosa(x, v), radio: r, onda: { x: 0, v: 0 } });
const TUBO = { medio: 1.16, eje: 1.12, diagonal: 1.3, z: [-.35, 6.4] } as const;

describe("the opening in the ship", () => {
  it("goes from waking up to the first decision, one step at a time", () => {
    let p: PasoNave = "despertar";
    for (const a of ["seguir", "atrapa", "seguir", "llega", "seguir", "seguir", "decide"] as const) p = avanzarNave(p, a);
    expect(p).toBe("desenlace");
    expect(avanzarNave("atrapar", "seguir")).toBe("atrapar");
    expect(avanzarNave("ventana", "decide")).toBe("ventana");
    expect(vuelaEn("atrapar")).toBe(true);
    expect(vuelaEn("decidir")).toBe(false);
  });
  it("keeps the speed of a pushed thing until it meets a wall, and never lets it out", () => {
    const s = cosa(0, .5);
    derivar(s, 1);
    expect(s.vel.x).toBeGreaterThan(.47);
    for (let i = 0; i < 2000; i++) { derivar(s, 1 / 60); dentroDe(TUBO, s.pos, s.vel, s.radio); expect(Math.abs(s.pos.x)).toBeLessThanOrEqual(1.16 - .1 + 1e-9); }
  });
  it("a body gives its push to what it touches, away from it", () => {
    const s = cosa(.2);
    expect(empujar(s, new Vector3(0, 1.12, 2), .17, new Vector3(.8, 0, 0))).toBeGreaterThan(0);
    expect(s.vel.x).toBeGreaterThan(.8);
    expect(empujar(cosa(2), new Vector3(0, 1.12, 2), .17, new Vector3(.8, 0, 0))).toBe(0);
  });
  it("joins two drops keeping water and movement", () => {
    const g = [gota(0, .03, .1), gota(.04, .02, -.1)], agua = .03 ** 3 + .02 ** 3, impulso = .1 * .03 ** 3 - .1 * .02 ** 3;
    expect(juntar(g)).toBe(true);
    expect(g).toHaveLength(1);
    expect(g[0]!.radio ** 3).toBeCloseTo(agua, 9);
    expect(g[0]!.vel.x * agua).toBeCloseTo(impulso, 9);
    expect(juntar(g)).toBe(false);
  });
  it("the wobble of a drop dies out", () => {
    const g = gota(0, .02);
    g.onda.v = 5;
    for (let i = 0; i < 900; i++) temblar(g, 1 / 60);
    expect(Math.abs(g.onda.x)).toBeLessThan(.01);
  });
  it("a finger must travel before the child moves, and up on the screen is ahead", () => {
    expect(arrastre(5, 5)).toEqual({ x: 0, y: 0 });
    expect(arrastre(0, -200).y).toBeCloseTo(1);
    expect(arrastre(200, 0).x).toBeCloseTo(1);
    expect(Math.hypot(...Object.values(arrastre(30, 30)))).toBeLessThan(1);
  });
  it("has every new text in both languages", () => {
    const claves = Object.keys(es).filter((k) => /^(nave|como|pausa)\./.test(k));
    expect(claves.length).toBeGreaterThan(35);
    for (const k of claves) expect((en as Record<string, string>)[k], k).toBeTruthy();
  });
});
