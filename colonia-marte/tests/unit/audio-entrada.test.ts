import { describe, expect, it } from "vitest";
import {
  crearSonidoEntrada, perfilDePresion, PISO_ESTRUCTURAL, PRESION_CASA_KPA, PRESION_MARTE_KPA, SUCESOS_CON_SONIDO, type SucesoEntrada,
} from "../../src/audio/entrada";

/** Los avisos que da la escena de la entrada (SucesoEntrada de #497). */
const AVISOS: SucesoEntrada[] = ["silba", "calla", "iguala", "cede", "tope", "suelta", "traba", "abre", "cierra", "toma", "deja", "cepilla", "aspira", "quitaCasco", "poneCasco", "paso", "entra"];

/** Un AudioContext falso: anota el volumen más alto que se programa y el corte de cada filtro. */
function contextoFalso() {
  const estado = { picos: [] as number[], cortes: [] as number[], fuentes: [] as { loop: boolean; arrancada: boolean; parada: boolean }[], objetivos: [] as { tipo: string; valor: number }[] };
  const parametro = (tipo: string, v = 0) => ({
    value: v,
    setValueAtTime(x: number) { if (tipo === "corte") estado.cortes.push(x); },
    linearRampToValueAtTime(x: number) { if (tipo === "gain") estado.picos.push(x); },
    exponentialRampToValueAtTime(x: number) { if (tipo === "corte") estado.cortes.push(x); },
    setTargetAtTime(x: number) { estado.objetivos.push({ tipo, valor: x }); },
  });
  const nodo = (extra: object = {}) => ({ connect() {}, start() {}, stop() {}, type: "", ...extra });
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createGain: () => nodo({ gain: parametro("gain", 1) }),
    createOscillator: () => nodo({ frequency: parametro("tono", 440) }),
    createBiquadFilter: () => nodo({ frequency: parametro("corte", 1000), Q: { value: 1 } }),
    createBufferSource: () => { const f = { loop: false, arrancada: false, parada: false, buffer: null as unknown, connect() {}, start() { f.arrancada = true; }, stop() { f.parada = true; } }; estado.fuentes.push(f); return f; },
    createBuffer: (_: number, largo: number) => ({ getChannelData: () => new Float32Array(largo) }),
  };
  return { ctx: ctx as unknown as AudioContext, estado };
}

const picoDe = (suceso: SucesoEntrada, presion: number, cual?: "afuera" | "adentro") => {
  const { ctx, estado } = contextoFalso();
  crearSonidoEntrada(ctx, {} as AudioNode).ocurre(suceso, cual, presion);
  return Math.max(0, ...estado.picos);
};

describe("sonido de la entrada: el aire manda", () => {
  it("sin aire se oye ~1 %; con la presión de la casa, todo [C]", () => {
    expect(perfilDePresion(PRESION_MARTE_KPA).volumen).toBeCloseTo(0.01, 6);
    expect(perfilDePresion(PRESION_CASA_KPA).volumen).toBe(1);
    expect(perfilDePresion(80).volumen).toBe(1); // el tope de la escena es 80 kPa: se corta en la presión de la casa
    expect(perfilDePresion(-3).volumen).toBe(0);
  });

  it("al subir la presión todo pasa de apagado a claro, sin saltos hacia atrás", () => {
    let antes = perfilDePresion(0);
    for (let p = 0.65; p <= 65; p *= 1.3) {
      const x = perfilDePresion(p);
      expect(x.volumen).toBeGreaterThanOrEqual(antes.volumen);
      expect(x.estructural).toBeGreaterThanOrEqual(antes.estructural);
      expect(x.corteHz).toBeGreaterThanOrEqual(antes.corteHz);
      antes = x;
    }
  });

  it("lo que viaja por el metal nunca desaparece del todo, y los agudos se pierden primero", () => {
    const vacio = perfilDePresion(PRESION_MARTE_KPA), casa = perfilDePresion(PRESION_CASA_KPA);
    expect(vacio.estructural).toBeGreaterThanOrEqual(PISO_ESTRUCTURAL);
    expect(vacio.corteHz).toBeLessThan(casa.corteHz / 3);
  });
});

