import { describe, expect, it } from "vitest";
import { avanzar as avanzarCultivo, crearMezcla } from "../../src/game/cultivo-hidroponico";
import {
  AGUA_POR_O2, FILTRO_CO2_G, abrirLlave, aguaVitalL, avanzarCasa, avanzarVital, cambiarBolsa, cambiarFiltroAire, conectarTubos, crearVital,
  ponerPotencia, RECUPERA_CON_SALMUERA, RECUPERA_SIN_SALMUERA, vistaVital, type Vital,
} from "../../src/game/soporte-vital";

/** Mucha orina de una vez para medir cuánto agua se recupera. */
const conOrina = (litros: number, extra: Partial<Vital> = {}) =>
  crearVital({ personas: 0, orinaL: litros, limpiaL: 0, generadorEncendido: false, limpiezaEncendida: false, ...extra });
const recuperada = (v: Vital) => v.limpiaL;

describe("soporte vital: el agua", () => {
  it("sin el procesador de salmuera se recupera el 93,5 %; con él, el 98 %", () => {
    const sin = avanzarVital(conOrina(100, { salmueraEncendido: false }), 200).estado;
    expect(recuperada(sin) / 100).toBeCloseTo(RECUPERA_SIN_SALMUERA, 3);
    const con = avanzarVital(conOrina(100), 400).estado;
    expect(recuperada(con) / 100).toBeCloseTo(RECUPERA_CON_SALMUERA, 3);
    expect(con.solidosL).toBeCloseTo(2, 3);
  });

  it("el procesador de agua solo trabaja con los tubos conectados y la llave abierta", () => {
    const parado = (extra: Partial<Vital>) => avanzarVital(conOrina(20, extra), 20).estado;
    for (const extra of [{ tubosConectados: false }, { llaveAbierta: false }]) {
      const v = parado(extra);
      expect(v.limpiaL).toBe(0);
      expect(v.sinProcesarL).toBeGreaterThan(15);
      expect(vistaVital(v).tubosConAgua).toBe(false);
    }
    // Se conectan los tubos, se abre la llave y el agua que esperaba pasa al tanque limpio.
    let v = parado({ tubosConectados: false });
    v = abrirLlave(conectarTubos(v, true), true);
    v = avanzarVital(v, 20).estado;
    expect(v.sinProcesarL).toBeCloseTo(0, 6);
    expect(v.limpiaL).toBeGreaterThan(15);
    expect(vistaVital(v).tubosConAgua).toBe(true);
  });

  it("el agua no aparece ni desaparece: solo sale al aire por respirar o a la electrólisis, y se cuenta", () => {
    let v = crearVital();
    const inicial = aguaVitalL(v);
    for (const h of [1, 7, 0.4, 24, 48]) { v = avanzarVital(v, h).estado; expect(aguaVitalL(v)).toBeCloseTo(inicial, 6); }
    expect(v.alAireL).toBeGreaterThan(0);
    expect(v.electrolizadoL).toBeGreaterThan(0);
  });

  it("una casa con cinco personas no se queda sin agua en una semana si todo está conectado", () => {
    const v = avanzarVital(crearVital(), 7 * 24).estado;
    expect(v.limpiaL).toBeGreaterThan(500);
  });
});

describe("soporte vital: el aire", () => {
  it("el generador gasta 1,125 g de agua por cada gramo de oxígeno y se ven burbujas", () => {
    const base = crearVital({ personas: 0, limpiaL: 100, limpiezaEncendida: false });
    const r = avanzarVital(base, 10);
    expect(r.oxigenoG).toBeCloseTo(2500, 3);
    expect(base.limpiaL - r.estado.limpiaL).toBeCloseTo((r.oxigenoG * AGUA_POR_O2) / 1000, 6);
    expect(vistaVital(r.estado).burbujas).toBe(1);
    expect(vistaVital(avanzarVital({ ...base, generadorEncendido: false }, 1).estado).burbujas).toBe(0);
  });

  it("la limpieza saca CO₂, el filtro se satura y rinde cada vez menos hasta cambiarlo", () => {
    let v = crearVital({ personas: 0, generadorEncendido: false });
    const saca = (x: Vital) => avanzarVital(x, 1, 100000).co2RemovidoG;
    const nuevo = saca(v);
    for (let i = 0; i < 250; i++) v = avanzarVital(v, 1, 100000).estado;
    expect(v.filtroAire).toBeGreaterThan(0.8);
    expect(saca(v)).toBeLessThan(nuevo / 2);
    expect(saca(cambiarFiltroAire(v))).toBeCloseTo(nuevo, 6);
  });

  it("no saca más CO₂ del que hay", () => {
    const r = avanzarVital(crearVital({ personas: 0 }), 5, 120);
    expect(r.co2RemovidoG).toBeLessThanOrEqual(120);
  });
});

describe("soporte vital: electricidad y bolsa", () => {
  it("con poca electricidad todos los equipos rinden menos en la misma proporción", () => {
    const pleno = avanzarVital(crearVital({ personas: 0, limpiaL: 100 }), 1, 100000);
    const mitad = avanzarVital(ponerPotencia(crearVital({ personas: 0, limpiaL: 100 }), 1800), 1, 100000);
    expect(mitad.oxigenoG).toBeLessThan(pleno.oxigenoG);
    expect(mitad.co2RemovidoG / pleno.co2RemovidoG).toBeCloseTo(mitad.oxigenoG / pleno.oxigenoG, 2);
    expect(vistaVital(ponerPotencia(crearVital(), 100)).faltaElectricidad).toBe(true);
    expect(vistaVital(crearVital()).faltaElectricidad).toBe(false);
  });

  it("la bolsa de salmuera se llena y hay que cambiarla; llena, el procesador se detiene", () => {
    let v = conOrina(2000);
    v = avanzarVital(v, 1000).estado;
    expect(v.bolsaSalmuera).toBe(1);
    const sobra = v.salmueraL;
    expect(sobra).toBeGreaterThan(0);
    v = avanzarVital(cambiarBolsa(v), 100).estado;
    expect(v.bolsaSalmuera).toBeGreaterThan(0);
  });
});

