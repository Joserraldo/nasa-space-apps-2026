import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { deFrente, enHoja } from "../../src/scenes/colonia/entrada/lugar";
import { ESCOTILLA, PASO } from "../../src/scenes/colonia/entrada/medidas";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { enRueda } from "../../src/scenes/personas/rueda";
import nina from "../../src/scenes/personas/nina.json";

const { padres, juntas } = nina as unknown as { padres: Record<string, string | null>; juntas: Record<string, [number, number, number]> };
const esqueleto = () => { const orden: string[] = [], pon = (n: string) => { if (orden.includes(n)) return; const p = padres[n]; if (p) pon(p); orden.push(n); }; Object.keys(juntas).forEach(pon); return new Esqueleto(orden.map((nombre) => ({ nombre, padre: padres[nombre] ?? null, reposo: new Vector3(...juntas[nombre]!) }))); };

describe("a door is worked by a body that stands", () => {
  it("one hand always has hold of the wheel, and what has hold goes with it", () => {
    for (let g = 0; g < 9; g += .01) {
      const a = (["D", "I"] as const).map((l) => enRueda(l, g)), b = (["D", "I"] as const).map((l) => enRueda(l, g + .01));
      expect(Math.min(a[0]!.retira, a[1]!.retira)).toBeLessThan(.02);
      a.forEach((x, i) => { if (x.retira === 0 && b[i]!.retira === 0) expect(b[i]!.an - x.an).toBeCloseTo(.01, 5); });
    }
  });
  it("the leaf turns on the pin it is drawn with: its wheel stays as far from it, open or shut", () => {
    for (const c of ["afuera", "adentro"] as const) { const e = ESCOTILLA[c], pin = new Vector3(e.gozne, PASO.centro, e.z + e.hacia * .07); const r = (a: number) => enHoja(c, a, .88, .205, PASO.centro, new Vector3()).distanceTo(pin); for (const a of [.3, .6, 1]) expect(r(a)).toBeCloseTo(r(0), 5); expect(Number.isFinite(deFrente(c, 1))).toBe(true); }
  });
  it("pulled sideways and backwards with her face to one place, her hips never sink and no foot stays nailed behind", () => {
    let s = 5; const al = () => (s = s * 48271 % 2147483647) / 2147483647;
    for (let n = 0; n < 60; n++) {
      const q = new Caminante(esqueleto()); q.plantar(0, 0, 0); const va = new Vector3(); for (let i = 0; i < 20; i++) q.avanzar(1 / 60, va); const alto = q.e.P("cadera").y;
      for (let k = 0; k < 5; k++) { const a = al() * 6.28, encara = al() * 6.28; va.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.6); for (let i = 0; i < 70; i++) { q.avanzar(1 / 60, va, encara); expect(alto - q.e.P("cadera").y, `walk ${n}`).toBeLessThan(.18); } }
      va.set(0, 0, 0); for (let i = 0; i < 90; i++) q.avanzar(1 / 60, va); for (const p of q.pies) expect(Math.hypot(p.ancla.x - q.pos.x, p.ancla.z - q.pos.z)).toBeLessThan(.16);
    }
  });
});
