import { Box3, Mesh, MeshBasicMaterial, Vector3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { Enseres } from "../../src/scenes/colonia/entrada/banco";
import { ALCANCE, MANGUERA_TOPE } from "../../src/scenes/colonia/entrada/limpieza";
import { ARO_CASCO, R } from "../../src/scenes/colonia/entrada/medidas";

const e = new Enseres(new MeshBasicMaterial(), (x) => x);
const puntos = (o: Object3D, cada: (p: Vector3) => void) => {
  o.updateMatrixWorld(true);
  o.traverse((m) => { if (!(m instanceof Mesh)) return; const a = m.geometry.getAttribute("position"), p = new Vector3(); for (let i = 0; i < a.count; i++) cada(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); });
};
const dentro = (o: Object3D) => { let lejos = 0, bajo = 9; puntos(o, (p) => { lejos = Math.max(lejos, Math.hypot(p.x, p.z)); bajo = Math.min(bajo, p.y); }); expect(lejos).toBeLessThanOrEqual(R); expect(bajo).toBeGreaterThanOrEqual(-1e-4); };

describe("entrance: what is used", () => {
  it("never goes through the wall or the floor", () => dentro(e.raiz));
  it("fits in its triangle budget", () => {
    let t = 0; e.raiz.traverse((m) => { if (m instanceof Mesh) t += (m.geometry.index?.count ?? m.geometry.getAttribute("position").count) / 3; });
    expect(t).toBeLessThan(24000);
  });
  it("hangs what she takes at her height", () => {
    for (const o of [e.cepillo, e.boquilla, e.casco]) { expect(o.position.y).toBeGreaterThan(.4); expect(o.position.y).toBeLessThan(1.4); }
  });
  it("keeps the helmet hidden until it is taken off, resting on its pad", () => {
    expect(e.casco.visible).toBe(false); e.casco.updateMatrixWorld(true);
    expect(new Box3().setFromObject(e.casco.children[0]!).min.y).toBeCloseTo(ARO_CASCO.y, 1);
  });
  it("keeps the hose out of floor and wall wherever the nozzle goes, and no longer than it is", () => {
    for (const [x, y, z] of [[.3, .9, .9], [1.9, .05, .5], [1.4, 1.3, 1.2], [-2, .8, -1]] as const) {
      e.boquilla.position.set(x, y, z); expect(e.manguera()).toBeLessThan(MANGUERA_TOPE); dentro(e.limpieza.tubo);
      expect(e.boquilla.position.distanceTo(e.limpieza.salida)).toBeLessThan(ALCANCE + .15);
    }
    e.devolver(e.boquilla); e.manguera(); expect(e.boquilla.position.distanceTo(e.reposo.boquilla.position)).toBeLessThan(1e-6);
  });
  it("leaves the swing of both doors free", () => {
    for (const c of e.cajas()) { expect(Math.abs(c.x - .88)).toBeGreaterThan(c.medioX); expect(c.x < -.5 ? c.z : -1).toBeLessThan(.3); }
  });
});
