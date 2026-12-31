import { describe, expect, it } from "vitest";
import { alcanceDePiedra, anguloDeMayorAlcance, DENSIDAD_AIRE, DENSIDAD_POLVO, DENSIDAD_ROCA, DOMINIO, posicionDePiedra, velocidadDeCaida, vueloDePiedra, type Salida } from "../../src/game/fisica-marte";

/** Los números y las fórmulas se escriben aquí aparte, para no comparar el código consigo mismo. */
const g = 3.71, AIRE = .02, ROCA = 3100, MU = 1.37e-5, GRADO = Math.PI / 180;
/** Densidad del CO2 a 5 mbar y 273 K, donde el camino libre es 4,25 micras. */
const REFERENCIA = 500 * .04401 / (8.314 * 273);
const SEMILLAS = Array.from({ length: 200 }, (_, i) => i + 1);
const azarDe = (s: number) => { let k = (s * 7919) % 2147483646 + 1; return () => (k = (k * 16807) % 2147483647) / 2147483647; };
const cerca = (sale: number, debe: number, tope = .02) => expect(Math.abs(sale - debe) / Math.abs(debe), `${sale} contra ${debe}`).toBeLessThan(tope);
type Caso = Required<Pick<Salida, "diametro" | "velocidad" | "angulo" | "alto" | "densidad" | "aire">> & { cd?: number };
const caso = (c: Partial<Caso>): Caso => ({ diametro: .01, velocidad: 50, angulo: 45 * GRADO, alto: 0, densidad: ROCA, aire: AIRE, ...c });

/** 1/s que frena el aire: Cd escrito aparte, por la fuerza de arrastre sobre la masa de una bola. */
function frena(c: Caso, v: number): number {
  const d = c.diametro, kn = (4.25e-6 * REFERENCIA) / c.aire / (d / 2), cunningham = 1 + kn * (1.15 + .479 * Math.exp(-.92 / kn));
  const rapidez = Math.max(v, 1e-12), re = (c.aire * rapidez * d) / MU;
  const cd = c.cd ?? (re > 1000 ? .44 : (24 / re) * (1 + .15 * Math.pow(re, .687))) / cunningham;
  return (.5 * c.aire * cd * Math.PI * (d / 2) ** 2 * rapidez) / (c.densidad * (Math.PI / 6) * d ** 3);
}
/** Runge-Kutta de cuarto orden con pasos chicos; el golpe se busca dentro del último paso, partiéndolo. */
function rk4(c: Caso) {
  let s = [0, c.alto, c.velocidad * Math.cos(c.angulo), c.velocidad * Math.sin(c.angulo)], t = 0, arriba = c.alto, recorrido = 0;
  const camino = [{ t, x: 0, y: c.alto, vx: s[2]!, vy: s[3]!, recorrido }];
  const f = ([, , vx, vy]: number[]) => { const k = frena(c, Math.hypot(vx!, vy!)); return [vx!, vy!, -k * vx!, -g - k * vy!]; };
  const mas = (a: number[], b: number[], h: number) => a.map((x, i) => x + b[i]! * h);
  const paso = (h: number) => { const a = f(s), b = f(mas(s, a, h / 2)), m = f(mas(s, b, h / 2)), e = f(mas(s, m, h)); return s.map((x, i) => x + (h / 6) * (a[i]! + 2 * b[i]! + 2 * m[i]! + e[i]!)); };
  const fin = () => ({ distancia: s[0]!, tiempo: t, velocidadFinal: Math.hypot(s[2]!, s[3]!), alturaMaxima: arriba, camino });
  if (c.alto === 0 && !(s[3]! > 0)) return fin();
  for (;;) {
    if (camino.length > 1e6) throw new Error(`demasiado larga para esta referencia: ${JSON.stringify(c)}`);
    let h = Math.min(.01, .03 / frena(c, Math.hypot(s[2]!, s[3]!))), n = paso(h);
    const toca = n[1]! <= 0;
    if (toca) { let a = 0, b = h; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (paso(m)[1]! > 0) a = m; else b = m; } h = b; n = paso(h); n[1] = 0; }
    recorrido += Math.hypot(n[0]! - s[0]!, n[1]! - s[1]!); s = n; t += h; arriba = Math.max(arriba, n[1]!); camino.push({ t, x: n[0]!, y: n[1]!, vx: n[2]!, vy: n[3]!, recorrido });
    if (toca) return fin();
  }
}
const alAzar = (n: number): Caso => { const r = azarDe(n); return caso({ diametro: 1e-4 * 10000 ** r(), velocidad: 2 + 198 * r() * r(), angulo: (1 + 84 * r()) * GRADO, alto: 3 * r() }); };
/** Los bordes del dominio, desde el suelo y apenas arriba, y a los dos lados de Re = 1000 (diámetro 1 cm a 68,5 m/s). */
const BORDES: Caso[] = [
  ...[1e-5, 1].flatMap((diametro) => [0, 200].flatMap((velocidad) => [0, .02].map((alto) => caso({ diametro, velocidad, alto })))),
  ...[.99, 1.01].flatMap((q) => [3, 45].map((a) => caso({ velocidad: (1000 * MU) / (AIRE * .01) * q, angulo: a * GRADO }))),
  ...[500, 8000].flatMap((densidad) => DOMINIO.aire.map((aire) => caso({ diametro: .003, velocidad: 200, densidad, aire }))),
  caso({ diametro: .5, velocidad: 200, angulo: 90 * GRADO, alto: 1000 }),
  caso({ diametro: .003, velocidad: 200, angulo: -90 * GRADO, alto: 1000 }),
  caso({ diametro: 1e-5, velocidad: .001, angulo: 0, alto: .02, cd: 1 }),
];
const CASOS = [...SEMILLAS.map(alAzar), ...BORDES];
const referencias = new Map<number, ReturnType<typeof rk4>>();
const referencia = (i: number) => { let q = referencias.get(i); if (!q) referencias.set(i, (q = rk4(CASOS[i]!))); return q; };

