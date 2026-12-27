import { describe, expect, it } from "vitest";
import { crearMuestras } from "../../src/audio/muestras";

function contextoFalso() {
  const e = { fuentes: [] as { loop: boolean; arrancada: boolean; parada: boolean; inicio: number; playbackRate: { value: number } }[], gains: [] as number[], cortes: [] as number[], objetivos: [] as number[] };
  const param = (tipo: "gain" | "corte") => ({ get value() { return 0; }, set value(v: number) { (tipo === "gain" ? e.gains : e.cortes).push(v); }, setTargetAtTime(v: number) { e.objetivos.push(v); } });
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createBufferSource: () => { const f = { loop: false, arrancada: false, parada: false, inicio: -1, playbackRate: { value: 1 }, buffer: null as unknown, connect() {}, start(en?: number) { f.arrancada = true; f.inicio = en ?? 0; }, stop() { f.parada = true; } }; e.fuentes.push(f); return f; },
    createBiquadFilter: () => ({ type: "", connect() {}, frequency: param("corte") }),
    createGain: () => ({ connect() {}, gain: param("gain") }),
    decodeAudioData: async () => ({ duration: 1 }),
  };
  return { ctx: ctx as unknown as AudioContext, e };
}
const cargarBien = async () => new ArrayBuffer(8);
const esperar = () => new Promise((r) => setTimeout(r, 0));

describe("muestras: las grabaciones del juego", () => {
  it("antes de cargar no suena nada y avisa con false/null para que el que llama reintente", async () => {
    const { ctx, e } = contextoFalso();
    const m = crearMuestras(ctx, {} as AudioNode, ["efectos/a.m4a"], cargarBien);
    expect(m.lista("efectos/a.m4a")).toBe(false);
    expect(m.duracion("efectos/a.m4a")).toBeNull();
    expect(m.una("efectos/a.m4a", { volumen: 1 })).toBe(false);
    expect(m.lazo("efectos/a.m4a", { volumen: 1 })).toBeNull();
    expect(e.fuentes).toHaveLength(0);
  });

  it("después de cargar suena una vez con el volumen y el corte que se pidieron", async () => {
    const { ctx, e } = contextoFalso();
    const m = crearMuestras(ctx, {} as AudioNode, ["efectos/a.m4a"], cargarBien);
    await esperar();
    expect(m.lista("efectos/a.m4a")).toBe(true);
    expect(m.una("efectos/a.m4a", { volumen: 0.5, corteHz: 1200 })).toBe(true);
    expect(e.fuentes[0]!.arrancada).toBe(true);
    expect(e.fuentes[0]!.loop).toBe(false);
    expect(e.gains).toContain(0.5);
    expect(e.cortes).toContain(1200);
  });

  it("sabe cuánto dura y la hace sonar más rápido y más tarde si se pide", async () => {
    const { ctx, e } = contextoFalso();
    const m = crearMuestras(ctx, {} as AudioNode, ["efectos/a.m4a"], cargarBien);
    await esperar();
    expect(m.duracion("efectos/a.m4a")).toBe(1);
    m.una("efectos/a.m4a", { volumen: 1, ritmo: 1.5, retrasoS: 0.4 });
    expect(e.fuentes[0]!.playbackRate.value).toBe(1.5);
    expect(e.fuentes[0]!.inicio).toBeCloseTo(0.4);
    m.una("efectos/a.m4a", { volumen: 1, retrasoS: -2 });
    expect(e.fuentes[1]!.inicio).toBe(0);
  });

  it("el lazo se ajusta mientras suena y se apaga al parar; ajustar después de parar no hace nada", async () => {
    const { ctx, e } = contextoFalso();
    const m = crearMuestras(ctx, {} as AudioNode, ["efectos/l.m4a"], cargarBien);
    await esperar();
    const l = m.lazo("efectos/l.m4a", { volumen: 0.2 })!;
    expect(e.fuentes[0]!.loop).toBe(true);
    l.ajustar(0.7, 900);
    expect(e.objetivos).toContain(0.7);
    l.parar();
    expect(e.fuentes[0]!.parada).toBe(true);
    const n = e.objetivos.length;
    l.ajustar(1, 100);
    expect(e.objetivos).toHaveLength(n);
  });

  it("si el archivo falla al cargar, nunca suena y no rompe", async () => {
    const { ctx } = contextoFalso();
    const m = crearMuestras(ctx, {} as AudioNode, ["efectos/mala.m4a"], async () => { throw new Error("sin red"); });
    await esperar();
    expect(m.lista("efectos/mala.m4a")).toBe(false);
    expect(m.una("efectos/mala.m4a", { volumen: 1 })).toBe(false);
  });
});
