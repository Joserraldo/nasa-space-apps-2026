import { describe, expect, it } from "vitest";
import { Capa, corto, porElHueco, rodeo } from "../../src/scenes/colonia/afuera/fisica";

const grados = (a: number) => a * Math.PI / 180;

describe("polvo en la cara", () => {
  it("se barre solo donde pasa el cepillo", () => {
    const capa = new Capa(28, 16, .5);
    const antes = capa.media(), izquierda = capa.columna(-.55, -.35, 1.4), derecha = capa.columna(.2, .7, 1.4);
    for (let i = 0; i < 30; i++) capa.barre(-.45, .4, .2, .3, 1.4, .86);
    expect(capa.media()).toBeLessThan(antes);
    expect(capa.columna(-.55, -.35, 1.4)).toBeLessThan(izquierda);
    expect(capa.columna(.2, .7, 1.4)).toBeCloseTo(derecha, 6);
  });
  it("junta polvo, más abajo que arriba, y nunca pasa de cubrirse", () => {
    const capa = new Capa(4, 4);
    capa.junta(.1);
    expect(capa.d[0]!).toBeGreaterThan(capa.d[12]!);
    capa.junta(9);
    expect(capa.media()).toBeLessThanOrEqual(1);
  });
});

describe("ángulos", () => {
  it("el ángulo corto nunca da la vuelta larga", () => expect(corto(grados(350))).toBeCloseTo(grados(-10), 6));
});

describe("llegar sin atravesar", () => {
  const cosa = { x: 0, z: 0, r: .5 };
  it("rodea lo que está en medio", () => {
    let p = { x: -2, z: .1 };
    for (let i = 0; i < 200; i++) {
      const q = rodeo(p, { x: 2, z: 0 }, [cosa]), d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      p = { x: p.x + (q.x - p.x) / d * Math.min(d, .05), z: p.z + (q.z - p.z) / d * Math.min(d, .05) };
      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(.55);
    }
    expect(Math.hypot(p.x - 2, p.z)).toBeLessThan(.06);
  });
  it("cruza la cuerda solo por el hueco", () => {
    const ruta = [{ x: 0, z: -3 }, { x: 0, z: -.7 }, { x: 0, z: .7 }, { x: 0, z: 3 }];
    expect(porElHueco({ x: -1, z: 2 }, { x: 1, z: 2 }, ruta, 1)).toEqual({ x: -.6, z: 0 }); // first to her side of the opening
    expect(porElHueco({ x: -.3, z: 0 }, { x: .2, z: 3 }, ruta, 1).x).toBeCloseTo(.6, 6);
    expect(porElHueco({ x: 1, z: 2 }, { x: 2, z: -2 }, ruta, 1)).toEqual({ x: 2, z: -2 });
  });
});
