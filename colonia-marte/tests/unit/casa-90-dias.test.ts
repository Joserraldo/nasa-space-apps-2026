import { describe, expect, it } from "vitest";
import { avanzar as avanzarCultivo, crearMezcla } from "../../src/game/cultivo-hidroponico";
import { avanzarEnergia, barrerPanel, crearEnergia, crearPanel, ponerPolvoEnAire, potenciaTotalW, TAU } from "../../src/game/energia-solar";
import { avanzarCasa, cambiarFiltroAire, crearVital, ponerPotencia } from "../../src/game/soporte-vital";

/** Otros equipos de la casa que no son el soporte vital (luces, pantallas, radio), W [S]. */
const OTROS_W = 500;

interface Cuidado {
  /** Paneles de 30 m² (el tamaño de diseño de `energia-solar`). */
  paneles: number;
  /** Polvo en el aire cada día (tau). */
  tau?: (dia: number) => number;
  /** Barrer los paneles al mediodía de cada día. */
  barre?: boolean;
  /** Cada cuántos días se cambia el filtro de aire (0 = nunca). */
  filtroCadaDias?: number;
}

/** 90 días de casa entera, hora por hora: el cultivo, el soporte vital y los paneles con su batería, juntos. */
function casa90(c: Cuidado) {
  let vital = crearVital(), cultivo = crearMezcla(undefined, 0.5);
  let energia = crearEnergia({ horaDelDia: 0, paneles: Array.from({ length: c.paneles }, () => crearPanel()) });
  let faltoWh = 0, maxPpm = 0, minBateriaWh = Infinity, horasSinLuz = 0, consumoWh = 0;
  for (let h = 0; h < 90 * 24; h++) {
    const dia = Math.floor(h / 24);
    energia = ponerPolvoEnAire(energia, c.tau?.(dia) ?? TAU.claro);
    if (c.barre && h % 24 === 12) for (let i = 0; i < energia.paneles.length; i++) energia = barrerPanel(energia, i, 1);
    if ((c.filtroCadaDias ?? 0) > 0 && h % (c.filtroCadaDias! * 24) === (c.filtroCadaDias! - 1) * 24) vital = cambiarFiltroAire(vital);
    // El soporte vital rinde a pleno mientras la batería tiene carga; sin ella, solo con lo que dan los paneles ahora.
    vital = ponerPotencia(vital, energia.bateria.cargaWh > 1000 ? 1e6 : potenciaTotalW(energia));
    const hora = avanzarCasa(vital, cultivo, 1, avanzarCultivo);
    vital = hora.vital; cultivo = hora.cultivo; consumoWh += hora.consumoWh;
    const cuenta = avanzarEnergia(energia, 1, hora.consumoWh + OTROS_W);
    energia = cuenta.estado; faltoWh += cuenta.faltoWh;
    if (cuenta.faltoWh > 1) horasSinLuz++;
    maxPpm = Math.max(maxPpm, cultivo.sala.co2ppm); minBateriaWh = Math.min(minBateriaWh, energia.bateria.cargaWh);
  }
  return { aguaL: vital.limpiaL, maxPpm, faltoWh, minBateriaWh, horasSinLuz, consumoDiaKWh: consumoWh / 90 / 1000 };
}

describe("la casa completa, 90 días: cultivo, soporte vital y energía solar juntos", { timeout: 120_000 }, () => {
  const cuidada = casa90({ paneles: 4, barre: true, filtroCadaDias: 12 });

  it("cuidando todo no se vacía nada: hay agua, el aire es sano y nunca falta electricidad", () => {
    expect(cuidada.aguaL).toBeGreaterThan(300);
    expect(cuidada.maxPpm).toBeLessThan(5000);
    expect(cuidada.faltoWh).toBe(0);
    expect(cuidada.horasSinLuz).toBe(0);
    expect(cuidada.minBateriaWh).toBeGreaterThan(0);
  });

  it("la casa gasta unos 50 kWh por día y eso decide cuántos paneles hacen falta (hacen falta 4 de 30 m²)", () => {
    expect(cuidada.consumoDiaKWh).toBeGreaterThan(40);
    expect(cuidada.consumoDiaKWh).toBeLessThan(65);
    const tres = casa90({ paneles: 3, barre: true, filtroCadaDias: 12 });
    expect(tres.horasSinLuz).toBeGreaterThan(0);
    expect(tres.faltoWh).toBeGreaterThan(0);
  });

  it("con pocos paneles la falta de electricidad se nota en el aire: sube el CO₂", () => {
    const dos = casa90({ paneles: 2, barre: true, filtroCadaDias: 12 });
    expect(dos.maxPpm).toBeGreaterThan(cuidada.maxPpm * 2);
    expect(dos.minBateriaWh).toBe(0);
  });

  it("una tormenta de polvo de 10 días vacía la batería y el aire lo paga", () => {
    const tormenta = casa90({ paneles: 4, barre: true, filtroCadaDias: 12, tau: (d) => (d >= 30 && d < 40 ? TAU.tormenta : TAU.claro) });
    expect(tormenta.minBateriaWh).toBe(0);
    expect(tormenta.horasSinLuz).toBeGreaterThan(24);
    expect(tormenta.maxPpm).toBeGreaterThan(5000);
    expect(tormenta.maxPpm).toBeGreaterThan(cuidada.maxPpm * 5);
  });

  it("descuidar el filtro se nota en el aire aunque haya electricidad de sobra", () => {
    const sinFiltro = casa90({ paneles: 4, barre: true, filtroCadaDias: 0 });
    expect(sinFiltro.horasSinLuz).toBe(0);
    expect(sinFiltro.maxPpm).toBeGreaterThan(5000);
  });

  it("no barrer los paneles cuesta poco con aire claro (el polvo se junta lento), pero no ayuda", () => {
    const sucia = casa90({ paneles: 4, barre: false, filtroCadaDias: 12 });
    expect(sucia.minBateriaWh).toBeLessThanOrEqual(cuidada.minBateriaWh);
    expect(sucia.maxPpm).toBeLessThan(5000);
  });
});
