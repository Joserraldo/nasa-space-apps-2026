import { Box3, Mesh, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import energyJson from "../../data/layouts/colonies/energy-field.json";
import { createProductionRegistry } from "../../src/kit/pieces";
import { buildVehicleLOD } from "../../src/kit/pieces/mars/rover-truck";
import { paletteUV } from "../../src/materials/atlas";
import { materials } from "../../src/materials/shared";
import { parseColonyLayout } from "../../src/scenes/colony-layout";
import { buildColonyZoneGroup, inspectZoneRenderStats } from "../../src/scenes/colony-zone-loader";
import { triangleCount } from "../../tools/geometry-inspection";
import { inspectGeometry } from "../../tools/validate-pieces";

const registry = createProductionRegistry();

function assertCleanLodHierarchy(lod: ReturnType<typeof buildVehicleLOD>, minNear: number, maxNear: number, label: string) {
  const [nearTris, midTris, farTris] = lod.levels.map(l => triangleCount(l.object));
  expect(nearTris, label).toBeGreaterThanOrEqual(minNear);
  expect(nearTris, label).toBeLessThanOrEqual(maxNear);
  expect(nearTris, label).toBeGreaterThan(midTris);
  expect(midTris, label).toBeGreaterThan(farTris);
  for (const lv of lod.levels) {
    lv.object.traverse(node => {
      if (!(node instanceof Mesh)) return;
      expect(node.material).toBe(materials.M_palette);
      expect(inspectGeometry(node.geometry), label).toEqual([]);
    });
  }
}

describe("T3.6 Zone 1 — Energy pieces and /energy-field budget", () => {
  it("builds NX-06 solar farm array in clean and dusty states with 3 LODs inside 1500..4000", () => {
    for (const state of ["clean", "dusty"] as const) {
      const lod = buildVehicleLOD(registry, "NX-06", { state }, [0, 35, 80]);
      assertCleanLodHierarchy(lod, 1500, 4000, `NX-06/${state}`);
    }

    const clean = registry.build("NX-06", { state: "clean", detail: "near" });
    const dusty = registry.build("NX-06", { state: "dusty", detail: "near" });
    const blueUv = paletteUV("blue");
    const oxideUv = paletteUV("oxide");

    const countUv = (root: typeof clean, uvTarget: readonly [number, number]) => {
      let n = 0;
      root.traverse(node => {
        if (!(node instanceof Mesh)) return;
        const uv = node.geometry.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) {
          if (Math.abs(uv.getX(i) - uvTarget[0]) < 1e-5 && Math.abs(uv.getY(i) - uvTarget[1]) < 1e-5) n += 1;
        }
      });
      return n;
    };

    expect(countUv(clean, blueUv)).toBeGreaterThan(200);
    expect(countUv(clean, oxideUv)).toBe(0);
    expect(countUv(dusty, oxideUv)).toBe(0);
    expect(countUv(dusty, paletteUV("hull"))).toBeGreaterThan(countUv(clean, paletteUV("hull")));
  });

  it("builds NX-07 NASA Kilopower fission reactor with umbrella radiator, buried berm, and 3 LODs inside 1500..4000", () => {
    const lod = buildVehicleLOD(registry, "NX-07", {}, [0, 35, 80]);
    assertCleanLodHierarchy(lod, 1500, 4000, "NX-07");

    const size = new Box3().setFromObject(lod.levels[0].object).getSize(new Vector3());
    expect(size.y).toBeGreaterThan(4.2);
    expect(size.x).toBeGreaterThan(3.6);
  });

  it("builds NX-08 battery bank with parameterized cyan charge meter that rises/falls across 3 LODs inside 1500..4000", () => {
    const cyanUv = paletteUV("cyan");
    const countCyan = (root: ReturnType<typeof registry.build>) => {
      let n = 0;
      root.traverse(node => {
        if (!(node instanceof Mesh)) return;
        const uv = node.geometry.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) {
          if (Math.abs(uv.getX(i) - cyanUv[0]) < 1e-5 && Math.abs(uv.getY(i) - cyanUv[1]) < 1e-5) n += 1;
        }
      });
      return n;
    };

    const cyanByState: Record<string, number> = {};
    for (const charge of ["full", "high", "medium", "low", "critical"] as const) {
      const lod = buildVehicleLOD(registry, "NX-08", { charge }, [0, 35, 80]);
      assertCleanLodHierarchy(lod, 1500, 4000, `NX-08/${charge}`);
      cyanByState[charge] = countCyan(lod.levels[0].object);
    }

    expect(cyanByState.full).toBeGreaterThan(cyanByState.high);
    expect(cyanByState.high).toBeGreaterThan(cyanByState.medium);
    expect(cyanByState.medium).toBeGreaterThan(cyanByState.low);
    expect(cyanByState.low).toBeGreaterThan(cyanByState.critical);

    const lvl90 = countCyan(registry.build("NX-08", { level: 0.9, detail: "near" }));
    const lvl50 = countCyan(registry.build("NX-08", { level: 0.5, detail: "near" }));
    const lvl00 = countCyan(registry.build("NX-08", { level: 0, detail: "near" }));
    expect(lvl90).toBeGreaterThan(lvl50);
    expect(lvl50).toBeGreaterThan(lvl00);
  });

  it("builds NX-09 power substation and cable pylon/tray conduits across 3 LODs inside 1500..4000", () => {
    for (const kind of ["station", "pylon", "tray"] as const) {
      const lod = buildVehicleLOD(registry, "NX-09", { kind }, [0, 35, 80]);
      assertCleanLodHierarchy(lod, 1500, 4000, `NX-09/${kind}`);
    }
  });

  it("validates energy-field.json sublayout compatibility, mandatory GPU instancing, 3 LODs, and <= 50 draw calls", () => {
    const layout = parseColonyLayout(energyJson, registry);
    expect(layout.id).toBe("energy-field");
    expect(layout.placements.length).toBeGreaterThanOrEqual(40);

    const zone = buildColonyZoneGroup(layout, registry);
    const cam = new PerspectiveCamera(42, 16 / 9, 0.15, 60000);
    cam.position.set(-13.4, zone.padHeight + 6.4, 20.3);
    cam.updateMatrixWorld();
    zone.updateLods(cam);

    const stats = inspectZoneRenderStats(zone);
    expect(stats.zoneCalls).toBeLessThanOrEqual(50);
    expect(stats.zoneCalls).toBeLessThanOrEqual(20);
    expect(stats.instancedBatches).toBeGreaterThanOrEqual(8);
    expect(stats.lodGroups).toBeGreaterThanOrEqual(8);

    for (const lod of zone.lods) {
      expect(lod.levels).toHaveLength(3);
      const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
      expect(l0, lod.name).toBeGreaterThanOrEqual(l1);
      expect(l1, lod.name).toBeGreaterThanOrEqual(l2);
    }
  });
});