it("usa los números de sus fuentes", () => { expect(DENSIDAD_AIRE).toBe(AIRE); expect(DENSIDAD_ROCA).toBe(ROCA); });

describe("contra fórmulas exactas y valores de afuera", () => {
  it("sin aire es la parábola, también desde alto", () => {
    for (const n of SEMILLAS) {
      const c = alAzar(n), { velocidad: v, angulo: a, alto } = c, vy = v * Math.sin(a), t = (vy + Math.sqrt(vy * vy + 2 * g * alto)) / g, sale = vueloDePiedra({ ...c, aire: 0 });
      cerca(sale.tiempo, t, 1e-6); cerca(sale.distancia, v * Math.cos(a) * t, 1e-6); cerca(sale.alturaMaxima, alto + vy * vy / (2 * g), 1e-6); cerca(sale.velocidadFinal, Math.hypot(v * Math.cos(a), vy - g * t), 1e-6);
      const m = posicionDePiedra(sale, t * .37); cerca(m.x, v * Math.cos(a) * t * .37, 1e-6); expect(m.y).toBeCloseTo(alto + vy * t * .37 - g * (t * .37) ** 2 / 2, 6);
    }
  });
  it("sin aire, 1 km a 45 grados pide 61 m/s", () => { cerca(alcanceDePiedra({ diametro: .1, velocidad: Math.sqrt(1000 * g), angulo: 45 * GRADO, aire: 0 }).distancia, 1000, 1e-6); });
  it("caída y tiro vertical con Cd fijo: ln cosh, y la velocidad de vuelta", () => {
    for (const d of [.002, .02, .3]) for (const cd of [.44, 1]) {
      const vt = Math.sqrt((4 * ROCA * d * g) / (3 * AIRE * cd));
      for (const alto of [1, 50, 1000]) { const t = (vt / g) * Math.acosh(Math.exp((alto * g) / vt ** 2)), sale = vueloDePiedra({ diametro: d, velocidad: 0, angulo: -Math.PI / 2, alto, cd }); cerca(sale.tiempo, t, .002); cerca(sale.velocidadFinal, vt * Math.tanh((g * t) / vt), .002); cerca(posicionDePiedra(sale, t / 2).y, alto - (vt ** 2 / g) * Math.log(Math.cosh((g * t) / (2 * vt))), .002); }
      for (const v of [5, 60, 200]) { const sale = alcanceDePiedra({ diametro: d, velocidad: v, angulo: Math.PI / 2, cd }); cerca(sale.alturaMaxima, (vt ** 2 / (2 * g)) * Math.log(1 + (v / vt) ** 2), .002); cerca(sale.velocidadFinal, (v * vt) / Math.hypot(v, vt), .005); }
    }
  });
  it("una caída larga llega a la velocidad terminal", () => {
    for (const d of [2e-4, 5e-4, .001]) { const c = caso({ diametro: d }); let vt = 1; for (let i = 0; i < 200; i++) vt = (vt + g / frena(c, vt)) / 2; cerca(alcanceDePiedra({ diametro: d, velocidad: 0, angulo: 0, alto: Math.min(1000, (20 * vt * vt) / g) }).velocidadFinal, vt, .001); }
  });
  it("el Cd se parece al medido de una bola: NOLTR 72-34, tabla 1, Mach 0,1, a menos de 15 %", () => {
    for (const [re, medido] of [[200, .745], [600, .527], [1000, .455], [4000, .388], [10000, .402]] as const) {
      const d = .5, v = (re * MU) / (AIRE * d), t = 1e-3, sale = posicionDePiedra(vueloDePiedra({ diametro: d, velocidad: v, angulo: 0, alto: 100 }), t);
      // De cuánto perdió de costado sale el freno, y del freno el Cd.
      cerca((-Math.log(sale.vx / v) / t) * (4 * ROCA * d) / (3 * AIRE * v), medido, .15);
    }
  });
  it("una mota de 10 micras cae como dice Stokes con el factor de Cunningham hecho a mano, en el aire de Marte y en el de referencia", () => {
    // Kn = camino libre / radio. En la referencia 0,85: 1 + 0,85·(1,15 + 0,479·e^(-0,92/0,85)) = 2,1154. Con 0,020 kg/m³ baja a 0,41204: 1,49501.
    for (const [aire, factor] of [[REFERENCIA, 2.1154], [AIRE, 1.49501]] as const) cerca(alcanceDePiedra({ diametro: 1e-5, velocidad: 0, angulo: 0, alto: .05, aire }).velocidadFinal, (ROCA * g * 1e-10 * factor) / (18 * MU), .001);
    cerca(alcanceDePiedra({ diametro: 1e-5, velocidad: 0, angulo: 0, alto: .05, aire: REFERENCIA, densidad: DENSIDAD_POLVO }).velocidadFinal, velocidadDeCaida(1e-5), .001);
  });
});

