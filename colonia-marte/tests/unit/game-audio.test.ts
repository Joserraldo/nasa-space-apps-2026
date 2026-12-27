import { describe, expect, it, vi } from "vitest";
import { crearEfectos, EFECTOS, MAXIMO_SIMULTANEOS } from "../../src/audio/efectos";
import { crearMezclador, GANANCIAS, MUSICA_CON_VOZ, type Entorno } from "../../src/audio/mezclador";
import { ARCHIVOS } from "../../src/audio/grabados";
import { crearReproductor } from "../../src/audio/musica";
import { conectarVoz, elegirVoz, leerRespuesta, lineaDeVoz, type Voz } from "../../src/audio/voz";
import { cargarIntro } from "../../src/game/intro";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

/** Un AudioContext falso que anota ganancias y estado. */
function contextoFalso() {
  const ganancias: { value: number; objetivo: number | null }[] = [];
  const parametro = (value = 0) => {
    const p = { value, objetivo: null as number | null, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
      setTargetAtTime(v: number) { p.objetivo = v; } };
    return p;
  };
  const nodo = () => ({ connect() {}, start() {}, stop() {}, type: "", buffer: null, frequency: parametro() });
  const ctx = {
    currentTime: 0, sampleRate: 8000, destination: {}, estado: "running",
    createOscillator: nodo, createBiquadFilter: nodo, createBufferSource: nodo, createDynamicsCompressor: nodo,
    createBuffer: (_: number, largo: number) => ({ getChannelData: () => new Float32Array(largo) }),
    createGain: () => { const gain = parametro(1); ganancias.push(gain); return { ...nodo(), gain }; },
    resume: async () => { ctx.estado = "running"; },
    suspend: async () => { ctx.estado = "suspended"; },
    close: async () => { ctx.estado = "closed"; },
  };
  return { ctx, ganancias };
}

function entornoFalso() {
  const { ctx, ganancias } = contextoFalso();
  const dichas: SpeechSynthesisUtterance[] = [];
  let creados = 0;
  const entorno: Entorno = {
    crearContexto: () => { creados++; return ctx as unknown as AudioContext; },
    sintesis: { getVoices: () => [{ lang: "en-GB" }, { lang: "en-US", localService: true }, { lang: "es-ES" }], speak: (f) => dichas.push(f), cancel() {} },
    crearFrase: (text) => ({ text }) as SpeechSynthesisUtterance,
    cada: () => () => {},
  };
  return { entorno, ctx, ganancias, dichas, creados: () => creados };
}

