import { describe, expect, it } from "vitest";
import {
  aguja, bajar, CABE_VIRUTA, calorHastaCero, crearTaladro, derretir, destrabar, echarHielo, empuje, fondoDelTramo, fuerzaDeManivela, FUERZA_DE_CORTE,
  largoColgado, MASA_CILINDRO, MASA_VIRUTA, partir, perforar, pesoColgado, pozoListo, sacarCilindro, subir, tensionDelCable, tiempoDeDerretir, torsion,
  tramoListo, vaciar, type Taladro, type Tanque,
} from "../../src/game/taladro-hielo";

/** Las fórmulas de esta prueba están escritas aparte, con sus propios números. */
const cerca = (v: number, formula: number, tope = .02): void => expect(Math.abs(v / formula - 1), `${v} contra ${formula}`).toBeLessThan(tope);
const enElFondo = (): Taladro => { const t = crearTaladro(); bajar(t, 9); return t; };
/** Azar que se repite. */
const azarDe = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };

/** Calor específico del hielo con la ecuación entera de IAPWS R10-06, en complejos. Con ella se compara la recta del código. */
type Z = [number, number];
const por = (a: Z, b: Z): Z => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const sobre = (a: Z, b: Z): Z => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
function calorIapws(kelvin: number): number {
  const x = kelvin / 273.16; let g = 0;
  const T: Z[] = [[.0368017112855051, .0510878114959572], [.337315741065416, .335449415919309]];
  const R: Z[] = [[44.7050716285388, 65.6876847463481], [-72.597457432922, -78.100842711287]];
  for (let k = 0; k < 2; k++) {
    const t = T[k]!, a = sobre([1, 0], [t[0] - x, t[1]]), b = sobre([1, 0], [t[0] + x, t[1]]), c = sobre([2, 0], t);
    g += por(R[k]!, [a[0] + b[0] - c[0], a[1] + b[1] - c[1]])[0];
  }
  return -x * g;
}
function hastaCeroIapws(grados: number): number {
  let q = 0; const n = 2000;
  for (let i = 0; i < n; i++) q += (calorIapws(273.15 + grados + (-grados * (i + .5)) / n) * -grados) / n;
  return q;
}

describe("taladro del hielo: pesos y fuerzas", () => {
  it("el cilindro, la viruta y el corte salen de los diámetros", () => {
    cerca(MASA_CILINDRO, Math.PI * .038 ** 2 * .25 * 917);
    cerca(MASA_VIRUTA, Math.PI * (.0555 ** 2 - .038 ** 2) * .25 * 917);
    cerca(FUERZA_DE_CORTE, Math.PI * .038 ** 2 * 1e6);
  });
  it("la viruta de un tramo entra en la cámara y la de dos no", () => {
    expect(CABE_VIRUTA).toBeGreaterThan(MASA_VIRUTA * 1.2);
    expect(CABE_VIRUTA).toBeLessThan(MASA_VIRUTA * 2);
  });
  it("empuja con su peso en Marte, no con el de la Tierra, y solo si toca el fondo", () => {
    const t = enElFondo();
    cerca(empuje(t, 1), 18.8 * 3.71); cerca(empuje(t, .5), 9.4 * 3.71);
    expect(empuje(t, 7)).toBe(empuje(t, 1)); expect(empuje(t, -1)).toBe(0); expect(empuje(t, NaN)).toBe(0);
    expect(empuje(crearTaladro(), 1)).toBe(0);
    cerca(torsion(t, 1), 150 / (100 / 60 * 2 * Math.PI));
  });
  it("la manivela: 28 N para subir cargado y 55 N para partir el cilindro", () => {
    const lleno = (18.8 + 1.040 + 1.178) * 3.71;
    cerca(fuerzaDeManivela(lleno), 27.9);
    cerca(fuerzaDeManivela(4536 + lleno, true), 54.9);
    cerca(tensionDelCable(fuerzaDeManivela(123, true), true), 123); expect(tensionDelCable(-5)).toBe(0);
  });
  it("el péndulo se alarga dentro del pozo", () => {
    cerca(largoColgado(crearTaladro()), 1.15); cerca(largoColgado(enElFondo()), 2.15);
  });
});