describe("contra otro integrador: 200 semillas y los bordes del dominio", () => {
  it("distancia, tiempo, velocidad y altura, con menos de 2 %", () => {
    CASOS.forEach((c, i) => { const debe = referencia(i), sale = alcanceDePiedra(c); expect(sale.valido, `caso ${i}`).toBe(true); for (const q of ["distancia", "tiempo", "velocidadFinal", "alturaMaxima"] as const) expect(Math.abs(sale[q] - debe[q]), `caso ${i} ${JSON.stringify(c)}, ${q}: ${sale[q]} contra ${debe[q]}`).toBeLessThanOrEqual(.02 * Math.abs(debe[q]) + 1e-6); });
  }, 30000);
  it("el control de error cumple: en los mismos casos, menos de 0,2 % en distancia, tiempo y velocidad", () => {
    CASOS.forEach((c, i) => { const debe = referencia(i), sale = alcanceDePiedra(c); for (const q of ["distancia", "tiempo", "velocidadFinal"] as const) expect(Math.abs(sale[q] - debe[q]), `caso ${i} ${JSON.stringify(c)}, ${q}: ${sale[q]} contra ${debe[q]}`).toBeLessThanOrEqual(.002 * Math.abs(debe[q]) + 1e-6); });
  }, 30000);
  it("el vuelo entero a 30, 60, 144 y con cuadros de medio segundo, incluido el golpe", () => {
    CASOS.forEach((c, n) => {
      const { camino, tiempo } = referencia(n), vuelo = vueloDePiedra(c);
      expect(vuelo.puntos.at(-1)!.y, `caso ${n}`).toBe(0);
      for (const fps of [30, 60, 144, 2]) {
        const ultimo = Math.floor(tiempo * fps), salto = Math.max(1, Math.floor(ultimo / 600)), instantes = [];
        for (let k = 0; k <= ultimo; k += salto) instantes.push(k / fps);
        instantes.push(Math.max(0, ultimo - 1) / fps, ultimo / fps, tiempo * .999, (ultimo + 1) / fps);
        for (const t of instantes) {
          let a = 0, b = camino.length - 1;
          while (b - a > 1) { const m = (a + b) >> 1; if (camino[m]!.t <= t) a = m; else b = m; }
          const p = camino[a]!, q = camino[b] ?? p, w = q.t > p.t ? Math.min(1, (t - p.t) / (q.t - p.t)) : 1, m = posicionDePiedra(vuelo, t), largo = q.t - p.t;
          // Entre dos puntos de la referencia, una cúbica con las dos posiciones y las dos velocidades.
          const entre = (x0: number, v0: number, x1: number, v1: number) => (2 * w ** 3 - 3 * w ** 2 + 1) * x0 + (w ** 3 - 2 * w ** 2 + w) * largo * v0 + (3 * w ** 2 - 2 * w ** 3) * x1 + (w ** 3 - w ** 2) * largo * v1;
          const x = entre(p.x, p.vx, q.x, q.vx), y = entre(p.y, p.vy, q.y, q.vy);
          expect(Math.hypot(m.x - x, m.y - y), `caso ${n}, ${fps} fps, t ${t} de ${tiempo}`).toBeLessThanOrEqual(.02 * (p.recorrido + w * (q.recorrido - p.recorrido)) + 1e-5);
          expect(m.y).toBeGreaterThanOrEqual(-1e-9);
          // Mientras falta para pegar se mueve; después, quieta.
          if (t > 0 && t < vuelo.tiempo * (1 - 1e-6)) expect(Math.hypot(m.vx, m.vy), `caso ${n}, quieta antes de tiempo en ${t} de ${vuelo.tiempo}`).toBeGreaterThan(0);
          if (t >= vuelo.tiempo) expect([m.x, m.y, m.vx, m.vy]).toEqual([vuelo.distancia, 0, 0, 0]);
        }
      }
    });
  }, 30000);
});

