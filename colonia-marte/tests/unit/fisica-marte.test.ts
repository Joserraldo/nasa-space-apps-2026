import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { arenaDeRueda, caer, colgar, crearCuerpo, flotar, GRAVEDAD, largoDeBarra, levantar, lugar, lugarDeNudo, tenderCable, velocidadDeCaida, type Cuerpo, type Mota, type Piso, type Punto3 } from "../../src/game/fisica-marte";
import { G_MARTE } from "../../src/scenes/personas/andar";
import { medirFisica } from "./helpers/fisica-antes";

/** Las fórmulas de estas pruebas se escriben aquí con su propio número, para no comparar el código consigo mismo. */
const g = 3.71, CUADROS = [30, 60, 144], SEMILLAS = Array.from({ length: 200 }, (_, i) => i + 1);
const azarDe = (s: number) => { let k = (s * 7919) % 2147483646 + 1; return () => (k = (k * 16807) % 2147483647) / 2147483647; };
const cerca = (sale: number, debe: number, tope = .02) => expect(Math.abs(sale - debe) / Math.abs(debe), `${sale} contra ${debe}`).toBeLessThan(tope);
const correr = (segundos: number, fps: number, paso: (dt: number) => void) => { const n = Math.round(segundos * fps); for (let i = 0; i < n; i++) paso(1 / fps); };
/** Repite hasta que se cumpla, con un tope: si algo no termina nunca, la prueba falla en vez de colgarse. */
const hastaQue = (listo: () => boolean, paso: () => void, tope: number) => { let n = 0; while (!listo()) { paso(); if (++n > tope) throw new Error(`no terminó en ${tope} pasos`); } return n; };
const lejos = (a: Punto3, b: Punto3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const LLAVE = { rebote: .4, roce: .5 };

describe("la gravedad está en un solo lugar", () => {
  it("es la de Marte, y nadie más la escribe", () => {
    expect(GRAVEDAD).toBe(3.71);
    // `personas/` no se toca (COLONIA-REAL.md §6): guarda su copia, y aquí se vigila que sea la misma.
    expect(G_MARTE).toBe(GRAVEDAD);
    const escriben = readdirSync("src", { recursive: true, encoding: "utf8" }).map((p) => p.replaceAll("\\", "/")).filter((p) => /\.tsx?$/.test(p) && !p.startsWith("kit/"))
      .filter((p) => /(?:\bG\w*|GRAV\w*)\s*=\s*3\.7\d*|[*/]\s*3\.71\b/.test(readFileSync(`src/${p}`, "utf8")));
    expect(escriben.sort()).toEqual(["game/fisica-marte.ts", "scenes/personas/andar.ts"]);
  });
  it("lo que ya existía da los mismos números que antes, uno por uno", () => {
    const antes = JSON.parse(readFileSync("tests/fixtures/fisica-antes.json", "utf8")) as Record<string, number[]>, ahora = medirFisica();
    expect(Object.keys(ahora)).toEqual(Object.keys(antes));
    for (const [que, v] of Object.entries(antes)) {
      expect(ahora[que], que).toHaveLength(v.length);
      v.forEach((x, i) => expect(Math.abs(ahora[que]![i]! - x), `${que}[${i}]`).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(x))));
    }
  }, 30000);
});

