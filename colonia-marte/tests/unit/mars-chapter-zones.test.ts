import { Box3, Mesh, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import shelterJson from "../../data/layouts/colonies/shelter-bunker.json";
import commsJson from "../../data/layouts/colonies/comms-array.json";
import polarJson from "../../data/layouts/colonies/polar-outpost.json";
import { createProductionRegistry } from "../../src/kit/pieces";
import { buildVehicleLOD } from "../../src/kit/pieces/mars/rover-truck";
import { paletteUV } from "../../src/materials/atlas";
import { materials } from "../../src/materials/shared";
import { parseColonyLayout } from "../../src/scenes/colony-layout";
import { buildColonyZoneGroup, inspectZoneRenderStats } from "../../src/scenes/colony-zone-loader";
import { triangleCount } from "../../tools/geometry-inspection";
import { inspectGeometry } from "../../tools/validate-pieces";

const registry = createProductionRegistry();

function assertCleanLod(lod: ReturnType<typeof buildVehicleLOD>, minNear: number, maxNear: number, label: string) {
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

function countUv(root: ReturnType<typeof registry.build>, uvTarget: readonly [number, number]): number {
  let n = 0;
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const uv = node.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(uv.getX(i) - uvTarget[0]) < 1e-5 && Math.abs(uv.getY(i) - uvTarget[1]) < 1e-5) n += 1;
    }
  });
  return n;
}

