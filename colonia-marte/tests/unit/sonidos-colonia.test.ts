import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Muestras } from "../../src/audio/muestras";
import { archivosRefugio, crearSonidoRefugio } from "../../src/audio/refugio";
import { archivosVital, crearSonidoVital } from "../../src/audio/vital";

function comprobar<T extends string>(crear: (m: Muestras) => (aviso: T) => void, archivos: readonly string[], avisos: T[]) {
  const sonaron: string[] = [];
  const avisar = crear({
    lista: () => true,
    duracion: () => 1,
    una(archivo, { volumen }) {
      expect(volumen).toBeGreaterThan(0);
      expect(volumen).toBeLessThanOrEqual(1);
      sonaron.push(archivo);
      return true;
    },
    lazo() { throw new Error("Quedaría sonando al soltar la acción"); },
  });
  avisos.forEach(avisar);
  expect(sonaron).toHaveLength(avisos.length);
  expect(new Set(sonaron.slice(0, 4)).size).toBe(4);
  expect(sonaron[4]).toBe(sonaron[0]);
  expect(new Set(sonaron)).toEqual(new Set(archivos));
  for (const a of archivos) expect(existsSync("public/audio/" + a), a).toBe(true);
}

describe("Sonidos de la colonia", () => {
  it("refugio alterna los pasos y reproduce una grabación por aviso", () => {
    comprobar(crearSonidoRefugio, archivosRefugio, [
      "paso", "paso", "paso", "paso", "paso", "toma", "engancha", "abre", "llena",
      "sienta", "levanta", "descuelga", "cuelga", "cajon", "cierra", "abreRetrete", "cierraRetrete",
      "sacaComida", "guardaComida", "sacaJuego", "guardaJuego",
    ]);
  });

  it("soporte vital alterna los pasos y reproduce una grabación por aviso", () => {
    comprobar(crearSonidoVital, archivosVital, [
      "paso", "paso", "paso", "paso", "paso", "toma", "conecta", "desconecta", "abre", "cierra",
    ]);
  });
});
