import { describe, expect, it } from "vitest";
import { crearSecuenciaIlustrada, siguienteLinea } from "../../src/game/intro-ilustrada";
import { cargarIntro } from "../../src/game/intro";

describe("intro ilustrada", () => {
  it("conserva cada línea y su tiempo en el panel de Codex correspondiente", () => {
    const secuencia = crearSecuenciaIlustrada(cargarIntro());
    expect(secuencia.filter(cue => cue.linea).map(cue => [cue.panel, cue.segundo, cue.linea?.linea])).toEqual([
      ["intro-01", 0.6, "intro.familias"],
      ["intro-02", 6.4, "intro.primero"],
      ["intro-03", 12.8, "intro.iris"],
      ["intro-04", 20.4, "intro.tess"],
      ["intro-04", 23.6, "intro.nia"],
      ["intro-04", 26.8, "intro.vera"],
      ["intro-05", 30.3, "intro.soles"],
      ["intro-05", 33.2, "intro.sol"],
      ["intro-06", 36.8, "intro.alarma"],
      ["intro-07", 44.4, "mision.viaje.plan.pregunta"],
    ]);
  });

  it("avanza una línea incluso cuando la siguiente comparte panel", () => {
    const secuencia = crearSecuenciaIlustrada(cargarIntro());
    const tess = secuencia.findIndex(cue => cue.linea?.linea === "intro.tess");
    expect(secuencia[siguienteLinea(secuencia, tess)]?.linea?.linea).toBe("intro.nia");
  });

  it("omite la pausa entre paneles al avanzar y se detiene en la decisión", () => {
    const secuencia = crearSecuenciaIlustrada(cargarIntro());
    const alarma = secuencia.findIndex(cue => cue.linea?.linea === "intro.alarma");
    const decision = siguienteLinea(secuencia, alarma);
    expect(secuencia[decision]?.toma.decision?.map(opcion => opcion.id)).toEqual(["refugio", "escudo"]);
    expect(siguienteLinea(secuencia, decision)).toBe(decision);
  });
});
