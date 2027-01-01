/**
 * What an eye calls a glitch, looked for in every frame and in everything she does with her legs: knees that fold more than a knee, feet that do not reach their
 * place, sink, hang or slide, joints that turn at once, and hips that jump.
 */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import datos from "../fixtures/exploradora-esqueleto.json";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";

function nina(): Caminante {
  const padres = datos.padres as Record<string, string | null>, juntas = datos.juntas as unknown as Record<string, [number, number, number]>, orden: string[] = [];
  const bajar = (n: string) => { orden.push(n); for (const h of Object.keys(padres)) if (padres[h] === n) bajar(h); };
  bajar("cadera");
  return new Caminante(new Esqueleto(orden.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...juntas[n]!) }))));
}
/** The steps of the house, going up towards -z from z = 0: seven risers of 12 cm with 23.5 cm of tread, and a porch. */
const escalera = (_x: number, z: number) => (z > 0 ? 0 : Math.min(7, Math.floor(-z / .235) + 1) * .12);
const piedras = (x: number, z: number) => .035 * Math.max(0, Math.sin(x * 9) * Math.sin(z * 7)) + .10 * Math.sin(z * .8);
const G = 180 / Math.PI;
type Medida = Record<"rodilla" | "muslo" | "falta" | "hunde" | "cuelga" | "patina" | "giro" | "salto" | "cadera", { v: number; f: number; de: string }>;

