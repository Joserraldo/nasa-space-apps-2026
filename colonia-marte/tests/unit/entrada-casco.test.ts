import { expect, it } from "vitest";
import { chocar } from "../../src/scenes/jezero/recorrido";
import { borde, cajaHoja, MUROS } from "../../src/scenes/colonia/entrada/lugar";
import { ARO_CASCO, enPared } from "../../src/scenes/colonia/entrada/medidas";
import { cajas } from "../../src/scenes/colonia/entrada/tuberia";

/** The floor she can walk to from a place, with the inner leaf wide open (the bench, far on the other side, is left out). */
function alcanza(x: number, z: number): { x: number; z: number }[] {
  const estorbos = [...MUROS, ...cajas(), cajaHoja("adentro", 1), cajaHoja("afuera", 0)], h = .02, vistos = new Set<string>(), suelo: { x: number; z: number }[] = [], cola = [[Math.round(x / h), Math.round(z / h)]];
  while (cola.length) {
    const [i, j] = cola.pop() as [number, number], p = { x: i * h, z: j * h }; if (vistos.has(`${i},${j}`)) continue; vistos.add(`${i},${j}`);
    chocar(p, [], borde, estorbos); if (Math.hypot(p.x - i * h, p.z - j * h) > .004) continue;
    suelo.push(p); cola.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return suelo;
}
it("behind the open inner leaf there is no way to the helmet, and it is never at hand", () => {
  const rincon = alcanza(1.17, -1.05), casco = enPared(ARO_CASCO.a, .73);
  expect(rincon.length).toBeGreaterThan(500);
  // Acciones.aMano offers it within 1.25 m, a third more when she faces it.
  expect(Math.min(...rincon.map((p) => Math.hypot(p.x - casco.x, p.z - casco.z)))).toBeGreaterThan(1.6);
});
