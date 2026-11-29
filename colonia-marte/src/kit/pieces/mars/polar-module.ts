import { Group, Mesh } from "three";
import { materials } from "../../../materials/shared";
import { polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord } from "../station/helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface PolarModuleParams {
  detail: VehicleDetail;
}

export function parsePolarModule(input: unknown): PolarModuleParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

/**
 * `NX-14` — Compact Polar Expedition Habitat Module (`C5` North Pole Ice Outpost):
 * - Elevated on 6 insulated hydraulic ski/pad jack-legs (`y = 0 .. 0.72 m`) so cabin heat doesn't melt polar ice
 * - Chamfered `extWhite` pressurized cabin with warm `yellow` triple-glazed viewports, `cyan` tech trim,
 *   front EVA cold-porch airlock with 4-step grating stair & handrails, and steep low-Sun polar solar collector
 */
export function buildPolarModule(detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-14_${detail}`;

  const bodyGeo = cachedGeometry(["nx14PolarModuleV1", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // 1. Insulated Hydraulic Jack-Legs & Permafrost-Safe Underbelly Chassis (`y = 0 .. 0.74 m`)
    for (const lx of [-2.28, 0.0, 2.28]) {
      for (const lz of [-1.52, 1.52]) {
        opaque.add(vColorBox([0.62, 0.12, 0.74], "black", [lx, 0.06, lz], 0.025, ["bottom"]));
        opaque.add(vStrut([lx, 0.12, lz], [lx, 0.72, lz], 0.16, "darkGray"));
        if (detail !== "far") {
          opaque.add(vStrut([lx, 0.24, lz], [lx * 0.82, 0.70, lz * 0.78], 0.075, "gray"));
        }
      }
      opaque.add(vColorBox([0.24, 0.20, 3.44], "darkGray", [lx, 0.68, 0], 0.025));
    }
    opaque.add(vColorBox([5.36, 0.22, 3.64], "darkGray", [0, 0.74, 0], 0.035));

    // 2. Main Pressurized Insulated Cabin (`5.48 x 2.48 x 3.84 m`, `y = 0.82 .. 3.30 m`)
    opaque.add(vWhiteBox([5.48, 2.46, 3.84], [0, 2.05, 0], 0.10));
    opaque.add(vColorBox([5.68, 0.24, 4.04], "hull", [0, 3.32, 0], 0.045));

    // Structural external cold-bridge ribs (`3` wrap-around `hull` frames)
    for (const rx of [-2.16, 0.0, 2.16]) {
      opaque.add(vColorBox([0.24, 2.52, 3.96], "hull", [rx, 2.05, 0], 0.03));
    }

    // Warm `yellow` triple-glazed polar viewports (`-Z` rear & `+-X` end walls) + `cyan` cornice strips
    for (const vx of [-1.08, 1.08]) {
      opaque.add(vColorBox([1.14, 0.68, 0.12], "darkGray", [vx, 2.18, -1.92], 0.02));
      emissive.add(vStrip([0.92, 0.46, 0.05], "yellow", [vx, 2.18, -1.97]));
      // Front `+Z` flanking viewports (`vx = +-1.62`)
    }
    for (const sx of [-1, 1] as const) {
      opaque.add(vColorBox([0.92, 0.68, 0.12], "darkGray", [sx * 1.64, 2.18, 1.92], 0.02));
      emissive.add(vStrip([0.70, 0.46, 0.05], "yellow", [sx * 1.64, 2.18, 1.97]));

      // End-wall (`+-X`) panoramic polar observation window + side heat-pump louver pod
      opaque.add(vColorBox([0.12, 0.74, 1.46], "darkGray", [sx * 2.74, 2.22, -0.42], 0.02));
      emissive.add(vStrip([0.05, 0.50, 1.22], "yellow", [sx * 2.79, 2.22, -0.42]));

      opaque.add(vColorBox([0.36, 0.96, 1.08], "darkGray", [sx * 2.86, 1.48, 0.98], 0.025));
      if (detail !== "far") {
        for (let l = 0; l < (detail === "near" ? 4 : 2); l++) {
          opaque.add(vColorBox([0.08, 0.06, 0.84], "black", [sx * 3.04, 1.18 + l * 0.20, 0.98], 0.01));
        }
      }
    }
    emissive.add(vStrip([5.10, 0.065, 0.05], "cyan", [0, 3.12, 1.94]));
    emissive.add(vStrip([5.10, 0.065, 0.05], "cyan", [0, 3.12, -1.94]));

    // 3. Front (`+Z`) EVA Cold-Porch Airlock (`x = 0, z = +1.85 .. +2.92 m`) + Heated 4-Step Grating Stair
    opaque.add(vColorBox([1.96, 0.20, 1.18], "darkGray", [0, 0.76, 2.42], 0.025));
    opaque.add(vColorBox([0.22, 0.72, 0.22], "black", [-0.78, 0.36, 2.82], 0.02, ["bottom"]));
    opaque.add(vColorBox([0.22, 0.72, 0.22], "black", [0.78, 0.36, 2.82], 0.02, ["bottom"]));

    opaque.add(vWhiteBox([1.84, 2.22, 1.06], [0, 1.96, 2.38], 0.05));
    opaque.add(vColorBox([1.98, 0.18, 1.18], "hull", [0, 3.12, 2.38], 0.03));
    opaque.add(vColorBox([1.16, 1.84, 0.12], "darkGray", [0, 1.82, 2.91], 0.02));
    opaque.add(vColorBox([0.88, 1.58, 0.08], "hull", [0, 1.80, 2.96], 0.016));
    emissive.add(vStrip([0.96, 0.075, 0.05], "cyan", [0, 2.84, 2.94]));
    emissive.add(vColorBox([0.16, 0.12, 0.14], "warning", [0, 3.26, 2.82], 0.02));

    // 4-step grating stair (`z = 3.04 .. 3.84`, `y = 0.72 -> 0.12`) + twin safety handrails
    const stepCount = detail === "far" ? 2 : 4;
    for (let s = 0; s < stepCount; s++) {
      const t = (s + 0.5) / stepCount;
      const sy = 0.70 * (1 - t) + 0.08;
      const sz = 3.02 + t * 0.86;
      opaque.add(vColorBox([1.32, 0.07, 0.24], "gray", [0, sy, sz], 0.012));
    }
    for (const hx of [-0.68, 0.68]) {
      opaque.add(vColorBox([0.16, 0.10, 0.20], "black", [hx, 0.05, 3.86], 0.015, ["bottom"]));
      opaque.add(vStrut([hx, 0.10, 3.86], [hx, 1.62, 2.92], 0.048, "offWhite"));
      opaque.add(vStrut([hx, 0.08, 3.86], [hx, 0.76, 2.96], 0.06, "darkGray"));
      if (detail === "near") {
        opaque.add(vStrut([hx, 0.44, 3.42], [hx, 1.18, 3.42], 0.04, "offWhite"));
      }
    }

    // 4. Rooftop Steeply-Tilted Low-Sun Polar Solar Panel (`x = -1.15`), Thermal Dome & Comms Whip (`y = 3.44 .. 4.78 m`)
    const solar = new Group();
    solar.position.set(-1.12, 4.02, -0.18);
    solar.rotation.x = 1.02; // ~58 deg steep tilt to catch the low `height: 0.12` North-Pole horizon sun!
    solar.add(vColorBox([2.36, 0.08, 1.24], "darkGray", [0, 0, 0], 0.02));
    solar.add(vWhiteBox([2.44, 0.10, 0.09], [0, 0.01, -0.60], 0.018));
    solar.add(vWhiteBox([2.44, 0.10, 0.09], [0, 0.01, 0.60], 0.018));
    const sCols = detail === "far" ? 2 : 4;
    for (let c = 0; c < sCols; c++) {
      const cx = -1.08 + (c + 0.5) * (2.16 / sCols);
      solar.add(vColorBox([2.16 / sCols - 0.06, 0.035, 1.04], "blue", [cx, 0.045, 0], 0.008));
    }
    opaque.add(solar);
    for (const sx of [-1.96, -0.28]) {
      opaque.add(vStrut([sx, 3.42, -0.35], [sx, 4.04, -0.20], 0.08, "darkGray"));
    }

    // Rooftop thermal heat-recovery dome + telemetry whip (`x = +1.56`)
    const dome = extrudedMesh(polygonShape(0.58, detail === "far" ? 6 : 8), 0.28, 0.03, "darkGray", [1.52, 3.42, 0.12]);
    dome.rotation.x = -Math.PI / 2;
    opaque.add(dome);
    opaque.add(vStrut([2.22, 3.42, -0.82], [2.22, 4.76, -0.82], 0.055, "offWhite"));
    emissive.add(vColorBox([0.14, 0.12, 0.14], "cyan", [2.22, 4.82, -0.82], 0.02));

    // Rear `-Z` twin insulated water/oxygen reserve bottles (`near` & `middle` detail) + `near` rooftop service rail
    if (detail !== "far") {
      for (const bz of [-0.42, 0.42]) {
        const bottle = extrudedMesh(polygonShape(0.24, 8), 1.42, 0.02, "teal", [bz, 1.12, -2.14]);
        bottle.rotation.x = -Math.PI / 2;
        opaque.add(bottle);
      }
    }
    if (detail === "near") {
      for (const sz of [-1.86, 1.86]) {
        opaque.add(vColorBox([5.24, 0.045, 0.045], "offWhite", [0, 3.84, sz], 0.008));
        for (const px of [-2.48, -0.82, 0.82, 2.48]) {
          opaque.add(vStrut([px, 3.42, sz], [px, 3.86, sz], 0.042, "darkGray"));
        }
      }
    }

    return fuseVehicleBody(`nx14-polar-mod-${detail}`, opaque, emissive, null, detail === "near", 0.95).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "nx14-polar-module-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsPolarModule(registry: PieceRegistry): void {
  registry.register<PolarModuleParams>("NX-14", {
    parse: parsePolarModule,
    variants: {
      near: { detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ detail }) => buildPolarModule(detail),
  });
}
