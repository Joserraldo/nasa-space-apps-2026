import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import datos from "../fixtures/exploradora-esqueleto.json";
import { Caminante, type Mano } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { BrazosSeguidos, ManosSuaves } from "../../src/scenes/colonia/manos";

const eje = (x: number) => ({ dedos: new Vector3(0, 0, -1), pulgar: new Vector3(x, 0, 0), palma: new Vector3(0, -1, 0) }), palmas = { D: eje(-1), I: eje(1) };
const mano = (x: number, peso = 1): Mano => ({ meta: new Vector3(x, .7, -.2), punto: new Vector3(x, .7, -.25), hueco: new Vector3(), dedos: new Vector3(0, 0, -1), pulgar: new Vector3(x < 0 ? 1 : -1, 0, 0), cierre: .4, oponer: .6, peso });
describe("manos que no saltan", () => {
  it("toma y suelta de a poco, aunque se lo pidan de golpe", () => {
    const q = { manos: { D: null, I: null } as Record<"D" | "I", Mano | null>, palmas }, m = new ManosSuaves(q); let antes = 0, n = 0;
    for (; n < 60; n++) { q.manos.D = mano(.2); m.paso(1 / 60); const p = q.manos.D!.peso!; expect(p - antes).toBeLessThan(.06); antes = p; if (p === 1) break; } expect(n).toBeLessThan(24);
    // Asked for nothing, it goes on where it was until it has let go; nobody has to clear it.
    let k = 0; for (; k < 60 && q.manos.D; k++) { q.manos.D = k % 2 ? q.manos.D : null; m.paso(1 / 60); const p = (q.manos.D as Mano | null)?.peso ?? 0; expect(antes - p).toBeLessThan(.06); antes = p; } expect(k).toBeGreaterThan(10); expect(k).toBeLessThan(24);
  });
  it("cambia de sitio andando, no de un cuadro a otro, y llega justo", () => {
    const q = { manos: { D: null, I: null } as Record<"D" | "I", Mano | null>, palmas }, m = new ManosSuaves(q); for (let i = 0; i < 30; i++) { q.manos.I = mano(-.2); m.paso(1 / 60); }
    let x = q.manos.I!.meta.x; for (let i = 0; i < 30; i++) { q.manos.I = mano(.3); m.paso(1 / 60); expect(Math.abs(q.manos.I.meta.x - x)).toBeLessThan(.05); expect(q.manos.I.pulgar.length()).toBeCloseTo(1); x = q.manos.I.meta.x; } expect(x).toBeCloseTo(.3); expect(q.manos.I!.pulgar.x).toBeCloseTo(-1);
  });
});

describe("brazos que no pegan un tirón cuando el paso se adelanta", () => {
  const nina = () => {
    const padres = datos.padres as Record<string, string | null>, juntas = datos.juntas as unknown as Record<string, [number, number, number]>, orden: string[] = [], bajar = (n: string) => { orden.push(n); for (const h of Object.keys(padres)) if (padres[h] === n) bajar(h); };
    bajar("cadera"); return new Caminante(new Esqueleto(orden.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...juntas[n]!) }))));
  };
  /** She walks, and at one second the walk is brought half a cycle forward, as when a foot is left behind. */
  const anda = (seguidos: boolean) => {
    const c = nina(), b = new BrazosSeguidos(c), va = new Vector3(0, 0, -.6), antes = new Vector3(); let peor = 0; const fin: number[] = [];
    for (let i = 0; i < 120; i++) { if (i === 60) (c as unknown as { fase: number }).fase = ((c as unknown as { fase: number }).fase + .5) % 1; c.avanzar(1 / 60, va); if (seguidos) b.paso(1 / 60); const p = c.palma("D"); if (i > 30) peor = Math.max(peor, p.distanceTo(antes)); antes.copy(p); if (i > 100) fin.push(p.x, p.y, p.z); }
    return { peor, fin };
  };
  it("reparte el tirón, y después el brazo vuelve justo a donde lo lleva el paso", () => {
    const suelto = anda(false), seguido = anda(true);
    expect(suelto.peor).toBeGreaterThan(.08); expect(seguido.peor).toBeLessThan(.05); seguido.fin.forEach((x, i) => expect(x).toBeCloseTo(suelto.fin[i]!, 6));
  });
});