describe("algo que cae y rebota", () => {
  it.each(CUADROS)("a %i cuadros por segundo cae desde 1 m en 0,73 s y cada rebote sube lo que debe", (fps) => {
    const c = crearCuerpo({ y: 1 }), e = .6, llega = Math.sqrt(2 * g), picos: number[] = []; let golpes = 0, sube = 0, t = 0;
    hastaQue(() => golpes >= 4, () => {
      const n = caer(c, 0, 1 / fps, { rebote: e, roce: 0 }); t += 1 / fps;
      // Desde el golpe hasta el final del cuadro perdió velocidad: eso dice en qué momento del cuadro tocó.
      if (n && !golpes) cerca(t - (e * llega - c.vy) / g, Math.sqrt(2 / g)); else if (n) picos.push(sube);
      if (n) { golpes += n; sube = 0; } sube = Math.max(sube, c.y + Math.max(0, c.vy) ** 2 / (2 * g));
    }, 5 * fps);
    expect(picos.length).toBeGreaterThan(1); picos.forEach((p, i) => cerca(p, e ** (2 * (i + 1))));
  });
  it("tarda lo justo en quedarse quieto: la suma de todos los rebotes", () => {
    const c = crearCuerpo({ y: 1 }), e = .5, n = hastaQue(() => c.quieto, () => caer(c, 0, 1e-3, { rebote: e, roce: .5 }), 5000);
    cerca(n * 1e-3, Math.sqrt(2 / g) * (1 + e) / (1 - e)); expect(c.y).toBe(0);
  });
  it("resbala lo que dice el roce, y en una cuesta baja solo si es bastante empinada", () => {
    const c = crearCuerpo({ vx: 1.2, apoyado: true }); correr(6, 60, (dt) => caer(c, 0, dt, LLAVE)); expect(c.quieto).toBe(true); cerca(c.x, 1.2 ** 2 / (2 * .5 * g));
    const cuesta = (grados: number): Piso => (x) => -x * Math.tan(grados * Math.PI / 180);
    const poca = crearCuerpo({ apoyado: true }); correr(2, 60, (dt) => caer(poca, cuesta(20), dt, LLAVE)); expect(poca.quieto).toBe(true); expect(poca.x).toBe(0);
    const mucha = crearCuerpo({ apoyado: true }), a = 40 * Math.PI / 180; correr(1, 60, (dt) => caer(mucha, cuesta(40), dt, LLAVE)); cerca(mucha.x / Math.cos(a), g * (Math.sin(a) - .5 * Math.cos(a)) / 2);
  });
  it("cada golpe la frena de costado según lo fuerte que pega, y nunca la hace volver", () => {
    // Impulso de Coulomb: lo que pierde de costado es el roce por lo que cambia de arriba abajo, 0,5 × (1 + 0,4) × 2 m/s.
    const c = crearCuerpo({ vx: 3, vy: -2 }); expect(caer(c, 0, 1e-6, LLAVE)).toBe(1); cerca(c.vx, 3 - .5 * 1.4 * 2); cerca(c.vy, .8);
    const d = crearCuerpo({ vx: .5, vy: -2 }); caer(d, 0, 1e-6, LLAVE); expect(d.vx).toBe(0);
  });
  it("tirada cuesta arriba se frena, y al volver el roce cambia de lado", () => {
    // Cuesta de 45° con roce 0,9: sube frenada por g(sen + roce·cos) y baja tirada por g(sen - roce·cos).
    const q = Math.SQRT1_2, sube = g * q * 1.9, baja = g * q * .1, v = 1, t = 2, ida = v * v / (2 * sube), vuelta = baja * (t - v / sube) ** 2 / 2;
    for (const fps of [2, ...CUADROS]) { const c = crearCuerpo({ vx: -v * q, vy: v * q, apoyado: true }); correr(t, fps, (dt) => caer(c, (x) => -x, dt, { rebote: 0, roce: .9 })); cerca(c.x / q, vuelta - ida); expect(c.apoyado).toBe(true); }
  });
  it("en una cuesta recta nunca se despega, por empinada que sea", () => {
    for (const s of SEMILLAS) { const r = azarDe(s), m = 3 * r(), v = 3 * r() - 1.5, c = crearCuerpo({ vx: v, vy: -m * v, apoyado: true }); for (let i = 0; i < 60; i++) { caer(c, (x) => -m * x, 1 / 60, { rebote: 0, roce: r() }); expect(c.apoyado, `semilla ${s}`).toBe(true); } }
  });
  it("no atraviesa una piedra angosta aunque vaya rápido, a ningún ritmo", () => {
    const piedra: Piso = (x) => .06 * Math.exp(-(((x - .5) / .02) ** 2));
    for (const fps of [2, ...CUADROS]) { const c = crearCuerpo({ y: .05, vx: 4 }), m: Mota = { x: 0, y: .05, z: 0, vx: 4, vy: 0, vz: 0, cae: .001, quieta: false }; correr(.5, fps, (dt) => { caer(c, piedra, dt, { rebote: .3, roce: .5 }); flotar(m, piedra, dt, { x: 4, y: 0, z: 0 }); }); expect(c.x, `${fps}`).toBeLessThan(.5); expect(m.quieta).toBe(true); expect(m.x).toBeLessThan(.5); }
  });
  it("si el piso se le va de abajo, vuela", () => {
    const loma: Piso = (x) => -4 * Math.max(0, x) ** 2, c = crearCuerpo({ vx: 2, apoyado: true }); caer(c, loma, .2, { rebote: 0, roce: 0 }); expect(c.apoyado).toBe(false); cerca(c.y, -g / 2 * .2 ** 2); cerca(c.x, .4);
  });
  it("200 tiros al azar terminan en el mismo lugar a 30, 60 y 144, nunca bajo el piso y nunca con más energía", () => {
    const loma: Piso = (x, z) => .12 * Math.sin(1.3 * x) * Math.cos(1.1 * z);
    for (const s of SEMILLAS) for (const piso of [0, loma] as Piso[]) {
      const r = azarDe(s), de = { x: 4 * r() - 2, y: .3 + 1.5 * r(), z: 4 * r() - 2, vx: 3 * r() - 1.5, vy: 3 * r() - 1, vz: 3 * r() - 1.5 }, m = { rebote: .1 + .5 * r(), roce: .3 + .5 * r() }, h = (c: Cuerpo) => c.y - (typeof piso === "number" ? piso : piso(c.x, c.z));
      const fin = CUADROS.map((fps) => {
        const c = crearCuerpo(de); let e = Infinity, bajo = 0, gana = 0; const punto: Punto3[] = [];
        for (let i = 0; i < 6 * fps; i++) { caer(c, piso, 1 / fps, m); const f = g * c.y + (c.vx ** 2 + c.vy ** 2 + c.vz ** 2) / 2; gana = Math.max(gana, f - e); e = f; bajo = Math.min(bajo, h(c)); if ((i + 1) % (fps / 2) === 0) punto.push({ x: c.x, y: c.y, z: c.z }); }
        expect(bajo).toBeGreaterThan(-1e-6); expect(gana, `semilla ${s}`).toBeLessThan(2e-3); return { c, punto };
      });
      const camino = Math.hypot(de.vx, de.vy, de.vz) * Math.sqrt(2 * de.y / g) + de.y;
      for (const o of fin) { expect(o.c.quieto, `semilla ${s}`).toBe(true); o.punto.forEach((p, i) => expect(lejos(p, fin[1]!.punto[i]!), `semilla ${s}, medio segundo ${i}`).toBeLessThan(.02 * camino)); }
    }
  }, 30000);
  it("un cuadro de medio segundo da lo mismo que treinta chicos", () => {
    for (const s of SEMILLAS) {
      const r = azarDe(s), de = { y: 2 * r(), vx: 4 * r() - 2, vy: 8 * r() - 5, vz: r() }, a = crearCuerpo(de), b = crearCuerpo(de);
      for (let k = 0; k < 8; k++) { caer(a, 0, .5, LLAVE); for (let i = 0; i < 30; i++) caer(b, 0, 1 / 60, LLAVE); expect(a.y).toBeGreaterThanOrEqual(0); expect(lejos(a, b), `semilla ${s}`).toBeLessThan(.01); }
    }
  });
});

