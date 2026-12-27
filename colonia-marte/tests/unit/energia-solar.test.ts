import { describe, expect, it } from "vitest";
import {
  avanzarEnergia, barrerPanel, cosenoDeIncidencia, crearEnergia, crearPanel, declinacionDeMarte, desplegarPanel, direccionDelSol,
  girarPanel, IRRADIANCIA_W_M2, inclinarPanel, irradianciaEnPanel, LATITUD_JEZERO, orientacionAlSol, polvoDespues, ponerPolvoEnAire,
  potenciaPanelW, potenciaPosibleW, potenciaTotalW, POLVO_MAXIMO, TAU, vistaEnergia, type Energia,
} from "../../src/game/energia-solar";

/** Un panel solo, de frente al Sol del mediodía, para medir una cosa por vez. */
const alMediodia = (extra: Partial<Energia> = {}): Energia => {
  const e = crearEnergia({ horaDelDia: 12, paneles: [crearPanel()], ...extra });
  const o = orientacionAlSol(direccionDelSol(12, e.latitudGrados, e.declinacionGrados));
  e.paneles[0]!.azimutGrados = o.azimutGrados; e.paneles[0]!.inclinacionGrados = o.inclinacionGrados;
  return e;
};
/** Energía de un día entero (24 h) en Wh. */
const energiaDelDia = (e: Energia) => avanzarEnergia({ ...e, horaDelDia: 0, bateria: { ...e.bateria, cargaWh: 0 } }, 24, 0).entradaWh;

describe("energía solar: dónde está el Sol", () => {
  it("al mediodía del equinoccio el Sol está al sur y a 90° menos la latitud", () => {
    const s = direccionDelSol(12, LATITUD_JEZERO, 0);
    expect(s.alturaGrados).toBeCloseTo(90 - LATITUD_JEZERO, 6);
    expect(s.azimutGrados).toBeCloseTo(180, 6);
  });
  it("sale por el este y se pone por el oeste", () => {
    expect(direccionDelSol(8, LATITUD_JEZERO, 0).azimutGrados).toBeLessThan(120);
    expect(direccionDelSol(16, LATITUD_JEZERO, 0).azimutGrados).toBeGreaterThan(240);
  });
  it("el Sol de verano del norte sube hasta la inclinación del eje: 25,19° [F13]", () => {
    expect(declinacionDeMarte(90)).toBeCloseTo(25.19, 6);
    expect(declinacionDeMarte(0)).toBeCloseTo(0, 6);
  });
  it("sin atmósfera y de frente, llega la irradiancia de NASA: 586,2 W/m² [F13]", () => {
    const s = direccionDelSol(12, LATITUD_JEZERO, 0);
    expect(irradianciaEnPanel(s, 0, orientacionAlSol(s))).toBeCloseTo(IRRADIANCIA_W_M2, 6);
  });
});

describe("energía solar: de noche y de frente", () => {
  it("de noche da cero y la colonia vive de la batería", () => {
    for (const h of [0, 2, 4.5, 19.5, 22, 23.9]) {
      const e = crearEnergia({ horaDelDia: h });
      expect(potenciaTotalW(e), `a las ${h}`).toBe(0);
      expect(vistaEnergia(e).fase).toBe("noche");
    }
    const e = crearEnergia({ horaDelDia: 22 });
    const c = avanzarEnergia(e, 3, 2000);
    expect(c.entradaWh).toBe(0);
    expect(c.estado.bateria.cargaWh).toBeCloseTo(e.bateria.cargaWh - 6000, 6);
    expect(c.guardadoWh).toBeCloseTo(-6000, 6);
  });

  it("de frente al Sol da el máximo: ninguna otra orientación da más", () => {
    const e = alMediodia();
    const mejor = potenciaPanelW(e, 0);
    expect(mejor).toBeGreaterThan(0);
    expect(cosenoDeIncidencia(direccionDelSol(12, e.latitudGrados), e.paneles[0]!)).toBeCloseTo(1, 6);
    for (let az = 0; az < 360; az += 15) for (let inc = 0; inc <= 90; inc += 5) {
      const otro = inclinarPanel(girarPanel(e, 0, az), 0, inc);
      expect(potenciaPanelW(otro, 0)).toBeLessThanOrEqual(mejor + 1e-6);
    }
  });

  it("parado a 60° y mirando al lado contrario del Sol da mucho menos; queda la luz difusa", () => {
    const e = alMediodia();
    const espaldas = inclinarPanel(girarPanel(e, 0, 0), 0, 60);
    expect(potenciaPanelW(espaldas, 0)).toBeGreaterThan(0);
    expect(potenciaPanelW(espaldas, 0)).toBeLessThan(potenciaPanelW(e, 0) * 0.35);
  });

  it("plegado no da nada y desplegado a medias da la mitad", () => {
    const e = alMediodia();
    expect(potenciaPanelW(desplegarPanel(e, 0, 0), 0)).toBe(0);
    expect(potenciaPanelW(desplegarPanel(e, 0, 0.5), 0)).toBeCloseTo(potenciaPanelW(e, 0) / 2, 6);
  });

  it("la aguja marca 1 de frente y limpio, y sube al girar el panel hacia el Sol", () => {
    const e = alMediodia();
    expect(vistaEnergia(e).paneles[0]!.aguja).toBeCloseTo(1, 6);
    const torcido = girarPanel(e, 0, 120);
    const antes = vistaEnergia(torcido).paneles[0]!.aguja;
    const despues = vistaEnergia(girarPanel(torcido, 0, 180)).paneles[0]!.aguja;
    expect(despues).toBeGreaterThan(antes);
  });
});

