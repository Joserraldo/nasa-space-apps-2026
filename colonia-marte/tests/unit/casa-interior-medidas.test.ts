import { describe, expect, it } from "vitest";
import { MeshBasicMaterial, Vector3 } from "three";
import { BOCA, EJE, RADIO, VENTANA } from "../../src/scenes/jezero/tela";
import { chocar } from "../../src/scenes/jezero/recorrido";
import { Obra } from "../../src/scenes/colonia/entrada/obra";
import { Acciones, COSAS } from "../../src/scenes/colonia/casa/acciones";
import { casco } from "../../src/scenes/colonia/casa/casco";
import { enseres } from "../../src/scenes/colonia/casa/enseres";
import { crearEstado } from "../../src/scenes/colonia/casa/estado";
import { literas } from "../../src/scenes/colonia/casa/literas";
import { borde, MUEBLES } from "../../src/scenes/colonia/casa/lugar";
import { anchoEn, CUBIERTA, LITERAS, R, TECHO, VENTANA_EN, Z0 } from "../../src/scenes/colonia/casa/medidas";

describe("la casa por dentro corresponde a la de fuera", () => {
  it("tiene el radio, el largo y la ventana de la tela", () => {
    expect(R).toBe(RADIO); expect(Z0).toBe(BOCA);
    expect(VENTANA_EN.z).toBeCloseTo(BOCA - VENTANA.s);
    expect(VENTANA_EN.y + CUBIERTA).toBeCloseTo(EJE + RADIO * Math.sin((-90 + 180 * VENTANA.u) * Math.PI / 180));
  });
  it("deja la ventana a la altura de los ojos de una niña de 1,3 m y alto para un adulto", () => {
    expect(VENTANA_EN.y).toBeGreaterThan(1.1); expect(VENTANA_EN.y).toBeLessThan(1.5); expect(TECHO).toBeGreaterThan(2.1);
  });
  it("tiene cinco literas que caben dentro de la pared", () => {
    expect(LITERAS).toHaveLength(5); expect(LITERAS.filter((l) => l.suya)).toHaveLength(1);
    for (const l of LITERAS) expect(anchoEn(l.riel)).toBeGreaterThan(1.1);
  });
  it("no pasa de 100 mil triángulos en lo construido", () => {
    const o = new Obra(); casco(o); literas(o); enseres(o);
    expect(o.triangulos).toBeLessThan(90_000);
    o.malla(new MeshBasicMaterial(), (x) => x);
  });
});
describe("donde se para para usar cada cosa", () => {
  it("está libre de muebles y paredes, abierta o cerrada", () => {
    const estado = crearEstado(), a = new Acciones({} as never, estado, () => {});
    for (const v of [0, .5, 1]) {
      for (const c of estado.cortinas) c.v = v; estado.tapa.v = v; estado.rejilla.v = v;
      for (const c of COSAS) {
        const s = a.sitio(c), p = new Vector3(s.x, 0, s.z); chocar(p, [], borde, MUEBLES);
        expect(Math.hypot(p.x - s.x, p.z - s.z), `${c} con ${v}`).toBeLessThan(.05);
        const h = a.asidero(c);
        expect(Math.hypot(h.x - s.x, h.z - s.z), `alcanza ${c} con ${v}`).toBeLessThan(.55);
        expect(h.y, c).toBeGreaterThan(.35); expect(h.y, c).toBeLessThan(1.4);
      }
    }
  });
});
