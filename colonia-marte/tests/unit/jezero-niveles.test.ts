import { readFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";
import { nivel } from "../../src/scenes/jezero/niveles";

interface Glb { nodes: { name: string; mesh?: number }[]; meshes: { primitives: { indices: number }[]; extras?: { niveles: number[] } }[]; accessors: { count: number }[] }
const lee = (n: string): Glb => { const b = readFileSync(`public/models/jezero/${n}.glb`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as Glb; };
/** Triangles of each level, as they are drawn: six wheels from one, and a piece with a single level counts the same in all. */
const suma = (n: string): number[] => { const g = lee(n), t = [0, 0, 0]; for (const q of g.nodes) if (q.mesh !== undefined) { const m = g.meshes[q.mesh]!, uno = g.accessors[m.primitives[0]!.indices]!.count, l = m.extras?.niveles ?? [uno, uno, uno]; for (let i = 0; i < 3; i++) t[i]! += l[i]! / 3 * (q.name === "rueda" ? 6 : 1); } return t; };

describe("levels of the house, the rover and Iris", () => {
  it("says in the file where each level is, with nothing left over; the needle of the dial is not seen from very far", () => {
    for (const n of ["casa", "perseverance", "iris"]) { const g = lee(n); for (const m of g.meshes) { const l = m.extras?.niveles; if (!l) continue; expect(l.reduce((a, b) => a + b, 0)).toBe(g.accessors[m.primitives[0]!.indices]!.count); for (const x of l) { expect(x % 3).toBe(0); } expect(l[0]!).toBeGreaterThan(0); expect(l[0]!).toBeGreaterThanOrEqual(l[1]!); expect(l[1]!).toBeGreaterThanOrEqual(l[2]!); } }
  });
  it("draws half of what there was, or less: they were 409 022 with the house drawn twice", () => {
    const casa = suma("casa"), rover = suma("perseverance"), iris = suma("iris");
    // The rover is parked 37 m from the house, so the worst is the house and Iris near, and it very far.
    expect(casa[0]! + iris[0]! + rover[2]!).toBeLessThan(409_022 / 2); expect(rover[0]! + casa[2]! + iris[0]!).toBeLessThan(409_022 / 2);
  });
  it("goes to a lighter level only when it is off by about a pixel, and does not go to and fro at the edge", () => {
    expect(nivel(1, 720, 44, 0)).toBe(0); expect(nivel(5, 720, 44, 0)).toBe(0); expect(nivel(8, 720, 44, 0)).toBe(1); expect(nivel(37, 720, 44, 0)).toBe(2);
    expect(nivel(8, 1440, 44, 0)).toBe(0); expect(nivel(8, 720, 12, 0)).toBe(0); expect(nivel(37, 720, 44, 0, 2)).toBe(1);
    let d = 1; while (nivel(d, 720, 44, 0) === 0) d += .01; expect(nivel(d - .3, 720, 44, 1)).toBe(1); expect(nivel(d - .3, 720, 44, 0)).toBe(0); expect(nivel(d * .8, 720, 44, 1)).toBe(0);
  });
  it("lights the plates by the house evenly in every level: flat on the ground, the light comes as on something flat", async () => {
    // Without tools/aligerar-exterior.mjs `enderezar` they are off by 25 degrees and a bright cut crosses them; the model as it was made has 5.
    await MeshoptDecoder.ready; const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).read("public/models/jezero/casa.glb");
    const n = d.getRoot().listNodes().find((x) => x.getName() === "frente")!, m = n.getMesh()!, p = m.listPrimitives()[0]!, P = p.getAttribute("POSITION")!, N = p.getAttribute("NORMAL")!, I = p.getIndices()!.getArray()!, W = n.getWorldMatrix(), s = Math.hypot(W[0], W[1], W[2]); let de = 0;
    for (const largo of m.getExtras().niveles as number[]) {
      let caras = 0;
      for (let i = de; i < de + largo; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => P.getElement(I[i + k]!, []).map((x) => x * s)) as [number[], number[], number[]]; if (Math.max(a[1]!, b[1]!, c[1]!) + W[13] > .2) continue;
        const u = b.map((x, k) => x - a[k]!), v = c.map((x, k) => x - a[k]!), g = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], l = Math.hypot(...g); if (l / 2 < .05 || g[1]! / l < .999) continue;
        const z = [0, 1, 2].map((k) => N.getElement(I[i + k]!, [])), w = [0, 1, 2].map((j) => z[0]![j]! + z[1]![j]! + z[2]![j]!); caras++; expect(Math.acos(Math.min(1, w[1]! / Math.hypot(...w))) * 180 / Math.PI).toBeLessThan(6);
      }
      expect(caras).toBeGreaterThan(5); de += largo;
    }
  });
});
