import { describe, expect, it } from "vitest";
import { inventoryIds } from "../../src/kit/inventory";
import { createProductionRegistry } from "../../src/kit/pieces";
import { buildVehicleLOD } from "../../src/kit/pieces/mars/rover-truck";
import { triangleCount } from "../../tools/geometry-inspection";

const NON_KIT_INVENTORY_IDS = new Set([
  // Environment presets (WS2)
  "AMB-01", "AMB-02", "AMB-03", "AMB-04", "AMB-05", "AMB-06", "AMB-07", "AMB-08",
  // Continuous terrain & sky shaders (WS2)
  "MT-T01", "MT-T02", "MT-T03", "MT-S01", "MT-S02",
  // Blender character variation axes & human GLBs (WS6)
  "CH-01", "CH-02", "CH-03", "CH-04", "CH-05", "CH-06", "CH-07", "CH-08", "CH-10",
  // Room layout IDs (WS5, not PieceRegistry single meshes; NW-18 also names the orbital satellite)
  "NW-01", "NW-02", "NW-03", "NW-04", "NW-05", "NW-06", "NW-07", "NW-08", "NW-09", "NW-10",
  "NW-11", "NW-12", "NW-13", "NW-14", "NW-15", "NW-16", "NW-17", "NW-19",
]);

describe("complete INVENTARIO.md kit coverage and remaining vehicles/turret", () => {
  it("registers 100% of all 3D kit pieces declared in docs/INVENTARIO.md", () => {
    const registry = createProductionRegistry();
    const registered = new Set(registry.entries().map(entry => entry.id));
    const missing = [...inventoryIds].filter(id => !NON_KIT_INVENTORY_IDS.has(id) && !registered.has(id));
    expect(missing).toEqual([]);
    expect(registered.size).toBe(161);
  });

  it("builds MV-02 6x6 armored rover with 6 rotatable child wheels and 3 descending LODs", () => {
    const registry = createProductionRegistry();
    const rover = registry.build("MV-02", { detail: "near" }, true);
    const wheels = rover.children.filter(child => child.name.startsWith("wheel_"));
    expect(wheels).toHaveLength(6);
    for (const wheel of wheels) {
      wheel.rotation.x = 0.5;
      expect(wheel.rotation.x).toBe(0.5);
    }

    const lod = buildVehicleLOD(registry, "MV-02", {}, [0, 20, 45]);
    const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
    expect(l0).toBeGreaterThan(l1);
    expect(l1).toBeGreaterThan(l2);
  });

  it("builds 3 strictly descending LODs for MV-04, MV-05, MV-06, MV-07, MV-08 and MI-08", () => {
    const registry = createProductionRegistry();
    for (const id of ["MV-04", "MV-05", "MV-06", "MV-07", "MV-08", "MI-08"]) {
      const lod = buildVehicleLOD(registry, id, {}, [0, 22, 50]);
      const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
      expect(l0, `${id} near > middle`).toBeGreaterThan(l1);
      expect(l1, `${id} middle > far`).toBeGreaterThan(l2);
    }
  });
});
