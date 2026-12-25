import { describe, expect, it } from "vitest";
import { CAMINO, estadoLugar, lugaresDeMision, RUTAS } from "../../src/game/mapa-mision";
import { mapaDeMisiones } from "../../src/game/mapa-misiones";

const estados = (capitulo: number, paso: number, cumplida = false) =>
  lugaresDeMision(capitulo, "es", paso, cumplida).map(lugar => `${lugar.id}:${lugar.estado}`);

describe("mission map states", () => {
  it("starts a mission with the first place current and the rest pending", () => {
    expect(estados(2, 1)).toEqual([
      "orbita:now", "sitio:next", "aterrizar:next", "habitat:next", "refugio:next", "antena:next",
    ]);
  });

  it("marks the landing done once the habitat starts, and never makes it the current place", () => {
    expect(estados(2, 3)).toContain("aterrizar:next");
    expect(estados(2, 4)).toEqual([
      "orbita:done", "sitio:done", "aterrizar:done", "habitat:now", "refugio:next", "antena:next",
    ]);
  });

  it("keeps the last place current on the last step, and marks every place done when the mission is complete", () => {
    expect(estados(2, 8).at(-1)).toBe("antena:now");
    expect(estados(2, 8, true).every(estado => estado.endsWith(":done"))).toBe(true);
  });

  it("changes the places with the chapter", () => {
    expect(lugaresDeMision(1, "es", 1).map(lugar => lugar.id)).toEqual(["puente", "tripulacion", "modulos", "refugio", "antena"]);
    expect(lugaresDeMision(3, "en", 1).map(lugar => lugar.nombre)).toEqual(["Colony", "Water", "Sowing", "Sprouts", "Harvest"]);
    expect(lugaresDeMision(9, "es", 1)).toEqual([]);
  });

  it("puts every place on a vertex or an edge of the path, in order", () => {
    for (const lugares of Object.values(RUTAS)) {
      const tramos = lugares!.map(lugar => lugar.tramo);
      expect(tramos).toEqual([...tramos].sort((a, b) => a - b));
      for (const { x, y, tramo } of lugares!) {
        const [ax, ay] = CAMINO[tramo]!;
        const [bx, by] = CAMINO[tramo + 1] ?? CAMINO[tramo]!;
        const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
        expect(Math.abs(cross)).toBe(0);
      }
    }
  });

  it("resolves single place states", () => {
    expect(estadoLugar([5, 6], undefined, 6, false)).toBe("now");
    expect(estadoLugar([5, 6], undefined, 7, false)).toBe("done");
    expect(estadoLugar([5, 6], undefined, 2, false)).toBe("next");
    expect(estadoLugar([], undefined, 8, false)).toBe("next");
    expect(estadoLugar([5, 6], undefined, 1, true)).toBe("done");
  });

  it("opens on the current mission, shows past missions done and keeps later ones locked", () => {
    const map = mapaDeMisiones({ capitulo: 2, pasoActual: 3, cumplida: false }, "es", { 2: "x", 3: "y" });
    expect(map.current).toBe(2);
    const [m1, m2, m3] = map.missions;
    expect(m1!.locked).toBe(false);
    expect(m1!.places.every(place => place.state === "done")).toBe(true);
    expect(m2!.places.map(place => place.state)).toEqual(["done", "now", "next", "next", "next", "next"]);
    expect(m3!.locked).toBe(true);
    expect(m3!.places.every(place => place.state === "next")).toBe(true);
    expect([m1!.hasPatch, m2!.hasPatch, m3!.hasPatch]).toEqual([false, true, true]);
  });
});
