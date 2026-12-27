import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import type { Muestras } from "../../src/audio/muestras";
import { corteDelAire, crearSonidoCasa, MUESTRAS_CASA, SUCESOS_CASA_CON_SONIDO, volumenDelAire, type SucesoCasa } from "../../src/audio/casa";
import { CAUDAL_NORMAL_L_MIN, crearSonidoInvernadero, MUESTRAS_INVERNADERO, mezclaDeInvernadero, type VistaSonora } from "../../src/audio/invernadero";

/** Los avisos que da la casa (`SucesoCasa` de src/scenes/jezero/casa.ts). */
const AVISOS_CASA: SucesoCasa[] = ["abreAire", "cierraAire", "cruje", "sopla", "tendida", "llena", "gira", "vacia", "puerta", "entra"];

/** Un AudioContext falso que anota los volúmenes, los tonos y los objetivos de cada parámetro. */
function contextoFalso() {
  const e = { picos: [] as number[], tonos: [] as number[], objetivos: [] as { tipo: string; valor: number }[], fuentes: [] as { loop: boolean; arrancada: boolean; parada: boolean }[], osciladores: 0, arrancados: 0 };
  const parametro = (tipo: string, v = 0) => ({
    value: v,
    setValueAtTime(x: number) { if (tipo === "tono") e.tonos.push(x); },
    linearRampToValueAtTime(x: number) { if (tipo === "gain") e.picos.push(x); },
    exponentialRampToValueAtTime() {},
    setTargetAtTime(x: number) { e.objetivos.push({ tipo, valor: x }); },
  });
  const nodo = (extra: object = {}) => ({ connect() {}, type: "", start() { e.arrancados++; }, stop() {}, ...extra });
  const ctx = {
    currentTime: 0, sampleRate: 8000,
    createGain: () => nodo({ gain: parametro("gain", 1) }),
    createOscillator: () => { e.osciladores++; return nodo({ frequency: parametro("tono", 440) }); },
    createBiquadFilter: () => nodo({ frequency: parametro("corte", 1000), Q: { value: 1 } }),
    createBufferSource: () => { const f = { loop: false, arrancada: false, parada: false, buffer: null as unknown, connect() {}, start() { f.arrancada = true; e.arrancados++; }, stop() { f.parada = true; } }; e.fuentes.push(f); return f; },
    createBuffer: (_: number, largo: number) => ({ getChannelData: () => new Float32Array(largo) }),
  };
  return { ctx: ctx as unknown as AudioContext, e };
}
const ultimo = (e: ReturnType<typeof contextoFalso>["e"], tipo: string) => e.objetivos.filter((o) => o.tipo === tipo).at(-1)!.valor;

describe("sonido de la casa que se infla", () => {
  it("cubre los 10 avisos de la casa, ni uno más ni uno menos", () => {
    expect([...SUCESOS_CASA_CON_SONIDO].sort()).toEqual([...AVISOS_CASA].sort());
  });

  for (const aviso of AVISOS_CASA.filter((a) => a !== "abreAire" && a !== "cierraAire")) {
    it(`«${aviso}» programa un sonido y no pasa de un volumen razonable`, () => {
      const { ctx, e } = contextoFalso();
      crearSonidoCasa(ctx, {} as AudioNode).ocurre(aviso);
      expect(e.picos.length).toBeGreaterThan(0);
      expect(Math.max(...e.picos)).toBeGreaterThan(0.04);
      expect(Math.max(...e.picos)).toBeLessThanOrEqual(0.35);
    });
  }

  it("el aire entra mientras la válvula está abierta, y se calma y se hace más grave a medida que se llena", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoCasa(ctx, {} as AudioNode);
    s.ocurre("abreAire");
    expect(e.fuentes).toHaveLength(1);
    expect(e.fuentes[0]!.loop).toBe(true);
    s.actualizar(0); const vacio = ultimo(e, "gain"), agudoVacio = ultimo(e, "corte");
    s.actualizar(1); const lleno = ultimo(e, "gain"), agudoLleno = ultimo(e, "corte");
    expect(lleno).toBeLessThan(vacio);
    expect(agudoLleno).toBeLessThan(agudoVacio);
    expect(volumenDelAire(1)).toBeLessThan(volumenDelAire(0));
    expect(corteDelAire(1)).toBeLessThan(corteDelAire(0));
    s.ocurre("cierraAire");
    expect(e.fuentes[0]!.parada).toBe(true);
  });

  it("dos «abreAire» seguidos no apilan dos soplidos, y cerrar sin abrir no rompe nada", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoCasa(ctx, {} as AudioNode);
    s.ocurre("cierraAire"); s.ocurre("abreAire"); s.ocurre("abreAire");
    expect(e.fuentes).toHaveLength(1);
  });

  it("el crujido de la tela no suena siempre igual", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoCasa(ctx, {} as AudioNode);
    for (let i = 0; i < 4; i++) s.ocurre("cruje");
    expect(new Set(e.tonos).size).toBeGreaterThanOrEqual(4);
  });

  it("después de parar, nada más suena", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoCasa(ctx, {} as AudioNode);
    s.parar(); s.ocurre("llena"); s.ocurre("abreAire");
    expect(e.picos).toEqual([]);
    expect(e.fuentes).toHaveLength(0);
  });
});