describe("algo que cuelga", () => {
  /** Periodo de un péndulo que se abre `ang`, por la media aritmético-geométrica: vale también para vaivenes grandes. */
  const periodo = (largo: number, ang: number) => { let a = 1, b = Math.cos(ang / 2); for (let i = 0; i < 8; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return 2 * Math.PI * Math.sqrt(largo / g) / a; };
  const mide = (largo: number, ang: number, fps: number) => { const c = { x: ang, v: 0 }, pasa: number[] = []; let t = 0; hastaQue(() => pasa.length >= 5, () => { const x = c.x; colgar(c, largo, 1 / fps, 0); t += 1 / fps; if (x * c.x < 0) pasa.push(t - Math.abs(c.x / (c.x - x)) / fps); }, 60 * fps); return (pasa[4]! - pasa[0]!) / 2; };
  it.each(CUADROS)("a %i cuadros por segundo va al compás de su largo, 1,63 veces más lento que en la Tierra", (fps) => {
    for (const largo of [.25, .84, 2]) for (const ang of [.05, .6, 1.5]) cerca(mide(largo, ang, fps), periodo(largo, ang), .01);
    cerca(mide(.84, .05, fps) / (2 * Math.PI * Math.sqrt(.84 / 9.81)), 1.63);
    cerca(mide(largoDeBarra(.3), .05, fps), 2 * Math.PI * Math.sqrt(2 * .3 / (3 * g)));
  });
  it("sin freno no gana ni pierde energía; con freno se apaga lo que dice la fórmula", () => {
    const c = { x: 1.2, v: 0 }, e = () => c.v ** 2 / 2 + g * (1 - Math.cos(c.x)), e0 = e(); correr(60, 30, (dt) => colgar(c, 1, dt, 0)); cerca(e(), e0, .001);
    const d = { x: .05, v: 0 }, k = .4, w = Math.sqrt(g - k * k / 4), t = 5; correr(t, 60, (dt) => colgar(d, 1, dt, k)); expect(Math.abs(d.x - .05 * Math.exp(-k * t / 2) * (Math.cos(w * t) + k / (2 * w) * Math.sin(w * t)))).toBeLessThan(.05 * .02);
  });
  it("200 vaivenes al azar dan lo mismo a 30, 60, 144 y con cuadros de medio segundo", () => {
    for (const s of SEMILLAS) { const r = azarDe(s), largo = .15 + 2 * r(), de = { x: 3 * r() - 1.5, v: 3 * r() - 1.5 }, k = .5 * r(), fin = [...CUADROS, 2].map((fps) => { const c = { ...de }; correr(6, fps, (dt) => colgar(c, largo, dt, k)); return c; }); for (const c of fin) expect(Math.abs(c.x - fin[1]!.x), `semilla ${s}`).toBeLessThan(.01); }
  });
  it("ni lo más corto se descontrola, y un cable casi tirante se queda quieto", () => {
    for (const largo of [.0011, .005, .02]) { const c = { x: .5, v: 0 }, e0 = g / largo * (1 - Math.cos(.5)); correr(10, 2, (dt) => colgar(c, largo, dt, 0)); cerca(c.v ** 2 / 2 + g / largo * (1 - Math.cos(c.x)), e0, .001); }
    const t = tenderCable({ x: 0, y: 0, z: 0 }, { x: .1, y: 0, z: 0 }, .1000000002), c = { x: .05, v: 0 }; colgar(c, t.largo, .5, 0); expect(c.x).toBe(0);
  });
  it("con los 16 tramos de siempre, un cable mide lo que mide si las puntas están separadas un quinto de su largo", () => {
    for (const s of SEMILLAS) { const r = azarDe(s), l = .5 + 3 * r(), a = { x: l * (.2 + .6 * r()), y: l * (.5 * r() - .25), z: 0 }, c = tenderCable({ x: 0, y: 0, z: 0 }, a, l), p = c.nudos.map((_, i) => lugarDeNudo(c, i)); cerca(p.slice(1).reduce((q, x, i) => q + lejos(x, p[i]!), 0), l); expect(lejos(p[16]!, a)).toBeLessThan(1e-9); }
  });
  it("un cable flojo toma la curva de su peso: mide lo que mide, toca los dos enchufes y tira parejo", () => {
    for (const s of SEMILLAS) {
      const r = azarDe(s), de = { x: r(), y: 2 * r(), z: r() }, a = { x: de.x + .5 + 3 * r(), y: 2 * r(), z: de.z - 2 * r() }, recta = lejos(de, a), mideCable = recta * (1.02 + .8 * r()), c = tenderCable(de, a, mideCable, 200), p = c.nudos.map((_, i) => lugarDeNudo(c, i));
      expect(lejos(p[0]!, de)).toBeLessThan(1e-6); expect(lejos(p[200]!, a)).toBeLessThan(1e-6);
      cerca(p.slice(1).reduce((l, q, i) => l + lejos(q, p[i]!), 0), mideCable, .001);
      // En una cuerda que solo tira a lo largo, la parte horizontal del tirón es la misma en todos lados y la vertical crece con el peso que lleva: la pendiente crece igual en cada tramo.
      const h = Math.hypot(a.x - de.x, a.z - de.z), m = p.slice(1).map((q, i) => (q.y - p[i]!.y) / Math.hypot(q.x - p[i]!.x, q.z - p[i]!.z)), da = (m[199]! - m[0]!) / 199;
      if (h > .3 * recta) for (let i = 1; i < 200; i += 20) cerca(m[i]! - m[i - 1]!, da, .02);
      const q = c.nudos.map((_, i) => lugarDeNudo(c, i, .8)); cerca(q.slice(1).reduce((l, x, i) => l + lejos(x, q[i]!), 0), mideCable, .001);
    }
  });
  it("un cable poco flojo se hamaca como una bolita a 4/5 de lo que cae; uno tirante, nada", () => {
    // Poco flojo es una parábola: el cuadrado de lo que cae, promediado, da 8/15 de la flecha; lo que cae, 2/3.
    const c = tenderCable({ x: 0, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }, 2.02, 200), flecha = Math.max(...c.nudos.map((n) => n.d)); cerca(c.largo, .8 * flecha);
    const t = tenderCable({ x: 0, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }, 1.9), p = { x: .3, v: 1 }; expect(t.largo).toBe(0); expect(lugarDeNudo(t, 8).y).toBe(1); colgar(p, t.largo, 1 / 60); expect(p).toEqual({ x: 0, v: 0 });
  });
});

describe("la arena sube en arco y cae", () => {
  it("la de un pie sube v²/2g, y llega 2,6 veces más lejos que en la Tierra", () => {
    for (const f of levantar(0, 0, 0, 0, azarDe(3))) { const arriba = lugar({ ...f, t: f.cae / 2 }), cae = lugar({ ...f, t: 99 }); cerca(arriba.y, f.vy ** 2 / (2 * g)); expect(cae.y).toBeCloseTo(0, 9); const l = Math.hypot(f.vx, f.vz) * 2 * f.vy; cerca(Math.hypot(cae.x - f.x, cae.z - f.z), l / g); cerca((l / g) / (l / 9.81), 2.644); }
  });
  it("la de una rueda sale hacia atrás si patina, para el otro lado marcha atrás, y nada si no gira", () => {
    const rueda = { x: 1, y: .2, z: 2, rumbo: 0, avanza: .3, borde: .9, radio: .235, ancho: .1 }, fr = arenaDeRueda(rueda, azarDe(1), 400); let atras = 0;
    for (const q of fr) { expect(q.vy).toBeGreaterThan(0); expect(Math.hypot(q.vz + .3, q.vy)).toBeLessThanOrEqual(.9 + 1e-9); expect(lugar({ ...q, t: 99 }).y).toBeCloseTo(.2, 9); expect(q.z).toBeGreaterThan(2); if (q.vz > 0) atras++; }
    expect(atras).toBeGreaterThan(300);
    for (const q of arenaDeRueda({ ...rueda, avanza: -.3, borde: -.9 }, azarDe(1), 50)) { expect(q.vy).toBeGreaterThan(0); expect(q.z).toBeLessThan(2); }
    // Con el azar en cero se suelta a 0,15 rad y toma la mitad del giro: -0,3 de avance, más 0,45 en la dirección del borde.
    const [q] = arenaDeRueda(rueda, () => 0, 1), [b] = arenaDeRueda({ ...rueda, avanza: -.3, borde: -.9 }, () => 0, 1); cerca(q!.vz, -.3 + .45 * Math.cos(.15)); cerca(q!.vy, .45 * Math.sin(.15)); cerca(b!.vz, -q!.vz); cerca(b!.vy, q!.vy);
    expect(arenaDeRueda({ ...rueda, borde: 0 }, azarDe(1))).toEqual([]);
  });
  it("ningún grano queda flotando: 200 ruedas al azar, y todos abajo en menos de dos segundos", () => {
    for (const s of SEMILLAS) { const r = azarDe(s), y = r() - .5; for (const q of arenaDeRueda({ x: 0, y, z: 0, rumbo: 6 * r(), avanza: 2 * r() - 1, borde: 3 * r() - 1.5, radio: .1 + .4 * r(), ancho: .2 * r() }, r)) { expect(Number.isFinite(q.cae)).toBe(true); expect(q.cae).toBeLessThan(2); expect(lugar({ ...q, t: 2 }).y).toBeCloseTo(y, 9); for (let t = 0; t < q.cae; t += .05) expect(lugar({ ...q, t }).y).toBeGreaterThan(y - 1e-9); } }
  });
});

describe("el polvo fino tarda en bajar", () => {
  const mota = (micras: number, d: Partial<Mota> = {}): Mota => ({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, cae: velocidadDeCaida(micras * 1e-6), quieta: false, ...d });
  it("baja a lo que calculó NASA Kennedy: 0,0005 m/s con 1 micra y 0,007 con 10 (NTRS 20110014016, p. 9)", () => {
    // Publican una sola cifra: se compara con ese redondeo, y aparte con su fórmula. La corrección que dan para 1 micra es «aproximadamente 15»; su propia fórmula da 14,4.
    expect(Number(velocidadDeCaida(1e-6).toPrecision(1))).toBe(.0005); expect(Number(velocidadDeCaida(10e-6).toPrecision(1))).toBe(.007);
    expect(Math.abs(1 + 8.5 * (1.15 + .479 * Math.exp(-.92 / 8.5)) - 15)).toBeLessThan(1);
    for (const micras of [1, 3, 10, 30, 100, 200]) { const a = micras * 1e-6 / 2, kn = 8.5 * .5 / (micras / 2), corr = 1 + kn * (1.15 + .479 * Math.exp(-.92 / kn)); cerca(velocidadDeCaida(2 * a), 2 * 2300 * g * a * a * corr / (9 * 1.37e-5)); }
  });
  it.each(CUADROS)("a %i cuadros por segundo, desde 1 m una mota de 10 micras tarda más de dos minutos", (fps) => {
    const m = mota(10), t = hastaQue(() => m.quieta, () => flotar(m, 0, 1 / fps), 400 * fps) / fps; cerca(t, 1 / velocidadDeCaida(10e-6)); expect(t).toBeGreaterThan(120); expect(m.y).toBe(0);
  });
  it("el viento la lleva; una mota de 150 micras tirada sigue lo que dan las cuentas hechas de a pasitos", () => {
    const m = mota(3), v = { x: 2, y: 0, z: 0 }; correr(5, 60, (dt) => flotar(m, -99, dt, v)); cerca(m.x, 10); expect(m.y).toBeGreaterThan(.98);
    // Aparte: cada centésima de milisegundo, la gravedad la acelera y el aire la frena en proporción a su velocidad respecto del viento.
    const p = mota(150, { vx: .5, vy: 1 }), k = g / p.cae, viento = { x: -1, y: 0, z: 0 }, h = 1e-5; let x = 0, y = 1, vx = .5, vy = 1; for (let i = 0; i < 40000; i++) { vx -= k * (vx + 1) * h; vy -= (g + k * vy) * h; x += vx * h; y += vy * h; }
    correr(.4, 60, (dt) => flotar(p, -99, dt, viento)); cerca(p.x, x); cerca(p.y, y);
  });
  it("200 motas al azar dan lo mismo a 30, 60, 144 y con cuadros de medio segundo, sin atravesar el piso", () => {
    const loma: Piso = (x, z) => .1 * Math.sin(x) * Math.cos(z);
    for (const s of SEMILLAS) {
      const r = azarDe(s), de = mota(1 + 150 * r(), { y: .2 + r(), vx: 2 * r() - 1, vy: 2 * r() - .5, vz: 2 * r() - 1 }), viento = { x: 2 * r() - 1, y: 0, z: 2 * r() - 1 };
      const fin = [...CUADROS, 2].map((fps) => { const m = { ...de }; correr(5, fps, (dt) => { flotar(m, loma, dt, viento); expect(m.y - .1 * Math.sin(m.x) * Math.cos(m.z)).toBeGreaterThan(-1e-6); }); return m; });
      for (const m of fin) expect(lejos(m, fin[1]!), `semilla ${s}`).toBeLessThan(.02);
    }
  });
});

it("un cuadro que no es un tiempo no rompe nada ni se queda pensando", () => {
  for (const dt of [0, -1, NaN, Infinity]) {
    const c = crearCuerpo({ vx: 1, apoyado: true }), p = { x: .1, v: 0 }, m: Mota = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, cae: 0, quieta: false };
    caer(c, 0, dt, { rebote: .5, roce: 0 }); colgar(p, 1, dt); flotar(m, 0, dt); for (const v of [c.x, c.y, c.vx, p.x, p.v, m.x, m.y, m.vy]) expect(Number.isFinite(v)).toBe(true);
  }
  expect(velocidadDeCaida(0)).toBe(0); for (const n of [0, -3, NaN]) for (const q of tenderCable({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1.2, n).nudos) expect(Number.isFinite(q.a + q.d)).toBe(true);
});