describe("T3.6 Zones 2, 3 and 4 — Shelter, Comms and Polar pieces & budgets", { timeout: 25_000 }, () => {
  it("builds NX-10 regolith radiation shelter in closed and cutaway modes across 3 LODs inside 3000..12000", () => {
    for (const mode of ["closed", "cutaway"] as const) {
      const lod = buildVehicleLOD(registry, "NX-10", { mode }, [0, 45, 95]);
      assertCleanLod(lod, 3000, 12000, `NX-10/${mode}`);
    }

    const closed = registry.build("NX-10", { mode: "closed", detail: "near" });
    const cutaway = registry.build("NX-10", { mode: "cutaway", detail: "near" });
    const size = new Box3().setFromObject(closed).getSize(new Vector3());
    expect(size.x).toBeGreaterThan(9.5);
    expect(size.z).toBeGreaterThan(11.5);
    expect(size.y).toBeGreaterThan(4.5);

    expect(countUv(closed, paletteUV("white"))).toBeGreaterThan(200);
    expect(countUv(closed, paletteUV("hull"))).toBeGreaterThan(200);
    expect(countUv(closed, paletteUV("oxide"))).toBe(0);
    expect(countUv(closed, paletteUV("warning"))).toBeGreaterThan(40);
    expect(countUv(cutaway, paletteUV("blue"))).toBeGreaterThan(countUv(closed, paletteUV("blue")));
    expect(countUv(cutaway, paletteUV("cyan"))).toBeGreaterThan(countUv(closed, paletteUV("cyan")));
  });

  it("validates shelter-bunker.json sublayout, mandatory instancing, 3 LODs and <= 50 draw calls", () => {
    const layout = parseColonyLayout(shelterJson, registry);
    expect(layout.id).toBe("shelter-bunker");
    expect(layout.views.map(v => v.id)).toContain("cutaway");

    const zone = buildColonyZoneGroup(layout, registry);
    const cam = new PerspectiveCamera(42, 16 / 9, 0.15, 60000);
    cam.position.set(-14.5, zone.padHeight + 6.2, 26.5);
    cam.updateMatrixWorld();
    zone.updateLods(cam);

    const stats = inspectZoneRenderStats(zone);
    expect(stats.zoneCalls).toBeLessThanOrEqual(50);
    expect(stats.zoneCalls).toBeLessThanOrEqual(18);
    expect(stats.instancedBatches).toBeGreaterThanOrEqual(5);
    for (const lod of zone.lods) {
      expect(lod.levels).toHaveLength(3);
      const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
      expect(l0, lod.name).toBeGreaterThanOrEqual(l1);
      expect(l1, lod.name).toBeGreaterThanOrEqual(l2);
    }
  });

  it("builds NX-11 deep-space primary and guy-wired secondary parabolic dishes across 3 LODs inside 3000..12000", () => {
    for (const role of ["primary", "secondary"] as const) {
      for (const link of ["ok", "conjunction"] as const) {
        const lod = buildVehicleLOD(registry, "NX-11", { role, link }, [0, 48, 100]);
        assertCleanLod(lod, 3000, 12000, `NX-11/${role}/${link}`);
      }
    }

    const okDish = registry.build("NX-11", { role: "primary", link: "ok", detail: "near" });
    const conjDish = registry.build("NX-11", { role: "primary", link: "conjunction", detail: "near" });
    expect(countUv(okDish, paletteUV("cyan"))).toBeGreaterThan(20);
    expect(countUv(okDish, paletteUV("warning"))).toBe(0);
    expect(countUv(conjDish, paletteUV("warning"))).toBeGreaterThan(20);
    expect(countUv(conjDish, paletteUV("cyan"))).toBe(0);
  });

  it("builds NX-12 relay building with screens & link='ok'|'conjunction' switching cyan to amber across 3 LODs", () => {
    for (const link of ["ok", "conjunction"] as const) {
      const lod = buildVehicleLOD(registry, "NX-12", { link }, [0, 45, 95]);
      assertCleanLod(lod, 3000, 12000, `NX-12/${link}`);
    }

    const okRelay = registry.build("NX-12", { link: "ok", detail: "near" });
    const conjRelay = registry.build("NX-12", { link: "conjunction", detail: "near" });
    expect(countUv(okRelay, paletteUV("cyan"))).toBeGreaterThan(80);
    expect(countUv(okRelay, paletteUV("warning"))).toBe(0);
    expect(countUv(conjRelay, paletteUV("warning"))).toBeGreaterThan(80);
    expect(countUv(conjRelay, paletteUV("cyan"))).toBe(0);
  });

  it("validates comms-array.json sublayout, mandatory instancing, 3 LODs and <= 50 draw calls", () => {
    const layout = parseColonyLayout(commsJson, registry);
    expect(layout.id).toBe("comms-array");

    const zone = buildColonyZoneGroup(layout, registry);
    const cam = new PerspectiveCamera(43, 16 / 9, 0.15, 60000);
    cam.position.set(-11.8, zone.padHeight + 7.2, 24.8);
    cam.updateMatrixWorld();
    zone.updateLods(cam);

    const stats = inspectZoneRenderStats(zone);
    expect(stats.zoneCalls).toBeLessThanOrEqual(50);
    expect(stats.zoneCalls).toBeLessThanOrEqual(18);
    expect(stats.instancedBatches).toBeGreaterThanOrEqual(5);
    for (const lod of zone.lods) {
      expect(lod.levels).toHaveLength(3);
      const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
      expect(l0, lod.name).toBeGreaterThanOrEqual(l1);
      expect(l1, lod.name).toBeGreaterThanOrEqual(l2);
    }
  });

  it("builds NX-13 polar ice drill rig with derrick tower, auger, melter/filters and water tanks across 3 LODs", () => {
    const lod = buildVehicleLOD(registry, "NX-13", {}, [0, 48, 100]);
    assertCleanLod(lod, 3000, 12000, "NX-13");

    const rig = lod.levels[0].object;
    const size = new Box3().setFromObject(rig).getSize(new Vector3());
    expect(size.y).toBeGreaterThan(7.2);
    expect(size.x).toBeGreaterThan(8.0);
    expect(countUv(rig, paletteUV("ice"))).toBeGreaterThan(20);
    expect(countUv(rig, paletteUV("teal"))).toBeGreaterThan(80);
  });

  it("builds NX-14 compact polar expedition module on insulated jack-legs across 3 LODs inside 3000..12000", () => {
    const lod = buildVehicleLOD(registry, "NX-14", {}, [0, 45, 95]);
    assertCleanLod(lod, 3000, 12000, "NX-14");

    const mod = lod.levels[0].object;
    const size = new Box3().setFromObject(mod).getSize(new Vector3());
    expect(size.x).toBeGreaterThan(5.8);
    expect(size.z).toBeGreaterThan(5.6);
    expect(countUv(mod, paletteUV("yellow"))).toBeGreaterThan(30);
  });

  it("validates polar-outpost.json on polar biome with AMB-07, rover tracks, instancing, 3 LODs and <= 50 draw calls", () => {
    const layout = parseColonyLayout(polarJson, registry);
    expect(layout.id).toBe("polar-outpost");
    expect(layout.biome).toBe("polar");
    expect(layout.environment).toBe("AMB-07");
    expect(layout.placements.filter(p => p.id === "NX-14")).toHaveLength(2);
    expect(layout.placements.some(p => p.id === "MV-01")).toBe(true);
    expect(layout.placements.some(p => p.id === "NX-03")).toBe(true);

    const zone = buildColonyZoneGroup(layout, registry);
    const cam = new PerspectiveCamera(44, 16 / 9, 0.15, 60000);
    cam.position.set(1.8, zone.padHeight + 5.4, 21.6);
    cam.updateMatrixWorld();
    zone.updateLods(cam);

    const stats = inspectZoneRenderStats(zone);
    expect(stats.zoneCalls).toBeLessThanOrEqual(50);
    expect(stats.zoneCalls).toBeLessThanOrEqual(22);
    expect(stats.instancedBatches).toBeGreaterThanOrEqual(6);
    for (const lod of zone.lods) {
      expect(lod.levels).toHaveLength(3);
      const [l0, l1, l2] = lod.levels.map(lv => triangleCount(lv.object));
      expect(l0, lod.name).toBeGreaterThanOrEqual(l1);
      expect(l1, lod.name).toBeGreaterThanOrEqual(l2);
    }
  });
});
