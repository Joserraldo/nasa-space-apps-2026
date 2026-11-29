import { Group, Mesh } from "three";
import { chamferBox, pipeRun, polygonRing, polygonShape, truncatedIcosa } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  weldedColoredGeometry,
  type PaletteKey,
} from "./helpers";
import { buildPolarIceModule, type PolarModuleMode } from "./polar-pieces";

const coreModes = ["nominal", "rationing"] as const;
export type EnergyCoreMode = typeof coreModes[number];

export interface EnergyCoreParams {
  mode: EnergyCoreMode;
}

export function parseEnergyCore(input: unknown): EnergyCoreParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, coreModes, "nominal") };
}

const electrolyzerModes = ["oxygen", "recycler", "drillBase", "melter", "iceTank", "pipeArch"] as const;
export type ElectrolyzerMode = typeof electrolyzerModes[number];

export interface ElectrolyzerParams {
  mode: ElectrolyzerMode;
}

export function parseElectrolyzer(input: unknown): ElectrolyzerParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, electrolyzerModes, "oxygen") };
}

export function registerColonySystemPieces(registry: PieceRegistry): void {
  registry.register<EnergyCoreParams>("NW-09-A", {
    parse: parseEnergyCore,
    variants: {
      nominal: { mode: "nominal" },
      rationing: { mode: "rationing" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const accent: PaletteKey = mode === "nominal" ? "cyan" : "warning";
      const statusLed: PaletteKey = mode === "nominal" ? "doorOpen" : "warning";

      // 1. Heavy Octagonal Containment Plinth (`Ø 1.88 m`) with cool slate frame & floor-graze LED ring
      const subBase = extrudedMesh(polygonShape(0.94, 10), 0.10, 0.016, "steelSlate", [0, 0.05, 0]);
      subBase.rotation.x = -Math.PI / 2;
      const baseGlow = extrudedMesh(polygonRing(0.96, 0.88, 10), 0.042, 0.006, accent, [0, 0.024, 0]);
      baseGlow.rotation.x = -Math.PI / 2;
      const deck = extrudedMesh(polygonShape(0.86, 10), 0.14, 0.020, "white", [0, 0.17, 0]);
      deck.rotation.x = -Math.PI / 2;
      const innerWell = extrudedMesh(polygonRing(0.66, 0.44, 10), 0.06, 0.010, "hull", [0, 0.26, 0]);
      innerWell.rotation.x = -Math.PI / 2;
      group.add(subBase, baseGlow, deck, innerWell);

      // 2. Luminous Central Plasma/Power Column + Translucent M_glass Containment + M_hologram Field Core
      const lowerCore = extrudedMesh(polygonShape(0.28, 10), 1.92, 0.016, accent, [0, 1.22, 0]);
      lowerCore.rotation.x = -Math.PI / 2;
      group.add(lowerCore);

      const glassVessel = new Mesh(chamferBox(0.74, 1.78, 0.74, 0.08), materials.M_glass);
      glassVessel.position.set(0, 1.22, 0);
      group.add(glassVessel);

      const holoOrb = new Mesh(truncatedIcosa(0.32), materials.M_hologram);
      holoOrb.position.set(0, 1.24, 0);
      group.add(holoOrb);

      // 3. Three Stepped/Tilted Magnetic Containment Torus Rings (`INVENTARIO NW-09-A: cilindro emisivo con anillos`)
      const ringSpecs: [number, number, number, number][] = [
        [0.68, 0.72, 0.16, -0.18],
        [1.24, 0.78, 0.0, 0.20],
        [1.78, 0.72, -0.16, -0.14],
      ];
      for (const [ry, outerR, tiltX, tiltZ] of ringSpecs) {
        const ringHolder = new Group();
        const armor = extrudedMesh(polygonRing(outerR, outerR - 0.11, 12), 0.09, 0.014, "white", [0, 0, 0]);
        armor.rotation.x = -Math.PI / 2;
        const innerGlow = extrudedMesh(polygonRing(outerR - 0.08, outerR - 0.16, 12), 0.055, 0.008, accent, [0, 0, 0]);
        innerGlow.rotation.x = -Math.PI / 2;
        ringHolder.add(armor, innerGlow);
        ringHolder.position.set(0, ry, 0);
        ringHolder.rotation.set(tiltX, 0, tiltZ);
        group.add(ringHolder);
      }

      // 4. Four Radial Containment Pylons & Upper Collector Crown (`y = 0.24 .. 2.46 m`)
      for (let i = 0; i < 4; i++) {
        const yaw = (i * Math.PI) / 2 + Math.PI / 4;
        const pylon = new Group();
        pylon.add(boxAt([0.16, 2.06, 0.22], "white", [0, 0.22, 0.72], 0.020, ["bottom"]));
        pylon.add(boxAt([0.18, 1.84, 0.12], "steelSlate", [0, 0.32, 0.68], 0.014));
        pylon.add(boxAt([0.045, 1.66, 0.036], accent, [0, 0.40, 0.835], 0.006));
        pylon.rotation.y = yaw;
        group.add(pylon);
      }

      const crown = extrudedMesh(polygonShape(0.84, 10), 0.18, 0.022, "white", [0, 2.30, 0]);
      crown.rotation.x = -Math.PI / 2;
      const crownTrim = extrudedMesh(polygonRing(0.86, 0.72, 10), 0.06, 0.010, "hull", [0, 2.42, 0]);
      crownTrim.rotation.x = -Math.PI / 2;
      const crownGlow = extrudedMesh(polygonRing(0.70, 0.54, 10), 0.045, 0.008, accent, [0, 2.44, 0]);
      crownGlow.rotation.x = -Math.PI / 2;
      group.add(crown, crownTrim, crownGlow);

      // Twin HV busbar conduits curving down from collector crown
      for (const sx of [-1, 1] as const) {
        const bus = new Mesh(
          weldedColoredGeometry(
            pipeRun(
              [
                [sx * 0.56, 2.36, -0.34],
                [sx * 0.88, 2.02, -0.52],
                [sx * 0.88, 0.38, -0.52],
                [sx * 0.68, 0.18, -0.44],
              ],
              0.042,
              8,
            ),
            "teal",
          ),
          materials.M_palette,
        );
        group.add(bus);
      }

      // 5. Front Integrated Shield-Generator Lever & Telemetry Pedestal (`DISENO-JUEGO §5.2: Raise the shield`)
      group.add(boxAt([0.68, 0.92, 0.36], "white", [0, 0.12, 0.96], 0.022, ["bottom"]));
      group.add(boxAt([0.58, 0.74, 0.08], "steelSlate", [0, 0.20, 1.12], 0.012));
      group.add(boxAt([0.52, 0.04, 0.04], statusLed, [0, 0.98, 1.13], 0.006));

      // Tactile shield lever slot + angled heavy lever handle
      group.add(boxAt([0.14, 0.24, 0.12], "deepSlate", [0.18, 1.02, 0.96], 0.012));
      const leverArm = boxCenter([0.045, 0.24, 0.045], "hull", [0.18, 1.18, 1.00], 0.008);
      leverArm.rotation.x = mode === "nominal" ? 0.38 : -0.32;
      const leverGrip = boxCenter([0.16, 0.055, 0.06], accent, [0.18, 1.28, mode === "nominal" ? 1.05 : 0.94], 0.010);
      group.add(leverArm, leverGrip);

      // Tilted energy & shield screen on left half of front pedestal
      const screenHolder = new Group();
      screenHolder.add(boxCenter([0.36, 0.24, 0.04], "deepSlate", [0, 0, 0], 0.010));
      const ui = screenMesh(0.30, 0.19, "energy");
      ui.position.set(0, 0, 0.024);
      screenHolder.add(ui);
      screenHolder.position.set(-0.13, 1.10, 0.98);
      screenHolder.rotation.x = -0.62;
      group.add(screenHolder);

      return alignBaseCenter(group);
    },
  });

  registry.register<ElectrolyzerParams>("NW-08-A", {
    parse: parseElectrolyzer,
    variants: {
      oxygen: { mode: "oxygen" },
      recycler: { mode: "recycler" },
      drillBase: { mode: "drillBase" },
      melter: { mode: "melter" },
      iceTank: { mode: "iceTank" },
      pipeArch: { mode: "pipeArch" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      if (mode !== "oxygen" && mode !== "recycler") {
        buildPolarIceModule(group, mode as PolarModuleMode);
        return alignBaseCenter(group);
      }
      const isO2 = mode === "oxygen";
      const cellTint: PaletteKey = isO2 ? "blue" : "teal";
      const badge: PaletteKey = isO2 ? "cyan" : "doorOpen";

      // 1. Armored White & Slate ECLSS Cabinet (`1.18 x 2.04 x 0.72 m`) with cool slate frame & cyan kick-strip
      group.add(boxAt([1.18, 0.10, 0.72], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.96, 0.038, 0.042], "cyan", [0, 0.028, 0.355], 0.006));
      group.add(boxAt([1.14, 1.84, 0.66], "white", [0, 0.10, -0.01], 0.024, ["bottom"]));
      group.add(boxAt([1.20, 0.12, 0.72], "hull", [0, 1.92, 0], 0.020));

      // Recessed slate front chamber housing twin PEM electrolysis / catalytic distillation columns
      group.add(boxAt([0.66, 1.24, 0.14], "deepSlate", [-0.16, 0.44, 0.27], 0.014));
      for (const cx of [-0.32, 0.0]) {
        const col = extrudedMesh(polygonShape(0.11, 8), 1.04, 0.012, cellTint, [cx, 1.04, 0.28]);
        col.rotation.x = -Math.PI / 2;
        const glowRing = extrudedMesh(polygonRing(0.125, 0.095, 8), 0.05, 0.006, "cyan", [cx, 1.28, 0.28]);
        glowRing.rotation.x = -Math.PI / 2;
        const lowRing = extrudedMesh(polygonRing(0.125, 0.095, 8), 0.05, 0.006, badge, [cx, 0.80, 0.28]);
        lowRing.rotation.x = -Math.PI / 2;
        group.add(col, glowRing, lowRing);
      }

      // Translucent M_glass inspection visor over the electrolysis / filtration stack (`INVENTARIO NW-08-A`)
      const visor = new Mesh(chamferBox(0.60, 1.16, 0.028, 0.008), materials.M_glass);
      visor.position.set(-0.16, 1.06, 0.345);
      group.add(visor);

      // Right-hand telemetry readout panel + status LEDs + lower service louvres
      group.add(boxAt([0.32, 0.84, 0.05], "steelSlate", [0.36, 0.82, 0.31], 0.010));
      const ui = screenMesh(0.26, 0.20, isO2 ? "terminal" : "greenhouse");
      ui.position.set(0.36, 1.46, 0.342);
      group.add(ui);
      group.add(boxAt([0.22, 0.045, 0.03], badge, [0.36, 1.24, 0.34], 0.005));
      group.add(boxAt([0.22, 0.045, 0.03], "cyan", [0.36, 1.14, 0.34], 0.005));

      for (const ly of [0.20, 0.30]) {
        group.add(boxAt([0.92, 0.045, 0.05], "darkGray", [0, ly, 0.315], 0.008));
      }

      // 2. External O2 / H2O Process Piping with Glowing Cyan Coupling Rings (`tuberias con anillos cian`)
      const sidePipe = new Mesh(
        weldedColoredGeometry(
          pipeRun(
            [
              [0.52, 0.36, 0.08],
              [0.64, 0.52, 0.08],
              [0.64, 1.76, 0.08],
              [0.34, 2.08, 0.08],
            ],
            0.040,
            8,
          ),
          isO2 ? "gray" : "teal",
        ),
        materials.M_palette,
      );
      const ringA = extrudedMesh(polygonShape(0.066, 8), 0.065, 0.008, "cyan", [0.64, 0.92, 0.08]);
      ringA.rotation.x = -Math.PI / 2;
      const ringB = extrudedMesh(polygonShape(0.066, 8), 0.065, 0.008, "cyan", [0.64, 1.42, 0.08]);
      ringB.rotation.x = -Math.PI / 2;
      group.add(sidePipe, ringA, ringB);

      return alignBaseCenter(group);
    },
  });
}
