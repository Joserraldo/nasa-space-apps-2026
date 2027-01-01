import { describe, expect, it } from "vitest";
import { climaEn } from "../../src/game/clima";
import { avanzarDia, crearColonia, type Colonia, type Suceso } from "../../src/game/dia-colonia";
import { barrerPanel } from "../../src/game/energia-solar";
import { cambiarBolsa, cambiarFiltroAire } from "../../src/game/soporte-vital";

/** Con esta semilla hay una tormenta regional dentro de los primeros 90 días. */
const SEMILLA = "c";
interface Cuidado { barre?: boolean; filtro?: boolean; bolsa?: boolean }

function noventa(cuidado: Cuidado) {
  let c: Colonia = crearColonia(SEMILLA);
  const sucesos: Suceso[] = [];
  let minBateriaWh = Infinity, minAguaL = Infinity, maxPpm = 0, maxTau = 0;
  for (let d = 1; d <= 90; d++) {
    const r = avanzarDia(c, 24);
    c = r.colonia; sucesos.push(...r.sucesos);
    minBateriaWh = Math.min(minBateriaWh, c.energia.bateria.cargaWh); minAguaL = Math.min(minAguaL, c.vital.limpiaL);
    maxPpm = Math.max(maxPpm, c.cultivo.sala.co2ppm); maxTau = Math.max(maxTau, climaEn(SEMILLA, d, 12).tau);
    if (cuidado.barre) for (let i = 0; i < c.energia.paneles.length; i++) c = { ...c, energia: barrerPanel(c.energia, i, 1) };
    if (cuidado.filtro && d % 12 === 0) c = { ...c, vital: cambiarFiltroAire(c.vital) };
    if (cuidado.bolsa && c.vital.bolsaSalmuera > 0.7) c = { ...c, vital: cambiarBolsa(c.vital) };
  }
  return { c, sucesos, minBateriaWh, minAguaL, maxPpm, maxTau, tipos: new Set(sucesos.map((s) => s.tipo)) };
}

describe("un día en la colonia", { timeout: 240_000 }, () => {
  const todo = { barre: true, filtro: true, bolsa: true };
  const cuidada = noventa(todo);

  it("cuidando todo, 90 días con tormenta terminan sin nada vacío", () => {
    expect(cuidada.maxTau).toBeGreaterThan(2);
    expect(cuidada.tipos.has("tormenta-se-acerca")).toBe(true);
    expect(cuidada.tipos.has("tormenta-termina")).toBe(true);
    expect(cuidada.minBateriaWh).toBeGreaterThan(0);
    expect(cuidada.minAguaL).toBeGreaterThan(300);
    expect(cuidada.maxPpm).toBeLessThan(5000);
  });

  it("sin cambiar el filtro se nota en el aire", () => {
    const r = noventa({ ...todo, filtro: false });
    expect(r.tipos.has("filtro-gastado")).toBe(true);
    expect(r.tipos.has("aire-cargado")).toBe(true);
  });

  it("sin barrer, los paneles se ensucian y la batería llega más abajo", () => {
    const r = noventa({ ...todo, barre: false });
    expect(r.tipos.has("paneles-con-polvo")).toBe(true);
    expect(r.minBateriaWh).toBeLessThan(cuidada.minBateriaWh);
  });

  it("la bolsa se llena muy despacio; cuando pasa del 80 % avisa", () => {
    const c = crearColonia(SEMILLA);
    c.vital.bolsaSalmuera = 0.799;
    expect(avanzarDia(c, 48).sucesos.map((s) => s.tipo)).toContain("bolsa-llena");
  });

  it("24 horas de una vez dan lo mismo que de a una, y no toca lo que recibe", () => {
    const inicial = crearColonia(SEMILLA), copia = structuredClone(inicial);
    let deAUna = inicial;
    for (let h = 0; h < 24; h++) deAUna = avanzarDia(deAUna, 1).colonia;
    expect(avanzarDia(inicial, 24).colonia).toEqual(deAUna);
    expect(inicial).toEqual(copia);
  });
});