describe("taladro del hielo: perforar", () => {
  it("con el freno bueno termina el tramo sin trabarse, en un poco menos de 20 s", () => {
    const t = enElFondo(); let s = 0;
    while (!tramoListo(t) && s < 60) { perforar(t, .7, 1 / 60); s += 1 / 60; expect(t.trabado).toBe(false); }
    // dh/dt = a (18,8 + 1,178 h / 0,25), resuelta a mano con su logaritmo
    cerca(s, 20 * (18.8 / 1.178) * Math.log(1 + 1.178 / 18.8), .005);
  });
  it("con el freno suelto de golpe se traba en pocos segundos y deja de avanzar", () => {
    const t = enElFondo(); let s = 0;
    while (!t.trabado && s < 30) { perforar(t, 1, 1 / 60); s += 1 / 60; }
    expect(s).toBeGreaterThan(1); expect(s).toBeLessThan(4); expect(aguja(t)).toBe(1);
    const h = t.hondo; expect(perforar(t, .7, 3)).toBe(0); expect(t.hondo).toBe(h); expect(empuje(t, 1)).toBe(0);
  });
  it("si afloja a tiempo, la aguja vuelve a bajar", () => {
    const t = enElFondo(); perforar(t, 1, 1);
    const alta = aguja(t); expect(alta).toBeGreaterThan(.1); expect(t.trabado).toBe(false);
    perforar(t, 0, 2); expect(aguja(t)).toBe(0);
  });
  it("nada de hielo se pierde: lo cortado es lo que hay en la cámara y en la broca", () => {
    const t = enElFondo();
    for (let i = 0; i < 400; i++) { perforar(t, (i % 10) / 10, 1 / 30); cerca(t.viruta + t.amontonada + 1, t.hondo / .25 * MASA_VIRUTA + 1, 1e-9); }
  });
  it("da lo mismo a 30, 60 y 144 cuadros por segundo, también al trabarse", () => {
    for (const suelto of [.4, .7, 1]) {
      const h = [30, 60, 144].map((fps) => { const t = enElFondo(); for (let i = 0; i < 6 * fps; i++) perforar(t, suelto, 1 / fps); return t.hondo; });
      cerca(h[0]!, h[1]!, .005); cerca(h[2]!, h[1]!, .005);
    }
  });
  it("para soltarla hacen falta girar al revés y tirar, las dos", () => {
    const t = enElFondo(); perforar(t, 1, 5); expect(t.trabado).toBe(true);
    expect(destrabar(t, true, 0, 5)).toBe(false); expect(destrabar(t, false, 50, 5)).toBe(false); expect(destrabar(t, true, NaN, 5)).toBe(false);
    expect(t.apretado).toBe(1);
    expect(destrabar(t, true, 20, 1)).toBe(false); expect(destrabar(t, true, 20, 2.1)).toBe(true);
    expect(aguja(t)).toBe(0); expect(perforar(t, .7, 1)).toBeGreaterThan(0);
  });
});

