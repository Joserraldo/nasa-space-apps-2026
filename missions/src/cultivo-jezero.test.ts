import { describe, expect, it } from "vitest";
import { esMisionCultivo, MISION_CULTIVO } from "./cultivo-jezero.js";
import { MISION_JEZERO } from "./jezero.js";
import { MISION_VIAJE_MARTE } from "./viaje-marte.js";

describe("misión de cultivo", () => {
  it("mantiene los siete objetivos en orden, desde el mapa hasta la despensa", () => {
    expect(MISION_CULTIVO).toMatchObject({ id: "jezero-cultivo", sitio: "marte_jezero" });
    expect(MISION_CULTIVO.pasos.map(({ n, meta, tituloKey }) => [n, meta, tituloKey])).toEqual([
      [1, "mapa", "c3.objetivo.mapa"],
      [2, "agua", "c3.objetivo.agua"],
      [3, "siembra", "c3.objetivo.siembra"],
      [4, "riego", "c3.objetivo.riego"],
      [5, "luz", "c3.objetivo.luz"],
      [6, "cosecha", "c3.objetivo.cosecha"],
      [7, "despensa", "c3.objetivo.despensa"],
    ]);
  });

  it("distingue cultivo del viaje y del aterrizaje en Jezero", () => {
    expect(esMisionCultivo(MISION_CULTIVO)).toBe(true);
    expect(esMisionCultivo(MISION_JEZERO)).toBe(false);
    expect(esMisionCultivo(MISION_VIAJE_MARTE)).toBe(false);
  });
});
