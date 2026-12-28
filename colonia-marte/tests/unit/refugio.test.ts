import { describe, expect, it } from "vitest";
import { MeshBasicMaterial, Vector3 } from "three";
import { chocar, CUERPO } from "../../src/scenes/jezero/recorrido";
import { Obra } from "../../src/scenes/colonia/entrada/obra";
import { bulto, cojin } from "../../src/scenes/colonia/refugio/bolsas";
import { cuarto } from "../../src/scenes/colonia/refugio/cuarto";
import { avanzar, crearEstado, LLENAR } from "../../src/scenes/colonia/refugio/estado";
import { aire, borde, REDONDOS, rodeo } from "../../src/scenes/colonia/refugio/lugar";
import { AGUA_IGUAL, CUBRE, entra, pasa, TORMENTA } from "../../src/scenes/colonia/refugio/medidor";
import { ALTO, BANCO, BOLSA, CELDAS, COLUMNAS, enColumna, PARTES, R, sitioDe } from "../../src/scenes/colonia/refugio/medidas";

describe("medidor del refugio", () => {
  it("usa los dos valores del informe y no supone nada más allá", () => {
    expect(pasa(0)).toBe(1); expect(pasa(AGUA_IGUAL)).toBeCloseTo(TORMENTA.con / TORMENTA.sin); expect(pasa(300)).toBeCloseTo(TORMENTA.con / TORMENTA.sin);
    // 15 to 30 percent less mass with water.
    expect(AGUA_IGUAL).toBeGreaterThanOrEqual(14); expect(AGUA_IGUAL).toBeLessThanOrEqual(17);
  });
  it("cada bolsa lo baja, y con todas nunca llega a cero", () => {
    const l = COLUMNAS.map(() => 0); let antes = entra(l); expect(antes).toBe(1);
    for (let i = 0; i < l.length; i++) for (let k = 1; k <= CELDAS; k++) { l[i] = k; const e = entra(l); expect(e).toBeLessThan(antes); antes = e; }
    expect(CUBRE).toBeGreaterThan(.55); expect(CUBRE).toBeLessThan(.62); expect(antes).toBeGreaterThan(.6); expect(antes).toBeCloseTo(1 - CUBRE * COLUMNAS.length / PARTES * (1 - pasa(BOLSA.grueso * 100)));
  });
});
describe("bolsas", () => {
  it("solo se llenan enganchadas y con la llave abierta", () => {
    const e = crearEstado([]), c = e.columnas[0]!; const pasar = (s: number, tiene = -1) => { for (let i = 0; i < s * 60; i++) avanzar(e, 1 / 60, tiene); };
    c.baja = .8; pasar(.1, 0); expect(c.baja).toBe(.8); pasar(1); expect(c.baja).toBe(0);
    c.baja = 1; c.enganchada = true; pasar(1); expect(c.agua).toBe(0); expect(c.baja).toBe(1);
    c.llave = 1; pasar(LLENAR / 2); expect(c.agua).toBeCloseTo(CELDAS / 2, 1); pasar(LLENAR); expect(c.agua).toBe(CELDAS);
  });
  it("avisa una sola vez que se llenó, aunque la niña ya no esté", () => {
    const e = crearEstado([]), c = e.columnas[2]!, avisos: number[] = []; Object.assign(c, { baja: 1, enganchada: true, llave: 1 });
    for (let i = 0; i < LLENAR * 120; i++) avisos.push(...avanzar(e, 1 / 60)); expect(avisos).toEqual([2]);
  });
  it("una llave soltada a medio abrir se cierra sola, y abierta se queda", () => {
    const e = crearEstado([]), [a, b] = e.columnas as [typeof e.columnas[0], typeof e.columnas[0]]; Object.assign(a, { baja: 1, enganchada: true, llave: .4 }); Object.assign(b, { baja: 1, enganchada: true, llave: .8 });
    for (let i = 0; i < 30; i++) avanzar(e, 1 / 60); expect(a.llave).toBe(0); expect(a.agua).toBe(0); expect(b.llave).toBe(.8); expect(b.agua).toBeGreaterThan(0);
  });
  it("llena tiene el grueso que cuenta el medidor y vacía casi nada", () => {
    let mas = 0, vacia = 0; for (let u = -1; u <= 1; u += .1) for (let v = -1; v <= 1; v += .1) { mas = Math.max(mas, bulto(u, v, 1)); vacia = Math.max(vacia, bulto(u, v, 0)); }
    expect(mas * 2).toBeGreaterThan(BOLSA.grueso * .95); expect(mas * 2).toBeLessThan(BOLSA.grueso * 1.15); expect(vacia).toBeLessThan(.03);
    // Both ends have the same points: one turns into the other.
    expect(cojin(1).getAttribute("position").count).toBe(cojin(0).getAttribute("position").count);
  });
});
describe("cuarto", () => {
  it("la niña cabe en el sitio de cada columna, sin que nada la empuje", () => {
    COLUMNAS.forEach((_, i) => {
      const s = sitioDe(i), p = { x: s.x, z: s.z }; chocar(p, REDONDOS, borde, []); expect(Math.hypot(p.x - s.x, p.z - s.z), `columna ${i}`).toBeLessThan(.02);
      // The bag is in front of her, within the reach of her arms (27 cm from a shoulder 78 cm high, and she leans).
      const [x, , z] = enColumna(i, 0, 1, 0); expect(Math.hypot(x - s.x, z - s.z)).toBeLessThan(.32); expect(-Math.sin(s.rumbo) * (x - s.x) - Math.cos(s.rumbo) * (z - s.z)).toBeGreaterThan(.2);
    });
  });
  it("rodea el banco: ningún tramo lo cruza", () => {
    for (let a = 0; a < 6.28; a += .4) COLUMNAS.forEach((_, i) => {
      const p = { x: 1.2 * Math.sin(a), z: 1.2 * Math.cos(a) }, s = sitioDe(i); let n = 0;
      for (; n < 40 && Math.hypot(p.x - s.x, p.z - s.z) > .01; n++) { const v = rodeo(p, s); for (let k = 1; k <= 10; k++) expect(Math.hypot(p.x + (v.x - p.x) * k / 10, p.z + (v.z - p.z) * k / 10)).toBeGreaterThan(BANCO.fuera + CUERPO); p.x = v.x; p.z = v.z; }
      expect(n).toBeLessThan(12);
    });
  });
  it("la cámara nunca tiene aire dentro del banco ni detrás de las bolsas", () => {
    expect(aire(new Vector3(0, .2, .3))).toBeLessThanOrEqual(0); expect(aire(new Vector3(0, 1.3, 0))).toBeLessThanOrEqual(0); expect(aire(new Vector3(R - .1, 1, 0))).toBeLessThan(0); expect(aire(new Vector3(1.25, 1.1, 0))).toBeGreaterThan(.4);
  });
  it("lo fijo cabe en su presupuesto y no sale del casco", () => {
    const o = new Obra(); cuarto(o); expect(o.triangulos).toBeLessThan(100_000); const g = o.malla(new MeshBasicMaterial(), (x) => x).geometry.getAttribute("position");
    let r = 0, y = 0; for (let i = 0; i < g.count; i++) { r = Math.max(r, Math.hypot(g.getX(i), g.getZ(i))); y = Math.max(y, g.getY(i)); } /* The brackets go a little into the wall that holds them. */ expect(r).toBeLessThan(R + .06); expect(y).toBeLessThan(ALTO + .01);
  });
});
