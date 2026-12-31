import { describe, expect, it } from "vitest";
import { Capa, corto, enRuta, esquiva, rodeo } from "../../src/scenes/colonia/afuera/fisica";
import { CUERDA_HUECO } from "../../src/scenes/colonia/afuera/medidas";
import { Senda } from "../../src/scenes/colonia/afuera/senda";
import { planoDe } from "../../src/scenes/colonia/afuera/plano";
import { SITIO_IDS } from "../../src/scenes/jezero/recorrido";

type P = { x: number; z: number };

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

describe("palos finos en el camino", () => {
  const anda = (palos: { x: number; z: number; r: number }[], desvio: number, dt = 1 / 60) => {
    const p = { x: desvio, z: -1 }; let lado: 1 | -1 = 1, cerca = 9, t = 0;
    for (; t < 6 && p.z < 1; t += dt) { const v = esquiva(p, 0, 1, palos, .25, () => true, lado); if (v) { lado = v.lado; p.x += v.x * .9 * dt; p.z += v.z * .9 * dt; } for (const c of palos) cerca = Math.min(cerca, Math.hypot(p.x - c.x, p.z - c.z) - c.r); }
    return { t, cerca };
  };
  it("pasa al lado de una estaca, de frente o descentrada, sin tocarla ni pararse", () => {
    for (let d = -.3; d <= .3; d += .02) for (const dt of [1 / 30, 1 / 60, 1 / 144]) { const { t, cerca } = anda([{ x: 0, z: 0, r: .02 }], d, dt); expect(t, `${d}`).toBeLessThan(3.2); expect(cerca).toBeGreaterThan(.22); }
  });
  it("rodea dos tan juntas que no cabe en medio", () => { for (let d = -.3; d <= .3; d += .02) { const { t, cerca } = anda([{ x: -.12, z: 0, r: .02 }, { x: .13, z: .05, r: .02 }], d); expect(t, `${d}`).toBeLessThan(3.8); expect(cerca).toBeGreaterThan(.22); } });
  it("va por el lado donde cabe, y delante del palo no cambia de idea", () => {
    const palo = [{ x: 0, z: .5, r: .02 }], va = (cabe: (x: number) => boolean, lado: 1 | -1) => esquiva({ x: 0, z: 0 }, 0, 1, palo, .25, cabe, lado);
    // Free on both sides, the side she already took; with a wall on one, the other, whichever she had taken.
    for (const lado of [1, -1] as const) { const a = va(() => true, lado)!; expect(a.lado).toBe(lado); expect(Math.sign(a.x)).toBe(lado); expect(va((x) => x > 0, lado)!.x).toBeGreaterThan(0); expect(va((x) => x > 0, lado)!.lado).toBe(1); expect(va((x) => x < 0, lado)!.x).toBeLessThan(0); expect(va((x) => x < 0, lado)!.lado).toBe(-1); expect(va(() => false, lado)).toBeNull(); }
  });
  it("sin nada delante no cambia el camino, y al lado de una puede alejarse", () => {
    expect(esquiva({ x: 0, z: 0 }, 0, 1, [{ x: .3, z: .4, r: .02 }, { x: 0, z: -.3, r: .02 }], .25, () => true)).toMatchObject({ x: 0, z: 1 });
    for (let a = 0; a < 6.28; a += .3) { const c = [{ x: .235 * Math.sin(a), z: .235 * Math.cos(a), r: .02 }]; for (let b = 0; b < 6.28; b += .3) expect(esquiva({ x: 0, z: 0 }, Math.sin(b), Math.cos(b), c, .25, () => true)).not.toBeNull(); }
  });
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
    const ruta = [{ x: 0, z: -9 }, { x: 0, z: -.7 }, { x: 0, z: .7 }, { x: 0, z: 9 }], senda = new Senda(ruta, 1), uno = senda.hacia({ x: -1, z: 2 }, { x: 1, z: 2 });
    expect(uno.x).toBeCloseTo(-.6, 6); expect(Math.abs(uno.z)).toBeLessThan(.71); // first to her side of the opening
    expect(senda.hacia({ x: -.3, z: 0 }, { x: .2, z: 3 }).x).toBeCloseTo(.6, 6);
    expect(senda.hacia({ x: 1, z: 2 }, { x: 2, z: -2 })).toEqual({ x: 2, z: -2 });
  });
  it("de cualquier lado a cualquier otro llega, sin atravesar la cuerda, en los tres sitios", () => {
    const cruza = (a: P, b: P, c: P, d: P) => { const l = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x)); return l(a, b, c) * l(a, b, d) < 0 && l(c, d, a) * l(c, d, b) < 0; }; let s = 7; const al = () => (s = s * 48271 % 2147483647) / 2147483647;
    for (const id of SITIO_IDS) { const ruta = planoDe(id, { x: 0, z: 0 }).cuerda, m = ruta[2]!, senda = new Senda(ruta, CUERDA_HUECO);
      for (let n = 0; n < 200; n++) {
        const p = { x: m.x + (al() - .5) * 7, z: m.z + (al() - .5) * 7 }, meta = { x: m.x + (al() - .5) * 7, z: m.z + (al() - .5) * 7 }; if (enRuta(ruta, p).lejos < .25 || enRuta(ruta, meta).lejos < .25) continue; let k = 0;
        for (; k < 800 && Math.hypot(p.x - meta.x, p.z - meta.z) > .1; k++) { const a = senda.hacia(p, meta), l = Math.hypot(a.x - p.x, a.z - p.z), q = { x: p.x + (a.x - p.x) / l * Math.min(l, .05), z: p.z + (a.z - p.z) / l * Math.min(l, .05) }; ruta.forEach((c, i) => { if (i !== CUERDA_HUECO && ruta[i + 1]) expect(cruza(p, q, c, ruta[i + 1]!), `${id} ${n}`).toBe(false); }); p.x = q.x; p.z = q.z; }
        expect(k, `${id} ${n}`).toBeLessThan(800);
      } }
  });
});
