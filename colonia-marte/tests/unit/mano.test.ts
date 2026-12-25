import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { LATA } from "../../src/scenes/nave/brote";
import { anguloMuneca, Caminante } from "../../src/scenes/personas/andar";
import { cenir, cerrarDedos, enLaMano, Esqueleto, palmaDe, type Lado } from "../../src/scenes/personas/esqueleto";
import { Flotador } from "../../src/scenes/personas/flotar";

const { padres, juntas } = JSON.parse(readFileSync("tests/fixtures/exploradora-esqueleto.json", "utf8")) as { padres: Record<string, string | null>; juntas: Record<string, [number, number, number]> };
const crear = () => { const orden: string[] = [], pon = (n: string) => { if (orden.includes(n)) return; const p = padres[n]; if (p) pon(p); orden.push(n); }; Object.keys(juntas).forEach(pon); return new Esqueleto(orden.map((nombre) => ({ nombre, padre: padres[nombre] ?? null, reposo: new Vector3(...juntas[nombre]!) }))); };

describe("a hand that holds", () => {
  it.each(["I", "D"] as const)("closes round the tin until it touches, and never goes in (%s)", (l: Lado) => {
    const e = crear(), r = palmaDe(e, l), m = e.R(`mano${l}`), c = enLaMano(r, LATA).add(m);
    e.todo();
    cerrarDedos(e, l, r, [0, 0, 0, 0], 0, cenir(e, l, r, LATA), 1);
    e.todo();
    const lejos = (n: string) => { const v = e.P(n).clone().sub(c); return v.addScaledVector(r.pulgar, -v.dot(r.pulgar)).length() - LATA; };
    for (const n of ["d01", "d02", "d11", "d12", "d21", "d22", "d31", "d32", "p1", "p2"]) expect(lejos(n + l), n).toBeGreaterThan(.004);
    for (const n of ["d12", "d22"]) expect(lejos(n + l), n).toBeLessThan(.014);
  });
  it("keeps the fingers together: less than half the fan of the model at rest", () => {
    const e = crear(), r = palmaDe(e, "D");
    cerrarDedos(e, "D", r, [.2, .2, .2, .2], .2);
    e.todo();
    const abre = (P: (n: string) => Vector3) => { const v = (d: number) => P(`d${d}1D`).clone().sub(P(`d${d}0D`)).normalize(); return v(0).angleTo(v(3)); };
    expect(abre((n) => e.P(n))).toBeLessThan(.5 * abre((n) => e.R(n)));
  });
});

describe("an arm with the joints of a person", () => {
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z), grados = 180 / Math.PI;
  /** Holds a wish for a second and a half and gives back elbow and wrist, in degrees. */
  const probar = (l: Lado, pide: (c: Caminante, k: number) => ReturnType<Caminante["agarrar"]>, k = 0) => {
    const e = crear(), c = new Caminante(e), f = new Flotador(c, { x: 5, y: [0, 3], z: [-9, 9] });
    f.pos.set(0, 1, 0);
    for (let i = 0; i < 90; i++) { f.manos[l] = pide(c, k); f.avanzar(1 / 60, 0, 0, 1); }
    const u = e.P(`ante${l}`).clone().sub(e.P(`brazo${l}`)), w = e.P(`mano${l}`).clone().sub(e.P(`ante${l}`)), m = anguloMuneca(e, l, c.palmas[l]);
    return { c, codo: u.angleTo(w) * grados, cae: -u.y / u.length(), flexion: m.flexion * grados, desvio: m.desvio * grados, giro: m.giro * grados };
  };
  it("carries the sprout with the elbow hanging, bent about a right angle, and the wrist straight", () => {
    const a = probar("D", (c) => c.acomodar("D", V(.18, -.97, .10), V(.10, .10, -.99), V(-.12, .06, -.99), V(0, 1, .06), .4, 1, LATA));
    expect(a.codo).toBeGreaterThan(80);
    expect(a.codo).toBeLessThan(115);
    expect(a.cae).toBeGreaterThan(.9);
    expect(Math.abs(a.flexion)).toBeLessThan(15);
  });
  it("never breaks a wrist, whatever it is asked to reach", () => {
    let k = 5;
    const al = () => (k = (k * 48271) % 2147483647) / 2147483647 - .5;
    for (let i = 0; i < 24; i++) {
      const meta = V(.12 + al() * .3, .72 + al() * .3, -.22 + al() * .12), dedos = V(al(), al(), -1).normalize(), pulgar = V(al() * 2, al() * 2, al()).normalize(), a = probar("D", (c) => c.agarrar("D", meta, dedos, pulgar, .4));
      expect(a.flexion).toBeGreaterThan(-42);
      expect(a.flexion).toBeLessThan(36);
      expect(a.desvio).toBeGreaterThan(-31);                       // a wrist reaches 30 to 39 towards the little finger
      expect(a.desvio).toBeLessThan(20);
      expect(Math.abs(a.giro)).toBeLessThan(76);
    }
  });
});
