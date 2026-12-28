import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import {
  ARCHIVOS_ENTRADA, crearSonidoEntrada, MUESTRAS_ENTRADA, perfilDePresion, PISO_ESTRUCTURAL, PRESION_CASA_KPA, PRESION_MARTE_KPA,
  SUCESOS_CON_SONIDO, type SucesoEntrada,
} from "../../src/audio/entrada";
import { muestrasFalsas } from "./muestras-falsas";

/** Los avisos que da la escena de la entrada (SucesoEntrada de #497). */
const AVISOS: SucesoEntrada[] = ["silba", "calla", "iguala", "cede", "tope", "suelta", "traba", "abre", "cierra", "toma", "deja", "cepilla", "aspira", "quitaCasco", "poneCasco", "paso", "entra"];
const SIN_LAZO = AVISOS.filter((a) => a !== "silba" && a !== "calla");

const volumenDe = (suceso: SucesoEntrada, presion: number, cual?: "afuera" | "adentro") => {
  const f = muestrasFalsas();
  crearSonidoEntrada(f.m).ocurre(suceso, cual, presion);
  return f.sonadas[0]!.volumen;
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

  it("todas las grabaciones existen en public/audio y están en la lista que se carga", () => {
    for (const ruta of ARCHIVOS_ENTRADA) expect(existsSync(`public/audio/${ruta}`), ruta).toBe(true);
    for (const ruta of Object.values(MUESTRAS_ENTRADA).flat()) expect(ARCHIVOS_ENTRADA).toContain(ruta);
  });

  for (const aviso of SIN_LAZO) {
    it(`«${aviso}» suena con su grabación: en el vacío casi no se oye y con aire suena claro`, () => {
      const vacio = volumenDe(aviso, PRESION_MARTE_KPA, "afuera"), casa = volumenDe(aviso, PRESION_CASA_KPA, "afuera");
      expect(casa).toBeGreaterThan(0.05);
      expect(vacio).toBeLessThan(casa * 0.4);
      expect(volumenDe(aviso, 30, "afuera")).toBeGreaterThanOrEqual(vacio);
      expect(volumenDe(aviso, 30, "afuera")).toBeLessThanOrEqual(casa + 1e-9);
    });
  }

  it("lo que viaja por el aire (el suspiro de igualar) casi desaparece sin aire; el metal deja un resto", () => {
    expect(volumenDe("iguala", PRESION_MARTE_KPA)).toBeLessThan(volumenDe("iguala", PRESION_CASA_KPA) * 0.06);
    expect(volumenDe("cierra", PRESION_MARTE_KPA)).toBeGreaterThan(0);
    expect(volumenDe("cierra", PRESION_MARTE_KPA)).toBeLessThan(volumenDe("cierra", PRESION_CASA_KPA) * 0.2);
  });

  it("sin aire también se pierden los agudos", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("cierra", "afuera", PRESION_CASA_KPA);
    s.ocurre("cierra", "afuera", PRESION_MARTE_KPA);
    expect(f.sonadas[1]!.corteHz!).toBeLessThan(f.sonadas[0]!.corteHz! / 3);
  });

  it("la puerta de afuera suena más lenta y pesada que la de adentro", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("cierra", "afuera", PRESION_CASA_KPA);
    s.ocurre("cierra", "adentro", PRESION_CASA_KPA);
    expect(f.sonadas[0]!.ritmo!).toBeLessThan(f.sonadas[1]!.ritmo! * 0.95);
  });

  it("los pasos usan cuatro grabaciones del piso de metal y no suenan siempre igual", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    for (let i = 0; i < 4; i++) s.ocurre("paso", undefined, PRESION_CASA_KPA);
    expect(new Set(f.sonadas.map((x) => x.archivo)).size).toBe(4);
    expect(f.sonadas.every((x) => x.archivo.startsWith("efectos/pasos/metal-"))).toBe(true);
  });
});

describe("sonido de la entrada: el silbido de la válvula", () => {
  it("empieza con «silba», sigue la presión mientras suena y se apaga con «calla»", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("silba", undefined, PRESION_MARTE_KPA);
    expect(f.lazos).toHaveLength(1);
    const sinAire = f.lazos[0]!.volumen;
    s.actualizar(PRESION_CASA_KPA);
    expect(f.lazos[0]!.ajustes.at(-1)!.volumen).toBeGreaterThan(sinAire * 5);
    s.ocurre("calla");
    expect(f.lazos[0]!.parado).toBe(true);
    s.ocurre("silba", undefined, 30);
    expect(f.lazos).toHaveLength(2); // un silbido nuevo, no el viejo
  });

  it("dos «silba» seguidos no apilan dos silbidos", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("silba"); s.ocurre("silba");
    expect(f.lazos).toHaveLength(1);
  });

  it("al vaciar la esclusa el silbido se va apagando solo, porque ya no hay aire que lo lleve", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("silba", undefined, PRESION_CASA_KPA);
    const niveles: number[] = [];
    for (const p of [65, 40, 20, 8, 2, 0.65]) { s.actualizar(p); niveles.push(f.lazos[0]!.ajustes.at(-1)!.volumen); }
    for (let i = 1; i < niveles.length; i++) expect(niveles[i]!).toBeLessThan(niveles[i - 1]!);
    expect(niveles.at(-1)!).toBeLessThan(niveles[0]! * 0.15);
  });

  it("después de parar, nada más suena", () => {
    const f = muestrasFalsas();
    const s = crearSonidoEntrada(f.m);
    s.ocurre("silba");
    s.parar();
    expect(f.lazos[0]!.parado).toBe(true);
    s.ocurre("tope", "afuera", 65); s.ocurre("silba");
    expect(f.sonadas).toEqual([]);
    expect(f.lazos).toHaveLength(1);
  });

  it("si las grabaciones todavía no cargaron, no suena nada y no se rompe", () => {
    const f = muestrasFalsas(false);
    const s = crearSonidoEntrada(f.m);
    expect(() => { s.ocurre("cierra", "afuera", 65); s.ocurre("silba"); s.actualizar(30); s.ocurre("calla"); }).not.toThrow();
    expect(f.sonadas).toHaveLength(0);
  });
});
