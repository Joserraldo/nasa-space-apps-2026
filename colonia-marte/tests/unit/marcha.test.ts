/** Whether she walks as a person does: the bend of her joints through a step against the mean curves of healthy gait, and all that a body does besides moving its legs. */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import datos from "../fixtures/exploradora-esqueleto.json";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { ANDAR, en } from "../../src/scenes/personas/marcha";

const G = 180 / Math.PI;
function paso(suelo: ((x: number, z: number) => number) | null, v: number, z0: number, desde: number, hasta: number) {
  const padres = datos.padres as Record<string, string | null>, j = datos.juntas as unknown as Record<string, [number, number, number]>, o: string[] = [];
  const baja = (x: string) => { o.push(x); for (const h of Object.keys(padres)) if (padres[h] === x) baja(h); }; baja("cadera");
  const c = new Caminante(new Esqueleto(o.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...j[n]!) })))), e = c.e; c.suelo = suelo; c.pos.set(0, suelo?.(0, z0) ?? 0, z0); c.plantar(0, z0, 0);
  const m: { f: number; muslo: number; rodilla: number; tronco: number; hombros: number; pelvis: number; codo: number; v: number }[] = []; let antes = 0;
  for (let i = 0; i < hasta; i++) {
    c.avanzar(1 / 60, new Vector3(0, 0, -v)); const z = c.alMundo(e.P("cadera").clone()).z, q = (a: string, b: string) => e.P(b).clone().sub(e.P(a));
    if (i > desde) { const a = q("musloD", "piernaD"), b = q("piernaD", "pieD"), t = q("cadera", "cuello"), h = q("musloI", "musloD"), s = q("brazoI", "brazoD"); m.push({ f: (c as unknown as { fase: number }).fase, muslo: Math.atan2(-a.z, -a.y) * G, rodilla: a.angleTo(b) * G, tronco: Math.atan2(-t.z, t.y) * G, hombros: Math.atan2(-s.z, s.x) * G, pelvis: Math.atan2(-h.z, h.x) * G, codo: q("brazoD", "anteD").angleTo(q("anteD", "manoD")) * G, v: (antes - z) * 60 / c.rapidez }); }
    antes = z;
  }
  return m;
}
const abanico = (x: number[]) => Math.max(...x) - Math.min(...x), media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
function parecido(a: number[], b: number[]) { const x = media(a), y = media(b); let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += (v - x) * (b[i]! - y); p += (v - x) ** 2; q += (b[i]! - y) ** 2; }); return s / Math.sqrt(p * q); }

describe("walks as a person", () => {
  it("the thigh and the knee follow the curves of healthy gait through the whole step", () => {
    const m = paso(null, .8, 0, 200, 480);
    expect(parecido(m.map((x) => x.muslo), m.map((x) => en(ANDAR.muslo, x.f)))).toBeGreaterThan(.93);
    expect(parecido(m.map((x) => x.rodilla), m.map((x) => en(ANDAR.rodilla, x.f)))).toBeGreaterThan(.93);
    // The leg goes behind the body to push, and is nearly straight when she passes over it.
    expect(Math.min(...m.map((x) => x.muslo))).toBeLessThan(-7); expect(Math.min(...m.map((x) => x.rodilla))).toBeLessThan(12);
  });
  it("the rest of the body goes along: shoulders against hips, elbows, and a speed that comes and goes", () => {
    const m = paso(null, .8, 0, 200, 480);
    expect(parecido(m.map((x) => x.hombros), m.map((x) => x.pelvis))).toBeLessThan(-.6); expect(abanico(m.map((x) => x.hombros))).toBeGreaterThan(10); expect(abanico(m.map((x) => x.codo))).toBeGreaterThan(15); expect(abanico(m.map((x) => x.v))).toBeGreaterThan(.2);
  });
  it("up a stair she leans over the foot that takes her weight, and that leg straightens to lift her", () => {
    const m = paso((_, z) => (z > 0 ? 0 : Math.min(40, Math.floor(-z / .235) + 1) * .168), .8, 1, 300, 620), en1 = (a: number, b: number) => media(m.filter((x) => x.f > a && x.f < b).map((x) => x.rodilla));
    expect(media(m.map((x) => x.tronco))).toBeGreaterThan(10); expect(en1(0, .06)).toBeGreaterThan(60); expect(en1(.36, .5)).toBeLessThan(20); expect(abanico(m.map((x) => x.v))).toBeGreaterThan(.35);
  });
});
