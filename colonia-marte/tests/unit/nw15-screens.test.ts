import { Mesh, PlaneGeometry } from "three";
import { describe, expect, it } from "vitest";
import rawBridge from "../../data/layouts/rooms/nw-15.json";
import rawComms from "../../data/layouts/rooms/nw-13.json";
import { parseRoomLayout } from "../../src/catalog/layout";
import { createProductionRegistry } from "../../src/kit/pieces";
import { bridgeLevel, bridgeScreenTypes } from "../../src/materials/nw15-screens";
import { screenGeometry } from "../../src/materials/screens";
import { materials } from "../../src/materials/shared";

describe("NW15 · cockpit screens", () => {
  it("uses valid dedicated Canvas variants without changing the neighbouring comms room", () => {
    const registry = createProductionRegistry();
    const bridge = parseRoomLayout(rawBridge, registry);
    const comms = parseRoomLayout(rawComms, registry);
    expect(bridge.pieces.find(piece => piece.id === "CR-01")?.params?.mode).toBe("transit");
    const screens = bridge.pieces.flatMap(({ params }) => params?.screen ? [params.screen] : []);
    for (const type of bridgeScreenTypes) expect(screens).toContain(type);
    expect(comms.pieces.some(piece => String(piece.params?.screen).startsWith("nw15-") || piece.params?.mode === "transit")).toBe(false);
  });

  it("mounts navigation, systems and radio on the three panels of the existing console material", () => {
    const registry = createProductionRegistry();
    const piece = registry.build("CR-01", { mode: "transit" }, true);
    const uvSignature = (mesh: Mesh) => Array.from(mesh.geometry.getAttribute("uv").array).slice(0,8);
    const screens: Mesh[] = [];
    piece.traverse(object => { if (object instanceof Mesh && object.material === materials.M_screen) screens.push(object); });
    expect(screens.map(uvSignature)).toEqual(bridgeScreenTypes.slice(0,3).map(type =>
      uvSignature(new Mesh(screenGeometry(new PlaneGeometry(), type))),
    ));
  });

  it("clamps game values without inventing a reading for the design-only room preview", () => {
    expect(bridgeLevel(undefined)).toBeUndefined();
    expect(bridgeLevel(NaN)).toBeUndefined();
    expect(bridgeLevel(-1)).toBe(0);
    expect(bridgeLevel(20.6)).toBe(21);
    expect(bridgeLevel(105)).toBe(100);
  });
});
