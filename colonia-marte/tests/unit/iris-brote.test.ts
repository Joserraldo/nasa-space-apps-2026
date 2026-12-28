import { describe, expect, it } from "vitest";
import { borrar, CLAVE_PARTIDA } from "../../src/game/guardado";
import { traducir } from "../../src/game/i18n";
import { lineaDeIris, lineasDeIris } from "../../src/game/iris-brote";
import { CLAVE_BROTE, guardarBrote, leerBrote, LUGAR_IDS } from "../../src/scenes/llegada/recorrido";
import c3 from "../../data/story/c3.json";

const almacenEnMemoria = () => {
  const datos = new Map<string, string>();
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k), datos };
};

const ESCENAS = ["c3-iris-reparada", "c3-iris-estable"];
/** Palabra que nombra cada lugar en cada idioma (las mismas de `llegada.agua`, `llegada.luz`, `llegada.puerta`). */
const NOMBRE = { en: { agua: "drop", luz: "sun", puerta: "star" }, es: { agua: "gota", luz: "sol", puerta: "estrella" } } as const;

describe("S1: Iris recuerda dónde se plantó el brote", () => {
  it("las dos escenas de Iris del capítulo 3 existen en el guion", () => {
    const ids = (c3 as { escenas: { id: string }[] }).escenas.map((e) => e.id);
    for (const id of ESCENAS) expect(ids).toContain(id);
  });

  it("sin brote guardado, o en otra escena, la línea es la de siempre", () => {
    expect(lineaDeIris("c3-iris-reparada", "c3.iris.reparada", null)).toBe("c3.iris.reparada");
    expect(lineaDeIris("c3-cosecha", "c3.cosecha", "agua")).toBe("c3.cosecha");
  });

  for (const idioma of ["en", "es"] as const) {
    for (const escena of ESCENAS) {
      for (const lugar of LUGAR_IDS) {
        it(`${idioma}: ${escena} nombra el lugar correcto (${lugar}) y no los otros`, () => {
          const base = escena.replace("c3-iris-", "c3.iris.");
          const clave = lineaDeIris(escena, base, lugar);
          expect(clave).toBe(`${base}.${lugar}`);
          const texto = traducir(idioma, clave);
          expect(texto).not.toBe(clave); // existe la traducción
          expect(texto.toLowerCase()).toContain(NOMBRE[idioma][lugar]);
          for (const otro of LUGAR_IDS.filter((l) => l !== lugar)) expect(texto.toLowerCase()).not.toContain(NOMBRE[idioma][otro]);
          // Sigue haciendo la pregunta de la bandeja.
          expect(texto).toContain(idioma === "en" ? "What's missing from this tray?" : "¿Qué le falta a esta bandeja?");
        });
      }
    }
  }

  it("todas las líneas nuevas existen en inglés y en español", () => {
    expect(lineasDeIris()).toHaveLength(ESCENAS.length * LUGAR_IDS.length);
    for (const clave of lineasDeIris()) for (const idioma of ["en", "es"] as const) expect(traducir(idioma, clave)).not.toBe(clave);
  });

  it("se planta en cada uno de los tres lugares y se lee el correcto", () => {
    for (const lugar of LUGAR_IDS) {
      const a = almacenEnMemoria();
      guardarBrote(a, lugar);
      expect(leerBrote(a)).toBe(lugar);
    }
  });

  it("borrar el avance también borra la elección", () => {
    const a = almacenEnMemoria();
    a.setItem(CLAVE_PARTIDA, "{}");
    guardarBrote(a, "luz");
    borrar(a);
    expect(a.datos.has(CLAVE_BROTE)).toBe(false);
    expect(leerBrote(a)).toBeNull();
  });
});
