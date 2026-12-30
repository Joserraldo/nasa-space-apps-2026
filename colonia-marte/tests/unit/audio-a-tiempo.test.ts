import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { esGolpe, huella, inicioMs, LIMITE_MS, nombres, TABLA } from "../../tools/inicio-sonidos.mjs";

const hayFfmpeg = (() => { try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return true; } catch { return false; } })();

describe("los golpes suenan cuando pasan", () => {
  const golpes = nombres().filter(esGolpe);
  const tabla = JSON.parse(readFileSync(TABLA, "utf8")) as Record<string, { huella: string; ms: number }>;

  it("cada golpe está medido, y la medida es la de este archivo", () => {
    const sinMedir = golpes.filter((n) => tabla[n]?.huella !== huella(n));
    expect(sinMedir, "Corre: node tools/inicio-sonidos.mjs").toEqual([]);
  });

  it(`ninguno tarda más de ${LIMITE_MS} ms en sonar`, () => {
    const tarde = golpes.filter((n) => (tabla[n]?.ms ?? Infinity) > LIMITE_MS).map((n) => `${n}: ${tabla[n]?.ms} ms`);
    expect(tarde, "Corre: node tools/inicio-sonidos.mjs --recortar").toEqual([]);
  });

  it.skipIf(!hayFfmpeg)("la tabla coincide con lo que mide ffmpeg", () => {
    for (const n of golpes) expect(Math.abs(inicioMs(n) - tabla[n]!.ms), n).toBeLessThanOrEqual(5);
  }, 60_000);
});
