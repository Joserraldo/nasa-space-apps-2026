import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import { describe, expect, it } from "vitest";

interface Entrada { ruta: string; autor: string; licencia: string; enlace: string; modificado: boolean | string; nota: string }
const RAIZ = join(__dirname, "..", "..");
const PUBLIC = join(RAIZ, "public");
const { entradas } = JSON.parse(readFileSync(join(RAIZ, "data", "procedencia.json"), "utf8")) as { entradas: Entrada[] };

function archivos(dir: string, base = ""): string[] {
  return readdirSync(dir).flatMap((n) => {
    if (n === ".DS_Store") return [];
    const ruta = posix.join(base, n);
    return statSync(join(dir, n)).isDirectory() ? archivos(join(dir, n), ruta) : [ruta];
  });
}

/** La entrada de un archivo: la de su ruta exacta o, si no, la carpeta más específica que lo contiene. */
function entradaDe(archivo: string): Entrada | undefined {
  return entradas.filter((e) => e.ruta === archivo || (e.ruta.endsWith("/") && archivo.startsWith(e.ruta)))
    .sort((a, b) => b.ruta.length - a.ruta.length)[0];
}

describe("procedencia de los archivos de public/", () => {
  const todos = archivos(PUBLIC);

  it("cada archivo de public/ tiene su entrada (agregar un archivo sin entrada falla aquí)", () => {
    const sin = todos.filter((f) => !entradaDe(f));
    expect(sin, `Falta la procedencia en data/procedencia.json de:\n${sin.slice(0, 15).join("\n")}`).toEqual([]);
  });

  it("no hay entradas que no apunten a nada", () => {
    const muertas = entradas.filter((e) => !todos.some((f) => f === e.ruta || (e.ruta.endsWith("/") && f.startsWith(e.ruta))));
    expect(muertas.map((e) => e.ruta)).toEqual([]);
  });

  it("no se repite la misma ruta", () => {
    const rutas = entradas.map((e) => e.ruta);
    expect(rutas.filter((r, i) => rutas.indexOf(r) !== i)).toEqual([]);
  });

  it("cada entrada dice autor, licencia y si se modificó; lo que no se sabe dice «sin confirmar»", () => {
    for (const e of entradas) {
      for (const campo of ["ruta", "autor", "licencia"] as const) expect(typeof e[campo] === "string" && e[campo].trim() !== "", `${e.ruta}: ${campo}`).toBe(true);
      expect(typeof e.enlace, e.ruta).toBe("string");
      expect(typeof e.nota, e.ruta).toBe("string");
      expect(typeof e.modificado === "boolean" || e.modificado === "sin confirmar", `${e.ruta}: modificado`).toBe(true);
      expect(e.ruta.startsWith("/") || e.ruta.includes(".."), e.ruta).toBe(false);
    }
  });

  it("lo que pide crédito (CC BY) tiene su enlace", () => {
    for (const e of entradas.filter((x) => /CC BY/.test(x.licencia))) expect(e.enlace, e.ruta).toMatch(/^https:\/\//);
  });
});
