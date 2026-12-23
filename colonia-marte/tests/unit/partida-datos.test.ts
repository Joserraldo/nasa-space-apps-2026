import { describe, expect, it } from "vitest";
import { datoDeEscena, datosDeCapitulo, datosGanados, olvidarDatos, registrarDato, urlLugar } from "../../src/game/datos-aprendidos";
import { CAPITULOS } from "../../src/game/historia";

describe("real-data facts of the story (UI v2 fact card and result)", () => {
  it("turns every scene that cites a source into one numbered fact", () => {
    const facts = datosDeCapitulo(2, "es");
    const cited = CAPITULOS.find(c => c.capitulo === 2)!.escenas.filter(e => e.fuente);
    expect(facts.map(f => f.id)).toEqual(cited.map(e => e.id));
    expect(facts.map(f => f.n)).toEqual(facts.map((_, i) => i + 1));
    expect(new Set(facts.map(f => f.total))).toEqual(new Set([facts.length]));
    for (const fact of facts) {
      expect(fact.titulo).not.toContain("c2.");
      expect(fact.fuente.length).toBeGreaterThan(3);
    }
  });

  it("finds the fact of a scene and nothing for a scene without a source", () => {
    expect(datoDeEscena({ id: "c2-ruta" }, 2, "es")?.fuente).toContain("Mars Trek");
    expect(datoDeEscena({ id: "c2-satelite" }, 2, "es")).toBeNull();
  });

  it("keeps only the facts the child has seen, in story order", () => {
    olvidarDatos();
    expect(datosGanados(2, "es")).toEqual([]);
    registrarDato(2, "c2-espera");
    registrarDato(2, "c2-ruta");
    expect(datosGanados(2, "es").map(f => f.id)).toEqual(["c2-ruta", "c2-espera"]);
    olvidarDatos();
    expect(datosGanados(2, "es")).toEqual([]);
  });

  it("builds the place art URL with or without the lugar- prefix", () => {
    expect(urlLugar("orbita")).toBe("/ui/v2/lugar-orbita.webp");
    expect(urlLugar("lugar-orbita")).toBe("/ui/v2/lugar-orbita.webp");
  });
});