/** Un invernadero de 3 estantes con la bomba y el filtro como se pida. */
const vista = (bombas: ("parada" | "normal" | "forzada")[], extra: Partial<VistaSonora["sala"]> = {}): VistaSonora => ({
  estantes: bombas.map((b) => ({ bomba: b, caudalCanalLMin: b === "parada" ? 0 : b === "normal" ? CAUDAL_NORMAL_L_MIN : 0.01 })),
  sala: { vientoMs: 0.8, humedad: 60, ...extra },
});

describe("sonido del invernadero: la mezcla", () => {
  it("con las bombas paradas no hay bomba ni agua", () => {
    const m = mezclaDeInvernadero(vista(["parada", "parada", "parada"]));
    expect(m.bomba.volumen).toBe(0);
    expect(m.agua.volumen).toBe(0);
  });

  it("con filtro limpio la bomba zumba parejo; con filtro tapado suena distinto: más aguda y áspera", () => {
    const limpia = mezclaDeInvernadero(vista(["normal", "normal", "normal"]));
    const tapada = mezclaDeInvernadero(vista(["normal", "forzada", "normal"]));
    expect(limpia.bomba.aspereza).toBe(0);
    expect(tapada.bomba.aspereza).toBeGreaterThan(0);
    expect(tapada.bomba.hz).toBeGreaterThan(limpia.bomba.hz);
    expect(tapada.bomba.volumen).toBeGreaterThan(limpia.bomba.volumen);
  });

  it("y con el filtro tapado el agua corre más flojita, porque llega menos", () => {
    const limpia = mezclaDeInvernadero(vista(["normal", "normal", "normal"]));
    const tapada = mezclaDeInvernadero(vista(["normal", "forzada", "forzada"]));
    expect(tapada.agua.volumen).toBeLessThan(limpia.agua.volumen);
    expect(tapada.agua.corteHz).toBeLessThan(limpia.agua.corteHz);
  });

  it("el agua suena más cuanto más caudal hay", () => {
    const uno = mezclaDeInvernadero(vista(["normal", "parada", "parada"])).agua.volumen;
    const dos = mezclaDeInvernadero(vista(["normal", "normal", "parada"])).agua.volumen;
    const tres = mezclaDeInvernadero(vista(["normal", "normal", "normal"])).agua.volumen;
    expect(dos).toBeGreaterThan(uno);
    expect(tres).toBeGreaterThan(dos);
  });

  it("el ventilador suena con el viento: de nada a 1,5 m/s, y más agudo al subir", () => {
    const calmo = mezclaDeInvernadero(vista(["normal"], { vientoMs: 0 })).ventilador;
    const medio = mezclaDeInvernadero(vista(["normal"], { vientoMs: 0.8 })).ventilador;
    const fuerte = mezclaDeInvernadero(vista(["normal"], { vientoMs: 1.5 })).ventilador;
    expect(calmo.volumen).toBe(0);
    expect(medio.volumen).toBeGreaterThan(0);
    expect(fuerte.volumen).toBeGreaterThan(medio.volumen);
    expect(fuerte.corteHz).toBeGreaterThan(medio.corteHz);
    expect(mezclaDeInvernadero(vista(["normal"], { vientoMs: 9 })).ventilador.volumen).toBeCloseTo(fuerte.volumen, 9);
  });

  it("el serpentín gotea más con el aire húmedo y nada si está seco", () => {
    const seco = mezclaDeInvernadero(vista(["normal"], { humedad: 30 })).goteoPorSegundo;
    const medio = mezclaDeInvernadero(vista(["normal"], { humedad: 65 })).goteoPorSegundo;
    const mojado = mezclaDeInvernadero(vista(["normal"], { humedad: 85 })).goteoPorSegundo;
    expect(seco).toBe(0);
    expect(mojado).toBeGreaterThan(medio);
  });
});

