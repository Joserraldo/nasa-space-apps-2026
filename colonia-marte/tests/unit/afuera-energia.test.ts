import { describe, expect, it } from "vitest";
import { direccionDelSol, INCLINACION_EJE_GRADOS, LATITUD_JEZERO, POLVO_MAXIMO } from "../../src/game/energia-solar";
import { Campo, momentoDe, rumboDe } from "../../src/scenes/colonia/afuera/energia";
import { azDe, Capa, elDe } from "../../src/scenes/colonia/afuera/fisica";
import { SOL } from "../../src/scenes/jezero/acuarela";

const hoja = (abre: number, desvio: number, polvo: number) => ({ abre, az: azDe(SOL) + desvio, capa: new Capa(28, 16, polvo) });

describe("el campo de paneles y energia-solar.ts", () => {
  it("el Sol pintado corresponde a una hora y una estación reales de Jezero", () => {
    const m = momentoDe(SOL), sol = direccionDelSol(m.horaDelDia, LATITUD_JEZERO, m.declinacionGrados);
    expect(sol.alturaGrados).toBeCloseTo(elDe(SOL) * 180 / Math.PI, 4);
    expect(sol.azimutGrados).toBeCloseTo(rumboDe(azDe(SOL)), 4);
    expect(Math.abs(m.declinacionGrados)).toBeLessThan(INCLINACION_EJE_GRADOS);
  });
  it("la aguja sube por las tres causas: abrir, girar y barrer", () => {
    const h = hoja(0, 1.8, .5), c = new Campo(SOL, [h]), aguja = () => { c.avanzar(1 / 60); return c.vista.paneles[0]!.aguja; };
    const cerrado = aguja(); h.abre = 1; const abierto = aguja(); h.az = azDe(SOL); const girado = aguja();
    const habia = h.capa.media(); h.capa.d.fill(0); c.barrido(0, habia); const limpio = aguja();
    expect(cerrado).toBe(0);
    expect(abierto).toBeGreaterThan(cerrado + .05);
    expect(girado).toBeGreaterThan(abierto + .2);
    expect(limpio).toBeGreaterThan(girado + .2);
    expect(limpio).toBeGreaterThan(.98);
    expect(c.parte).toBeGreaterThan(.98);
  });
  it("el polvo dibujado y el de la cuenta son el mismo, y solo cae sobre lo abierto", () => {
    const a = hoja(1, 0, .1), b = hoja(0, 0, 0), c = new Campo(SOL, [a, b]); c.soles(30);
    expect(c.estado.paneles[0]!.polvo).toBeCloseTo(a.capa.media() * POLVO_MAXIMO, 6);
    expect(a.capa.media()).toBeGreaterThan(.1);
    expect(b.capa.media()).toBe(0);
    const habia = a.capa.media(); a.capa.barre(0, .4, .3, .5, 1.4, .86); c.barrido(0, habia);
    expect(c.estado.paneles[0]!.polvo).toBeCloseTo(a.capa.media() * POLVO_MAXIMO, 6);
  });
});
