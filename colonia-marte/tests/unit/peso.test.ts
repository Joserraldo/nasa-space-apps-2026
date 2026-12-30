import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "..", "..");
const PUBLIC = join(RAIZ, "public");
const { limiteArchivo, capitulo2, pesados } = JSON.parse(readFileSync(join(RAIZ, "data", "peso.json"), "utf8")) as {
  limiteArchivo: number; capitulo2: { tope: number; archivos: string[] }; pesados: Record<string, number>;
};
const MARGEN = 1.1;
const peso = (ruta: string) => statSync(join(PUBLIC, ruta)).size;
function archivos(dir: string, base = ""): string[] {
  return readdirSync(dir).flatMap((n) => {
    if (n === ".DS_Store") return [];
    const ruta = posix.join(base, n);
    return statSync(join(dir, n)).isDirectory() ? archivos(join(dir, n), ruta) : [ruta];
  });
}

describe("lo que se descarga", () => {
  it("nada pesado entra sin anotarse, y lo anotado no crece más de 10 %", () => {
    const mal = archivos(PUBLIC).filter((f) => peso(f) > limiteArchivo && !(peso(f) <= (pesados[f] ?? 0) * MARGEN))
      .map((f) => `${f}: ${(peso(f) / 1e6).toFixed(2)} MB`);
    expect(mal, "Comprímelo (tools/comprimir-modelos.mjs) o anótalo en data/peso.json y dilo en el PR").toEqual([]);
  });

  it("el capítulo 2 no pasa de su tope", () => {
    const total = capitulo2.archivos.reduce((s, f) => s + peso(f), 0);
    expect(total).toBeLessThanOrEqual(capitulo2.tope * MARGEN);
  });

  it("los modelos ya comprimidos siguen comprimidos", () => {
    for (const f of ["models/personas/traje.glb", "models/jezero/plato.glb"]) {
      const b = readFileSync(join(PUBLIC, f));
      const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8")) as { extensionsUsed?: string[] };
      expect(json.extensionsUsed, f).toContain("EXT_meshopt_compression");
    }
  });
});