describe("sonido del invernadero: lo que programa", () => {
  it("arranca todo en lazo y sigue la vista: bomba tapada sube el tono del motor", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode);
    expect(e.fuentes.every((f) => f.loop && f.arrancada)).toBe(true);
    s.actualizar(vista(["normal", "normal", "normal"]));
    const hzLimpia = ultimo(e, "tono");
    s.actualizar(vista(["forzada", "forzada", "forzada"]));
    expect(ultimo(e, "tono")).toBeGreaterThan(hzLimpia);
  });

  it("las gotas caen según el ritmo y avanzar con poco tiempo no las apila", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode);
    s.actualizar(vista(["normal"], { humedad: 85 }));
    const antes = e.osciladores;
    s.avanzar(1);
    const caidas = e.osciladores - antes;
    expect(caidas).toBeGreaterThanOrEqual(1);
    expect(caidas).toBeLessThanOrEqual(6);
    const despues = e.osciladores;
    s.avanzar(0.001);
    expect(e.osciladores - despues).toBeLessThanOrEqual(1);
  });

  it("sin humedad no hay gotas, y después de parar nada más suena", () => {
    const { ctx, e } = contextoFalso();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode);
    s.actualizar(vista(["normal"], { humedad: 20 }));
    const antes = e.osciladores; s.avanzar(5);
    expect(e.osciladores).toBe(antes);
    s.actualizar(vista(["normal"], { humedad: 85 })); s.parar();
    const tras = e.osciladores; s.avanzar(5);
    expect(e.osciladores).toBe(tras);
  });
});

