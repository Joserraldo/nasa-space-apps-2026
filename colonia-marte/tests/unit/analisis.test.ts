import { describe, expect, it } from "vitest";
import { analizar, LIMITES_LAB, type Colonia } from "../../src/game/analisis";
import { avanzar as avanzarCultivo, crearMezcla } from "../../src/game/cultivo-hidroponico";
import { avanzarCasa, cambiarBolsa, cambiarFiltroAire, crearVital, type Vital } from "../../src/game/soporte-vital";

const casa = (vital: Partial<Vital> = {}, resto: Partial<Colonia> = {}): Colonia =>
  ({ vital: crearVital(vital), co2ppm: 1100, hieloSinLimpiar: 0, ...resto });
const todo = (c: Colonia) => [...analizar(c, "agua"), ...analizar(c, "aire")];
const malas = (c: Colonia) => todo(c).filter((m) => m.estado === "mal").map((m) => m.id);

describe("laboratorio", () => {
  it("cuatro medidas de agua y cuatro de aire, cada una con su fuente, y una casa cuidada sale bien", () => {
    expect(analizar(casa(), "agua")).toHaveLength(4);
    expect(analizar(casa(), "aire")).toHaveLength(4);
    expect(todo(casa()).every((m) => m.estado === "bien" && m.equipo === null && m.fuente !== "")).toBe(true);
  });

  it("el hielo sin limpiar, la bolsa llena y el filtro viejo cambian cada uno sus medidas", () => {
    expect(malas(casa({}, { hieloSinLimpiar: 1 }))).toEqual(["perclorato", "manganeso"]);
    expect(malas(casa({ bolsaSalmuera: 1 }))).toEqual(["amoniacoAgua", "amoniacoAire"]);
    expect(malas(casa({ filtroAire: 1 }))).toEqual(["monoxido", "formaldehido"]);
    expect(malas(casa({ llaveAbierta: false }))).toEqual(["carbonoOrganico"]);
    expect(analizar(casa({ bolsaSalmuera: 1 }), "agua").find((m) => m.id === "amoniacoAgua")?.equipo).toBe("salmuera");
  });

  it("lo que no tiene documento de NASA está marcado como [S]", () => {
    expect(LIMITES_LAB.perclorato.fuente).toBe("[S]");
    expect(LIMITES_LAB.co2.fuente).toBe("[S]");
  });

  it("cuidando todo, 90 días salen bien", { timeout: 60_000 }, () => {
    let vital = crearVital(), cultivo = crearMezcla(undefined, 0.5);
    for (let d = 1; d <= 90; d++) {
      const r = avanzarCasa(vital, cultivo, 24, avanzarCultivo);
      vital = r.vital; cultivo = r.cultivo;
      expect(malas({ vital, co2ppm: cultivo.sala.co2ppm, hieloSinLimpiar: 0 }), `día ${d}`).toEqual([]);
      if (d % 12 === 0) vital = cambiarFiltroAire(vital);
      if (vital.bolsaSalmuera > 0.7) vital = cambiarBolsa(vital);
    }
  });
});
