import { Mesh, MeshBasicMaterial, Raycaster, Vector3, DoubleSide, BatchedMesh } from "three";
import { describe, expect, it } from "vitest";
import { arena, FORMAS, Pedregal, perfil, tallar, type Banco } from "../../src/scenes/jezero/piedras";
import { leer, rejilla, rocas } from "../../src/scenes/jezero/terreno";

const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z), lista = rocas();

describe("Jezero stones", () => {
  it("has seven shapes or more, each 1 across its widest half and sunk between a quarter and a half", () => {
    expect(FORMAS.length).toBeGreaterThanOrEqual(7);
    for (let f = 0; f < FORMAS.length; f++) {
      const g = tallar(f, 6), p = g.getAttribute("position"); let ancho = 0, bajo = 0, alto = 0;
      for (let i = 0; i < p.count; i++) { ancho = Math.max(ancho, Math.hypot(p.getX(i), p.getZ(i))); bajo = Math.min(bajo, p.getY(i)); alto = Math.max(alto, p.getY(i)); }
      expect(ancho).toBeCloseTo(1, 3);
      const hundida = -bajo / (alto - bajo);
      expect(hundida).toBeGreaterThanOrEqual(.25); expect(hundida).toBeLessThanOrEqual(.5);
    }
  });
  it("has many small ones and few big ones, in families", () => {
    const chicas = lista.filter((r) => r.r <= .13), grandes = lista.filter((r) => r.r > .4);
    expect(chicas.length).toBeGreaterThan(grandes.length * 5);
    const conGrava = grandes.filter((g) => chicas.filter((c) => Math.hypot(c.x - g.x, c.z - g.z) < g.r * 2.5).length >= 3);
    expect(conGrava.length).toBeGreaterThan(grandes.length * .6);
  });
  it("banks sand no steeper than 33 degrees", () => {
    const b: Banco = { x: 0, z: 0, r: .8, giro: 1.3, h: .08, largo: .8, fase: 2, p: perfil(tallar(1, 6)) };
    let pende = 0, donde = [0, 0, 0]; const e = .01;
    for (let x = -3; x < 3; x += .025) for (let z = -3; z < 3; z += .025) {
      const h = arena(b, x, z);
      const s = Math.hypot(arena(b, x + e, z) - h, arena(b, x, z + e) - h) / e; if (s > pende) { pende = s; donde = [x, z, h]; }
    }
    expect(Math.atan(pende) * 180 / Math.PI, `at ${donde}`).toBeLessThan(33);
    expect(arena(b, 0, 0)).toBeGreaterThan(.07);
  });
  it("lets her stand on what is drawn", () => {
    const p = new Pedregal(lista, suelo, new MeshBasicMaterial({ side: DoubleSide }), new MeshBasicMaterial(), (x) => x);
    const chicas = lista.filter((r) => !r.choca && r.r > .08).slice(0, 25), rayo = new Raycaster(), abajo = new Vector3(0, -1, 0);
    for (const r of chicas) {
      p.seguir(r.x, r.z); p.grupo.updateMatrixWorld(true);
      const mallas = p.grupo.children.filter((o): o is BatchedMesh => o instanceof BatchedMesh);
      for (const m of mallas) { m.boundingSphere = null; m.computeBoundingSphere(); }
      rayo.set(new Vector3(r.x, suelo(r.x, r.z) + 3, r.z), abajo);
      const toca = rayo.intersectObjects(mallas, false)[0];
      const dibujado = Math.max(toca ? toca.point.y - suelo(r.x, r.z) : 0, 0);
      expect(Math.abs(p.encima(r.x, r.z) - dibujado)).toBeLessThan(.03);
    }
    expect(p.grupo.children.some((o) => o instanceof Mesh && !(o instanceof BatchedMesh))).toBe(true);
  });
});
