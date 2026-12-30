import { describe, expect, it } from "vitest";
import { avanzar as avanzarCultivo, crearMezcla } from "../../src/game/cultivo-hidroponico";
import { coloniaInicial, leer, serializar } from "../../src/game/guardado-colonia";
import { aguaVitalL, avanzarCasa, avanzarVital, cambiarFiltroAire, crearVital, encenderReactor, type Vital } from "../../src/game/soporte-vital";

/** 4,5 kg de oxígeno por día y CO₂ de sobra, en una casa sin gente. */
const unDia = () => avanzarVital(crearVital({ personas: 0, reactorEncendido: true }), 24, 1e6, 4500 / 24);

describe("soporte vital: el reactor Sabatier", () => {
  it("con 4,5 kg de oxígeno salen unos 2,5 kg de agua y se usan unos 3,1 kg de CO₂: se acaba antes el hidrógeno", () => {
    const r = unDia();
    expect(r.oxigenoG).toBeCloseTo(4500, 0);
    expect(r.estado.aguaReactorL).toBeCloseTo(2.53, 1);
    expect(r.estado.co2ReactorG / 1000).toBeCloseTo(3.09, 1);
    expect(r.estado.co2ReactorG).toBeLessThan(r.co2RemovidoG);
  });

  it("la masa que entra es la que sale", () => {
    const v = unDia().estado;
    const entra = v.co2ReactorG + v.h2ReactorG, sale = v.metanoG + v.aguaReactorL * 1000;
    expect(Math.abs(entra - sale) / entra).toBeLessThan(0.001);
  });

  it("sin CO₂ o sin oxígeno nuevo no sale agua", () => {
    expect(avanzarVital(crearVital({ reactorEncendido: true }), 24, 0).estado.aguaReactorL).toBe(0);
    expect(avanzarVital(crearVital({ reactorEncendido: true, generadorEncendido: false }), 24, 1e6).estado.aguaReactorL).toBe(0);
  });

  it("90 días: se ve cuánta agua se ahorra, y apagado los números no cambian", { timeout: 60_000 }, () => {
    const noventa = (inicial: Vital) => {
      let vital = inicial, cultivo = crearMezcla(undefined, 0.5);
      for (let d = 0; d < 90; d++) {
        const r = avanzarCasa(vital, cultivo, 24, avanzarCultivo);
        vital = d % 12 === 11 ? cambiarFiltroAire(r.vital) : r.vital; cultivo = r.cultivo;
      }
      return vital;
    };
    const sin = noventa(crearVital()), con = noventa(encenderReactor(crearVital(), true));
    expect(sin.aguaReactorL).toBe(0);
    expect(con.aguaReactorL).toBeGreaterThan(50);
    // El agua recuperada se queda en el circuito: la que se cuenta perdida no cambia.
    expect(aguaVitalL(con)).toBeCloseTo(aguaVitalL(sin), 3);
    expect(con.limpiaL + con.sinProcesarL + con.usadaL).toBeGreaterThan(sin.limpiaL + sin.sinProcesarL + sin.usadaL + 50);
  });

  it("el guardado recuerda el reactor", () => {
    const c = { ...coloniaInicial(), soporteVital: { reactorEncendido: true, aguaReactorL: 12.5 } };
    expect(leer(serializar(c)).soporteVital).toEqual(c.soporteVital);
  });
});
