import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import c4Json from "../../data/layouts/colonies/c4.json";
import c5Json from "../../data/layouts/colonies/c5.json";
import c5PolarJson from "../../data/layouts/colonies/c5-polar.json";
import finalJson from "../../data/layouts/colonies/final.json";
import pilotJson from "../../data/layouts/colonies/exterior-pilot.json";
import { existe, traducir } from "../../src/game/i18n";
import { SALAS } from "../../src/game/salas";
import { createProductionRegistry } from "../../src/kit/pieces";
import { parseColonyLayout } from "../../src/scenes/colony-layout";
import { buildColonyZoneGroup, inspectZoneRenderStats } from "../../src/scenes/colony-zone-loader";

const ROOMS_DIR = resolve(__dirname, "../../data/layouts/rooms");

describe("Campaign 3D room and exterior coverage (C1–Final)", () => {
  it("registers all 20 interior room layouts in SALAS with valid bilingual labels", () => {
    const roomFiles = readdirSync(ROOMS_DIR)
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.replace(/\.json$/, ""))
      .sort();
    expect(roomFiles).toHaveLength(20);

    const registeredScenarios = new Set<string>(Object.values(SALAS).map((sala) => sala.escenario));
    for (const roomId of roomFiles) {
      expect(registeredScenarios.has(roomId), `Missing room in SALAS: ${roomId}`).toBe(true);
    }

    for (const [id, sala] of Object.entries(SALAS)) {
      for (const key of [sala.nombre, sala.area, sala.objeto]) {
        for (const lang of ["en", "es"] as const) {
          expect(existe(key, lang), `${id}: missing ${lang} key ${key}`).toBe(true);
          const text = traducir(lang, key);
          expect(text.trim().length, `${id}: empty ${lang} key ${key}`).toBeGreaterThan(0);
          expect(text.trim().split(/\s+/).length, `${id}: >12 words ${lang} ${key}`).toBeLessThanOrEqual(12);
          expect(text, `${id}: Easy-mode digit in ${lang} ${key}`).not.toMatch(/\d/);
        }
      }
    }
  });

  it("registers all campaign chapter exteriors and specialized zones in SALAS", () => {
    const registeredScenarios = new Set<string>(Object.values(SALAS).map((sala) => sala.escenario));
    for (const exteriorId of [
      "colonia-c2", "colonia-c3", "colonia-c4", "colonia-c5", "colonia-polo", "colonia-final",
      "zona-energia", "zona-refugio", "zona-comunicaciones",
    ]) {
      expect(registeredScenarios.has(exteriorId), `Missing exterior scenario in SALAS: ${exteriorId}`).toBe(true);
    }
  });

  it("includes marked C4 rescue route and beacons monotonically through C5 and Final", () => {
    const registry = createProductionRegistry();
    const c4 = parseColonyLayout(c4Json, registry);
    const c5 = parseColonyLayout(c5Json, registry);
    const fin = parseColonyLayout(finalJson, registry);
    const pilot = parseColonyLayout(pilotJson, registry);

    expect(c4.placements.filter((p) => p.id === "NX-03").length).toBeGreaterThanOrEqual(2);
    expect(c4.placements.filter((p) => p.id === "MI-02").length).toBeGreaterThanOrEqual(10);
    expect(c4.placements.some((p) => p.id === "MI-11")).toBe(true);
    expect(c5.placements).toEqual(expect.arrayContaining(c4.placements));
    expect(fin.placements).toEqual(expect.arrayContaining(c5.placements));
    expect(fin.placements).toEqual(pilot.placements);

    const pad = registry.build("MI-07", { detail: "near", edgeLights: true });
    expect(pad.getObjectByName("NX-02 runway edge")).toBeDefined();
  });

  it("upgrades c5-polar.json to the full polar expedition outpost within zone draw-call budget", () => {
    const registry = createProductionRegistry();
    const polar = parseColonyLayout(c5PolarJson, registry);
    expect(polar.id).toBe("c5-polar");
    expect(polar.biome).toBe("polar");
    expect(polar.environment).toBe("AMB-07");
    expect(polar.name).not.toContain("Â");

    const ids = new Set(polar.placements.map((p) => p.id));
    for (const required of ["NX-13", "NX-14", "MI-07", "NX-03", "MV-01", "NX-08", "NX-11", "MI-06"]) {
      expect(ids.has(required), `Missing ${required} in c5-polar.json`).toBe(true);
    }
    expect(polar.placements.filter((p) => p.id === "NX-03").length).toBeGreaterThanOrEqual(2);

    const zone = buildColonyZoneGroup(polar, registry);
    try {
      const stats = inspectZoneRenderStats(zone);
      expect(stats.zoneCalls).toBeLessThanOrEqual(50);
      expect(stats.instancedBatches).toBeGreaterThan(0);
    } finally {
      zone.dispose();
    }
  }, 25_000);
});