describe("sonido de la entrada: cada aviso de la escena", () => {
  it("cubre los 17 avisos de la escena de José, ni uno más ni uno menos", () => {
    expect([...SUCESOS_CON_SONIDO].sort()).toEqual([...AVISOS].sort());
  });

  for (const aviso of AVISOS.filter((a) => a !== "silba" && a !== "calla")) {
    it(`«${aviso}»: en el vacío casi no se oye y con aire suena claro`, () => {
      const vacio = picoDe(aviso, PRESION_MARTE_KPA, "afuera"), casa = picoDe(aviso, PRESION_CASA_KPA, "afuera");
      expect(casa).toBeGreaterThan(0.05);
      if (aviso === "entra") { expect(vacio).toBe(casa); return; } // el aviso de entrar es de la casa: no depende de la presión de la esclusa
      expect(vacio).toBeLessThan(casa * 0.4);
      expect(picoDe(aviso, 30, "afuera")).toBeGreaterThanOrEqual(vacio);
      expect(picoDe(aviso, 30, "afuera")).toBeLessThanOrEqual(casa + 1e-9);
    });
  }

  it("la puerta de afuera suena más grave y pesada que la de adentro", () => {
    const { ctx: c1 } = contextoFalso();
    const tonos = (cual: "afuera" | "adentro") => {
      const registro: number[] = [];
      const ctx = { ...c1, createOscillator: () => ({ connect() {}, start() {}, stop() {}, type: "", frequency: { value: 0, setValueAtTime(x: number) { registro.push(x); }, exponentialRampToValueAtTime() {} } }) } as unknown as AudioContext;
      crearSonidoEntrada(ctx, {} as AudioNode).ocurre("cierra", cual, PRESION_CASA_KPA);
      return Math.min(...registro);
    };
    expect(tonos("afuera")).toBeLessThan(tonos("adentro"));
  });

  it("los pasos no suenan siempre igual", () => {
    const { ctx } = contextoFalso();
    const tonos: number[] = [];
    const ctx2 = { ...ctx, createOscillator: () => ({ connect() {}, start() {}, stop() {}, type: "", frequency: { value: 0, setValueAtTime(x: number) { tonos.push(x); }, exponentialRampToValueAtTime() {} } }) } as unknown as AudioContext;
    const s = crearSonidoEntrada(ctx2, {} as AudioNode);
    for (let i = 0; i < 4; i++) s.ocurre("paso", undefined, PRESION_CASA_KPA);
    expect(new Set(tonos).size).toBeGreaterThanOrEqual(4);
  });
});

describe("sonido de la entrada: el silbido de la válvula", () => {
  it("empieza con «silba», sigue la presión mientras suena y se apaga con «calla»", () => {
    const { ctx, estado } = contextoFalso();
    const s = crearSonidoEntrada(ctx, {} as AudioNode);
    s.ocurre("silba", undefined, PRESION_MARTE_KPA);
    expect(estado.fuentes).toHaveLength(1);
    expect(estado.fuentes[0]!.loop).toBe(true);
    expect(estado.fuentes[0]!.arrancada).toBe(true);
    const nivelSinAire = estado.objetivos.filter((o) => o.tipo === "gain").at(-1)!.valor;
    s.actualizar(PRESION_CASA_KPA);
    const nivelConAire = estado.objetivos.filter((o) => o.tipo === "gain").at(-1)!.valor;
    expect(nivelConAire).toBeGreaterThan(nivelSinAire * 5);
    s.ocurre("calla");
    expect(estado.fuentes[0]!.parada).toBe(true);
    s.ocurre("silba", undefined, 30);
    expect(estado.fuentes).toHaveLength(2); // un silbido nuevo, no el viejo
  });

  it("dos «silba» seguidos no apilan dos silbidos", () => {
    const { ctx, estado } = contextoFalso();
    const s = crearSonidoEntrada(ctx, {} as AudioNode);
    s.ocurre("silba"); s.ocurre("silba");
    expect(estado.fuentes).toHaveLength(1);
  });

  it("al vaciar la esclusa el silbido se va apagando solo, porque ya no hay aire que lo lleve", () => {
    const { ctx, estado } = contextoFalso();
    const s = crearSonidoEntrada(ctx, {} as AudioNode);
    s.ocurre("silba", undefined, PRESION_CASA_KPA);
    const niveles: number[] = [];
    for (const p of [65, 40, 20, 8, 2, 0.65]) { s.actualizar(p); niveles.push(estado.objetivos.filter((o) => o.tipo === "gain").at(-1)!.valor); }
    for (let i = 1; i < niveles.length; i++) expect(niveles[i]!).toBeLessThan(niveles[i - 1]!);
    expect(niveles.at(-1)!).toBeLessThan(niveles[0]! * 0.15);
  });

  it("después de parar, nada más suena", () => {
    const { ctx, estado } = contextoFalso();
    const s = crearSonidoEntrada(ctx, {} as AudioNode);
    s.parar();
    s.ocurre("tope", "afuera", 65); s.ocurre("silba");
    expect(estado.picos).toEqual([]);
    expect(estado.fuentes).toHaveLength(0);
  });
});