function medir(c: Caminante, guion: (i: number) => { v: Vector3; r?: number }, n: number): Medida {
  const m = Object.fromEntries(["rodilla", "muslo", "falta", "hunde", "cuelga", "patina", "giro", "salto", "cadera"].map((k) => [k, { v: 0, f: 0, de: "" }])) as Medida, e = c.e;
  const pon = (k: keyof Medida, v: number, f: number, de = "") => { if (v > m[k].v) m[k] = { v, f, de }; }, piernas = ["cadera", "musloI", "piernaI", "pieI", "musloD", "piernaD", "pieD"];
  let antes: Vector3[] | null = null, vel: Vector3[] | null = null, giros: ReturnType<typeof turno> | null = null; const firme: (Vector3 | null)[] = [null, null];
  function turno() { return piernas.map((p) => { const i = e.i(p), k = e.padre[i]!; return k < 0 ? e.giro[i]!.clone() : e.giro[k]!.clone().invert().multiply(e.giro[i]!); }); }
  for (let i = 0; i < n; i++) {
    const { v, r } = guion(i); c.avanzar(1 / 60, v, r);
    c.pies.forEach((p, k) => {
      const l = p.lado, a = e.P(`pierna${l}`).clone().sub(e.P(`muslo${l}`)), b = e.P(`pie${l}`).clone().sub(e.P(`pierna${l}`)), que = `${l} ${p.vuela ? "vuela" : "apoya"} ${p.u.toFixed(2)}`;
      pon("rodilla", a.angleTo(b) * G, i, que); pon("muslo", a.angleTo(new Vector3(0, -1, 0)) * G, i, que); pon("falta", c.alMundo(e.P(`pie${l}`).clone()).distanceTo(p.tobillo) * 100, i, que);
      const y0 = -e.R("pieD").y, q = e.Q(`pie${l}`), en = (z: number) => c.alMundo(new Vector3(0, y0, z).applyQuaternion(q).add(e.P(`pie${l}`))), dedos = c.alMundo(new Vector3(0, -e.R("puntaD").y, -.060).applyQuaternion(e.Q(`punta${l}`)).add(e.P(`punta${l}`))), suela = [en(.055), en(-.067), dedos];
      const suelo = (s: Vector3) => (c.suelo ? c.suelo(s.x, s.z) : 0), alturas = suela.map((s) => (s.y - suelo(s)) * 100);
      pon("hunde", -Math.min(...alturas), i, `${que} ${["talon", "bola", "punta"][alturas.indexOf(Math.min(...alturas))]}`); if (!p.vuela && !c.aire) pon("cuelga", Math.min(...alturas), i, que);
      if (p.vuela || c.aire || p.cabeceo < -.02) firme[k] = null; else { const bola = c.alMundo(new Vector3(0, y0 + .022, -.067).applyQuaternion(q).add(e.P(`pie${l}`))); firme[k] ??= bola.clone(); pon("patina", Math.hypot(bola.x - firme[k]!.x, bola.z - firme[k]!.z) * 100, i, que); }
    });
    if (process.env.RASTRO) { const [a, b] = process.env.RASTRO.split("-").map(Number); if (i >= a! && i <= b!) console.log("R", i, `v${c.rapidez.toFixed(2)} y${c.pos.y.toFixed(3)} alto${c.alto.toFixed(2)} b${e.base.y.toFixed(3)} r${c.rumbo.toFixed(2)}`, ...c.pies.map((p) => { const t = c.alCuerpo(p.tobillo.clone()), k = e.P(`pierna${p.lado}`); return `| ${p.lado}${p.vuela ? "v" : "a"} u${p.u.toFixed(2)} cab${p.cabeceo.toFixed(2)} r${p.rumbo.toFixed(2)} t${t.x.toFixed(2)},${t.y.toFixed(2)},${t.z.toFixed(2)} k${k.y.toFixed(2)},${k.z.toFixed(2)} Z${(p.ancla.z / .235).toFixed(2)} M${(p.meta.z / .235).toFixed(2)},${p.meta.y.toFixed(2)} c${p.corrige.toFixed(2)} f${p.falta.toFixed(2)}`; })); }
    const ahora = piernas.map((p) => c.alMundo(e.P(p).clone())), t = turno();
    if (antes) { const w = ahora.map((p, k) => p.clone().sub(antes![k]!)); if (vel) w.forEach((x, k) => pon("salto", x.distanceTo(vel![k]!) * 100, i, piernas[k])); vel = w; pon("cadera", Math.abs(w[0]!.y) * 100, i); }
    if (giros) t.forEach((q, k) => pon("giro", 2 * Math.acos(Math.min(1, Math.abs(q.dot(giros![k]!)))) * G, i, piernas[k])); giros = t; antes = ahora;
  }
  return m;
}
const va = (v: number, a = 0) => new Vector3(-Math.sin(a) * v, 0, -Math.cos(a) * v), quieta = new Vector3();
const PRUEBAS: [string, ((x: number, z: number) => number) | null, [number, number, number], (i: number, c: Caminante) => { v: Vector3; r?: number }, number][] = [
  ["walks", null, [0, 0, 0], () => ({ v: va(.92) }), 300],
  ["trots and stops", null, [0, 0, 0], (i) => ({ v: i < 260 ? va(2.2) : quieta }), 420],
  ["turns every way", null, [0, 0, 0], (i) => ({ v: i < 320 ? va(.92, Math.floor(i / 55) * 2.1) : quieta }), 420],
  ["turns on the spot", null, [0, 0, 0], (i) => ({ v: quieta, r: Math.floor(i / 90) * 1.7 }), 360],
  ["jumps standing", null, [0, 0, 0], (i, c) => { if (i === 30) c.saltar(); return { v: quieta }; }, 180],
  ["jumps trotting", null, [0, 0, 0], (i, c) => { if (i === 160) c.saltar(); return { v: va(2.2) }; }, 360],
  ["goes over stones and slopes", piedras, [0, 0, 0], () => ({ v: va(.92) }), 400],
  ["trots over stones and slopes", piedras, [0, 0, 0], () => ({ v: va(2.2) }), 400],
  ["climbs a stair", escalera, [0, 1.6, 0], () => ({ v: va(.92) }), 420],
  ["comes to a stair trotting", escalera, [0, 4, 0], () => ({ v: va(2.2) }), 480],
  ["climbs at an angle", escalera, [0, 1.2, .3], () => ({ v: va(.92, .35) }), 420],
  ["stops half way up and goes on", escalera, [0, 1, 0], (i) => ({ v: (i > 125 && i < 230) || i > 420 ? quieta : va(.92) }), 500],
  ["starts to climb from beside the first step", escalera, [0, .28, 0], (i) => ({ v: i > 200 ? quieta : va(2.2) }), 260],
  ["starts to climb from beside it, at an angle", escalera, [0, .18, .25], (i) => ({ v: i > 200 ? quieta : va(1.54, .25) }), 260],
  ["goes on, steps back facing the same way, and goes on", null, [0, 0, 0], (i) => ({ v: i % 120 < 60 ? va(.92) : va(.92, Math.PI), r: 0 }), 420],
  ["comes down a stair", escalera, [0, -2.6, Math.PI], (i) => ({ v: i < 330 ? va(.92, Math.PI) : quieta }), 420],
];
describe("moves without a glitch", () => {
  it.each(PRUEBAS)("%s", (nombre, suelo, [x, z, r], guion, n) => {
    const c = nina(); c.suelo = suelo; c.pos.set(x, suelo?.(x, z) ?? 0, z); c.plantar(x, z, r); for (let i = 0; i < 30; i++) c.avanzar(1 / 60, quieta);
    const m = medir(c, (i) => guion(i, c), n);
    if (process.env.VER) console.log(nombre.padEnd(30) + Object.entries(m).map(([k, q]) => `${k} ${q.v.toFixed(1)}@${q.f}(${q.de})`).join("  "));
    expect(m.rodilla.v, "knee, degrees").toBeLessThan(122); expect(m.muslo.v, "thigh, degrees from straight down").toBeLessThan(112); expect(m.falta.v, "foot away from its place, cm").toBeLessThan(.6);
    expect(m.hunde.v, "sole under the ground, cm").toBeLessThan(4.6); expect(m.cuelga.v, "sole over the ground while it carries, cm").toBeLessThan(1); expect(m.patina.v, "slide of a foot that carries, cm").toBeLessThan(.6);
    expect(m.giro.v, "turn of a joint in one frame, degrees").toBeLessThan(25); expect(m.salto.v, "change of speed of a joint, cm in a frame").toBeLessThan(7.5); expect(m.cadera.v, "hips up or down in one frame, cm").toBeLessThan(4.2);
  });
});
// One distance can go well by luck: the foot that meets the first tread, or the stone, is another one each time.
describe("trots up to it from any distance", () => {
  it.each([["a stair", escalera], ["stones and slopes", piedras]] as const)("%s", (_nombre, suelo) => {
    for (const a of [0, .3]) for (let d = 0; d < 17; d++) {
      const c = nina(), x = a ? .4 : 0, z = 2.4 + d * .071, de = `from ${z.toFixed(2)} m, turned ${a}`; c.suelo = suelo; c.pos.set(x, suelo(x, z), z); c.plantar(x, z, a); for (let i = 0; i < 30; i++) c.avanzar(1 / 60, quieta);
      const m = medir(c, () => ({ v: va(2.2, a) }), 330);
      expect(m.falta.v, `foot away from its place, cm, ${de}`).toBeLessThan(.6); expect(m.hunde.v, `sole under the ground, cm, ${de}`).toBeLessThan(4.6); expect(m.cuelga.v, `sole over the ground, cm, ${de}`).toBeLessThan(1); expect(m.salto.v, `change of speed of a joint, cm in a frame, ${de}`).toBeLessThan(7.5);
    }
  });
});
