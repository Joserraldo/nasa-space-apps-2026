import { describe, expect, it } from "vitest";
import { Esclusa, HOLGURA, REAL_MINIMO, type Suceso } from "../../src/scenes/colonia/entrada/esclusa";
import { PRESION, type Cual } from "../../src/scenes/colonia/entrada/medidas";

const DT = 1 / 60;
/** Runs for `s` seconds; returns the seconds it took for `hasta` to hold. */
function correr(e: Esclusa, s: number, dt = DT, mientras?: () => void, hasta?: () => boolean): number {
  let t = 0;
  while (t < s - 1e-9) { mientras?.(); e.paso(dt); t += dt; if (hasta?.()) break; }
  return t;
}
const girar = (e: Esclusa, c: Cual, sentido: -1 | 1, s = 2, dt = DT) => correr(e, s, dt, () => e.girar(c, sentido, dt));
function entrar(e: Esclusa, dt: number) {
  const t: number[] = [];
  expect(e.cerrar("afuera")).toBe(true);
  t.push(correr(e, 6, dt, undefined, () => e.puertas.afuera.abre === 0));
  girar(e, "afuera", 1, 2, dt);
  e.girarValvula(1);
  t.push(correr(e, 20, dt, undefined, () => e.presion === PRESION.casa));
  e.girarValvula(0); correr(e, 1, dt);
  girar(e, "adentro", -1, 2, dt);
  expect(e.empujar("adentro")).toBe(true);
  t.push(correr(e, 6, dt, undefined, () => e.puertas.adentro.abre === 1));
  return t;
}

describe("the airlock", () => {
  it("lets her in: shut, dog, fill, open the inner leaf", () => {
    const e = new Esclusa(), oido: string[] = [];
    e.ocurre = (s: Suceso, c?: Cual) => oido.push(c ? `${s}:${c}` : s);
    const [cierre, llenado, apertura] = entrar(e, DT);
    expect(oido).toEqual(["cierra:afuera", "traba:afuera", "silba", "iguala", "calla", "suelta:adentro", "cede:adentro", "abre:adentro"]);
    expect(llenado).toBeGreaterThan(6); expect(llenado).toBeLessThan(9);
    expect(llenado!).toBeLessThan(REAL_MINIMO);
    expect(cierre).toBeGreaterThan(1.5); expect(cierre).toBeLessThan(4.5); expect(apertura).toBeLessThan(4.5);
    expect(e.presion).toBe(PRESION.casa);
  });

  it("empties again in the same time", () => {
    const e = new Esclusa(); entrar(e, DT);
    e.cerrar("adentro"); correr(e, 4); girar(e, "adentro", 1);
    e.girarValvula(-1);
    const t = correr(e, 20, DT, undefined, () => e.presion === PRESION.marte);
    expect(t).toBeGreaterThan(6); expect(t).toBeLessThan(9);
  });

  it("never frees both leaves, and the stopped wheel gives a little and comes back", () => {
    const e = new Esclusa(), oido: Suceso[] = [];
    e.ocurre = (s) => oido.push(s);
    girar(e, "adentro", -1, 3);                                  // the outer one is open
    expect(e.puertas.adentro.seguros).toBeCloseTo(1 - HOLGURA);
    expect(oido).toEqual(["tope"]);
    correr(e, 1);
    expect(e.puertas.adentro.seguros).toBe(1);
    expect(oido).toEqual(["tope"]);
    expect(e.empujar("adentro")).toBe(false);
  });

  it("cannot dog an open leaf, nor move a shut one against the air", () => {
    const e = new Esclusa();
    girar(e, "afuera", 1);
    expect(e.puertas.afuera.seguros).toBeCloseTo(HOLGURA);
    correr(e, 1);
    expect(e.puertas.afuera.seguros).toBe(0);
    e.cerrar("afuera"); correr(e, 4);
    e.girarValvula(1); correr(e, 3);                             // shut but not dogged: the air holds it
    expect(e.empujar("afuera")).toBe(false);
    girar(e, "afuera", 1);
    girar(e, "afuera", -1, 3);
    expect(e.puertas.afuera.seguros).toBeGreaterThanOrEqual(1 - HOLGURA - 1e-9);
    // 64.35 kPa on a 0.72 m radius.
    correr(e, 8);
    expect(e.fuerza("afuera") / 1000).toBeCloseTo(104.8, 0);
  });

  it("with a leaf open the valve to the other side does nothing", () => {
    const e = new Esclusa(), oido: Suceso[] = [];
    e.ocurre = (s) => oido.push(s);
    e.girarValvula(1); correr(e, 5);
    expect(e.presion).toBe(PRESION.marte);
    expect(e.volante).toBe(1);
    expect(oido).toEqual([]);
  });

  it("a leaf has weight: it starts and arrives slowly", () => {
    const e = new Esclusa(); e.cerrar("afuera");
    const pasos: number[] = [];
    let antes = 1;
    correr(e, 4, DT, undefined, () => { pasos.push(antes - e.puertas.afuera.abre); antes = e.puertas.afuera.abre; return antes === 0; });
    expect(antes).toBe(0);
    expect(pasos[0]!).toBeLessThan(.002);
    expect(pasos[pasos.length - 2]!).toBeLessThan(.002);
    expect(Math.max(...pasos)).toBeCloseTo(.30 * DT, 3);
  });

  it("the needle lags, bounces a little and stays on the dial", () => {
    const e = new Esclusa(); e.cerrar("afuera"); correr(e, 4); girar(e, "afuera", 1);
    e.girarValvula(1);
    let atras = 0, pico = 0;
    correr(e, 12, DT, () => { atras = Math.max(atras, e.presion - e.aguja); pico = Math.max(pico, e.aguja - e.presion); expect(e.aguja).toBeGreaterThanOrEqual(0); expect(e.aguja).toBeLessThanOrEqual(PRESION.tope); });
    expect(atras).toBeGreaterThan(.5);
    expect(pico).toBeGreaterThan(.2); expect(pico).toBeLessThan(2);
    expect(e.aguja).toBeCloseTo(PRESION.casa, 2);
  });

  it("is nearly the same at any step from 1/120 to 1/20", () => {
    const foto = (dt: number) => {
      const e = new Esclusa(); e.cerrar("afuera"); correr(e, 3, dt); girar(e, "afuera", 1, 2, dt);
      e.girarValvula(1); correr(e, 3, dt);
      const media = [e.presion, e.aguja];
      correr(e, 7, dt); girar(e, "adentro", -1, 2, dt); e.empujar("adentro"); correr(e, 1, dt);
      return [...media, e.puertas.adentro.abre, e.puertas.adentro.seguros];
    };
    const fino = foto(1 / 120);
    for (const dt of [1 / 60, 1 / 30, 1 / 20]) foto(dt).forEach((v, i) => expect(Math.abs(v - fino[i]!)).toBeLessThan(i < 2 ? .3 : .02));
  });
});
