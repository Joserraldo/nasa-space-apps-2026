import { describe, expect, it } from "vitest";
import c2Json from "../../data/layouts/colonies/c2-inicio.json";
import pilotJson from "../../data/layouts/colonies/exterior-pilot.json";
import { createProductionRegistry } from "../../src/kit/pieces";
import { parseColonyLayout } from "../../src/scenes/colony-layout";
import {
  createMarsExteriorDynamics, MARS_GRAVITY, sampleWindSpeed, weatherProfileFor,
} from "../../src/scenes/mars-dynamics";

describe("Mars exterior real-time dynamics", () => {
  it("models Martian gravity and stronger storm winds than clear Jezero day", () => {
    expect(MARS_GRAVITY).toBeCloseTo(3.71, 2);
    const day = weatherProfileFor("AMB-04", "jezero");
    const storm = weatherProfileFor("AMB-06", "jezero");
    const night = weatherProfileFor("AMB-08", "jezero");
    expect(sampleWindSpeed(2.5, storm)).toBeGreaterThan(sampleWindSpeed(2.5, day) * 2);
    expect(sampleWindSpeed(2.5, day)).toBeGreaterThan(sampleWindSpeed(2.5, night));
  });

  it("anchors anemometer rotor and aviation strobes cleanly on Chapter 2 layout and accelerates during storm", () => {
    const registry = createProductionRegistry();
    const layout = parseColonyLayout(c2Json, registry);
    const dyn = createMarsExteriorDynamics(layout, registry, { biome: "jezero", seed: 42 }, "AMB-04");
    expect(dyn.state.rotorCount).toBe(1);
    expect(dyn.state.beaconCount).toBe(5); // 1 MI-05 spire strobe + 4 MI-07 approach strobes
    expect(dyn.state.cryoVentCount).toBe(0);

    for (let i = 0; i < 30; i++) dyn.update(1 / 30);
    const dayOmega = dyn.state.anemometerOmega;
    expect(dayOmega).toBeGreaterThan(2);

    dyn.setWeather("AMB-06");
    for (let i = 0; i < 60; i++) dyn.update(1 / 30);
    expect(dyn.state.anemometerOmega).toBeGreaterThan(dayOmega * 1.8);
    dyn.dispose();
  });

  it("attaches cryogenic wind-sheared vent plumes on full exterior colony MI-10 tanks", () => {
    const registry = createProductionRegistry();
    const layout = parseColonyLayout(pilotJson, registry);
    const dyn = createMarsExteriorDynamics(layout, registry, { biome: "jezero", seed: 42 }, "AMB-04");
    expect(dyn.state.rotorCount).toBeGreaterThanOrEqual(1);
    expect(dyn.state.cryoVentCount).toBeGreaterThanOrEqual(1);
    expect(dyn.group.getObjectByName("mars-saltation-grains")).toBeDefined();
    expect(dyn.group.getObjectByName("mars-wind-ribbons")).toBeDefined();
    expect(dyn.group.getObjectByName("mars-dust-devil")).toBeDefined();
    expect(dyn.group.getObjectByName("mars-cryo-vent-plume")).toBeDefined();
    dyn.update(0.05);
    dyn.dispose();
  });
});
