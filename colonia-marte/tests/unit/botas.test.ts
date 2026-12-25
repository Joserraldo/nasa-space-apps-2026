import { readFileSync } from "node:fs";
import { BoxGeometry, Matrix4, PlaneGeometry, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Piso } from "../../src/scenes/nave/piso";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { Flotador } from "../../src/scenes/personas/flotar";

const { padres, juntas } = JSON.parse(readFileSync("tests/fixtures/exploradora-esqueleto.json", "utf8")) as { padres: Record<string, string | null>; juntas: Record<string, [number, number, number]> };
const crear = () => { const orden: string[] = [], pon = (n: string) => { if (orden.includes(n)) return; const p = padres[n]; if (p) pon(p); orden.push(n); }; Object.keys(juntas).forEach(pon); return new Esqueleto(orden.map((nombre) => ({ nombre, padre: padres[nombre] ?? null, reposo: new Vector3(...juntas[nombre]!) }))); };
const DT = 1 / 60, libre = () => null, nada = () => {};
function nina(suelo = -.15) {
  const c = new Caminante(crear());
  c.suelo = () => suelo;
  const f = new Flotador(c, libre);
  f.pos.set(0, suelo + .62, 0);
  return { c, f };
}

describe("floor of the ship", () => {
  const llano = new PlaneGeometry(2, 4).rotateX(-Math.PI / 2);
  it("is read from the model, with its low plates, and furniture is left out", () => {
    const p = new Piso();
    p.sumar(llano, new Matrix4().makeTranslation(0, -.15, 2));
    p.sumar(new BoxGeometry(.4, .10, .4), new Matrix4().makeTranslation(.5, -.10, 2));
    p.sumar(new BoxGeometry(.4, .80, .4), new Matrix4().makeTranslation(-.5, .25, 2));
    expect(p.alto(0, 2)).toBeCloseTo(-.15, 3);
    expect(p.alto(.5, 2)).toBeCloseTo(-.05, 3);
    expect(p.alto(-.5, 2)).toBeCloseTo(-.15, 3);
    expect(p.alto(9, 90)).toBeCloseTo(-.15, 3);
  });
});

describe("magnetic boots", () => {
  it("the foot that holds does not slide, and rests on the floor", () => {
    const { c, f } = nina();
    f.posarse(-.15);
    const antes = c.pies.map((p) => p.ancla.clone());
    let pasos = 0, peor = 0;
    for (let i = 0; i < 240; i++) {
      const volaba = c.pies.map((p) => p.vuela);
      f.pisar(DT, 0, -.72, nada);
      c.pies.forEach((p, k) => {
        if (!p.vuela && !volaba[k]) peor = Math.max(peor, p.ancla.distanceTo(antes[k]!));
        if (!p.vuela && volaba[k]) { pasos++; expect(p.ancla.y).toBeCloseTo(-.15, 5); }
        antes[k]!.copy(p.ancla);
      });
    }
    expect(pasos).toBeGreaterThan(5);
    expect(peor).toBeLessThan(.001);
    expect(f.pos.z).toBeLessThan(-2);
  });
  it("she stops at once: nobody drifts with the feet held", () => {
    const { f } = nina();
    f.posarse(-.15);
    for (let i = 0; i < 90; i++) f.pisar(DT, .72, 0, nada);
    const x = f.pos.x;
    for (let i = 0; i < 90; i++) f.pisar(DT, 0, 0, nada);
    expect(f.pos.x - x).toBeLessThan(.25);
    expect(f.vel.length()).toBeLessThan(.02);
  });
  it("changing between floating and standing never jumps", () => {
    const { c, f } = nina();
    f.planta = 1;
    for (let i = 0; i < 60; i++) f.avanzar(DT, 0, 0, .47, false);
    const cabeza = () => f.alMundo(c.e.P("cabeza").clone()), antes = cabeza();
    let salto = 0;
    const mide = () => { const n = cabeza(); salto = Math.max(salto, n.distanceTo(antes)); antes.copy(n); };
    f.posarse(-.15);
    for (let i = 0; i < 60; i++) { f.pisar(DT, 0, 0, nada); mide(); }
    f.despegar();
    for (let i = 0; i < 90; i++) { f.planta = Math.max(0, f.planta - DT / .4); f.avanzar(DT, 0, 0, 1.05, false); mide(); }
    expect(salto).toBeLessThan(.03);
    expect(f.pos.y).toBeGreaterThan(.55);
  });
  it("a push along the floor keeps her out of what is solid", () => {
    const { f } = nina(), pared = (pos: Vector3, vel: Vector3) => { if (pos.z < -.5) { pos.z = -.5; vel.z = Math.max(0, vel.z); } };
    f.posarse(-.15);
    for (let i = 0; i < 180; i++) f.pisar(DT, 0, -.72, pared);
    expect(f.pos.z).toBeCloseTo(-.5, 2);
  });
});
