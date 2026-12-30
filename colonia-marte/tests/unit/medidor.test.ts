import { describe, expect, it } from "vitest";
import { describirCalidad, iniciarMedidor, marcarEscena, medirPedido, peor5Porciento, resumir, texto, type Registro } from "../../src/game/medidor";

const registro = (ms: number[], extra: Partial<Registro> = {}): Registro => ({
  nombre: "canteen", cuadros: ms.map((m) => ({ ms: m, triangulos: 1000, llamadas: 40 })),
  ancho: 390, alto: 844, densidad: 2, calidad: "sin sombras", ...extra,
});

describe("medidor", () => {
  it("solo se pide con ?medir", () => {
    expect(medirPedido("?medir")).toBe(true);
    expect(medirPedido("?a=1&medir=1")).toBe(true);
    expect(medirPedido("")).toBe(false);
    expect(medirPedido("?medidor=1")).toBe(false);
  });

  it("calcula los cuadros por segundo promedio y el 5 % peor", () => {
    const ms = [...Array(95).fill(10), ...Array(5).fill(100)]; // 100 cuadros: 1,45 s
    const s = resumir(registro(ms));
    expect(s.cuadros).toBe(100);
    expect(s.segundos).toBe(1.5);     // 1,45 s, redondeado a un decimal
    expect(s.fpsPromedio).toBeCloseTo(100 / 1.45, 0);
    expect(s.fpsPeor5).toBe(10);   // el 5 % más lento tarda 100 ms
    expect(s.triangulos).toBe(1000);
    expect(s.llamadas).toBe(40);
    expect(s.pantalla).toBe("390x844 @2");
  });

  it("sin cuadros no divide por cero", () => {
    const s = resumir(registro([]));
    expect(s.fpsPromedio).toBe(0);
    expect(s.fpsPeor5).toBe(0);
    expect(peor5Porciento([])).toBe(0);
  });

  it("el texto trae una línea por escena y no trae datos personales", () => {
    const t = texto([registro(Array(60).fill(16.7)), registro([], { nombre: "vacía" })], "Apple GPU");
    expect(t.split("\n")).toHaveLength(2);
    expect(t).toContain("Apple GPU");
    expect(t).toContain("canteen:");
    expect(t).not.toContain("vacía");
  });

  it("sin cuadros avisa que falta jugar", () => {
    expect(texto([], "")).toContain("Sin cuadros todavía");
  });

  it("sin ?medir no engancha nada ni deja temporizadores", async () => {
    const parar = await iniciarMedidor("");
    expect(typeof parar).toBe("function");
    expect(() => marcarEscena("x")).not.toThrow();
    expect(() => parar()).not.toThrow();
  });
});

describe("medidor: calidad", () => {
  it("dice el nivel de calidad del juego, no solo el antialias", () => {
    expect(describirCalidad(1, true)).toBe("nivel 1 de 2, con antialias");
    expect(describirCalidad(null, false)).toBe("sin niveles, sin antialias");
  });
});
