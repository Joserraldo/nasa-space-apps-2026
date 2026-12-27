import { describe, expect, it } from "vitest";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { ARCHIVOS } from "../../src/audio/grabados";
import { ARCHIVOS_ANTENA } from "../../src/audio/antena";
import { ARCHIVOS_CASA } from "../../src/audio/casa";
import { ARCHIVOS_ENTRADA } from "../../src/audio/entrada";
import { ARCHIVOS_INVERNADERO } from "../../src/audio/invernadero";
import { ARCHIVOS_JEZERO } from "../../src/audio/jezero";

const RAIZ = "public/audio";
function listar(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? listar(p) : [relative(RAIZ, p)]; });
}

describe("carpetas de sonido: todo está ordenado y todo se usa", () => {
  const usados = new Set<string>([
    ...Object.values(ARCHIVOS.efectos), ...ARCHIVOS_ANTENA, ...ARCHIVOS_CASA, ...ARCHIVOS_ENTRADA, ...ARCHIVOS_INVERNADERO, ...ARCHIVOS_JEZERO,
  ]);
  const efectosEnDisco = listar(join(RAIZ, "efectos"));

  it("cada efecto está en una carpeta por área: public/audio/efectos/<área>/<nombre>.m4a", () => {
    const areas = new Set(["interfaz", "nave", "pasos", "jezero", "entrada", "casa", "invernadero", "antena"]);
    for (const ruta of efectosEnDisco) {
      const partes = ruta.split("/");
      expect(partes, ruta).toHaveLength(3);
      expect(areas.has(partes[1]!), ruta).toBe(true);
      expect(partes[2], ruta).toMatch(/\.m4a$/);
    }
  });

  it("no sobra ningún archivo: cada grabación de efectos la usa el juego", () => {
    const sobran = efectosEnDisco.filter((r) => !usados.has(r));
    expect(sobran).toEqual([]);
  });

  it("no falta ninguno: todo lo que el juego pide existe", () => {
    const enDisco = new Set(efectosEnDisco);
    const faltan = [...usados].filter((r) => r.startsWith("efectos/") && !enDisco.has(r));
    expect(faltan).toEqual([]);
  });
});