describe("casa e invernadero: con grabaciones de ElevenLabs", () => {
  const muestrasFalsas = (listas = true) => {
    const sonadas: { archivo: string; volumen: number; corteHz?: number }[] = [];
    const lazos: Record<string, { ajustes: { v: number; c?: number }[]; parado: boolean }> = {};
    const m: Muestras = {
      lista: () => listas,
      una: (archivo, o) => { if (!listas) return false; sonadas.push({ archivo, ...o }); return true; },
      lazo: (archivo) => { if (!listas) return null; const l = lazos[archivo] ??= { ajustes: [], parado: false }; return { ajustar: (v, c) => { l.ajustes.push({ v, c }); }, parar: () => { l.parado = true; } }; },
    };
    return { m, sonadas, lazos };
  };

  it("los archivos de las grabaciones existen en public/audio", () => {
    for (const ruta of [...Object.values(MUESTRAS_CASA), ...Object.values(MUESTRAS_INVERNADERO)]) expect(existsSync(`public/audio/${ruta}`), ruta).toBe(true);
  });

  it("casa: el aire entra con la grabación en lazo, se calma al llenarse y se corta con «cierraAire»", () => {
    const { ctx } = contextoFalso(); const f = muestrasFalsas();
    const s = crearSonidoCasa(ctx, {} as AudioNode, f.m);
    s.ocurre("abreAire");
    s.actualizar(0); s.actualizar(1);
    const l = f.lazos[MUESTRAS_CASA.aire]!;
    expect(l.ajustes.at(-1)!.v).toBeLessThan(l.ajustes[0]!.v);
    expect(l.ajustes.at(-1)!.c!).toBeLessThan(l.ajustes[0]!.c!);
    s.ocurre("cierraAire");
    expect(l.parado).toBe(true);
  });

  it("casa: el crujido y el «llena» suenan con la grabación, sin agudos de más", () => {
    const { ctx } = contextoFalso(); const f = muestrasFalsas();
    const s = crearSonidoCasa(ctx, {} as AudioNode, f.m);
    s.ocurre("cruje"); s.ocurre("llena");
    expect(f.sonadas.map((x) => x.archivo)).toEqual([MUESTRAS_CASA.cruje, MUESTRAS_CASA.llena]);
    expect(f.sonadas.every((x) => x.corteHz! <= 3200)).toBe(true);
  });

  it("casa: sin grabaciones cargadas suenan las recetas por código", () => {
    const { ctx, e } = contextoFalso(); const f = muestrasFalsas(false);
    const s = crearSonidoCasa(ctx, {} as AudioNode, f.m);
    s.ocurre("cruje"); s.ocurre("abreAire");
    expect(f.sonadas).toHaveLength(0);
    expect(e.picos.length).toBeGreaterThan(0);
    expect(e.fuentes.filter((x) => x.loop)).toHaveLength(1);
  });

  it("invernadero: con filtro limpio suena la bomba normal; con filtros tapados, la forzada", () => {
    const { ctx } = contextoFalso(); const f = muestrasFalsas();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode, f.m);
    s.actualizar(vista(["normal", "normal", "normal"]));
    const normal = f.lazos[MUESTRAS_INVERNADERO.bomba]!, tapada = f.lazos[MUESTRAS_INVERNADERO.bombaTapada]!;
    expect(normal.ajustes.at(-1)!.v).toBeGreaterThan(0);
    expect(tapada.ajustes.at(-1)!.v).toBe(0);
    s.actualizar(vista(["forzada", "forzada", "forzada"]));
    expect(tapada.ajustes.at(-1)!.v).toBeGreaterThan(0);
    expect(normal.ajustes.at(-1)!.v).toBe(0);
  });

  it("invernadero: el agua y el ventilador siguen caudal y viento, y todo se apaga al parar", () => {
    const { ctx } = contextoFalso(); const f = muestrasFalsas();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode, f.m);
    s.actualizar(vista(["normal", "normal", "normal"], { vientoMs: 0 }));
    s.actualizar(vista(["normal", "normal", "normal"], { vientoMs: 1.5 }));
    const aire = f.lazos[MUESTRAS_INVERNADERO.ventilador]!.ajustes;
    expect(aire[0]!.v).toBe(0);
    expect(aire.at(-1)!.v).toBeGreaterThan(0);
    expect(f.lazos[MUESTRAS_INVERNADERO.agua]!.ajustes.at(-1)!.v).toBeGreaterThan(0);
    s.parar();
    for (const l of Object.values(f.lazos)) expect(l.parado).toBe(true);
  });

  it("invernadero: las gotas usan la grabación y no suenan sin humedad", () => {
    const { ctx } = contextoFalso(); const f = muestrasFalsas();
    const s = crearSonidoInvernadero(ctx, {} as AudioNode, f.m);
    s.actualizar(vista(["normal"], { humedad: 85 })); s.avanzar(1);
    expect(f.sonadas.length).toBeGreaterThanOrEqual(1);
    expect(f.sonadas.every((x) => x.archivo === MUESTRAS_INVERNADERO.gota)).toBe(true);
    const antes = f.sonadas.length;
    s.actualizar(vista(["normal"], { humedad: 20 })); s.avanzar(5);
    expect(f.sonadas).toHaveLength(antes);
  });

  it("invernadero: sin grabaciones sigue sonando todo por código", () => {
    const { ctx, e } = contextoFalso(); const f = muestrasFalsas(false);
    const s = crearSonidoInvernadero(ctx, {} as AudioNode, f.m);
    s.actualizar(vista(["forzada"], { humedad: 85 }));
    const antes = e.osciladores;
    s.avanzar(1);
    expect(e.osciladores).toBeGreaterThan(antes);
    expect(e.objetivos.filter((o) => o.tipo === "tono").length).toBeGreaterThan(0);
  });
});
