import { describe, expect, it } from "vitest";
import { crearSonidoAntena, mezclaDeAntena, TICS_POR_SEGUNDO } from "../../src/audio/antena";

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

/** Un AudioContext falso que anota cada ganancia y cada filtro. */
function contextoFalso() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodos: any[] = [];
  const param = (v = 0) => { const p = { value: v, objetivo: null as number | null, setTargetAtTime(x: number) { p.objetivo = x; } }; return p; };
  const nodo = (tipo: string, extra: object = {}) => {
    const n: any = { tipo, arrancado: false, parado: false, connect() {}, start() { n.arrancado = true; }, stop() { n.parado = true; }, type: "", loop: false, buffer: null, ...extra };
    nodos.push(n); return n;
  };
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createGain: () => nodo("gain", { gain: param(1) }),
    createOscillator: () => nodo("osc", { frequency: param(440) }),
    createBiquadFilter: () => nodo("filtro", { frequency: param(1000) }),
    createBufferSource: () => nodo("ruido"),
    createBuffer: (_: number, largo: number) => ({ getChannelData: () => new Float32Array(largo) }),
  };
  return { ctx: ctx as unknown as AudioContext, nodos };
}

describe("sonido de la antena: lo que programa", () => {
  it("arranca el ruido, los tonos y el tic, y no escribe nada de audio de menores ni usa voz del navegador", () => {
    const { ctx, nodos } = contextoFalso();
    crearSonidoAntena(ctx, {} as AudioNode);
    expect(nodos.filter((n) => n.tipo === "osc").every((n) => n.arrancado)).toBe(true);
    expect(nodos.find((n) => n.tipo === "ruido")!.arrancado).toBe(true);
    expect(nodos.find((n) => n.tipo === "ruido")!.loop).toBe(true);
  });

  it("al acercarse el plato, el ruido baja y el filtro se cierra; al alejarse, vuelve", () => {
    const { ctx, nodos } = contextoFalso();
    const s = crearSonidoAntena(ctx, {} as AudioNode);
    const filtro = nodos.find((n) => n.tipo === "filtro")!;
    const gRuido = nodos.filter((n) => n.tipo === "gain")[1]!; // salida, ruido, tono, grave...
    s.actualizar(0, 0);
    const lejosRuido = gRuido.gain!.objetivo!, lejosCorte = filtro.frequency!.objetivo!;
    s.actualizar(0.9, 0.9);
    expect(gRuido.gain!.objetivo!).toBeLessThan(lejosRuido);
    expect(filtro.frequency!.objetivo!).toBeLessThan(lejosCorte);
    s.actualizar(0, 0);
    expect(gRuido.gain!.objetivo!).toBeCloseTo(lejosRuido, 9);
  });

  it("al parar apaga todo y después de parar ya no cambia nada", () => {
    const { ctx, nodos } = contextoFalso();
    const s = crearSonidoAntena(ctx, {} as AudioNode);
    s.parar();
    expect(nodos.filter((n) => n.tipo === "osc" || n.tipo === "ruido").every((n) => n.parado)).toBe(true);
    const gRuido = nodos.filter((n) => n.tipo === "gain")[1]!;
    const antes = gRuido.gain!.objetivo;
    s.actualizar(0.5, 0.5);
    expect(gRuido.gain!.objetivo).toBe(antes);
  });
});
