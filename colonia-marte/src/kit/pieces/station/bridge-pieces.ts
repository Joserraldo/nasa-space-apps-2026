import { Group } from "three";
import { polygonRing } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { screenTypes } from "../../../materials/screens";
import {
  alignBaseCenter, boostVertexLuminance, boxAt, boxCenter, extraScreenMesh, extrudedMesh,
  parseChoice, parseRecord, screenMesh, type PaletteKey,
} from "./helpers";

const flightScreens = ["flight-nav", "flight-telemetry", "flight-systems"] as const;
const kioskScreens = [...screenTypes, ...flightScreens] as const;
interface KioskParams { screen: typeof kioskScreens[number]; accent: "cyan" | "warning" }
function parseKiosk(input: unknown): KioskParams {
  const rec = parseRecord(input, ["screen", "accent"]);
  return {
    screen: parseChoice(rec.screen, kioskScreens, "colony-map"),
    accent: parseChoice(rec.accent, ["cyan", "warning"] as const, "cyan"),
  };
}

const cofferTones = ["cyan", "warm", "bridge"] as const;
interface CofferParams { tone: typeof cofferTones[number] }
function parseCoffer(input: unknown): CofferParams {
  const rec = parseRecord(input, ["tone"]);
  return { tone: parseChoice(rec.tone, cofferTones, "cyan") };
}

