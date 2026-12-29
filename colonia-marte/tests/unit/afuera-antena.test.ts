import { describe, expect, it } from "vitest";
import { ENLAZA, oye, PLATO, pulso } from "../../src/scenes/colonia/afuera/oido";
import { ANTENA, META } from "../../src/scenes/colonia/afuera/medidas";

const G = Math.PI / 180;
describe("la antena de afuera y antena.ts", () => {
  it("es el plato dibujado y se oye entero cuando mira a la señal", () => {
    expect(PLATO.diametroM).toBe(2 * ANTENA.radio);
    expect(oye(META.az, META.el).claridad).toBeCloseTo(1, 6);
  });
  it("con la altura del comienzo, una vuelta entera pasa por la pista", () => {
    expect(oye(META.az, META.el - .14).guia).toBeGreaterThan(.4);
  });
  it("da tiempo de parar dentro del haz antes de pasarse", () => {
    let dentro = 0; const dt = 1 / 60;
    for (let az = META.az + 12 * G; az > META.az - 12 * G;) { const r = oye(az, META.el); if (r.claridad > ENLAZA.claridad) dentro += dt; az -= pulso(r.guia) * dt; }
    expect(dentro).toBeGreaterThan(.8);
  });
});
