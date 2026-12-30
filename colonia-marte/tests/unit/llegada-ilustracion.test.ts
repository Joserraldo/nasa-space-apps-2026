import { Group, Mesh } from "three";
import { describe, expect, it } from "vitest";
import { alLugar, CAPA_LUGAR, CLIMAS, crearUniformes, ponerClima, Ritmo } from "../../src/scenes/llegada/ilustracion";

describe("illustrated finish of the arrival", () => {
  it("steps down once per slow stretch and never climbs back", () => {
    const r = new Ritmo(1 / 40, 80);
    for (let i = 0; i < 400; i++) expect(r.paso(1 / 60)).toBe(false);
    expect(r.nivel).toBe(2);
    let cambios = 0;
    for (let i = 0; i < 400; i++) if (r.paso(1 / 20)) cambios++;
    expect(cambios).toBe(2);
    expect(r.nivel).toBe(0);
    for (let i = 0; i < 400; i++) expect(r.paso(1 / 60)).toBe(false);
    expect(r.nivel).toBe(0);
  });
  it("ignores pauses, such as a hidden tab", () => {
    const r = new Ritmo(1 / 40, 5);
    for (let i = 0; i < 100; i++) expect(r.paso(2)).toBe(false);
    expect(r.nivel).toBe(2);
  });
  it("puts scenery in its own layer, children included", () => {
    const g = new Group(), m = new Mesh();
    g.add(m);
    alLugar(g);
    expect(m.layers.isEnabled(CAPA_LUGAR)).toBe(true);
    expect(m.layers.isEnabled(0)).toBe(false);
  });
  it("gives each place its own exposure", () => {
    const u = crearUniformes();
    ponerClima(u, CLIMAS.invernadero);
    expect(u.uLuz.value).toBe(CLIMAS.invernadero.luz);
    expect(u.uTinte.value.toArray()).toEqual([...CLIMAS.invernadero.tinte]);
  });
});