describe("la casa entera", () => {
  it("la limpieza de aire baja el CO₂ de la sala del invernadero", () => {
    const cultivo = crearMezcla(undefined, 0.5);
    cultivo.sala.co2ppm = 2500; cultivo.sala.intercambioPorHora = 0; cultivo.sala.personasCO2GH = 0;
    const sin = avanzarCultivo(cultivo, 4).sala.co2ppm;
    const { cultivo: con, vital } = avanzarCasa(crearVital(), cultivo, 4, avanzarCultivo);
    expect(con.sala.co2ppm).toBeLessThan(sin);
    expect(vital.filtroAire).toBeGreaterThan(0);
  });

  it("el CO₂ no se limpia dos veces: la cuenta de masa cierra con la limpieza real", () => {
    const horas = 10;
    const cultivo = crearMezcla(undefined, 0.5);       // trae el limpiador de reemplazo prendido (intercambioPorHora 0,15)
    const k = cultivo.sala.volumenM3 * 1.13e-3;        // g de CO₂ por ppm
    const antesG = cultivo.sala.co2ppm * k;
    const vital0 = crearVital();
    const { cultivo: despues, vital } = avanzarCasa(vital0, cultivo, horas, avanzarCultivo);
    const quitadoG = (vital.filtroAire - vital0.filtroAire) * FILTRO_CO2_G;
    const sinReemplazo = structuredClone(cultivo); sinReemplazo.sala.intercambioPorHora = 0;
    const solo = avanzarCultivo(sinReemplazo, horas);   // plantas y gente, sin ninguna limpieza
    const generadoNetoG = solo.sala.co2ppm * k - antesG; // lo que cambia el CO₂ sin limpiar (suma de gente menos plantas)
    // Cambio real = lo que entra sin limpiar - lo que sacó la limpieza real (con pasos de 1 h hay una diferencia pequeña).
    expect(despues.sala.co2ppm * k - antesG).toBeCloseTo(generadoNetoG - quitadoG, -2);
    expect(despues.sala.intercambioPorHora).toBe(0.15);  // el reemplazo se devuelve como estaba
    expect(cultivo.sala.co2ppm).toBe(1100);              // y no se toca lo que se recibe
  });

  it("con la limpieza apagada el CO₂ sube de verdad (ya no lo limpia el reemplazo)", () => {
    const cultivo = crearMezcla(undefined, 0.5);
    const apagada = crearVital({ limpiezaEncendida: false });
    const { cultivo: despues } = avanzarCasa(apagada, cultivo, 12, avanzarCultivo);
    expect(despues.sala.co2ppm).toBeGreaterThan(1100);
  });

  it("con la limpieza prendida y el filtro cambiado, el CO₂ de la sala se estabiliza entre 600 y 1600 ppm (filtro cambiado cada 6 h)", () => {
    let v = crearVital(), c = crearMezcla(undefined, 0.5);
    for (let tramo = 0; tramo < 20; tramo++) { // cinco días, cambiando el filtro cada 6 h
      ({ vital: v, cultivo: c } = avanzarCasa(v, c, 6, avanzarCultivo));
      v = cambiarFiltroAire(v);
    }
    expect(c.sala.co2ppm).toBeGreaterThan(600);
    expect(c.sala.co2ppm).toBeLessThan(1600);
  });

  it("90 días bien cuidados (filtro cada 12 días): hay agua en el tanque y el CO₂ nunca pasa de 5000 ppm", () => {
    let v = crearVital(), c = crearMezcla(undefined, 0.5), maxPpm = 0;
    for (let tramo = 0; tramo < 90 * 4; tramo++) { // tramos de 6 h
      ({ vital: v, cultivo: c } = avanzarCasa(v, c, 6, avanzarCultivo));
      maxPpm = Math.max(maxPpm, c.sala.co2ppm);
      if (tramo % 48 === 47) v = cambiarFiltroAire(v);
    }
    expect(v.limpiaL).toBeGreaterThan(300);
    expect(maxPpm).toBeLessThan(5000);
  });

  it("el generador solo hace el oxígeno que las plantas no dan (no los 6 kg diarios a ciegas)", () => {
    const cultivo = crearMezcla(undefined, 0.5);
    const { vital } = avanzarCasa(crearVital(), cultivo, 24, avanzarCultivo);
    const generadoG = vital.electrolizadoL * 1000 / AGUA_POR_O2;
    expect(generadoG).toBeLessThan(5 * 37.5 * 24);   // nunca más de lo que respira la gente
    expect(generadoG).toBeLessThan(6000 * 0.8);
  });

  it("el vapor de la respiración vuelve al procesador de agua y se pierde poco", () => {
    const v = avanzarVital(crearVital({ generadorEncendido: false }), 24).estado;
    expect(v.alAireL).toBeGreaterThan(0);
    expect(v.alAireL).toBeLessThan(0.1 * 5 * 2.5 * 0.4); // menos del 10 % del vapor
  });
});
