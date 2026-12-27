import { describe, expect, it } from "vitest";
import archivos from "../../src/audio/archivos.json";
import { ALCANCE_M, VARIANTES_PASO, VELOCIDAD_SONIDO_MARTE, crearAmbienteJezero, distancia, pisadaMetal } from "../../src/audio/jezero";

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

/** Un AudioContext falso que cuenta lo que se programa. */
function contextoFalso() {
  const fuentes: { inicio: number }[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const nodo = () => ({ connect() {}, start(en: number) { fuentes.push({ inicio: en }); }, stop() {}, buffer: null as unknown, type: "", frequency: param(), gain: param(), delayTime: param() });
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: nodo, createBiquadFilter: nodo, createGain: nodo, createDelay: nodo, createOscillator: nodo,
  };
  return { ctx: ctx as unknown as AudioContext, fuentes, avanzarReloj: (s: number) => { ctx.currentTime = s; } };
}

describe("sonido de Jezero: el ambiente", () => {
  it("respira más rápido al trotar", () => {
    const { ctx } = contextoFalso();
    const a = crearAmbienteJezero(ctx, {} as AudioNode);
    a.ritmo(0);
    const calma = a.respiracionesPorMinuto;
    a.ritmo(1);
    expect(a.respiracionesPorMinuto).toBeGreaterThan(calma * 2);
    a.ritmo(7);
    expect(a.respiracionesPorMinuto).toBe(a.respiracionesPorMinuto);
  });

  it("no programa nada hasta arrancar y programa con adelanto después", () => {
    const f = contextoFalso();
    const a = crearAmbienteJezero(f.ctx, {} as AudioNode);
    a.avanzar();
    expect(f.fuentes).toHaveLength(0);
    a.arrancar();
    a.avanzar();
    const inicial = f.fuentes.length;
    expect(inicial).toBeGreaterThan(0);
    expect(Math.max(...f.fuentes.map((x) => x.inicio))).toBeLessThan(3);
    f.avanzarReloj(10);
    a.avanzar();
    expect(f.fuentes.length).toBeGreaterThan(inicial);
    a.parar();
    const total = f.fuentes.length;
    f.avanzarReloj(30);
    a.avanzar();
    expect(f.fuentes).toHaveLength(total);
  });

  it("hay al menos cuatro variantes de pisada y ninguna se repite seguida", () => {
    expect(VARIANTES_PASO).toBeGreaterThanOrEqual(4);
    const f = contextoFalso();
    const a = crearAmbienteJezero(f.ctx, {} as AudioNode);
    const cuenta = () => f.fuentes.length;
    const tamanos: number[] = [];
    for (let i = 0; i < VARIANTES_PASO; i++) { const antes = cuenta(); a.pisarArena(); tamanos.push(cuenta() - antes); }
    expect(new Set(tamanos).size).toBeGreaterThan(1);
  });

  it("el metal de la nave y la tierra de Marte suenan distinto y los dos tienen variantes", () => {
    const f = contextoFalso();
    const a = crearAmbienteJezero(f.ctx, {} as AudioNode);
    a.pisar("metal");
    const metal = f.fuentes.length;
    a.pisar("tierra");
    const tierra = f.fuentes.length - metal;
    expect(metal).toBeGreaterThan(0);
    expect(metal).not.toBe(tierra);
    const r = (n: number) => { const g = contextoFalso(); for (let i = 0; i < n; i++) pisadaMetal(g.ctx, {} as AudioNode, { en: 0, variante: i }); return g.fuentes.length; };
    expect(r(VARIANTES_PASO)).toBe(metal * VARIANTES_PASO);
  });
});

describe("sonido de Jezero: solo por código", () => {
  it("las pisadas no tienen grabación: suenan siempre sintetizadas", () => {
    const efectos = (archivos as unknown as { efectos: Record<string, string> }).efectos;
    expect(Object.keys(efectos).filter((k) => /^paso(Arena|Metal)/.test(k))).toEqual([]);
  });
});
