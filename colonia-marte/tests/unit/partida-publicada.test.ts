import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cargar } from "../../src/game/guardado";

const archivo = fileURLToPath(new URL("../publicado/partida-llegada.js", import.meta.url));

describe("la partida con la que se revisa lo publicado", () => {
  it("el juego todavía la abre", () => {
    const texto = readFileSync(archivo, "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, "");
    const juego = cargar({ getItem: () => texto });
    expect(juego?.capitulo).toBe(2);
    expect(juego?.fase).toBe("tarjeta");
  });
});
