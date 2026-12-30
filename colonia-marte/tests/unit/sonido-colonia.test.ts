import { afterEach, describe, expect, it, vi } from "vitest";
import { MUESTRAS_ANTENA } from "../../src/audio/antena";
import { MUESTRAS_CASA } from "../../src/audio/casa";
import { MUESTRAS_ENTRADA } from "../../src/audio/entrada";
import { crearMezclador, type Entorno } from "../../src/audio/mezclador";
import { crearSonidoColonia } from "../../src/game/sonido-colonia";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";
import { muestrasFalsas } from "./muestras-falsas";

function montar() {
  const bancos: (ReturnType<typeof muestrasFalsas> & { cerrado: boolean })[] = [], resto: string[] = [];
  const sonido = crearSonidoColonia({
    muestras() {
      const banco = { ...muestrasFalsas(), cerrado: false }; bancos.push(banco);
      return { muestras: banco.m, cerrar: () => { banco.cerrado = true; } };
    },
  }, (lugar, s) => resto.push(`${lugar}.${s}`));
  return { sonido, bancos, resto };
}

describe("sound of the three places", () => {
  it("keeps one bank at a time and stops its loops on leaving", () => {
    const { sonido, bancos } = montar();
    sonido.entra("entrada"); sonido.ocurre("entrada", "silba");
    expect(bancos[0]!.lazos[0]!.parado).toBe(false);
    sonido.entra(null);
    expect(bancos[0]!.cerrado).toBe(true);
    expect(bancos[0]!.lazos[0]!.parado).toBe(true);
    sonido.entra("refugio"); sonido.ocurre("refugio", "toma");
    expect(bancos).toHaveLength(2);
    expect(bancos[1]!.sonadas).toHaveLength(1);
    sonido.cerrar();
    expect(bancos[1]!.cerrado).toBe(true);
  });

  it("the antenna hears clarity and guidance, ticks, and is quiet when let go", () => {
    const { sonido, bancos } = montar();
    sonido.entra("afuera"); sonido.ocurre("afuera", "senal", { claridad: 0, guia: 1 });
    const [ruido] = bancos[0]!.lazos;
    expect(ruido!.archivo).toBe(MUESTRAS_ANTENA.ruido);
    const antes = ruido!.ajustes.at(-1)!.volumen;
    sonido.ocurre("afuera", "senal", { claridad: .9, guia: 1 });
    expect(ruido!.ajustes.at(-1)!.volumen).toBeLessThan(antes);
    sonido.cuadro(.5);
    expect(bancos[0]!.sonadas.some((s) => s.archivo === MUESTRAS_ANTENA.tic)).toBe(true);
    sonido.ocurre("afuera", "suelta");
    expect(bancos[0]!.lazos.every((l) => l.parado)).toBe(true);
  });

  it("the hiss of the valve follows the pressure", () => {
    const { sonido, bancos } = montar();
    sonido.entra("entrada"); sonido.cuadro(.016, .65); sonido.ocurre("entrada", "silba");
    const silbido = bancos[0]!.lazos[0]!;
    expect(silbido.archivo).toBe(MUESTRAS_ENTRADA.silbido);
    const sinAire = silbido.volumen;
    sonido.cuadro(.016, 65);
    expect(silbido.ajustes.at(-1)!.volumen).toBeGreaterThan(sinAire * 5);
  });

  it("what has no recording goes to the placeholder; the two wheels called 'gira' are told apart", () => {
    const { sonido, bancos, resto } = montar();
    sonido.ocurre("afuera", "manivela", { i: 0 });
    sonido.ocurre("afuera", "gira", { i: 0 });
    sonido.ocurre("afuera", "gira");
    sonido.ocurre("entrada", "tunel");
    expect(resto).toEqual(["afuera.manivela", "afuera.gira", "entrada.tunel"]);
    expect(bancos[0]!.sonadas.map((s) => s.archivo)).toEqual([MUESTRAS_CASA.gira]);
  });
});

describe("banks on the mixer", () => {
  afterEach(() => { vi.useRealTimers(); });

  function mezclador(cargar: Entorno["cargar"]) {
    const fuentes: { destino: unknown }[] = [];
    let ganancias: { destino: unknown; suelto: boolean }[] = [], estado = "running";
    const nodo = () => ({ destino: null as unknown, suelto: false, gain: { value: 1, setTargetAtTime() {} }, frequency: { value: 0 }, type: "", connect(d: unknown) { this.destino = d; }, disconnect() { this.suelto = true; } });
    const ctx = {
      currentTime: 0, destination: {},
      createDynamicsCompressor: nodo, createBiquadFilter: nodo,
      createGain: () => { const n = nodo(); ganancias.push(n); return n; },
      createBufferSource: () => { const n = { ...nodo(), playbackRate: { value: 1 }, start() { fuentes.push(n); }, stop() {} }; return n; },
      decodeAudioData: async () => ({ duration: 1 }),
      suspend: async () => { estado = "suspended"; }, resume: async () => { estado = "running"; }, close: async () => {},
    };
    const m = crearMezclador(DEFAULT_SETTINGS, {
      crearContexto: () => ctx as unknown as AudioContext, sintesis: null, crearFrase: () => ({}) as SpeechSynthesisUtterance, cada: () => () => {}, cargar,
    });
    return { m, ganancias, estado: () => estado };
  }

  it("go through the effects gain, stop with the pause and are let go", async () => {
    vi.useFakeTimers();
    const { m, ganancias, estado } = mezclador(async () => new ArrayBuffer(1));
    expect(m.muestras(["a"])).toBeNull();
    m.desbloquear();
    const efectos = ganancias[1], banco = m.muestras(["a"])!, salida = ganancias.at(-1)!;
    expect(salida.destino).toBe(efectos);
    m.pausar(true);
    expect(estado()).toBe("suspended");
    m.pausar(false);
    banco.cerrar(); vi.advanceTimersByTime(2000);
    expect(salida.suelto).toBe(true);
  });

  it("files that do not load break nothing", async () => {
    const { m } = mezclador(async () => { throw new Error("404"); });
    m.desbloquear();
    const sonido = crearSonidoColonia(m, () => {});
    expect(() => { sonido.entra("entrada"); sonido.ocurre("entrada", "silba"); sonido.ocurre("entrada", "cierra"); sonido.cuadro(.016, 30); sonido.ocurre("afuera", "senal", { claridad: .5, guia: .5 }); sonido.cuadro(.5); sonido.cerrar(); }).not.toThrow();
    await new Promise((ok) => setTimeout(ok, 0));
  });
});