describe("cosas que tienen que cumplirse siempre", () => {
  it("la energía nunca crece", () => {
    CASOS.forEach((c, n) => { const vuelo = vueloDePiedra(c); let antes = Infinity; for (let i = 0; i <= 100; i++) { const m = posicionDePiedra(vuelo, (vuelo.tiempo * i) / 101); if (!vuelo.tiempo) break; const e = g * m.y + (m.vx ** 2 + m.vy ** 2) / 2; expect(e, `caso ${n}`).toBeLessThanOrEqual(antes * (1 + 1e-9)); antes = e; } });
  });
  it("a igual salida, la piedra más grande llega más lejos", () => {
    for (const n of SEMILLAS) { const p = alAzar(n); let antes = 0; for (const diametro of [2e-5, 2e-4, .001, .003, .01, .05, .3, 1]) { const x = alcanceDePiedra({ ...p, diametro, alto: 0 }).distancia; expect(x, `semilla ${n}, ${diametro}`).toBeGreaterThan(antes); antes = x; } }
  });
  it("el ángulo de mayor alcance: 45 grados sin aire; con aire, el mejor de barrer de a medio grado", () => {
    expect(anguloDeMayorAlcance({ diametro: .1, velocidad: 50, aire: 0 }) / GRADO).toBeCloseTo(45, 1);
    for (const [diametro, velocidad] of [[.001, 100], [.003, 200], [.02, 200]] as const) {
      const a = anguloDeMayorAlcance({ diametro, velocidad }), barrido = Math.max(...Array.from({ length: 179 }, (_, i) => alcanceDePiedra({ diametro, velocidad, angulo: (i + 1) * .5 * GRADO }).distancia));
      expect(a).toBeLessThan(45 * GRADO); expect(alcanceDePiedra({ diametro, velocidad, angulo: a }).distancia).toBeGreaterThan(barrido * .999);
    }
  });
  it("lanzada de costado o hacia abajo desde el suelo pega al instante y queda quieta", () => {
    for (const angulo of [0, -30 * GRADO]) {
      const v = vueloDePiedra({ diametro: .01, velocidad: 50, angulo });
      expect(v).toMatchObject({ valido: true, distancia: 0, tiempo: 0 }); expect(v.velocidadFinal).toBeCloseTo(50, 9);
      for (const t of [0, .5, NaN, -1]) expect(posicionDePiedra(v, t)).toMatchObject({ x: 0, y: 0, vx: 0, vy: 0 });
    }
  });
});

