import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { ALCANCE_M, ARCHIVOS_JEZERO, MUESTRAS_JEZERO, VARIANTES_PASO, VELOCIDAD_SONIDO_MARTE, crearAmbienteJezero, distancia } from "../../src/audio/jezero";
import { muestrasFalsas } from "./muestras-falsas";

describe("sonido de Jezero: la distancia", () => {
  it("a 1 m se oye completo y a 8 m, nada", () => {
    expect(distancia(0).volumen).toBe(1);
    expect(distancia(1).volumen).toBe(1);
    expect(distancia(ALCANCE_M).volumen).toBe(0);
    expect(distancia(50).volumen).toBe(0);
  });

  it("al alejarse baja el volumen y se pierden los agudos, siempre hacia abajo", () => {
    let antes = distancia(1);
    for (let m = 1.5; m <= 8; m += 0.5) {
      const d = distancia(m);
      expect(d.volumen, `${m} m`).toBeLessThan(antes.volumen);
      expect(d.corte, `${m} m`).toBeLessThan(antes.corte);
      antes = d;
    }
    expect(distancia(1).corte).toBeGreaterThan(5000);
    expect(distancia(8).corte).toBeLessThan(200);
  });

  it("el sonido tarda más en llegar: 240 m/s", () => {
    expect(distancia(240).retraso).toBeCloseTo(1);
    expect(distancia(8).retraso).toBeCloseTo(8 / VELOCIDAD_SONIDO_MARTE);
  });

  it("un valor raro no rompe nada", () => {
    for (const m of [NaN, -3, Infinity]) {
      const d = distancia(m);
      expect(Number.isFinite(d.corte)).toBe(true);
      expect(d.volumen).toBeGreaterThanOrEqual(0);
      expect(d.volumen).toBeLessThanOrEqual(1);
    }
  });
});

/** Un reloj falso: lo único que el ambiente le pide al AudioContext es la hora. */
function reloj() {
  const ctx = { currentTime: 0 };
  return { ctx: ctx as unknown as AudioContext, avanzarReloj: (s: number) => { ctx.currentTime = s; } };
}

describe("sonido de Jezero: el ambiente", () => {
  it("todas las grabaciones existen en public/audio", () => {
    for (const ruta of ARCHIVOS_JEZERO) expect(existsSync(`public/audio/${ruta}`), ruta).toBe(true);
  });

  it("respira más rápido al trotar", () => {
    const a = crearAmbienteJezero(reloj().ctx, muestrasFalsas().m);
    a.ritmo(0);
    const calma = a.respiracionesPorMinuto;
    a.ritmo(1);
    expect(a.respiracionesPorMinuto).toBeGreaterThan(calma * 2);
  });

  it("no programa nada hasta arrancar y programa con adelanto después", () => {
    const r = reloj(), f = muestrasFalsas();
    const a = crearAmbienteJezero(r.ctx, f.m);
    a.avanzar();
    expect(f.sonadas).toHaveLength(0);
    expect(f.lazos).toHaveLength(0);
    a.arrancar();
    a.avanzar();
    const inicial = f.sonadas.length;
    expect(inicial).toBeGreaterThan(0);
    expect(f.lazos.map((l) => l.archivo)).toEqual([MUESTRAS_JEZERO.viento]);
    expect(Math.max(...f.sonadas.map((x) => x.retrasoS ?? 0))).toBeLessThan(3);
    r.avanzarReloj(10);
    a.avanzar();
    expect(f.sonadas.length).toBeGreaterThan(inicial);
    expect(f.lazos).toHaveLength(1); // el viento es uno solo
    a.parar();
    expect(f.lazos[0]!.parado).toBe(true);
    const total = f.sonadas.length;
    r.avanzarReloj(30);
    a.avanzar();
    expect(f.sonadas).toHaveLength(total);
  });

  it("al trotar la respiración se acelera para no encimarse con la siguiente", () => {
    const r = reloj(), f = muestrasFalsas(true, { [MUESTRAS_JEZERO.respiracion]: 2.8 });
    const a = crearAmbienteJezero(r.ctx, f.m);
    a.arrancar(); a.ritmo(0); a.avanzar();
    const calma = f.sonadas.find((x) => x.archivo === MUESTRAS_JEZERO.respiracion)!.ritmo!;
    const g = muestrasFalsas(true, { [MUESTRAS_JEZERO.respiracion]: 2.8 });
    const b = crearAmbienteJezero(reloj().ctx, g.m);
    b.arrancar(); b.ritmo(1); b.avanzar();
    expect(g.sonadas.find((x) => x.archivo === MUESTRAS_JEZERO.respiracion)!.ritmo!).toBeGreaterThan(calma);
    expect(calma).toBe(1);
  });

  it("si las grabaciones llegan tarde, el viento entra cuando ya están", () => {
    const r = reloj(), f = muestrasFalsas(false);
    const a = crearAmbienteJezero(r.ctx, f.m);
    a.arrancar(); a.avanzar();
    expect(f.lazos).toHaveLength(0);
    f.estado.cargadas = true;
    a.avanzar();
    expect(f.lazos).toHaveLength(1);
  });

  it("hay cuatro grabaciones de pisada por suelo y ninguna se repite seguida", () => {
    expect(VARIANTES_PASO).toBe(4);
    const f = muestrasFalsas();
    const a = crearAmbienteJezero(reloj().ctx, f.m);
    for (let i = 0; i < 8; i++) a.pisarArena();
    const archivos = f.sonadas.map((x) => x.archivo);
    expect(new Set(archivos).size).toBe(4);
    for (let i = 1; i < archivos.length; i++) expect(archivos[i]).not.toBe(archivos[i - 1]);
    expect(archivos.every((x) => x.startsWith("efectos/pasos/arena-"))).toBe(true);
  });

  it("el metal de la nave y la tierra de Marte usan grabaciones distintas", () => {
    const f = muestrasFalsas();
    const a = crearAmbienteJezero(reloj().ctx, f.m);
    a.pisar("metal"); a.pisar("tierra");
    expect(f.sonadas[0]!.archivo).toMatch(/metal-/);
    expect(f.sonadas[1]!.archivo).toMatch(/arena-/);
  });

  it("una pisada lejana llega más baja, más sorda y con retraso, y a 8 m no se oye", () => {
    const f = muestrasFalsas();
    const a = crearAmbienteJezero(reloj().ctx, f.m);
    a.pisar("tierra", 0); a.pisar("tierra", 4); a.pisar("tierra", 9);
    expect(f.sonadas).toHaveLength(2);
    const [cerca, lejos] = f.sonadas as [typeof f.sonadas[number], typeof f.sonadas[number]];
    expect(lejos.volumen).toBeLessThan(cerca.volumen);
    expect(lejos.corteHz!).toBeLessThan(cerca.corteHz!);
    expect(lejos.retrasoS!).toBeGreaterThan(cerca.retrasoS!);
  });
});
