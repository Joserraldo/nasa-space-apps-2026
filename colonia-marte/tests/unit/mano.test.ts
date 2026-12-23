import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { LATA } from "../../src/scenes/nave/brote";
import { cenir, cerrarDedos, enLaMano, Esqueleto, palmaDe, type Lado } from "../../src/scenes/personas/esqueleto";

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