describe("taladro del hielo: el orden de las manos", () => {
  const terminar = (t: Taladro): void => { for (let i = 0; i < 900 && !tramoListo(t); i++) perforar(t, .7, 1 / 30); };
  it("no sube con el cilindro unido, no lo parte sin fuerza y no baja con la cámara llena", () => {
    const t = enElFondo(); terminar(t);
    expect(subir(t, 1, 500, true)).toBe(0);
    expect(partir(t, 4000)).toBe(false); expect(partir(t, tensionDelCable(70))).toBe(false);
    expect(partir(t, tensionDelCable(56, true))).toBe(true);
    cerca(pesoColgado(t), 21.02 * 3.71);
    expect(subir(t, 1, 20)).toBe(0); cerca(subir(t, 1, 30), 2 * Math.PI * .05);
    expect(sacarCilindro(t)).toBe(0);
    subir(t, 50, 30); expect(t.punta).toBe(1);
    cerca(sacarCilindro(t), MASA_CILINDRO); expect(bajar(t, 5)).toBe(0);
    cerca(vaciar(t), MASA_VIRUTA); cerca(bajar(t, 5), 1.25);
    expect(fondoDelTramo(t)).toBe(.5);
  });
  it("dentro del pozo la viruta no se puede vaciar", () => {
    const t = enElFondo(); perforar(t, .7, 3); const v = t.viruta;
    expect(v).toBeGreaterThan(0); expect(vaciar(t)).toBe(0); expect(t.viruta).toBe(v);
  });
  it("no parte un tramo a medias", () => {
    const t = enElFondo(); perforar(t, .7, 3); expect(partir(t, 1e6)).toBe(false);
  });
  it("cuatro cilindros hacen el metro, y ahí se acaba", () => {
    const t = crearTaladro(); let kilos = 0;
    for (let i = 0; i < 4; i++) { bajar(t, 9); terminar(t); partir(t, 1e4); subir(t, 99, 30); kilos += sacarCilindro(t); vaciar(t); }
    expect(pozoListo(t)).toBe(true); expect(t.hondo).toBe(1); cerca(kilos, 4.16);
    expect(bajar(t, 1)).toBe(0); expect(perforar(t, 1, 1)).toBe(0);
  });
  it("300 partidas al azar, con cuadros raros: nunca queda sin salida ni con números rotos", () => {
    for (let k = 0; k < 300; k++) {
      const a = azarDe(k + 1), t = crearTaladro(), dts = [1 / 60, .5, 0, -1, NaN, Infinity, 1 / 144];
      const hacer = [
        () => bajar(t, a() * 2), () => perforar(t, a() * 1.4, dts[Math.floor(a() * 7)]!), () => destrabar(t, a() < .5, a() * 60, dts[Math.floor(a() * 7)]!),
        () => partir(t, a() * 9000), () => subir(t, a() * 5, a() * 60, a() < .3), () => sacarCilindro(t), () => vaciar(t),
      ];
      for (let i = 0; i < 200; i++) {
        hacer[Math.floor(a() * 7)]!();
        expect([t.punta, t.hondo, t.viruta, t.amontonada, t.apretado].every(Number.isFinite)).toBe(true);
        expect(t.punta).toBeGreaterThanOrEqual(-t.hondo - 1e-9); expect(t.punta).toBeLessThanOrEqual(1);
        expect(t.hondo).toBeLessThanOrEqual(1); expect(t.viruta).toBeLessThanOrEqual(CABE_VIRUTA + 1e-9);
      }
      // Desde donde haya quedado, alguien que sabe lo termina.
      for (let i = 0; i < 4000 && !pozoListo(t); i++) {
        if (t.trabado) destrabar(t, true, 30, .1);
        else if (t.cilindro === "suelto") { subir(t, 1, 60); sacarCilindro(t); }
        else if (tramoListo(t) && t.cilindro === "unido") partir(t, 1e4);
        else if (t.cilindro === "no" && t.punta > 0 && t.viruta + t.amontonada > 0) vaciar(t);
        else if (t.punta > -t.hondo) { if (bajar(t, 1) === 0) subir(t, 1, 60); }
        else perforar(t, .7, .1);
      }
      expect(pozoListo(t), `partida ${k}`).toBe(true);
    }
  });
});

describe("taladro del hielo: derretir", () => {
  const con = (kilos: number, grados = -80): Tanque => { const q = { hielo: 0, agua: 0, grados: 0 }; echarHielo(q, kilos, grados); return q; };
  it("la ecuación aparte es la de IAPWS: su calor en el punto triple", () => cerca(calorIapws(273.16), 2096.78, 1e-4));
  it("el calor para entibiar el hielo coincide con IAPWS", () => {
    for (const g of [-100, -80, -50, -20, -5]) cerca(calorHastaCero(g), hastaCeroIapws(g), .005);
    expect(calorHastaCero(0)).toBeCloseTo(0);
  });
  it("cuatro cilindros a −80 °C con 500 W: 66 minutos y 4,2 litros", () => {
    const q = con(4 * MASA_CILINDRO); cerca(q.grados, -80, 1e-6); cerca(tiempoDeDerretir(q, 500) / 60, 4.16 * 477.9 / 30, .005);
    let l = 0; for (let i = 0; i < 68 * 60; i++) l += derretir(q, 500, 1);
    cerca(l, 4.16); expect(q.hielo).toBe(0); cerca(q.agua, l, 1e-9);
  });
  it("primero se entibia y después se derrite, igual de una vez que en mil", () => {
    const a = con(1), b = con(1); expect(derretir(a, 500, 200)).toBe(0); expect(a.grados).toBeLessThan(0);
    derretir(a, 500, 400); for (let i = 0; i < 1000; i++) derretir(b, 500, .6);
    cerca(b.agua, a.agua, 1e-6);
  });
  it("mezclar hielo no crea ni pierde calor", () => {
    const q = con(1, -80); echarHielo(q, 2, -10);
    cerca(q.hielo * calorHastaCero(q.grados), hastaCeroIapws(-80) + 2 * hastaCeroIapws(-10), .01);
  });
});
