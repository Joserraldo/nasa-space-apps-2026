import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { claveDeSonido, CON_TEXTO, SIN_TEXTO } from "../../src/audio/subtitulos";
import { existe } from "../../src/game/i18n";

const carpeta = fileURLToPath(new URL("../../public/audio/efectos", import.meta.url));
const sonidos = readdirSync(carpeta, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".m4a")).map((f) => f.replaceAll("\\", "/").replace(/\.m4a$/, ""));

describe("sonidos con texto", () => {
  it("cada sonido tiene texto, salvo pisadas y ambiente", () => {
    const faltan = sonidos.filter((s) => !s.startsWith("pasos/") && !SIN_TEXTO.includes(s) && !CON_TEXTO.includes(s));
    expect(faltan).toEqual([]);
  });

  it("cada texto está en los dos idiomas y es de un sonido que existe", () => {
    for (const s of CON_TEXTO) {
      expect(sonidos, s).toContain(s);
      for (const idioma of ["en", "es"] as const) expect(existe(claveDeSonido(s)!, idioma), `${idioma} ${s}`).toBe(true);
    }
  });
});
