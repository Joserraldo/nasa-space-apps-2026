import { Group, Mesh } from "three";
import { pipeRun } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { alignBaseCenter, boxCenter, parseChoice, parseRecord } from "../station/helpers";
import {
  MISSION_AMBER_RGB, MISSION_DARK_NAVY_RGB, MISSION_NAVY_RGB, MISSION_STEEL_RGB,
  tintedBoxCenter, tintedExteriorGeometry, whiteBoxCenter,
} from "./mars-helpers";
import { fusedParts } from "./transit-details";

export const AIRLOCK_ENTRY_LODS = ["near", "middle", "far"] as const;
type EntryDetail = typeof AIRLOCK_ENTRY_LODS[number];

function pressureCollar(detail: EntryDetail, principal: boolean) {
  const shell = new Group();
  shell.add(
    tintedBoxCenter([2.50, 0.27, 2.47], MISSION_DARK_NAVY_RGB, "nx04Plinth", [0, 0.135, -0.06], 0.045),
    whiteBoxCenter([2.54, 0.28, 2.02], [0, 2.84, -0.22], 0.054),
    boxCenter([2.18, 0.10, 0.62], "gray", [0, 0.05, 1.29], 0.022),
  );
  for (const side of [-1, 1]) {
    shell.add(
      whiteBoxCenter([0.33, 2.49, 1.95], [side * 1.09, 1.50, -0.27], 0.054),
      tintedBoxCenter([0.13, 2.59, 0.20], MISSION_DARK_NAVY_RGB, "nx04Jamb", [side * 0.96, 1.50, 0.54], 0.022),
    );
    if (detail === "far") continue;
    shell.add(
      tintedBoxCenter([0.28, 2.62, 0.28], MISSION_NAVY_RGB, "nx04Column", [side * 1.11, 1.53, 0.65], 0.038),
      boxCenter([0.24, 0.085, 0.046], "cyan", [side * 1.11, 2.24, 0.793]),
    );
    if (detail === "near") {
      // Pleated pressurized docking bellows ribs wrapping side bulkheads
      for (const zRib of [-0.08, -0.44, -0.80]) {
        shell.add(tintedBoxCenter([0.075, 2.38, 0.11], MISSION_DARK_NAVY_RGB, "nx04BellowsSide", [side * 1.26, 1.50, zRib], 0.02));
      }
      // Boarding safety handrails flanking the entry threshold ramp (Mars Ice Home standard)
      const rail = new Mesh(
        tintedExteriorGeometry(
          pipeRun([
            [side * 1.02, 0.10, 0.84],
            [side * 1.02, 1.02, 0.84],
            [side * 1.02, 1.02, 1.52],
            [side * 1.02, 0.10, 1.52],
          ], 0.026, 6),
          MISSION_DARK_NAVY_RGB,
          "nx04Handrail",
          "white",
          true,
        ),
        materials.M_palette,
      );
      shell.add(
        rail,
        tintedBoxCenter([0.19, 0.37, 0.058], MISSION_DARK_NAVY_RGB, "nx04Keypad", [side * 1.10, 1.28, 0.795], 0.014),
        tintedBoxCenter([0.09, 0.028, 0.54], MISSION_AMBER_RGB, "nx04RampEdge", [side * 1.02, 0.108, 1.28], 0.006),
      );
    }
  }
  if (detail !== "far") {
    // Sleek steel-blue fascia band beneath overhanging canopy + navy lintel
    shell.add(
      tintedBoxCenter([1.96, 0.14, 0.14], MISSION_NAVY_RGB, "nx04Lintel", [0, 2.71, 0.65], 0.022),
      tintedBoxCenter([2.44, 0.11, 0.12], MISSION_STEEL_RGB, "nx04SteelBand", [0, 2.84, 0.75], 0.016),
    );
  }
  if (detail === "near") {
    for (const zRib of [-0.08, -0.44, -0.80]) {
      shell.add(tintedBoxCenter([2.58, 0.075, 0.11], MISSION_DARK_NAVY_RGB, "nx04BellowsTop", [0, 2.98, zRib], 0.02));
    }
  }
  if (principal) {
    shell.add(
      tintedBoxCenter([1.56, 0.22, 0.09], MISSION_DARK_NAVY_RGB, "nx04PrincipalPlate", [0, 2.86, 0.82], 0.022),
      boxCenter([1.32, 0.06, 0.025], "cyan", [0, 2.86, 0.875]),
    );
  }
  return fusedParts("Pressure collar", shell, detail === "near");
}

export function registerAirlockEntry(registry: PieceRegistry): void {
  registry.register<{ detail: EntryDetail; principal: boolean }>("NX-04", {
    parse: input => {
      const { detail, principal } = parseRecord(input, ["detail", "principal"]);
      if (principal !== undefined && typeof principal !== "boolean") throw new Error("principal must be a boolean");
      return { detail: parseChoice(detail, AIRLOCK_ENTRY_LODS, "near"), principal: principal ?? false };
    },
    variants: { standard: { detail: "near", principal: false }, principal: { detail: "near", principal: true } },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail, principal }) => {
      const entry = new Group();
      const hatch = registry.build("NW-05-A", { state: "sealed" });
      hatch.position.set(0, 0.22, 0.40);
      entry.add(pressureCollar(detail, principal), hatch);
      return alignBaseCenter(entry);
    },
  });
}
