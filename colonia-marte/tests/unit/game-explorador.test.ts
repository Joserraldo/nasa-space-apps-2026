import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  CLAVE_EXPLORADOR, COLORES_TRAJE, COLOR_TRAJE_DEFECTO, COLOR_TRAJE_INICIAL, cargarExplorador, claveNombreColor,
  conColorTraje, esColorTraje, exploradorNuevo, guardarExplorador, hexTraje, leerExplorador,
} from "../../src/game/explorador";
import { existe } from "../../src/game/i18n";

function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = { ...inicial };
  return { datos, getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } };
}

describe("explorador: color del traje", () => {
  it("los colores son los cinco de la maqueta del perfil", () => {
    const maqueta = readFileSync("docs/diseno-ui-v2/perfil/index.html", "utf8");
    const botones = maqueta.match(/<div class="colors">(.*?)<\/div>/s)![1]!;
    const hexMaqueta = [...botones.matchAll(/background:(#[0-9a-f]{6})/gi)].map(m => m[1]);
    expect(COLORES_TRAJE.map(c => c.hex)).toEqual(hexMaqueta);
    expect(COLORES_TRAJE.find(c => c.id === COLOR_TRAJE_INICIAL)!.hex).toBe("#4cc4ff");
  });

  it("el valor por defecto es el blanco de hoy y ningún color elegible lo repite", () => {
    expect(COLOR_TRAJE_DEFECTO).toBe("blanco");
    expect(hexTraje(exploradorNuevo())).toBe("#ffffff");
    expect((COLORES_TRAJE.map(c => c.id) as string[]).includes("blanco")).toBe(false);
  });

  it("una partida o perfil viejo sin color queda en el defecto", () => {
    for (const viejo of [null, undefined, {}, { version: 1 }, "x", 7, { colorTraje: "rosa" }, { colorTraje: 3 }])
      expect(leerExplorador(viejo).colorTraje).toBe("blanco");
  });

  it("lee un color válido y cambia de color sin mutar", () => {
    const base = exploradorNuevo();
    const verde = conColorTraje(base, "verde");
    expect(verde.colorTraje).toBe("verde");
    expect(base.colorTraje).toBe("blanco");
    expect(hexTraje(verde)).toBe("#7fb069");
    expect(conColorTraje(verde, "rosa")).toBe(verde);
    expect(leerExplorador({ colorTraje: "oxido" }).colorTraje).toBe("oxido");
    expect(esColorTraje("bruma")).toBe(true);
    expect(esColorTraje("rosa")).toBe(false);
  });

  it("se guarda y se carga; datos rotos o sin almacén dan el defecto", () => {
    const a = almacenFalso();
    guardarExplorador(a, conColorTraje(exploradorNuevo(), "ambar"));
    expect(a.datos[CLAVE_EXPLORADOR]).toContain("ambar");
    expect(cargarExplorador(a).colorTraje).toBe("ambar");
    expect(cargarExplorador(almacenFalso({ [CLAVE_EXPLORADOR]: "{roto" })).colorTraje).toBe("blanco");
    expect(cargarExplorador(almacenFalso()).colorTraje).toBe("blanco");
    expect(() => guardarExplorador({ setItem: () => { throw new Error("lleno"); } }, exploradorNuevo())).not.toThrow();
    expect(cargarExplorador({ getItem: () => { throw new Error("bloqueado"); } }).colorTraje).toBe("blanco");
  });

  it("la clave de guardado no cae bajo el reset de progreso", () => {
    expect(CLAVE_EXPLORADOR.startsWith("colonia.progress.")).toBe(false);
  });

  it("cada color tiene nombre en inglés y en español", () => {
    for (const id of ["blanco", ...COLORES_TRAJE.map(c => c.id)] as const)
      for (const idioma of ["en", "es"] as const) expect(existe(claveNombreColor(id), idioma), `${idioma} ${id}`).toBe(true);
  });
});
