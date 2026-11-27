import { Group, LatheGeometry, Mesh, Vector2 } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord, type PaletteKey } from "../station/helpers";
import { exteriorWhiteGeometry } from "./mars-helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface KilopowerParams {
  detail: VehicleDetail;
}

export function parseKilopower(input: unknown): KilopowerParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

function latheY(
  pts: readonly [number, number][],
  segs: number,
  color: PaletteKey | "extWhite",
): Mesh {
  const key = pts.map(p => `${p[0].toFixed(3)}:${p[1].toFixed(3)}`).join("|");
  const geo = cachedGeometry(["nx07KiloLathe", key, segs, color], () => {
    const v2 = pts.map(([r, y]) => new Vector2(Math.max(0.12, r), y));
    const raw = finishGeometry(new LatheGeometry(v2, segs));
    if (color === "extWhite") return exteriorWhiteGeometry(raw, true);
    return coloredGeometry(raw, color, { weld: true });
  });
  return new Mesh(geo, materials.M_palette);
}

/**
 * `NX-07` — NASA Kilopower (10-kWe Fission Surface Power) Reactor:
 * - Partly-buried Martian regolith radiation berm (`oxide` / `regolithShade`) + heavy `darkGray` shield collar
 * - Compact cylindrical shadow shield, 8 vertical sodium heat pipes & radial Stirling power convertors
 * - Iconic umbrella-shaped conical heat-pipe radiator (`3.84 m` span) fanning out from the top with 16 ribs & folding struts
 */
