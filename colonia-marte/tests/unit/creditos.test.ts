import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { creditos, IDIOMAS, pideCredito, textoCreditos } from "../../tools/creditos.mjs";

const RAIZ = join(__dirname, "..", "..");
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");
const { entradas } = JSON.parse(leer("data/procedencia.json"));

/** Los títulos en negrita de CREDITS.md cuyo párrafo dice CC BY. */
const ccByDelRepo = leer("CREDITS.md").split(/\n(?=- )/).flatMap((parrafo) =>
  [...parrafo.matchAll(/\*\*([^*]+)\*\*([^*]*)/g)].filter((m) => /CC.?BY/.test(m[2]!)).map((m) => m[1]!));

describe("créditos desde la lista de procedencia", () => {
  it("todo lo que obliga a dar crédito dice su título y autor", () => {
    const sin = entradas.filter((e: { licencia: string; credito?: unknown[] }) => pideCredito(e) && !e.credito?.length);
    expect(sin.map((e: { ruta: string }) => e.ruta)).toEqual([]);
  });

  it.each(IDIOMAS)("en %s aparece todo lo CC BY, con autor, licencia y enlace", (idioma) => {
    const texto = textoCreditos(entradas, idioma);
    expect(ccByDelRepo.length).toBeGreaterThanOrEqual(4);
    for (const titulo of ccByDelRepo) expect(texto, titulo).toContain(titulo);
    const obligados = creditos(entradas).obligados;
    for (const c of obligados) {
      const titulo = typeof c.titulo === "string" ? c.titulo : c.titulo[idioma];
      for (const dato of [titulo, c.autor, c.enlace]) expect(texto, titulo).toContain(dato);
      expect(c.enlace, titulo).toMatch(/^https:\/\//);
    }
  });

  it("lo sin confirmar va aparte, con su ruta", () => {
    const { porConfirmar } = creditos(entradas);
    expect(porConfirmar).toContain("jezero-dining.jpg");
    expect(porConfirmar).toContain("audio/voz/");
  });

  it.each(IDIOMAS)("el archivo en %s está al día", (idioma) => {
    expect(leer(`docs/creditos/CREDITS.${idioma}.md`), "Corre: node tools/creditos.mjs").toBe(textoCreditos(entradas, idioma));
  });
});
