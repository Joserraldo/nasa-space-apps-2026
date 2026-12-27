import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { ARCHIVOS_CASA, corteDelAire, CORTE_AFUERA_HZ, crearSonidoCasa, MUESTRAS_CASA, SUCESOS_CASA_CON_SONIDO, volumenDelAire, type SucesoCasa } from "../../src/audio/casa";
import { ARCHIVOS_INVERNADERO, CAUDAL_NORMAL_L_MIN, crearSonidoInvernadero, MUESTRAS_INVERNADERO, mezclaDeInvernadero, type VistaSonora } from "../../src/audio/invernadero";

/** Los avisos que da la casa (`SucesoCasa` de src/scenes/jezero/casa.ts). */
const AVISOS_CASA: SucesoCasa[] = ["abreAire", "cierraAire", "cruje", "sopla", "tendida", "llena", "gira", "vacia", "puerta", "entra"];

import { muestrasFalsas } from "./muestras-falsas";

describe("sonido de la casa que se infla", () => {
  it("cubre los 10 avisos de la casa, ni uno más ni uno menos", () => {
    expect([...SUCESOS_CASA_CON_SONIDO].sort()).toEqual([...AVISOS_CASA].sort());
  });

  it("todas las grabaciones existen en public/audio", () => {
    for (const ruta of [...ARCHIVOS_CASA, ...ARCHIVOS_INVERNADERO]) expect(existsSync(`public/audio/${ruta}`), ruta).toBe(true);
    expect(ARCHIVOS_CASA).toEqual(Object.values(MUESTRAS_CASA));
    expect(ARCHIVOS_INVERNADERO).toEqual(Object.values(MUESTRAS_INVERNADERO));
  });

  for (const aviso of AVISOS_CASA.filter((a) => a !== "abreAire" && a !== "cierraAire")) {
    it(`«${aviso}» suena con su grabación y no pasa de un volumen razonable`, () => {
      const f = muestrasFalsas();
      crearSonidoCasa(f.m).ocurre(aviso);
      expect(f.sonadas).toHaveLength(1);
      expect(f.sonadas[0]!.archivo).toBe(MUESTRAS_CASA[aviso as keyof typeof MUESTRAS_CASA]);
      expect(f.sonadas[0]!.volumen).toBeGreaterThan(0.1);
      expect(f.sonadas[0]!.volumen).toBeLessThanOrEqual(0.8);
    });
  }

  it("lo que suena afuera pierde los agudos; lo de adentro de la cápsula, no", () => {
    const f = muestrasFalsas();
    const s = crearSonidoCasa(f.m);
    for (const a of ["cruje", "sopla", "tendida", "llena"] as const) s.ocurre(a);
    for (const a of ["gira", "vacia", "puerta", "entra"] as const) s.ocurre(a);
    expect(f.sonadas.slice(0, 4).every((x) => x.corteHz === CORTE_AFUERA_HZ)).toBe(true);
    expect(f.sonadas.slice(4).every((x) => x.corteHz === undefined)).toBe(true);
  });

  it("el aire entra mientras la válvula está abierta, y se calma y se hace más grave a medida que se llena", () => {
    const f = muestrasFalsas();
    const s = crearSonidoCasa(f.m);
    s.ocurre("abreAire");
    expect(f.lazos).toHaveLength(1);
    s.actualizar(0); s.actualizar(1);
    const l = f.lazos[0]!;
    expect(l.ajustes.at(-1)!.volumen).toBeLessThan(l.ajustes[0]!.volumen);
    expect(l.ajustes.at(-1)!.corteHz!).toBeLessThan(l.ajustes[0]!.corteHz!);
    expect(volumenDelAire(1)).toBeLessThan(volumenDelAire(0));
    expect(corteDelAire(1)).toBeLessThan(corteDelAire(0));
    s.ocurre("cierraAire");
    expect(l.parado).toBe(true);
  });

  it("dos «abreAire» seguidos no apilan dos soplidos, y cerrar sin abrir no rompe nada", () => {
    const f = muestrasFalsas();
    const s = crearSonidoCasa(f.m);
    s.ocurre("cierraAire"); s.ocurre("abreAire"); s.ocurre("abreAire");
    expect(f.lazos).toHaveLength(1);
  });

  it("el mismo aviso no suena siempre idéntico", () => {
    const f = muestrasFalsas();
    const s = crearSonidoCasa(f.m);
    for (let i = 0; i < 4; i++) s.ocurre("cruje");
    expect(new Set(f.sonadas.map((x) => x.ritmo)).size).toBeGreaterThanOrEqual(3);
  });

  it("después de parar, nada más suena; sin grabaciones cargadas no suena nada y no se rompe", () => {
    const f = muestrasFalsas();
    const s = crearSonidoCasa(f.m);
    s.ocurre("abreAire"); s.parar(); s.ocurre("llena"); s.ocurre("abreAire");
    expect(f.sonadas).toEqual([]);
    expect(f.lazos).toHaveLength(1);
    expect(f.lazos[0]!.parado).toBe(true);
    const g = muestrasFalsas(false);
    const t = crearSonidoCasa(g.m);
    expect(() => { t.ocurre("cruje"); t.ocurre("abreAire"); t.actualizar(0.5); t.ocurre("cierraAire"); }).not.toThrow();
    expect(g.sonadas).toHaveLength(0);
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

  it("con filtro limpio la bomba zumba parejo; con filtro tapado suena distinto y más fuerte", () => {
    const limpia = mezclaDeInvernadero(vista(["normal", "normal", "normal"]));
    const tapada = mezclaDeInvernadero(vista(["normal", "forzada", "normal"]));
    expect(limpia.bomba.forzada).toBe(0);
    expect(tapada.bomba.forzada).toBeCloseTo(1 / 3, 9);
    expect(mezclaDeInvernadero(vista(["forzada", "forzada", "forzada"])).bomba.forzada).toBe(1);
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

describe("sonido del invernadero: lo que suena", () => {
  it("con filtro limpio suena la bomba normal; con filtros tapados, la forzada, y se mezclan según cuántos", () => {
    const f = muestrasFalsas();
    const s = crearSonidoInvernadero(f.m);
    s.actualizar(vista(["normal", "normal", "normal"]));
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.bomba)!).toBeGreaterThan(0);
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.bombaTapada)).toBe(0);
    s.actualizar(vista(["normal", "forzada", "normal"]));
    const normal = f.ultimoVolumen(MUESTRAS_INVERNADERO.bomba)!, tapada = f.ultimoVolumen(MUESTRAS_INVERNADERO.bombaTapada)!;
    expect(normal).toBeGreaterThan(0);
    expect(tapada).toBeGreaterThan(0);
    s.actualizar(vista(["forzada", "forzada", "forzada"]));
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.bomba)).toBe(0);
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.bombaTapada)!).toBeGreaterThan(tapada);
  });

  it("el agua y el ventilador siguen caudal y viento, y todo se apaga al parar", () => {
    const f = muestrasFalsas();
    const s = crearSonidoInvernadero(f.m);
    s.actualizar(vista(["normal", "normal", "normal"], { vientoMs: 0 }));
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.ventilador)).toBe(0);
    s.actualizar(vista(["normal", "normal", "normal"], { vientoMs: 1.5 }));
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.ventilador)!).toBeGreaterThan(0);
    expect(f.ultimoVolumen(MUESTRAS_INVERNADERO.agua)!).toBeGreaterThan(0);
    s.parar();
    expect(f.lazos.length).toBe(4);
    for (const l of f.lazos) expect(l.parado).toBe(true);
  });

  it("las gotas usan la grabación, caen según el ritmo y no suenan sin humedad", () => {
    const f = muestrasFalsas();
    const s = crearSonidoInvernadero(f.m);
    s.actualizar(vista(["normal"], { humedad: 85 })); s.avanzar(1);
    expect(f.sonadas.length).toBeGreaterThanOrEqual(1);
    expect(f.sonadas.length).toBeLessThanOrEqual(6);
    expect(f.sonadas.every((x) => x.archivo === MUESTRAS_INVERNADERO.gota)).toBe(true);
    const antes = f.sonadas.length;
    s.avanzar(0.001);
    expect(f.sonadas.length - antes).toBeLessThanOrEqual(1);
    const hasta = f.sonadas.length;
    s.actualizar(vista(["normal"], { humedad: 20 })); s.avanzar(5);
    expect(f.sonadas).toHaveLength(hasta);
    const n = f.sonadas.length;
    s.parar(); s.actualizar(vista(["normal"], { humedad: 85 })); s.avanzar(5);
    expect(f.sonadas).toHaveLength(n);
  });

  it("si las grabaciones llegan tarde, los lazos arrancan cuando ya están y antes no suena nada", () => {
    const f = muestrasFalsas(false);
    const s = crearSonidoInvernadero(f.m);
    s.actualizar(vista(["normal"], { humedad: 85 })); s.avanzar(1);
    expect(f.lazos).toHaveLength(0);
    expect(f.sonadas).toHaveLength(0);
    f.estado.cargadas = true;
    s.actualizar(vista(["normal"]));
    expect(f.lazos).toHaveLength(4);
  });
});
