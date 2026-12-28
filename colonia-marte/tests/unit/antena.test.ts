import { describe, expect, it } from "vitest";
import {
  anchoDeHazGrados, crearAntena, girarPlato, longitudDeOnda, PERDIDA_MAXIMA_DB, perdidaPorPuntariaDb, recibir, separacionGrados, type Rumbo,
} from "../../src/game/antena";

const senal: Rumbo = { azimutGrados: 130, elevacionGrados: 40 };
const apuntando = (dAz: number, dEl = 0): Rumbo => ({ azimutGrados: senal.azimutGrados + dAz, elevacionGrados: senal.elevacionGrados + dEl });

describe("antena: el haz", () => {
  it("la antena de 34 m de la DSN en banda X mide 0,063° de ancho, como la miden en la Red del Espacio Profundo [F17]", () => {
    expect(anchoDeHazGrados({ diametroM: 34, frecuenciaGHz: 8.4 })).toBeCloseTo(0.063, 2);
  });
  it("en banda S y banda Ka da lo que mide la DSN: 0,240° y 0,017° (con 2 % de margen para la constante)", () => {
    expect(anchoDeHazGrados({ diametroM: 34, frecuenciaGHz: 2.295 })).toBeCloseTo(0.240, 1);
    expect(anchoDeHazGrados({ diametroM: 34, frecuenciaGHz: 32 })).toBeCloseTo(0.017, 2);
  });
  it("un plato más grande o una frecuencia más alta hacen el haz más angosto", () => {
    expect(anchoDeHazGrados({ diametroM: 4, frecuenciaGHz: 8.4 })).toBeLessThan(anchoDeHazGrados({ diametroM: 2, frecuenciaGHz: 8.4 }));
    expect(anchoDeHazGrados({ diametroM: 2, frecuenciaGHz: 32 })).toBeLessThan(anchoDeHazGrados({ diametroM: 2, frecuenciaGHz: 8.4 }));
  });
  it("la longitud de onda de 8,4 GHz es de unos 3,57 cm", () => {
    expect(longitudDeOnda({ frecuenciaGHz: 8.4 })).toBeCloseTo(0.0357, 4);
  });
});

describe("antena: el ángulo entre dos direcciones", () => {
  it("es cero si apuntan igual, y los 360° vuelven al mismo lugar", () => {
    expect(separacionGrados(senal, senal)).toBeCloseTo(0, 6);
    expect(separacionGrados({ azimutGrados: 359, elevacionGrados: 10 }, { azimutGrados: 1, elevacionGrados: 10 })).toBeLessThan(2.1);
  });
  it("90° de azimut en el horizonte son 90°, y arriba del todo cualquier azimut es el mismo punto", () => {
    expect(separacionGrados({ azimutGrados: 0, elevacionGrados: 0 }, { azimutGrados: 90, elevacionGrados: 0 })).toBeCloseTo(90, 6);
    expect(separacionGrados({ azimutGrados: 0, elevacionGrados: 90 }, { azimutGrados: 200, elevacionGrados: 90 })).toBeCloseTo(0, 5);
  });
});

describe("antena: qué tan clara llega", () => {
  const plato = crearAntena();
  const ancho = anchoDeHazGrados(plato);

  it("apuntada de frente llega limpia: claridad 1, sin ruido y sin pérdida", () => {
    const r = recibir(plato, senal, senal);
    expect(r.claridad).toBe(1);
    expect(r.ruido).toBe(0);
    expect(r.perdidaDb).toBe(0);
    expect(r.potenciaRelativa).toBe(1);
    expect(r.enfocada).toBe(true);
    expect(r.guia).toBe(1);
  });

  it("a medio ancho de haz pierde 3 dB, que es lo que define el ancho del haz", () => {
    expect(perdidaPorPuntariaDb(ancho / 2, ancho)).toBeCloseTo(3, 6);
    expect(recibir(plato, apuntando(ancho / 2 / Math.cos((senal.elevacionGrados * Math.PI) / 180)), senal).potenciaRelativa).toBeCloseTo(0.5, 1);
  });

  it("el ruido crece cuanto más se aparta el plato, hacia los dos lados y hacia arriba y abajo", () => {
    let antes = 0;
    for (let k = 0; k <= 12; k++) {
      const r = recibir(plato, apuntando(0, (k * ancho) / 8), senal);
      expect(r.ruido).toBeGreaterThanOrEqual(antes - 1e-12);
      antes = r.ruido;
    }
    const izq = recibir(plato, apuntando(0, -ancho * 0.7), senal), der = recibir(plato, apuntando(0, ancho * 0.7), senal);
    expect(izq.claridad).toBeCloseTo(der.claridad, 6);
  });

  it("muy lejos solo hay ruido: claridad 0, y la pérdida no pasa del tope", () => {
    const r = recibir(plato, { azimutGrados: 310, elevacionGrados: 10 }, senal);
    expect(r.claridad).toBe(0);
    expect(r.ruido).toBe(1);
    expect(r.perdidaDb).toBe(PERDIDA_MAXIMA_DB);
    expect(r.enfocada).toBe(false);
    expect(r.guia).toBe(0);
  });

  it("la pista para apuntar de oído sube a medida que el plato se acerca, desde `ayudaGrados`", () => {
    const lejos = recibir(plato, apuntando(plato.ayudaGrados + 5), senal).guia;
    const medio = recibir(plato, apuntando(plato.ayudaGrados / 2), senal).guia;
    const cerca = recibir(plato, apuntando(1), senal).guia;
    expect(lejos).toBe(0);
    expect(medio).toBeGreaterThan(0.3);
    expect(cerca).toBeGreaterThan(medio);
  });

  it("con un plato más grande hay que apuntar mejor: el mismo error deja más ruido", () => {
    const chico = crearAntena({ diametroM: 1 }), grande = crearAntena({ diametroM: 4 });
    const error = anchoDeHazGrados(chico) * 0.4;
    expect(recibir(grande, apuntando(error), senal).claridad).toBeLessThan(recibir(chico, apuntando(error), senal).claridad);
  });

  it("girar el plato con las manos: el azimut da la vuelta y la elevación se queda entre 0 y 90", () => {
    expect(girarPlato({ azimutGrados: 350, elevacionGrados: 80 }, 20, 30)).toEqual({ azimutGrados: 10, elevacionGrados: 90 });
    expect(girarPlato({ azimutGrados: 10, elevacionGrados: 5 }, -30, -30)).toEqual({ azimutGrados: 340, elevacionGrados: 0 });
  });
});