export function buildKilopowerReactor(detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-07_${detail}`;

  const bodyGeo = cachedGeometry(["nx07KilopowerReactorV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    const segs = detail === "near" ? 16 : detail === "middle" ? 12 : 8;

    // 1. Partly-Buried Sintered Basaltic Radiation Berm & Shield Pit (`y = 0.00 .. 0.94 m`, cool mineral grays, zero brown!)
    opaque.add(
      latheY(
        [
          [0.95, 0.0],
          [1.96, 0.0],
          [1.90, 0.14],
          [1.56, 0.44],
          [1.18, 0.66],
          [0.95, 0.66],
          [0.95, 0.0],
        ],
        segs,
        "hull",
      ),
    );
    // Shaded inner mineral lip around the buried core pit
    opaque.add(
      latheY(
        [
          [0.82, 0.60],
          [1.20, 0.64],
          [1.14, 0.74],
          [0.82, 0.74],
          [0.82, 0.60],
        ],
        segs,
        "darkGray",
      ),
    );

    // Heavy bolted radiation pit collar (`y = 0.68 .. 1.02 m`) + 4 perimeter amber radiation warning bollards
    opaque.add(
      latheY(
        [
          [0.52, 0.68],
          [1.08, 0.68],
          [1.08, 0.94],
          [0.94, 1.02],
          [0.52, 1.02],
          [0.52, 0.68],
        ],
        segs,
        "darkGray",
      ),
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bx = Math.cos(a) * 1.62;
      const bz = Math.sin(a) * 1.62;
      opaque.add(vColorBox([0.20, 0.56, 0.20], "darkGray", [bx, 0.44, bz], 0.025, ["bottom"]));
      emissive.add(vColorBox([0.14, 0.09, 0.14], "warning", [bx, 0.74, bz], 0.02));
    }

    // Armored HV output junction box on `+Z` side of shield collar (`wired to substation`)
    opaque.add(vColorBox([0.58, 0.44, 0.42], "black", [0, 0.68, 1.18], 0.03, ["bottom"]));
    opaque.add(vWhiteBox([0.46, 0.30, 0.12], [0, 0.72, 1.38], 0.02));
    emissive.add(vStrip([0.28, 0.045, 0.04], "cyan", [0, 0.80, 1.44]));

    // 2. Cylindrical Shadow Shield, Sodium Heat Pipes & Stirling Power Conversion Ring (`y = 1.02 .. 2.78 m`)
    opaque.add(
      latheY(
        [
          [0.24, 1.00],
          [0.84, 1.00],
          [0.78, 1.46],
          [0.56, 1.78],
          [0.44, 2.52],
          [0.36, 2.96],
          [0.24, 2.96],
          [0.24, 1.00],
        ],
        segs,
        "hull",
      ),
    );

    // 8 vertical sodium heat-pipe risers + 8 radial opposed-piston Stirling alternator pods (`y = 1.72 .. 2.48 m`)
    const pipeCount = detail === "far" ? 4 : 8;
    for (let i = 0; i < pipeCount; i++) {
      const a = (i / pipeCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // Sodium heat-pipe riser from shield collar to Stirling hot end
      opaque.add(vStrut([ca * 0.68, 1.04, sa * 0.68], [ca * 0.54, 2.12, sa * 0.54], 0.055, "darkGray"));
      // Radial Stirling convertor housing + cold-end fin collar
      const pod = new Group();
      pod.rotation.y = -a;
      pod.add(vWhiteBox([0.42, 0.28, 0.24], [0.64, 2.14, 0], 0.03));
      pod.add(vColorBox([0.16, 0.34, 0.30], "darkGray", [0.84, 2.14, 0], 0.025));
      if (detail === "near") {
        emissive.add(vStrip([0.06, 0.05, 0.06], "cyan", [ca * 0.93, 2.14, sa * 0.93]));
      }
      opaque.add(pod);
    }

    // Telemetry collar band (`y = 2.52 m`)
    opaque.add(vColorBox([0.96, 0.14, 0.96], "black", [0, 2.50, 0], 0.03));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      emissive.add(vStrip([0.36, 0.045, 0.05], "cyan", [Math.sin(a) * 0.48, 2.50, Math.cos(a) * 0.48]));
    }

    // 3. Umbrella-Shaped Conical Radiator Canopy (`y = 2.95 .. 4.30 m`, outer radius `1.92 m` -> `3.84 m` diameter!)
    // Watertight conical umbrella shell: sleek `extWhite` outer skin + `darkGray` inner thermal backing
    opaque.add(
      latheY(
        [
          [0.24, 4.18],
          [0.44, 4.20],
          [1.18, 3.74],
          [1.92, 3.16],
          [1.88, 3.08],
          [1.14, 3.64],
          [0.40, 4.08],
          [0.24, 4.08],
          [0.24, 4.18],
        ],
        segs,
        "extWhite",
      ),
    );
    // Dark radiator trim ring around outer umbrella perimeter
    opaque.add(
      latheY(
        [
          [1.84, 3.10],
          [1.95, 3.14],
          [1.95, 3.21],
          [1.85, 3.23],
          [1.84, 3.10],
        ],
        segs,
        "darkGray",
      ),
    );

    // Umbrella ribs & foldable deployment struts (`12` on `near`, `8` on `middle`, `6` on `far`)
    const ribCount = detail === "near" ? 12 : detail === "middle" ? 8 : 6;
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // Upper radial water heat-pipe rib along outer cone surface
      opaque.add(vStrut([ca * 0.42, 4.21, sa * 0.42], [ca * 1.90, 3.19, sa * 1.90], 0.045, "gray"));
      // Under-canopy folding umbrella strut from mast collar (`y = 2.66`) to mid-canopy (`r = 1.48, y = 3.42`)
      if (detail !== "far" || i % 2 === 0) {
        opaque.add(vStrut([ca * 0.34, 2.68, sa * 0.34], [ca * 1.46, 3.40, sa * 1.46], 0.042, "darkGray"));
      }
    }

    // Apex deployment cap + telemetry mast tip (`y = 4.20 .. 4.58 m`)
    const apexCap = extrudedMesh(polygonShape(0.46, detail === "far" ? 8 : 12), 0.16, 0.025, "darkGray", [0, 4.24, 0]);
    apexCap.rotation.x = -Math.PI / 2;
    opaque.add(apexCap);
    opaque.add(vStrut([0, 4.30, 0], [0, 4.56, 0], 0.05, "white"));
    emissive.add(vColorBox([0.11, 0.09, 0.11], "warning", [0, 4.60, 0], 0.02));

    return fuseVehicleBody("nx07-kilopower", opaque, emissive, null, detail === "near", 1.05).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "nx07-kilopower-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsKilopower(registry: PieceRegistry): void {
  registry.register<KilopowerParams>("NX-07", {
    parse: parseKilopower,
    variants: {
      near: { detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail }) => buildKilopowerReactor(detail),
  });
}
