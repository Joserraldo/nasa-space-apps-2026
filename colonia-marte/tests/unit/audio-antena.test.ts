import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { ARCHIVOS_ANTENA, crearSonidoAntena, mezclaDeAntena, MUESTRAS_ANTENA, TICS_POR_SEGUNDO } from "../../src/audio/antena";
import { muestrasFalsas } from "./muestras-falsas";

describe("sonido de la antena: la mezcla", () => {
  it("lejos solo hay ruido fuerte y brillante: sin tono y sin pista", () => {
    const m = mezclaDeAntena(0, 0);
    expect(m.ruido).toBeGreaterThan(0.4);
    expect(m.corteHz).toBeGreaterThan(5000);
    expect(m.tono).toBe(0);
    expect(m.tic).toBe(0);
    expect(m.ticsPorSegundo).toBe(0);
  });

  it("enfocada casi no hay ruido y el tono suena limpio, sin tic", () => {
    const m = mezclaDeAntena(1, 1);
    expect(m.ruido).toBe(0);
    expect(m.tono).toBeCloseTo(0.4, 6);
    expect(m.tic).toBe(0);
  });

  it("el ruido baja y se oscurece, y el tono sube, cada vez que aumenta la claridad", () => {
    let antes = mezclaDeAntena(0, 0);
    for (let c = 0.1; c <= 1.0001; c += 0.1) {
      const m = mezclaDeAntena(c, 0);
      expect(m.ruido).toBeLessThan(antes.ruido);
      expect(m.corteHz).toBeLessThan(antes.corteHz);
      expect(m.tono).toBeGreaterThanOrEqual(antes.tono);
      antes = m;
    }
  });

  it("el tono nace recién cuando la claridad pasa de 0,35", () => {
    expect(mezclaDeAntena(0.35, 0).tono).toBe(0);
    expect(mezclaDeAntena(0.5, 0).tono).toBeGreaterThan(0);
  });

  it("el tic de la pista va más rápido cuanto más cerca, de 1 a 8 por segundo", () => {
    const lento = mezclaDeAntena(0.2, 0.05), rapido = mezclaDeAntena(0.9, 0.95);
    expect(lento.ticsPorSegundo).toBeGreaterThanOrEqual(TICS_POR_SEGUNDO.min);
    expect(rapido.ticsPorSegundo).toBeGreaterThan(lento.ticsPorSegundo);
    expect(rapido.ticsPorSegundo).toBeLessThanOrEqual(TICS_POR_SEGUNDO.max);
  });

  it("valores fuera de rango no rompen nada", () => {
    for (const c of [-1, 2, 7.5]) expect(() => mezclaDeAntena(c, c)).not.toThrow();
    expect(mezclaDeAntena(5, 5).ruido).toBe(0);
    expect(mezclaDeAntena(-5, -5).tono).toBe(0);
  });
});

describe("sonido de la antena: lo que programa", () => {
  it("las grabaciones existen en public/audio", () => {
    for (const ruta of ARCHIVOS_ANTENA) expect(existsSync(`public/audio/${ruta}`), ruta).toBe(true);
    expect(ARCHIVOS_ANTENA).toEqual(Object.values(MUESTRAS_ANTENA));
  });

  it("al acercarse el plato, el ruido baja y el filtro se cierra; al alejarse, vuelve", () => {
    const f = muestrasFalsas();
    const s = crearSonidoAntena(f.m);
    s.actualizar(0, 0);
    const ruido = f.lazoDe(MUESTRAS_ANTENA.ruido)!;
    const lejos = ruido.ajustes.at(-1)!;
    s.actualizar(0.9, 0.9);
    const cerca = ruido.ajustes.at(-1)!;
    expect(cerca.volumen).toBeLessThan(lejos.volumen);
    expect(cerca.corteHz!).toBeLessThan(lejos.corteHz!);
    s.actualizar(0, 0);
    expect(ruido.ajustes.at(-1)!.volumen).toBeCloseTo(lejos.volumen, 9);
  });

  it("el tono limpio solo sube cuando ya se distingue de la señal", () => {
    const f = muestrasFalsas();
    const s = crearSonidoAntena(f.m);
    s.actualizar(0.2, 0);
    expect(f.ultimoVolumen(MUESTRAS_ANTENA.tono)).toBe(0);
    s.actualizar(1, 0);
    expect(f.ultimoVolumen(MUESTRAS_ANTENA.tono)).toBeGreaterThan(0.3);
  });

  it("los tics siguen la pista: más rápido cuanto más cerca, ninguno sin pista ni enfocada", () => {
    const cuenta = (claridad: number, guia: number) => {
      const f = muestrasFalsas();
      const s = crearSonidoAntena(f.m);
      s.actualizar(claridad, guia);
      for (let i = 0; i < 10; i++) s.avanzar(0.1);
      return f.sonadas.filter((x) => x.archivo === MUESTRAS_ANTENA.tic).length;
    };
    expect(cuenta(0.2, 0)).toBe(0);
    expect(cuenta(1, 1)).toBe(0);
    expect(cuenta(0.5, 0.95)).toBeGreaterThan(cuenta(0.2, 0.05));
    expect(cuenta(0.5, 0.95)).toBeLessThanOrEqual(8);
  });

  it("con un cuadro muy largo no se juntan más de tres tics", () => {
    const f = muestrasFalsas();
    const s = crearSonidoAntena(f.m);
    s.actualizar(0.5, 1);
    s.avanzar(30);
    expect(f.sonadas.length).toBeLessThanOrEqual(3);
  });

  it("al parar apaga los lazos y después de parar ya no cambia nada", () => {
    const f = muestrasFalsas();
    const s = crearSonidoAntena(f.m);
    s.actualizar(0.5, 0.5);
    s.parar();
    expect(f.lazos.every((l) => l.parado)).toBe(true);
    const n = f.lazos[0]!.ajustes.length;
    s.actualizar(0.9, 0.9); s.avanzar(1);
    expect(f.lazos[0]!.ajustes).toHaveLength(n);
    expect(f.sonadas).toHaveLength(0);
  });

  it("si las grabaciones aún no cargaron, no suena nada y los lazos arrancan cuando llegan", () => {
    const f = muestrasFalsas(false);
    const s = crearSonidoAntena(f.m);
    s.actualizar(0.5, 0.5);
    expect(f.lazos).toHaveLength(0);
    f.estado.cargadas = true;
    s.actualizar(0.5, 0.5);
    expect(f.lazos).toHaveLength(2);
  });
});
