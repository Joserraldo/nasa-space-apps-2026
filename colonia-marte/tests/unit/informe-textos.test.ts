import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DICCIONARIOS } from "../../src/game/i18n";
import { informeTextos } from "../../src/game/informe-textos";

/** Junta el código de una carpeta, sin pruebas ni dependencias. */
function leerCodigo(dir: string): string {
  if (!existsSync(dir)) return "";
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const ruta = join(dir, e.name);
      if (e.isDirectory()) return e.name === "node_modules" || e.name === "tests" ? [] : leerCodigo(ruta);
      return /\.(ts|tsx|js|jsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [readFileSync(ruta, "utf8")] : [];
    })
    .join("\n");
}

describe("informe de textos", () => {
  it("no faltan claves entre idiomas y reporta iguales y sin uso", () => {
    const raiz = resolve(fileURLToPath(new URL(".", import.meta.url)), "../../..");
    const codigoFuente = ["colonia-marte/src", "missions/src", "agents/src", "data/src", "design/src"]
      .map((d) => leerCodigo(resolve(raiz, d)))
      .join("\n");
    const informe = informeTextos(DICCIONARIOS.en, DICCIONARIOS.es, codigoFuente);
    console.log(`faltanEnEs (${informe.faltanEnEs.length}):`, informe.faltanEnEs);
    console.log(`faltanEnEn (${informe.faltanEnEn.length}):`, informe.faltanEnEn);
    console.log(`iguales (${informe.iguales.length}):`, informe.iguales);
    console.log(`sinUso (${informe.sinUso.length}):`, informe.sinUso);
    expect(informe.faltanEnEs).toEqual([]);
    expect(informe.faltanEnEn).toEqual([]);
  });
});
