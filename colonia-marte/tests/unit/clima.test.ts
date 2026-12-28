import { describe, expect, it } from "vitest";
import { avanzarEnergia, crearEnergia, TAU } from "../../src/game/energia-solar";
import { azar, climaEn, LIMITES, longitudSolar, SOLES_POR_ANIO, type Clima } from "../../src/game/clima";

const SEMILLAS = Array.from({ length: 200 }, (_, i) => `semilla-${i}`);
const hasta = (n: number, paso = 1) => Array.from({ length: Math.floor(n / paso) }, (_, i) => i * paso);

describe("clima de Marte", () => {
  it("la misma semilla da siempre el mismo clima, en cualquier orden de preguntas", () => {
    const a = [3, 40.5, 200, 5].map((s) => climaEn("abc", s, 13.25));
    const b = [5, 200, 40.5, 3].map((s) => climaEn("abc", s, 13.25)).reverse();
    expect(a).toEqual(b);
    expect(climaEn("abc", 10, 6)).toEqual(climaEn("abc", 10, 6));
  });

  it("semillas distintas dan climas distintos", () => {
    const taus = new Set(SEMILLAS.map((s) => climaEn(s, 300, 12).tau.toFixed(3)));
    expect(taus.size).toBeGreaterThan(100);
  });

  it("con 200 semillas nunca sale un valor fuera de lo medido", { timeout: 60_000 }, () => {
    const fuera: string[] = [];
    const campos = [["tau", LIMITES.tau], ["temperaturaC", LIMITES.temperaturaC], ["vientoMs", LIMITES.vientoMs], ["visibilidadM", LIMITES.visibilidadM]] as const;
    for (const s of SEMILLAS) {
      for (const sol of hasta(1400, 7)) {
        for (const hora of [0, 4.5, 9, 14.5, 20, 24]) {
          const c = climaEn(s, sol, hora);
          for (const [k, [a, b]] of campos) {
            const v = c[k as keyof Clima] as number;
            if (!Number.isFinite(v) || v < a || v > b) fuera.push(`${s} sol ${sol} h${hora} ${k}=${v}`);
          }
        }
      }
    }
    expect(fuera.slice(0, 5)).toEqual([]);
  });

  it("la partida empieza con tiempo tranquilo", () => {
    for (const s of SEMILLAS) for (let sol = 0; sol < 9; sol++) expect(climaEn(s, sol, 12).fase).toBe("ninguna");
  });

  it("tau no salta de golpe entre una hora y la siguiente (ni entre un sol y el otro)", () => {
    let mayor = 0;
    for (const s of SEMILLAS.slice(0, 40)) {
      let antes = climaEn(s, 0, 0).tau;
      for (let h = 1; h <= 24 * 1400; h++) {
        const t = climaEn(s, Math.floor(h / 24), h % 24).tau;
        mayor = Math.max(mayor, Math.abs(t - antes));
        antes = t;
      }
    }
    expect(mayor).toBeLessThan(0.2);
  });

  it("la temperatura y el viento tampoco saltan entre una hora y la siguiente", () => {
    for (const s of SEMILLAS.slice(0, 20)) {
      let a = climaEn(s, 100, 0);
      for (let h = 1; h <= 24 * 60; h++) {
        const c = climaEn(s, 100 + Math.floor(h / 24), h % 24);
        expect(Math.abs(c.temperaturaC - a.temperaturaC)).toBeLessThan(16);
        expect(Math.abs(c.vientoMs - a.vientoMs)).toBeLessThan(10);
        a = c;
      }
    }
  });

  it("de noche hace más frío que a media tarde, y el viento sopla más de día", () => {
    for (const s of SEMILLAS.slice(0, 30)) {
      const noche = climaEn(s, 20, 2.5), tarde = climaEn(s, 20, 14.5);
      expect(noche.temperaturaC).toBeLessThan(tarde.temperaturaC);
    }
    let dia = 0, noche = 0;
    for (const s of SEMILLAS) { for (let sol = 0; sol < 40; sol++) { dia += climaEn(s, sol, 14).vientoMs; noche += climaEn(s, sol, 3).vientoMs; } }
    expect(dia).toBeGreaterThan(noche);
  });

  it("hay tormentas que se ven venir, crecen, llegan al máximo y bajan de a poco", () => {
    let vistas = 0;
    for (const s of SEMILLAS) {
      let pico = { sol: 0, tau: 0 };
      for (let sol = 0; sol < SOLES_POR_ANIO; sol += 0.5) { const t = climaEn(s, sol, 12).tau; if (t > pico.tau) pico = { sol, tau: t }; }
      if (pico.tau < 2.5 || pico.sol > SOLES_POR_ANIO - 30) continue;
      vistas++;
      const antes = [6, 4, 2, 0.5].map((d) => climaEn(s, pico.sol - d, 12).tau);
      for (let i = 1; i < antes.length; i++) expect(antes[i]!).toBeGreaterThanOrEqual(antes[i - 1]! - 0.3);   // sube antes de llegar
      expect(antes[0]!).toBeLessThan(pico.tau - 0.5);
      expect(antes[1]!).toBeGreaterThan(antes[0]! + 0.2);                                                      // ya se nota 4 soles antes
      const despues = [3, 8, 12].map((d) => climaEn(s, pico.sol + d, 12).tau);
      for (let i = 1; i < despues.length; i++) expect(despues[i]!).toBeLessThan(despues[i - 1]! + 0.3);       // y baja de a poco
      expect(despues[2]!).toBeLessThan(pico.tau - 0.5);   // la siguiente tormenta no empieza antes de 14 soles después del máximo
    }
    expect(vistas).toBeGreaterThan(100);
  });

  it("avisa la fase: se acerca, crece, máximo y baja, siempre en ese orden", () => {
    const orden = ["se-acerca", "crece", "maximo", "baja"];
    let probadas = 0;
    for (const s of SEMILLAS) {
      let pico = { sol: 0, tau: 0 };
      for (let sol = 0; sol < SOLES_POR_ANIO; sol += 0.5) { const t = climaEn(s, sol, 12).tau; if (t > pico.tau) pico = { sol, tau: t }; }
      if (pico.tau < 3 || pico.sol > SOLES_POR_ANIO - 30) continue;
      probadas++;
      const vistas = [] as string[];
      for (let d = -8; d <= 13; d += 0.25) {
        const f = climaEn(s, pico.sol + d, 12).fase;
        if (f !== "ninguna" && vistas.at(-1) !== f) vistas.push(f);
      }
      expect(vistas).toEqual(orden);
      expect(climaEn(s, pico.sol + 1, 12).fase).toBe("maximo");
    }
    expect(probadas).toBeGreaterThan(50);
  });

  it("hay más tormentas en la estación de polvo (Ls 130° a 360°) que en la limpia", () => {
    let limpia = 0, polvo = 0, solesLimpia = 0, solesPolvo = 0;
    for (const s of SEMILLAS.slice(0, 80)) {
      for (let sol = 0; sol < 3 * SOLES_POR_ANIO; sol += 2) {
        const dentro = longitudSolar(sol) >= 130;
        const alto = climaEn(s, sol, 12).tau > 2;
        if (dentro) { solesPolvo++; if (alto) polvo++; } else { solesLimpia++; if (alto) limpia++; }
      }
    }
    expect(polvo / solesPolvo).toBeGreaterThan(2 * (limpia / solesLimpia));
  });

  it("la visibilidad baja cuando sube el polvo y las tormentas globales llegan a tau 10,8", () => {
    const a = climaEn("v", 5, 12), b = { ...a, tau: 10 };
    expect(a.visibilidadM).toBeGreaterThan(20_000);
    let max = 0;
    for (const s of SEMILLAS) for (let sol = 0; sol < 2 * SOLES_POR_ANIO; sol += 1) max = Math.max(max, climaEn(s, sol, 12).tau);
    expect(max).toBeGreaterThan(TAU.tormenta);
    expect(max).toBeLessThanOrEqual(TAU.tormentaGlobal);
    expect(b.tau).toBe(10);
    // con más polvo se ve menos
    const claro = climaEn("w", 400, 12);
    for (const s of SEMILLAS) for (let sol = 0; sol < 700; sol += 3) {
      const c = climaEn(s, sol, 12);
      if (c.tau > 5) expect(c.visibilidadM).toBeLessThan(claro.visibilidadM);
    }
  });

  it("hay remolinos, unos cuatro al día en promedio", () => {
    let cuentas = 0, dias = 0;
    for (const s of SEMILLAS.slice(0, 20)) for (let sol = 0; sol < 20; sol++) {
      let enRemolino = false;
      for (let tramo = 0; tramo < 144; tramo++) {
        const r = climaEn(s, sol, tramo / 6).remolino;
        if (r && !enRemolino) cuentas++;
        enRemolino = r;
      }
      dias++;
    }
    expect(cuentas / dias).toBeGreaterThan(2);
    expect(cuentas / dias).toBeLessThan(8);
  });

  it("alimenta a la energía solar: con una tormenta, los paneles dan menos", () => {
    const sana = SEMILLAS.map((s) => ({ s, c: climaEn(s, 150, 12) })).find((x) => x.c.tau < 0.7)!;
    const tormenta = SEMILLAS.flatMap((s) => hasta(700, 1).map((sol) => ({ s, sol, c: climaEn(s, sol, 12) }))).find((x) => x.c.tau > 5)!;
    const dia = (tau: number) => avanzarEnergia(crearEnergia({ tau, horaDelDia: 6 }), 12, 0).entradaWh;
    expect(dia(tormenta.c.tau)).toBeLessThan(dia(sana.c.tau) * 0.5);
  });

  it("azar es determinista y reparte entre 0 y 1", () => {
    expect(azar("x", 1, 2)).toBe(azar("x", 1, 2));
    expect(azar("x", 1, 2)).not.toBe(azar("x", 2, 1));
    const v = Array.from({ length: 2000 }, (_, i) => azar("u", i));
    expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...v)).toBeLessThan(1);
    expect(v.reduce((a, b) => a + b, 0) / v.length).toBeGreaterThan(0.45);
    expect(v.reduce((a, b) => a + b, 0) / v.length).toBeLessThan(0.55);
  });
});
