import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { aLaVista } from "../../src/scenes/colonia/comun/vista";

describe("the ring points the way", () => {
  // She is two metres ahead of the camera, which looks to -z.
  const camara = new PerspectiveCamera(50, .5, .1, 100); camara.position.set(0, 1.4, 2); camara.updateMatrixWorld(true); const ella = new Vector3(0, 0, 0), ve = (x: number, z: number) => aLaVista(camara, new Vector3(x, .7, z), ella);
  const alta = ve(0, 0).y;
  it("to what is behind, downwards and on its side", () => {
    const f = ve(0, 9); expect(f.x).toBeCloseTo(.5, 9); expect(f.y).toBeCloseTo(1, 9); const d = ve(1, 8), i = ve(-1, 8); expect(d.x).toBeGreaterThan(.52); expect(i.x).toBeCloseTo(1 - d.x, 9); expect(d.y).toBeCloseTo(1, 9);
  });
  it("to what is out of the picture, on the line from her to it", () => {
    for (let a = 0; a < 6.28; a += .1) for (const lejos of [2.5, 6, 20]) {
      const x = lejos * Math.sin(a), z = lejos * Math.cos(a), v = ve(x, z); if (v.x > 0 && v.x < 1 && v.y < 1 || z < 2.1) continue;
      // Pixels to the side and down, against metres to the side and back.
      const u = (v.x - .5) * camara.aspect, w = v.y - alta, l = Math.hypot(u, w); expect((u * x + w * z) / l / lejos, `${a}`).toBeGreaterThan(.99);
    }
  });
  it("and does not jump as things come round into the picture", () => {
    let antes = ve(0, 8); for (let a = 0; a < 6.29; a += .01) { const v = ve(8 * Math.sin(a), 8 * Math.cos(a)); expect(Math.hypot(v.x - antes.x, v.y - antes.y), `${a}`).toBeLessThan(.12); antes = v; }
  });
  it("what is in the picture is told where it is seen", () => { const v = ve(0, -6); expect(v.x).toBeCloseTo(.5, 9); expect(v.y).toBeGreaterThan(.5); expect(v.y).toBeLessThan(.7); });
});