describe("fuera del dominio no inventa nada", () => {
  const base: Salida = { diametro: .01, velocidad: 50, angulo: 45 * GRADO, alto: 1 };
  const nada = { valido: false, distancia: 0, tiempo: 0, velocidadFinal: 0, alturaMaxima: 0 };
  const rechaza = (s: Salida) => {
    const que = JSON.stringify(s), v = vueloDePiedra(s);
    expect(alcanceDePiedra(s), que).toEqual(nada); expect(v, que).toMatchObject(nada); expect(v.puntos).toHaveLength(1);
    expect(posicionDePiedra(v, 1), que).toMatchObject({ x: 0, y: 0, vx: 0, vy: 0 }); expect(anguloDeMayorAlcance(s), que).toSatisfy((a: number) => s.angulo !== base.angulo || Number.isNaN(a));
  };
  it("los bordes valen y un poco más allá no", () => {
    const bordes: [keyof Salida, number, number][] = [["diametro", 1e-5, 1], ["velocidad", 0, 200], ["alto", 0, 1000], ["densidad", 500, 8000], ["aire", .005, .05], ["cd", 0, 10]];
    for (const [que, min, max] of bordes) {
      for (const n of [min, max]) expect(alcanceDePiedra({ ...base, [que]: n }).valido, `${que}=${n}`).toBe(true);
      rechaza({ ...base, [que]: max * 1.001 }); if (min > 0) rechaza({ ...base, [que]: min * .999 });
      for (const raro of [-1, NaN, Infinity, -Infinity, 1e-320]) if (!(raro === 1e-320 && min === 0)) rechaza({ ...base, [que]: raro });
    }
    expect(alcanceDePiedra({ ...base, aire: 0 }).valido).toBe(true);
    for (const angulo of [1.6, -1.6, NaN, Infinity]) rechaza({ ...base, angulo });
  });
  it("si se acaban los pasos no parece que haya aterrizado", () => {
    expect(alcanceDePiedra({ ...base, pasos: 3 })).toEqual(nada);
    expect(vueloDePiedra({ ...base, pasos: 3 }).puntos).toHaveLength(1);
  });
  it("cambiar un resultado que no vale no arruina los siguientes", () => {
    const malo = { ...base, diametro: 0 };
    alcanceDePiedra(malo).valido = true;
    expect(alcanceDePiedra(malo)).toEqual(nada); expect(vueloDePiedra(malo).puntos).toHaveLength(1);
  });
});