describe("energía solar: el polvo", () => {
  it("barrer sube la potencia y la aguja", () => {
    const sucio = alMediodia();
    sucio.paneles[0]!.polvo = 0.4;
    const limpio = barrerPanel(sucio, 0, 0.9);
    expect(potenciaPanelW(limpio, 0)).toBeGreaterThan(potenciaPanelW(sucio, 0) * 1.4);
    expect(vistaEnergia(limpio).paneles[0]!.aguja).toBeGreaterThan(vistaEnergia(sucio).paneles[0]!.aguja);
    expect(limpio.paneles[0]!.polvo).toBeCloseTo(0.04, 6);
    expect(sucio.paneles[0]!.polvo).toBe(0.4); // no toca lo que recibe
  });

  it("con el aire claro el polvo suma 0,2 % por sol; con tormenta, hasta 2 % por sol [F14]", () => {
    expect(polvoDespues(0, 24, TAU.claro)).toBeCloseTo(0.002, 6);
    expect(polvoDespues(0, 24, TAU.tormenta)).toBeCloseTo(0.02, 6);
    expect(polvoDespues(0, 24, 0)).toBeCloseTo(0.0005, 6); // el mínimo medido: 0,05 % por sol
    expect(polvoDespues(0.84, 24 * 30, TAU.tormentaGlobal)).toBe(POLVO_MAXIMO);
  });

  it("sin barrer, un mes con el aire claro le quita cerca del 6 % de la luz", () => {
    const c = avanzarEnergia(alMediodia({ horaDelDia: 0 }), 24 * 30, 0);
    expect(c.estado.paneles[0]!.polvo).toBeGreaterThan(0.05);
    expect(c.estado.paneles[0]!.polvo).toBeLessThan(0.07);
  });
});

describe("energía solar: la tormenta", () => {
  const potenciaConTau = (tau: number) => potenciaPanelW(ponerPolvoEnAire(alMediodia(), tau), 0);

  it("en una tormenta cae mucho pero de día no llega a cero", () => {
    const claro = potenciaConTau(TAU.claro);
    const tormenta = potenciaConTau(TAU.tormenta);
    expect(tormenta).toBeGreaterThan(0);
    expect(tormenta).toBeLessThan(claro * 0.3);
    expect(tormenta).toBeGreaterThan(claro * 0.05);
  });

  it("con el máximo medido por Opportunity (tau 10,8) queda cerca del 3 % de un día claro [F15]", () => {
    const e = alMediodia();
    const claro = energiaDelDia(e), global = energiaDelDia(ponerPolvoEnAire(e, TAU.tormentaGlobal));
    expect(global).toBeGreaterThan(0);
    expect(global / claro).toBeGreaterThan(0.01);
    expect(global / claro).toBeLessThan(0.06);
  });

  it("a más polvo en el aire, menos luz, siempre", () => {
    let antes = Infinity;
    for (const tau of [0, 0.5, 1, 2, 3, 5.5, 8, 10.8]) {
      const p = potenciaConTau(tau);
      expect(p).toBeLessThan(antes);
      antes = p;
    }
  });

  it("la fase del tablero pasa a «tormenta» cuando tau llega a 2 [F15]", () => {
    expect(vistaEnergia(ponerPolvoEnAire(alMediodia(), 1.5)).fase).toBe("dia");
    expect(vistaEnergia(ponerPolvoEnAire(alMediodia(), 2)).fase).toBe("tormenta");
  });
});

