/** Whether she walks as a person does: the bend of her joints through a step against the ones of recorded people, and all that a body does besides moving its legs. */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import datos from "../fixtures/exploradora-esqueleto.json";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { en, GRABADO } from "../../src/scenes/personas/marcha";

const G = 180 / Math.PI;
function paso(suelo: ((x: number, z: number) => number) | null, v: number, z0: number, desde: number, hasta: number) {
  const padres = datos.padres as Record<string, string | null>, j = datos.juntas as unknown as Record<string, [number, number, number]>, o: string[] = [];
  const baja = (x: string) => { o.push(x); for (const h of Object.keys(padres)) if (padres[h] === x) baja(h); }; baja("cadera");
  const c = new Caminante(new Esqueleto(o.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...j[n]!) })))), e = c.e; c.suelo = suelo; c.pos.set(0, suelo?.(0, z0) ?? 0, z0); c.plantar(0, z0, 0);
  const m: { f: number; muslo: number; rodilla: number; tronco: number; hombros: number; pelvis: number; codo: number; v: number; tobillo: number; manoI: number; manoD: number }[] = []; let antes = 0;
  for (let i = 0; i < hasta; i++) {
    c.avanzar(1 / 60, new Vector3(0, 0, -v)); const z = c.alMundo(e.P("cadera").clone()).z, q = (a: string, b: string) => e.P(b).clone().sub(e.P(a));
    if (i > desde) { const a = q("musloD", "piernaD"), b = q("piernaD", "pieD"), t = q("cadera", "cuello"), h = q("musloI", "musloD"), s = q("brazoI", "brazoD"); m.push({ f: (c as unknown as { fase: number }).fase, muslo: Math.atan2(-a.z, -a.y) * G, rodilla: a.angleTo(b) * G, tronco: Math.atan2(-t.z, t.y) * G, hombros: Math.atan2(-s.z, s.x) * G, pelvis: Math.atan2(-h.z, h.x) * G, codo: q("brazoD", "anteD").angleTo(q("anteD", "manoD")) * G, v: (antes - z) * 60 / c.rapidez, tobillo: Math.max(...["I", "D"].map((l) => q(`pierna${l}`, `pie${l}`).angleTo(new Vector3(0, 0, -1).applyQuaternion(e.Q(`pie${l}`))) * G - 90)), manoI: e.P("manoI").z - e.P("brazoI").z, manoD: e.P("manoD").z - e.P("brazoD").z }); }
    antes = z;
  }
  return m;
}
/** How far that bone of theirs is turned at a moment of the step. */
const giro = (h: "pecho" | "cadera", f: number) => { const v = new Vector3(1, 0, 0).applyQuaternion(GRABADO.andar.giro[h]![Math.floor(f * 40) % 40]!); return Math.atan2(-v.z, v.x) * G; };
const abanico = (x: number[]) => Math.max(...x) - Math.min(...x), media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
function parecido(a: number[], b: number[]) { const x = media(a), y = media(b); let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += (v - x) * (b[i]! - y); p += (v - x) ** 2; q += (b[i]! - y) ** 2; }); return s / Math.sqrt(p * q); }

/** The best likeness when the step is let begin a little sooner or later: the game keeps each foot down for as long as the speed asks. */
const casi = (m: { f: number }[], a: number[], g: (f: number) => number) => Math.max(...Array.from({ length: 25 }, (_, i) => parecido(a, m.map((x) => g(x.f + (i - 12) * .01)))));

describe("walks as a person", () => {
  it("the thigh and the knee follow the ones of those people through the whole step", () => {
    const m = paso(null, .8, 0, 200, 480);
    expect(casi(m, m.map((x) => x.muslo), (f) => en(GRABADO.andar.muslo, f))).toBeGreaterThan(.93);
    expect(casi(m, m.map((x) => x.rodilla), (f) => en(GRABADO.andar.rodilla, f))).toBeGreaterThan(.93);
    // The leg goes behind the body to push, and is nearly straight when she passes over it.
    expect(Math.min(...m.map((x) => x.muslo))).toBeLessThan(-7); expect(Math.min(...m.map((x) => x.rodilla))).toBeLessThan(12);
  });
  it("the rest of the body goes along: shoulders and hips turn as theirs do, elbows, and a speed that comes and goes", () => {
    const m = paso(null, .8, 0, 200, 480);
    for (const [h, k] of [["pecho", "hombros"], ["cadera", "pelvis"]] as const) expect(parecido(m.map((x) => x[k]), m.map((x) => giro(h, x.f)))).toBeGreaterThan(.85); expect(abanico(m.map((x) => x.hombros))).toBeGreaterThan(10); expect(abanico(m.map((x) => x.codo))).toBeGreaterThan(8); expect(abanico(m.map((x) => x.v))).toBeGreaterThan(.2);
  });
  it("both hands swing alike, one as the other comes back", () => {
    const m = paso(null, .8, 0, 200, 480), i = m.map((x) => x.manoI), d = m.map((x) => x.manoD); expect(abanico(i)).toBeGreaterThan(.06); expect(Math.abs(abanico(i) / abanico(d) - 1)).toBeLessThan(.15); expect(parecido(i, d)).toBeLessThan(-.6);
  });
  it("no ankle folds more than theirs, neither up nor down a stair", () => {
    const sube = (_: number, z: number) => (z > 0 ? 0 : Math.min(40, Math.floor(-z / .235) + 1) * .12), baja = (_: number, z: number) => (z < 0 ? 0 : Math.min(40, Math.floor(z / .235) + 1) * .12);
    expect(Math.max(...paso(sube, .8, 1, 300, 620).map((x) => x.tobillo))).toBeLessThan(42); expect(Math.max(...paso(baja, .8, 9, 200, 520).map((x) => x.tobillo))).toBeLessThan(42);
  });
  it("up a stair she leans over the foot that takes her weight, and that leg straightens to lift her", () => {
    const m = paso((_, z) => (z > 0 ? 0 : Math.min(40, Math.floor(-z / .235) + 1) * .12), .8, 1, 300, 620), en1 = (a: number, b: number) => media(m.filter((x) => x.f > a && x.f < b).map((x) => x.rodilla));
    expect(media(m.map((x) => x.tronco))).toBeGreaterThan(10); expect(en1(0, .06)).toBeGreaterThan(60); expect(en1(.36, .5)).toBeLessThan(20); expect(abanico(m.map((x) => x.v))).toBeGreaterThan(.35);
  });
});
