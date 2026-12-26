import { describe, expect, it } from "vitest";
import { cargas, Inflado, TRABAJO } from "../../src/scenes/jezero/inflado";
import { DS, NS, NU, Tela } from "../../src/scenes/jezero/tela";

const dt = 1 / 60;
/** In how many places the threads of the cloth cut a face of it that is not next to them. */
function cruces(P: Float32Array): number {
  const C = .11, G = new Map<number, number[]>(), T: number[][] = [], id = (i: number, j: number) => j * NU + i, v = (k: number) => [P[k * 3]!, P[k * 3 + 1]!, P[k * 3 + 2]!], celda = (x: number, y: number, z: number) => x * 1e6 + y * 1e3 + z;
  for (let j = 0; j < NS - 1; j++) for (let i = 0; i < NU - 1; i++) T.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), i, j], [id(i, j), id(i + 1, j + 1), id(i, j + 1), i, j]);
  T.forEach((q, n) => { const [a, b, c] = [v(q[0]!), v(q[1]!), v(q[2]!)], r = [0, 1, 2].map((k) => [Math.floor(Math.min(a[k]!, b[k]!, c[k]!) / C), Math.floor(Math.max(a[k]!, b[k]!, c[k]!) / C)]); for (let x = r[0]![0]!; x <= r[0]![1]!; x++) for (let y = r[1]![0]!; y <= r[1]![1]!; y++) for (let z = r[2]![0]!; z <= r[2]![1]!; z++) { const k = celda(x, y, z); if (!G.has(k)) G.set(k, []); G.get(k)!.push(n); } });
  const resta = (a: number[], b: number[]) => a.map((x, k) => x - b[k]!), por = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!], punto = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!; let n = 0;
  for (let j = 0; j < NS - 1; j++) for (let i = 0; i < NU - 1; i++) for (const fin of [id(i + 1, j), id(i, j + 1)]) {
    const A = v(id(i, j)), D = resta(v(fin), A), M = A.map((x, k) => Math.floor((x + D[k]! / 2) / C));
    for (const m of G.get(celda(M[0]!, M[1]!, M[2]!)) ?? []) {
      const q = T[m]!; if (Math.abs(q[3]! - i) < 3 && Math.abs(q[4]! - j) < 3) continue; const V = v(q[0]!), e1 = resta(v(q[1]!), V), e2 = resta(v(q[2]!), V), H = por(D, e2), det = punto(e1, H); if (Math.abs(det) < 1e-12) continue;
      const S = resta(A, V), u = punto(S, H) / det, Q = por(S, e1), w = punto(D, Q) / det, z = punto(e2, Q) / det; if (u >= 0 && w >= 0 && u + w <= 1 && z > 0 && z < 1) { n++; break; }
    }
  }
  return n;
}
describe("the cloth of the house", () => {
  it("full, it holds about fifty cubic metres and stays as it was drawn", () => {
    const t = new Tela(); expect(t.cabe).toBeGreaterThan(45); expect(t.cabe).toBeLessThan(55);
    const p0 = t.pos.slice(); t.aire = t.cabe * 1.05; t.rigidez = 1; for (let i = 0; i < 90; i++) t.paso(dt);
    let lejos = 0; for (let i = 0; i < p0.length; i += 3) lejos = Math.max(lejos, Math.hypot(t.pos[i]! - p0[i]!, t.pos[i + 1]! - p0[i + 1]!, t.pos[i + 2]! - p0[i + 2]!)); expect(lejos).toBeLessThan(.12);
  });
  it("comes folded, waits for the air, is lifted by it, gets its shape and only then is filled to live in", () => {
    const h = new Inflado().preparar(), t = h.tela, m0 = t.medidas(), v0 = t.volumen; expect(m0.fondo).toBeGreaterThan(-1); expect(v0).toBeLessThan(t.cabe * .3);
    for (let i = 0; i < 60; i++) h.paso(dt, false); expect(Math.abs(t.medidas().fondo - m0.fondo)).toBeLessThan(.4);
    let s = 0, trabas = 0, antes = false, tendida = 0, sube = 0; while (!h.llena && s < 90) { h.paso(dt, h.tendida || s % 2.4 < 1.5); s += dt; if (h.trabada && !antes) trabas++; antes = h.trabada; if (!h.tendida) { tendida = s; expect(h.vida).toBe(0); } if (Math.abs(s - 5) < .01) sube = t.volumen; }
    expect(sube).toBeGreaterThan(v0 * 1.6); expect(h.vida).toBe(TRABAJO); expect(s).toBeGreaterThan(18); expect(s).toBeLessThan(60); expect(s - tendida).toBeGreaterThan(4); expect(t.medidas().fondo).toBeLessThan(-3); expect(trabas).toBeLessThan(4);
    for (let k = 0; k < NU * NS * 3; k++) expect(Number.isFinite(t.pos[k]!)).toBe(true);
  }, 60000);
  it("never goes through itself, stretches or jumps while it opens", () => {
    const h = new Inflado().preparar(), t = h.tela, P = t.pos; let antes = P.slice(), salto = 0, peor = 0, estira = 0; expect(cruces(P)).toBeLessThan(10);
    for (let f = 1; f <= 780; f++) {
      h.paso(dt, h.tendida || f % 150 < 96); for (let o = 0; o < P.length; o += 3) salto = Math.max(salto, Math.hypot(P[o]! - antes[o]!, P[o + 1]! - antes[o + 1]!, P[o + 2]! - antes[o + 2]!)); antes = P.slice();
      if (f % 30 === 0) { peor = Math.max(peor, cruces(P)); for (let k = NU; k < NU * NS; k++) { const a = k * 3, b = a - NU * 3; estira = Math.max(estira, Math.hypot(P[a]! - P[b]!, P[a + 1]! - P[b + 1]!, P[a + 2]! - P[b + 2]!) / DS); } }
    }
    // The first bag, a crumpled heap, cut itself in 940 places.
    expect(peor).toBeLessThan(40); expect(estira).toBeLessThan(1.4); expect(salto).toBeLessThan(.09);
  }, 60000);
  it("the straps it is drawn with would hold it four times over, as NASA asks of cloth", () => {
    // Vectran of 6,000 and 12,500 pounds for each inch of width, along the house and round it (Valle, Litteken and Jones, 2019).
    const c = cargas(TRABAJO), pulgada = .0254, libra = 4.448; expect(c.tapa / 9807).toBeGreaterThan(50); expect(6000 * libra * (.060 / pulgada) / c.larga).toBeGreaterThan(4); expect(12500 * libra * (.062 / pulgada) / c.aro).toBeGreaterThan(4);
  });
});