export function registerBridgePieces(registry: PieceRegistry): void {
  registry.register<KioskParams>("AT-02", {
    parse: parseKiosk,
    variants: {
      navigation: { screen: "colony-map", accent: "cyan" },
      telemetry: { screen: "communications", accent: "cyan" },
      alert: { screen: "solar-alert", accent: "warning" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ screen, accent }) => {
      const group = new Group();
      const led: PaletteKey = accent;
      // Angled flight-deck / atrium helm pedestal with sculpted white cheeks & tilted screen (v2-t008.20 / INVENTARIO AT-02).
      group.add(boxAt([0.92, 0.09, 0.64], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.74, 0.038, 0.042], led, [0, 0.024, 0.31], 0.005));
      group.add(boxAt([0.74, 0.038, 0.042], led, [0, 0.024, -0.31], 0.005));

      group.add(boxAt([0.72, 0.86, 0.44], "hull", [0, 0.09, -0.02], 0.02, ["bottom"]));
      for (const x of [-0.41, 0.41]) {
        group.add(boxAt([0.12, 0.94, 0.56], "white", [x, 0.09, 0.02], 0.022, ["bottom"]));
        group.add(boxAt([0.04, 0.62, 0.035], led, [x, 0.24, 0.295], 0.006));
      }

      // Forward white armored hood + recessed cyan status bar + matte blue stabilization rail.
      group.add(boxAt([0.94, 0.24, 0.42], "white", [0, 0.84, 0.08], 0.022));
      group.add(boxAt([0.56, 0.075, 0.04], led, [0, 0.91, 0.285], 0.006));
      group.add(boxAt([0.62, 0.026, 0.026], "blue", [0, 0.78, -0.36], 0.006));

      // Tilted operator helm shelf with matte charcoal RHC flight stick (-X right hand) & left throttle slider (+X).
      group.add(boxAt([0.88, 0.07, 0.34], "steelSlate", [0, 0.82, -0.18], 0.016));
      group.add(boxAt([0.11, 0.032, 0.12], "hair", [-0.26, 0.89, -0.22], 0.008));
      const rhc = boxCenter([0.036, 0.11, 0.040], "black", [-0.26, 0.955, -0.22], 0.008);
      rhc.rotation.x = 0.18;
      group.add(rhc, boxCenter([0.046, 0.026, 0.046], "hair", [-0.26, 1.01, -0.21], 0.006));
      group.add(boxAt([0.10, 0.048, 0.13], "steelSlate", [0.26, 0.89, -0.22], 0.01));

      // Sleek slim Crew Dragon glass display panel + matte tactile switch chin (no bulky white hood).
      const display = new Group();
      display.add(boxCenter([0.80, 0.48, 0.045], "gray", [0, 0, 0], 0.012));
      display.add(boxCenter([0.75, 0.43, 0.048], "hair", [0, 0, 0.004], 0.010));
      const vuelo = screen === "flight-nav" || screen === "flight-telemetry" || screen === "flight-systems";
      if (!vuelo) display.add(boxCenter([0.72, 0.34, 0.050], led, [0, 0.038, 0.005], 0.006));
      const ui = vuelo ? extraScreenMesh(0.70, 0.33, screen) : screenMesh(0.68, 0.32, screen);
      ui.position.set(0, 0.042, 0.032);
      display.add(ui);
      // Matte black switch chin with matte hardware controls (zero glowing pastel blocks).
      display.add(boxCenter([0.72, 0.072, 0.022], "black", [0, -0.172, 0.026], 0.005));
      for (const [bx, col] of [[-0.24, "steelSlate"], [-0.08, "steelSlate"], [0.08, "darkGray"], [0.24, "skin"]] as const) {
        display.add(boxCenter([0.055, 0.020, 0.016], col, [bx, -0.172, 0.038], 0.005));
      }
      display.position.set(0, 1.07, -0.02);
      display.rotation.set(-0.56, Math.PI, 0);
      group.add(display);

      return alignBaseCenter(group);
    },
  });

  registry.register<CofferParams>("ST-R03", {
    parse: parseCoffer,
    variants: {
      cyan: { tone: "cyan" },
      warm: { tone: "warm" },
      bridge: { tone: "bridge" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, 0.6, 4], module: 2 },
    },
    build: ({ tone }) => {
      const group = new Group();
      if (tone === "bridge") {
        // Ref 6 sculpted pressurized spacecraft octagonal coffered ceiling: graphite recess, brushed gray structural beams, radial ribs & warm glow!
        group.add(boxAt([4, 0.24, 4], "black", [2, 0.36, 2], 0.012, ["top"]));
        // Perimeter structural transverse beams dropping cleanly to y = 0.00..0.36 flush with surrounding ST-R01 ceilings.
        for (const z of [0.18, 3.82]) {
          group.add(boxAt([4.0, 0.36, 0.36], "gray", [2, 0.0, z], 0.010, ["top"]));
          group.add(boxAt([3.32, 0.06, 0.05], "darkGray", [2, 0.02, z < 2 ? 0.365 : 3.635], 0.006, ["top"]));
        }
        for (const x of [0.18, 3.82]) {
          group.add(boxAt([0.36, 0.36, 3.28], "gray", [x, 0.0, 2], 0.010, ["top"]));
        }
        // Heavy stepped octagonal industrial overhead truss ring (Ref 6 architectural ceiling!).
        const outerOct = extrudedMesh(polygonRing(1.66, 1.24, 8), 0.16, 0.012, "darkGray", [2, 0.26, 2]);
        outerOct.rotation.x = -Math.PI / 2;
        const innerOct = extrudedMesh(polygonRing(1.26, 0.94, 8), 0.12, 0.010, "hull", [2, 0.16, 2]);
        innerOct.rotation.x = -Math.PI / 2;
        group.add(outerOct, innerOct);
        // Recessed bone-white acoustic ceiling baffles spanning the central dome well.
        for (const z of [1.46, 2.00, 2.54]) {
          group.add(boxAt([1.72, 0.05, 0.22], "white", [2, 0.28, z], 0.008, ["top"]));
        }
        // Warm recessed linear practical diffusers tucked along perimeter beam shadow coves.
        for (const z of [0.48, 3.52]) {
          const diffuser = boxAt([2.64, 0.028, 0.09], "white", [2, 0.04, z], 0.006, ["top"]);
          diffuser.geometry = boostVertexLuminance(diffuser.geometry, [2.05, 1.96, 1.82]);
          group.add(diffuser);
        }
        return group;
      }
      const accent: PaletteKey = tone === "cyan" ? "cyan" : "warning";
      // Stepped octagonal coffered bridge ceiling with neutral luminous core & cool slate trim (v2-t003.00 / INVENTARIO ST-R03).
      group.add(boxAt([4, 0.18, 4], "hull", [2, 0.42, 2], 0.024, ["top"]));
      group.add(boxAt([3.68, 0.1, 3.68], "white", [2, 0.32, 2], 0.02, ["top"]));

      const outerOct = extrudedMesh(polygonRing(1.78, 1.36, 8), 0.18, 0.018, "steelSlate", [2, 0.22, 2]);
      outerOct.rotation.x = -Math.PI / 2;
      const midOct = extrudedMesh(polygonRing(1.4, 0.98, 8), 0.18, 0.018, "white", [2, 0.12, 2]);
      midOct.rotation.x = -Math.PI / 2;
      const trimOct = extrudedMesh(polygonRing(1.02, 0.9, 8), 0.055, 0.008, accent, [2, 0.028, 2]);
      trimOct.rotation.x = -Math.PI / 2;
      const innerLight = extrudedMesh(polygonRing(0.88, 0.36, 8), 0.055, 0.008, "white", [2, 0.04, 2]);
      innerLight.geometry = boostVertexLuminance(
        innerLight.geometry,
        tone === "cyan" ? [2.16, 2.18, 2.44] : [2.32, 2.14, 1.92],
      );
      innerLight.rotation.x = -Math.PI / 2;

      group.add(outerOct, midOct, trimOct, innerLight);
      return group;
    },
  });
}