describe("mezclador", () => {
  it("nada suena antes del primer toque", () => {
    const f = entornoFalso();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.musica("calma");
    expect(m.efecto("boton")).toBe(false);
    expect(m.voz.decir("Hello")).toBe(false);
    expect(f.creados()).toBe(0);
    m.desbloquear();
    m.desbloquear();
    expect(f.creados()).toBe(1);
    expect(m.voz.decir("Hello")).toBe(true);
  });

  it("los niveles 0 a 4 de Ajustes son la ganancia de cada canal", () => {
    const f = entornoFalso();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    const [musica, efectos] = f.ganancias;
    expect([musica!.value, efectos!.value]).toEqual([GANANCIAS[2], GANANCIAS[2]]);
    m.ajustar({ ...DEFAULT_SETTINGS, music: 1, sound: 0, voice: 2 });
    expect([musica!.objetivo, efectos!.objetivo]).toEqual([GANANCIAS[1], 0]);
    expect(m.efecto("boton")).toBe(false);
    m.voz.decir("Hi");
    expect(f.dichas.at(-1)!.volume).toBe(GANANCIAS[2]);
  });

  it("la música baja mientras habla y vuelve al terminar", () => {
    const f = entornoFalso();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.voz.decir("Hello", "vera");
    expect(f.ganancias[0]!.objetivo).toBeCloseTo(GANANCIAS[2] * MUSICA_CON_VOZ);
    f.dichas.at(-1)!.onend!(new Event("end") as SpeechSynthesisEvent);
    expect(f.ganancias[0]!.objetivo).toBe(GANANCIAS[2]);
  });

  it("la voz sigue el idioma y se calla en nivel 0", () => {
    const f = entornoFalso();
    const m = crearMezclador({ ...DEFAULT_SETTINGS, language: "es" } as typeof DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.voz.decir("Hola");
    expect(f.dichas.at(-1)!.lang).toBe("es-ES");
    m.ajustar({ ...DEFAULT_SETTINGS, voice: 0 });
    expect(m.voz.decir("Hola")).toBe(false);
  });

  it("silencio en pausa y con la pestaña oculta", () => {
    const f = entornoFalso();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.pausar(true);
    expect(f.ctx.estado).toBe("suspended");
    expect(m.efecto("boton")).toBe(false);
    m.ocultar(true);
    m.pausar(false);
    expect(f.ctx.estado).toBe("suspended");
    m.ocultar(false);
    expect(f.ctx.estado).toBe("running");
  });

  it("prueba solo el canal ajustado sin reanudar el juego en pausa", () => {
    const f = entornoFalso();
    const muestra = contextoFalso();
    const otra = contextoFalso();
    f.entorno.crearContexto = vi.fn()
      .mockReturnValueOnce(f.ctx).mockReturnValueOnce(muestra.ctx).mockReturnValueOnce(otra.ctx);
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.pausar(true);
    m.ajustar({ ...DEFAULT_SETTINGS, music: 3, sound: 1 });
    m.probar("music");
    expect(muestra.ganancias[0]!.value).toBe(GANANCIAS[3]);
    m.probar("sound");
    expect(muestra.ctx.estado).toBe("closed");
    expect(otra.ganancias[0]!.value).toBe(GANANCIAS[1]);
    expect(f.ctx.estado).toBe("suspended");
    expect(f.dichas).toEqual([]);
    m.ocultar(true);
    expect(otra.ctx.estado).toBe("closed");
    m.probar("sound");
    expect(f.entorno.crearContexto).toHaveBeenCalledTimes(3);
  });
});

describe("efectos, música y voz", () => {
  it("máximo tres efectos a la vez y sin repetir el mismo encima", () => {
    const { ctx } = contextoFalso();
    const fx = crearEfectos(ctx as unknown as AudioContext, {} as AudioNode, () => ({ duration: 1 }) as AudioBuffer);
    expect(fx.tocar("boton")).toBe(true);
    expect(fx.tocar("boton")).toBe(false);
    expect([fx.tocar("gasto"), fx.tocar("alerta")]).toEqual([true, true]);
    expect(MAXIMO_SIMULTANEOS).toBe(3);
    expect(fx.tocar("mapa")).toBe(false);
    ctx.currentTime = 10;
    expect(fx.tocar("mapa")).toBe(true);
  });

  it("un efecto sin grabación cargada no suena: nunca se inventa uno", () => {
    const { ctx } = contextoFalso();
    const fx = crearEfectos(ctx as unknown as AudioContext, {} as AudioNode, () => null);
    expect(fx.tocar("boton")).toBe(false);
    // y como no sonó, tampoco ocupa un lugar de los tres
    const con = crearEfectos(ctx as unknown as AudioContext, {} as AudioNode, (e) => (e === "boton" ? null : ({ duration: 1 }) as AudioBuffer));
    expect([con.tocar("boton"), con.tocar("gasto"), con.tocar("alerta"), con.tocar("mapa")]).toEqual([false, true, true, true]);
  });

  it("hay una grabación para cada efecto y para la música de la intro", () => {
    for (const toma of cargarIntro().tomas) {
      expect(EFECTOS, toma.efecto).toContain(toma.efecto);
      expect(ARCHIVOS.efectos[toma.efecto], toma.efecto).toBeDefined();
      expect(ARCHIVOS.musica[toma.musica], toma.musica).toBeDefined();
    }
    for (const e of EFECTOS) expect(ARCHIVOS.efectos[e], e).toBeDefined();
  });

  it("lee lo tocado antes de que el botón actúe, para no cortar la línea nueva", () => {
    vi.stubGlobal("MutationObserver", class { observe() {} disconnect() {} });
    const escuchas: [string, unknown][] = [];
    const raiz = { querySelectorAll: () => [], addEventListener: (t: string, _: unknown, captura: unknown) => escuchas.push([t, captura]), removeEventListener() {} };
    conectarVoz(raiz as unknown as HTMLElement, { decir: () => true, callar() {} } as unknown as Voz)();
    expect(escuchas).toEqual([["click", true]]);
    vi.unstubAllGlobals();
  });

  it("lee botones solo con permiso y narra la historia con cualquier ajuste", () => {
    let revisar = () => {};
    vi.stubGlobal("MutationObserver", class {
      constructor(callback: () => void) { revisar = callback; }
      observe() {}
      disconnect() {}
    });
    try {
      const decir = vi.fn();
      let readAloud = false;
      let click = (_event: object) => {};
      let texto = "Primera línea";
      const nodo = { getAttribute: () => texto, closest: () => null };
      const raiz = {
        querySelectorAll: () => [nodo],
        addEventListener: (_: string, handler: typeof click) => { click = handler; },
        removeEventListener() {},
      };
      conectarVoz(raiz as unknown as HTMLElement, { decir, callar() {}, desbloquear() {} }, () => readAloud);
      const toque = { target: { closest: (selector: string) =>
        selector === "[data-voice-line]" ? { getAttribute: () => "Ajustes" } : null } };
      click(toque);
      expect(decir.mock.calls).toEqual([["Primera línea", undefined]]);
      readAloud = true;
      click(toque);
      texto = "Segunda línea";
      revisar();
      expect(decir.mock.calls.slice(1)).toEqual([["Ajustes"], ["Segunda línea", undefined]]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("el tema final suena una vez y los demás se repiten; sin grabación no suena y se reintenta", () => {
    const audio = { duration: 8 } as AudioBuffer;
    for (const [tema, repite] of [["final", false], ["calma", true]] as const) {
      const { ctx } = contextoFalso();
      let fuentes = 0;
      const contado = { ...ctx, createBufferSource: () => { fuentes++; return ctx.createBufferSource(); } };
      let cargado: AudioBuffer | null = null;
      const r = crearReproductor(contado as unknown as AudioContext, {} as AudioNode, () => cargado);
      r.poner(tema);
      expect(fuentes, "sin grabación no suena").toBe(0);
      cargado = audio;
      for (let i = 1; i < 10; i++) { contado.currentTime = i * 6; r.avanzar(); }
      expect(repite ? fuentes > 3 : fuentes === 1, `${tema}: ${fuentes}`).toBe(true);
    }
  });

  it("elige la voz del idioma y lee el data-voice-line más cercano", () => {
    const voces = [{ lang: "en-GB" }, { lang: "es_MX" }, { lang: "en-US" }];
    expect(elegirVoz(voces, "en")!.lang).toBe("en-US");
    expect(elegirVoz(voces, "es")!.lang).toBe("es_MX");
    expect(elegirVoz([{ lang: "fr-FR" }], "es")).toBeNull();
    expect(lineaDeVoz({ closest: () => ({ getAttribute: () => "Pause the game." }) })).toBe("Pause the game.");
    expect(lineaDeVoz({ closest: () => null })).toBeNull();
  });
});

describe("grabaciones en el mezclador", () => {
  it("termina de leer la respuesta antes de avanzar a la siguiente línea", async () => {
    const f = entornoFalso();
    const m = crearMezclador({ ...DEFAULT_SETTINGS, language: "es" }, f.entorno);
    m.desbloquear();
    const avanzar = vi.fn();
    const lectura = leerRespuesta(m.voz, "Vamos").then(avanzar);
    await Promise.resolve();
    expect(f.dichas.at(-1)?.text).toBe("Vamos");
    expect(avanzar).not.toHaveBeenCalled();
    f.dichas.at(-1)!.onend!(new Event("end") as SpeechSynthesisEvent);
    await lectura;
    expect(avanzar).toHaveBeenCalledOnce();
  });

  const lista = { voz: { en: { Hello: "voz/en/a.m4a" }, es: {} }, musica: {}, efectos: { boton: "efectos/boton.m4a" } };

  function conGrabaciones() {
    const f = entornoFalso();
    const tocadas: unknown[] = [];
    const pedidas: string[] = [];
    Object.assign(f.ctx, {
      decodeAudioData: async () => ({ duration: 1 }),
      createBufferSource: () => { const n = { buffer: null as unknown, connect() {}, stop() {}, start() { tocadas.push(n.buffer); } }; return n; },
    });
    f.entorno.archivos = lista;
    f.entorno.cargar = async (ruta) => { pedidas.push(ruta); return new ArrayBuffer(4); };
    return { ...f, tocadas, pedidas };
  }
  const esperar = () => new Promise((r) => setTimeout(r, 0));

  it("usa la grabación si existe y la voz del navegador si no", async () => {
    const f = conGrabaciones();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    expect(m.voz.decir("Hello")).toBe(true);
    await esperar();
    expect(f.pedidas).toContain("/audio/voz/en/a.m4a");
    expect(f.tocadas).toHaveLength(1);
    expect(f.dichas).toHaveLength(0);
    m.voz.decir("Something else");
    expect(f.dichas).toHaveLength(1);
  });

  it("si el navegador no puede leer la grabación, lee la línea con su propia voz", async () => {
    const f = conGrabaciones();
    Object.assign(f.ctx, { decodeAudioData: async () => { throw new Error("formato sin soporte"); } });
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.voz.decir("Hello", "vera");
    await esperar();
    expect(f.tocadas).toHaveLength(0);
    expect(f.dichas.map((x) => x.text)).toEqual(["Hello"]);
  });

  it("si se calla antes de cargar no suena, y los efectos usan su archivo", async () => {
    const f = conGrabaciones();
    const m = crearMezclador(DEFAULT_SETTINGS, f.entorno);
    m.desbloquear();
    m.voz.decir("Hello");
    m.voz.callar();
    await esperar();
    expect(f.tocadas).toHaveLength(0);
    expect(m.efecto("boton")).toBe(true);
    expect(f.tocadas).toEqual([{ duration: 1 }]);
  });
});
