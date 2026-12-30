import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { BANDEJA, cajas, Estructura } from "../../src/scenes/colonia/entrada/estructura";
import { ESCOTILLA, HOJA, MAMPARO, PASO, R, REJILLA } from "../../src/scenes/colonia/entrada/medidas";

const e = new Estructura(new MeshBasicMaterial(), (x) => x), mallas = e.raiz.children as Mesh[];
const vertices: Vector3[] = [];
for (const m of mallas) { const p = m.geometry.getAttribute("position"); for (let i = 0; i < p.count; i++) vertices.push(new Vector3().fromBufferAttribute(p, i)); }

/** Widest angle, in degrees, a leaf can turn before its own body reaches a point of the shell. */
function libre(cual: "afuera" | "adentro"): number {
  const h = ESCOTILLA[cual];
  let tope = HOJA.abierta;
  for (const v of vertices) {
    if (v.y < .004) continue;
    // Seen from the hinge: `u` along the shut leaf, `n` towards the side it opens to.
    const u = (v.x - h.gozne) * -Math.sign(h.gozne), n = (v.z - h.z) * h.hacia, d = Math.hypot(u, n), t = Math.atan2(n, u);
    const medio = Math.sqrt(Math.max(0, HOJA.radio ** 2 - (v.y - PASO.centro) ** 2));
    if (n < .016 || d < Math.abs(h.gozne) - medio || d > Math.abs(h.gozne) + medio) continue;
    if (t > 0 && t < tope) tope = t;
  }
  return tope * 180 / Math.PI;
}

describe("shell of the entrance", () => {
  it("fits its triangle budget", () => {
    const n = mallas.reduce((s, m) => s + (m.geometry.index ?? m.geometry.getAttribute("position")).count / 3, 0);
    console.log("TRIANGLES", n);
    expect(n).toBeLessThanOrEqual(38000);
  });
  it("leaves the swing of both leaves free", () => {
    const a = libre("afuera"), b = libre("adentro");
    console.log("LEAF_FREE_DEGREES", a.toFixed(1), b.toFixed(1));
    expect(a).toBeCloseTo(95, 0);
    // The curved wall and the tunnel door stop the inner leaf before its 95 degrees.
    expect(b).toBeGreaterThan(78);
  });
  it("is walked on at y = 0, grate included", () => {
    e.raiz.updateMatrixWorld(true);
    const rayo = new Raycaster(), abajo = new Vector3(0, -1, 0);
    let arriba = -1, abajoDe = 0;
    for (let x = -1.4957; x <= 1.5; x += .1331) for (let z = -1.5939; z <= 1.7; z += .1173) {
      if (Math.hypot(x, z) > 2.05 || (x < -.8 && z < -.4 && z > -.95) || (Math.abs(x) > .33 && Math.abs(z - MAMPARO.z) < .12)) continue;
      rayo.set(new Vector3(x, .3, z), abajo); const hit = rayo.intersectObjects(mallas)[0];
      const y = hit!.point.y, enRejilla = Math.abs(x - REJILLA.x) < REJILLA.medioX && Math.abs(z - REJILLA.z) < REJILLA.medioZ;
      arriba = Math.max(arriba, y); if (!enRejilla) abajoDe = Math.min(abajoDe, y);
    }
    expect(arriba).toBeLessThanOrEqual(1e-6);
    expect(arriba).toBeGreaterThan(-1e-4);
    expect(abajoDe).toBeGreaterThanOrEqual(-.0121);
  });
  it("gives the tray and the obstacles", () => {
    expect(BANDEJA.y).toBeLessThan(-.08);
    for (const c of cajas()) expect(Math.hypot(c.x, c.z)).toBeLessThan(R);
  });
});
