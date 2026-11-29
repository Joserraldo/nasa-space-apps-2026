import { Group, Mesh, Object3D } from "three";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, boostVertexLuminance, boxCenter, parseRecord, type PaletteKey } from "../station/helpers";
import { axialProfile } from "./transit";
import { fusedParts, pipe } from "./transit-details";

const CRYO_TITANIUM_SILVER: [number, number, number] = [0.76, 0.83, 0.96];
const CRYO_SADDLE_NAVY: [number, number, number] = [0.055, 0.105, 0.265];

function horizontalProfile(
  profile: Parameters<typeof axialProfile>[0],
  color: PaletteKey,
  x = 0,
  segs = 16,
  tint?: [number, number, number],
) {
  const mesh = axialProfile(profile, segs, color, x, 1.46);
  if (tint && mesh instanceof Mesh) {
    mesh.geometry = boostVertexLuminance(mesh.geometry.clone(), tint);
  }
  return mesh;
}

export function registerFuelTank(registry: PieceRegistry): void {
  registry.register("MI-10", {
    parse: input => parseRecord(input, []),
    variants: { standard: {} },
    metadata: { category: "furniture", pivot: "base-center" },
    build: () => {
      const group = new Group();
      // Brushed aerospace titanium-alloy cryogenic LOX/CH4 tank shell with steel-navy structural bands
      group.add(horizontalProfile([
        [0, -2.9], [0.51, -2.81], [0.82, -2.54], [0.96, -2.21],
        [0.96, 2.21], [0.82, 2.54], [0.51, 2.81], [0, 2.9],
      ], "white", 0, 16, CRYO_TITANIUM_SILVER));
      // Twin structural steel-navy cradle saddles at x = ±1.45 (preserves under-tank clearance)
      for (const x of [-1.45, 1.45]) {
        group.add(horizontalProfile([
          [0.96, -0.16], [1.02, -0.12], [1.02, 0.12], [0.96, 0.16],
        ], "white", x, 16, CRYO_SADDLE_NAVY));
        group.add(
          boxCenter([0.65, 0.18, 2.22], "darkGray", [x, 0.09, 0], 0.045),
          boxCenter([0.46, 0.5, 1.57], "gray", [x, 0.36, 0], 0.075),
        );
        for (const side of [-1, 1]) {
          group.add(boxCenter([0.38, 0.085, 0.09], "gray", [x, 0.159, side * 1.07], 0.012));
        }
      }
      // Overhead zero-boiloff white thermal sunshield canopy + cryo pressure-relief stack
      group.add(
        boxCenter([4.20, 0.08, 1.24], "offWhite", [0, 2.66, 0], 0.024),
        boxCenter([0.14, 0.34, 0.14], "gray", [-1.45, 2.48, 0], 0.02),
        boxCenter([0.14, 0.34, 0.14], "gray", [1.45, 2.48, 0], 0.02),
        boxCenter([0.22, 0.42, 0.22], "darkGray", [-2.08, 2.58, 0], 0.03),
      );
      // Insulated cryogenic transfer manifold + pressure telemetry box
      group.add(
        pipe([[2.5, 1.46, 0], [3.06, 1.46, 0], [3.19, 1.3, 0], [3.19, 0.77, 0.16]], 0.07, 5, "offWhite"),
        boxCenter([0.46, 0.38, 0.24], "darkGray", [0.55, 1.5, 0.98], 0.035),
        boxCenter([0.29, 0.11, 0.025], "cyan", [0.55, 1.54, 1.11], 0.009),
        boxCenter([0.24, 0.13, 0.26], "gray", [3.19, 0.75, 0.16], 0.02),
      );
      const fused = fusedParts("Pressure shell and saddle feet", group, true);
      const ventAnchor = new Object3D();
      ventAnchor.name = "anchor:cryo-vent";
      ventAnchor.position.set(-2.08, 2.80, 0);
      fused.add(ventAnchor);
      return alignBaseCenter(fused);
    },
  });
}