describe("energía solar: la cuenta cierra", () => {
  const cierra = (c: ReturnType<typeof avanzarEnergia>) => {
    expect(c.entradaWh).toBeCloseTo(c.gastadoWh + c.guardadoWh + c.perdidoWh, 6);
    const b = c.estado.bateria;
    expect(b.cargaWh).toBeGreaterThanOrEqual(-1e-9);
    expect(b.cargaWh).toBeLessThanOrEqual(b.capacidadWh + 1e-9);
  };

  it("la energía que entra es igual a la que se gasta más la que se guarda (con la batería a medias)", () => {
    for (const consumo of [0, 500, 2500, 9000]) cierra(avanzarEnergia(crearEnergia({ horaDelDia: 3 }), 24, consumo));
  });

  it("con la batería llena lo que sobra se pierde, y la cuenta sigue cerrando", () => {
    const e = crearEnergia({ horaDelDia: 10, bateria: { capacidadWh: 10000, cargaWh: 10000, eficienciaCarga: 1 } });
    const c = avanzarEnergia(e, 4, 1000);
    cierra(c);
    expect(c.perdidoWh).toBeGreaterThan(0);
    expect(c.estado.bateria.cargaWh).toBeCloseTo(10000, 6);
  });

  it("con la batería vacía y poca luz falta energía, y lo que falta es lo pedido menos lo gastado", () => {
    const e = crearEnergia({ horaDelDia: 18, bateria: { capacidadWh: 40000, cargaWh: 0, eficienciaCarga: 1 } });
    const c = avanzarEnergia(e, 10, 3000);
    cierra(c);
    expect(c.faltoWh).toBeGreaterThan(0);
    expect(c.faltoWh).toBeCloseTo(3000 * 10 - c.gastadoWh, 6);
  });

  it("con pérdidas al cargar (95 %) la cuenta también cierra: la diferencia va a «perdido»", () => {
    const e = crearEnergia({ horaDelDia: 6, bateria: { capacidadWh: 80000, cargaWh: 0, eficienciaCarga: 0.95 } });
    const c = avanzarEnergia(e, 8, 0);
    cierra(c);
    expect(c.guardadoWh).toBeCloseTo(c.entradaWh * 0.95, 6);
    expect(c.perdidoWh).toBeCloseTo(c.entradaWh * 0.05, 6);
  });

  it("con la batería ideal y con lugar, todo lo que sobra se guarda: entra = gasta + guarda", () => {
    const e = crearEnergia({ horaDelDia: 6 });
    const c = avanzarEnergia(e, 6, 1000);
    expect(c.perdidoWh).toBeCloseTo(0, 6);
    expect(c.entradaWh).toBeCloseTo(c.gastadoWh + c.guardadoWh, 6);
  });

  it("dar la vuelta de a tramos de distinto largo da lo mismo (menos de 1 % de diferencia)", () => {
    const e = crearEnergia({ horaDelDia: 0 });
    const junto = avanzarEnergia(e, 24, 1500);
    let paso = e, entrada = 0;
    for (let i = 0; i < 48; i++) { const c = avanzarEnergia(paso, 0.5, 1500); paso = c.estado; entrada += c.entradaWh; }
    expect(Math.abs(entrada - junto.entradaWh) / junto.entradaWh).toBeLessThan(0.01);
  });

  it("no cambia el estado que recibe", () => {
    const e = crearEnergia();
    const copia = structuredClone(e);
    avanzarEnergia(e, 10, 1000);
    girarPanel(e, 0, 90); barrerPanel(e, 0); desplegarPanel(e, 0, 0.2); ponerPolvoEnAire(e, 5);
    expect(e).toEqual(copia);
  });
});

describe("energía solar: un día completo", () => {
  it("un día claro da energía para una colonia chica: de 30 a 80 kWh con dos paneles de 30 m²", () => {
    const e = crearEnergia({ horaDelDia: 0, paneles: [crearPanel(), crearPanel()] });
    const dia = energiaDelDia(e) / 1000;
    expect(dia).toBeGreaterThan(30);
    expect(dia).toBeLessThan(80);
  });

  it("potenciaPosible nunca es menor que lo que da el panel", () => {
    for (let h = 0; h < 24; h += 1.5) {
      const e = crearEnergia({ horaDelDia: h });
      e.paneles.forEach((_, i) => expect(potenciaPosibleW(e, i)).toBeGreaterThanOrEqual(potenciaPanelW(e, i) - 1e-9));
    }
  });
});
