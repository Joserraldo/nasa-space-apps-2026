import { Group, Mesh, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials } from "../../../materials/shared";
import { polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord, type PaletteKey } from "../station/helpers";
import { commsLinkStates, type CommsLinkState } from "./deep-space-dish";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface CommsRelayParams {
  link: CommsLinkState;
  detail: VehicleDetail;
}

export function parseCommsRelay(input: unknown): CommsRelayParams {
  const rec = parseRecord(input, ["link", "detail"]);
  return {
    link: parseChoice(rec.link, commsLinkStates, "ok"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

function buildStaticRelayShell(detail: VehicleDetail): BufferGeometry {
  return cachedGeometry(["nx12RelayShellAO", detail], () => {
    const opaque = new Group();
    const emptyEmissive = new Group();

    // 1. Stepped Foundation Plinth & Perimeter Cable Trench Pads (`7.96 x 5.36 m`, `y = 0 .. 0.42 m`)
    opaque.add(vColorBox([7.96, 0.20, 5.36], "black", [0, 0.10, 0], 0.035, ["bottom"]));
    opaque.add(vColorBox([7.60, 0.22, 5.02], "darkGray", [0, 0.31, 0], 0.035, ["bottom"]));

    // 2. Main Pressurized Relay Cabin (`7.16 x 3.12 x 4.56 m`) + Chamfered Roof Parapet
    opaque.add(vWhiteBox([7.16, 3.04, 4.56], [0, 1.94, 0], 0.08, ["bottom"]));
    opaque.add(vColorBox([7.42, 0.28, 4.82], "hull", [0, 3.56, 0], 0.045));

    // Architectural vertical pilaster ribs around the cabin
    for (const px of [-3.46, -1.16, 1.16, 3.46]) {
      opaque.add(vColorBox([0.24, 3.02, 4.68], "hull", [px, 1.94, 0], 0.025, ["bottom"]));
    }

    // 3. Front (`+Z`) Airlock Service Door (`x = -2.28`) & Hooded Exterior Telemetry Screen Wall (`x = +1.18`)
    opaque.add(vColorBox([1.56, 2.34, 0.14], "darkGray", [-2.28, 1.59, 2.30], 0.025, ["bottom"]));
    opaque.add(vColorBox([1.18, 2.02, 0.08], "hull", [-2.28, 1.52, 2.36], 0.02, ["bottom"]));
    if (detail !== "far") {
      opaque.add(vColorBox([0.12, 0.32, 0.06], "black", [-1.84, 1.52, 2.41], 0.012));
    }

    // Front dual-screen recessed telemetry bay (`2.86 x 1.54 m` centered at `x = 1.18, y = 2.04, z = 2.30`)
    opaque.add(vColorBox([2.96, 1.64, 0.16], "black", [1.18, 2.04, 2.30], 0.025));
    opaque.add(vColorBox([3.12, 0.14, 0.42], "hull", [1.18, 2.88, 2.44], 0.02)); // Sun hood
    for (const sx of [0.46, 1.90]) {
      opaque.add(vColorBox([1.26, 1.34, 0.06], "skylight", [sx, 2.04, 2.37], 0.012));
    }

    // Side (`+X` dish-yard facing) secondary telemetry screen bay (`z = 0, y = 2.04, x = 3.60`)
    opaque.add(vColorBox([0.16, 1.52, 2.16], "black", [3.60, 2.04, 0], 0.025));
    opaque.add(vColorBox([0.40, 0.14, 2.32], "hull", [3.74, 2.82, 0], 0.02));
    opaque.add(vColorBox([0.06, 1.24, 1.88], "skylight", [3.67, 2.04, 0], 0.012));

    // 4. Cryogenic LNA Radiator Bank & Twin Helium Dewar Cylinders (`-X` side) + Waveguide Manifold (`-Z` rear)
    const finCount = detail === "near" ? 8 : detail === "middle" ? 5 : 2;
    opaque.add(vColorBox([0.46, 0.18, 2.48], "hull", [-3.76, 2.66, -0.55], 0.025));
    opaque.add(vColorBox([0.46, 0.18, 2.48], "hull", [-3.76, 0.96, -0.55], 0.025));
    for (let f = 0; f < finCount; f++) {
      const fz = -1.58 + (f / Math.max(1, finCount - 1)) * 2.06;
      opaque.add(vColorBox([0.38, 1.54, 0.08], "darkGray", [-3.80, 1.81, fz], 0.016));
    }
    for (const dz of [1.15, 1.92]) {
      const dewar = extrudedMesh(polygonShape(0.34, detail === "far" ? 6 : 10), 1.74, 0.025, "offWhite", [-3.92, 0.42, dz]);
      dewar.rotation.x = -Math.PI / 2;
      opaque.add(dewar);
      opaque.add(vColorBox([0.74, 0.14, 0.74], "darkGray", [-3.92, 1.28, dz], 0.02));
    }

    // Rooftop perimeter safety handrail stanchions (`near` & `middle` LODs) + rear access ladder (`near`)
    if (detail !== "far") {
      const postXs = detail === "near" ? [-3.4, -1.7, 0.0, 1.7, 3.4] : [-3.4, 0.0, 3.4];
      for (const sz of [-2.22, 2.22]) {
        opaque.add(vColorBox([6.92, 0.055, 0.055], "offWhite", [0, 4.18, sz], 0.01));
        for (const px of postXs) {
          opaque.add(vStrut([px, 3.68, sz], [px, 4.20, sz], 0.048, "darkGray"));
        }
      }
      for (const sx of [-3.4, 3.4]) {
        opaque.add(vColorBox([0.055, 0.055, 4.50], "offWhite", [sx, 4.18, 0], 0.01));
      }
    }
    if (detail === "near") {
      for (const lx of [2.52, 3.04]) {
        opaque.add(vStrut([lx, 0.42, -2.42], [lx, 4.22, -2.42], 0.048, "darkGray"));
      }
      for (let r = 0; r < 9; r++) {
        opaque.add(vColorBox([0.52, 0.04, 0.045], "gray", [2.78, 0.72 + r * 0.38, -2.42], 0.008));
      }
    }

    // Rear `-Z` rectangular waveguide trunk porticos (`4` coax/waveguide ducts from antenna array)
    opaque.add(vColorBox([3.84, 1.12, 0.44], "darkGray", [0, 1.06, -2.44], 0.035, ["bottom"]));
    for (const wx of [-1.32, -0.44, 0.44, 1.32]) {
      opaque.add(vColorBox([0.36, 0.48, 0.34], "black", [wx, 0.74, -2.72], 0.025, ["bottom"]));
      if (detail !== "far") {
        opaque.add(vStrut([wx, 1.56, -2.40], [wx, 3.52, -2.34], 0.10, "hull"));
      }
    }

    // 5. Rooftop Chiller Units, Waveguide Combiner & Guyed S-Band Omni Whip Mast (`y = 3.68 .. 6.20 m`)
    for (const cx of [-2.10, -0.55]) {
      const cowl = extrudedMesh(polygonShape(0.56, 8), 0.24, 0.03, "darkGray", [cx, 3.70, 0.35]);
      cowl.rotation.x = -Math.PI / 2;
      opaque.add(cowl);
      if (detail !== "far") {
        const fan = extrudedMesh(polygonShape(0.36, 8), 0.08, 0.015, "black", [cx, 3.94, 0.35]);
        fan.rotation.x = -Math.PI / 2;
        opaque.add(fan);
      }
    }

    // Rooftop guyed omni telemetry mast at `[1.95, 3.70, -0.35]`
    opaque.add(vColorBox([0.92, 0.34, 0.92], "darkGray", [1.95, 3.85, -0.35], 0.03));
    opaque.add(vStrut([1.95, 3.98, -0.35], [1.95, 6.08, -0.35], 0.09, "extWhite" === "extWhite" ? "white" : "hull"));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      opaque.add(
        vStrut(
          [1.95, 5.56, -0.35],
          [1.95 + Math.cos(a) * 0.62, 5.56, -0.35 + Math.sin(a) * 0.62],
          0.036,
          "offWhite",
        ),
      );
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      opaque.add(
        vStrut(
          [1.95 + Math.cos(a) * 1.32, 3.70, -0.35 + Math.sin(a) * 1.32],
          [1.95 + Math.cos(a) * 0.06, 5.26, -0.35 + Math.sin(a) * 0.06],
          0.024,
          "gray",
        ),
      );
    }

    return fuseVehicleBody(`nx12-relay-shell-${detail}`, opaque, emptyEmissive, null, detail === "near", 1.05).geometry;
  });
}

/**
 * `NX-12` — Small Deep-Space Communications Relay Building:
 * - Parameter `link: "ok" | "conjunction"` switches exterior screens, signal-lock bar graphs,
 *   cornice status strips, waveguide indicators & mast beacon between `cyan` (`ok`) and `warning` amber (`conjunction`).
 */
export function buildCommsRelay(link: CommsLinkState = "ok", detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-12_${link}_${detail}`;
  const tone: PaletteKey = link === "ok" ? "cyan" : "warning";

  const bodyGeo = cachedGeometry(["nx12RelayFullV1", link, detail], () => {
    const shellGeo = buildStaticRelayShell(detail);
    const dynamic = new Group();

    // 1. Cornice & Door Status Lights (`cyan` when Earth link active, `warning` amber during solar conjunction!)
    dynamic.add(vStrip([6.60, 0.075, 0.06], tone, [0, 3.32, 2.31]));
    dynamic.add(vStrip([6.60, 0.075, 0.06], tone, [0, 3.32, -2.31]));
    dynamic.add(vStrip([0.06, 0.075, 4.10], tone, [3.61, 3.32, 0]));
    dynamic.add(vStrip([0.06, 0.075, 4.10], tone, [-3.61, 3.32, 0]));
    dynamic.add(vStrip([1.06, 0.075, 0.05], tone, [-2.28, 2.64, 2.39]));

    // 2. Front Left Screen (`x = 0.46`): 5-bar Earth-Mars Signal-Strength Histogram!
    const heights = link === "ok" ? [0.22, 0.38, 0.56, 0.74, 0.92] : [0.16, 0.16, 0.16, 0.16, 0.16];
    heights.forEach((bh, idx) => {
      const bx = 0.04 + idx * 0.21;
      dynamic.add(vStrip([0.13, bh, 0.035], tone, [bx, 1.54 + bh / 2, 2.41]));
    });
    dynamic.add(vStrip([1.02, 0.06, 0.035], tone, [0.46, 2.56, 2.41]));

    // 3. Front Right Screen (`x = 1.90`): Orbital Link Line (`ok`: continuous `cyan` beam; `conjunction`: split beam + amber Sun block!)
    if (link === "ok") {
      dynamic.add(vStrip([0.96, 0.075, 0.035], "cyan", [1.90, 2.04, 2.41]));
      dynamic.add(vStrip([0.68, 0.05, 0.035], "cyan", [1.90, 1.76, 2.41]));
      dynamic.add(vStrip([0.68, 0.05, 0.035], "cyan", [1.90, 2.32, 2.41]));
    } else {
      dynamic.add(vStrip([0.30, 0.065, 0.035], "warning", [1.54, 2.04, 2.41]));
      dynamic.add(vStrip([0.30, 0.065, 0.035], "warning", [2.26, 2.04, 2.41]));
      dynamic.add(vColorBox([0.28, 0.28, 0.04], "warning", [1.90, 2.04, 2.41], 0.03)); // Solar disc blocking link!
    }

    // 4. Side `+X` Screen (`x = 3.71`) + Rear Waveguide Indicators + Rooftop Mast Beacon
    for (const sz of [-0.56, 0.0, 0.56]) {
      const sh = link === "ok" ? 0.72 : 0.20;
      dynamic.add(vStrip([0.035, sh, 0.34], tone, [3.71, 1.62 + sh / 2, sz]));
    }
    for (const wx of [-1.32, -0.44, 0.44, 1.32]) {
      dynamic.add(vStrip([0.20, 0.055, 0.05], tone, [wx, 1.06, -2.68]));
    }
    dynamic.add(vColorBox([0.22, 0.18, 0.22], tone, [1.95, 6.18, -0.35], 0.025));

    dynamic.updateWorldMatrix(true, true);
    const parts: BufferGeometry[] = [shellGeo.clone()];
    dynamic.traverse(node => {
      if (!(node instanceof Mesh)) return;
      parts.push(node.geometry.clone().applyMatrix4(node.matrixWorld));
    });
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!merged) throw new Error("Failed merging NX-12 dynamic relay lights");
    return merged;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = `nx12-relay-${link}-body`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsCommsRelay(registry: PieceRegistry): void {
  registry.register<CommsRelayParams>("NX-12", {
    parse: parseCommsRelay,
    variants: {
      ok: { link: "ok", detail: "near" },
      conjunction: { link: "conjunction", detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ link, detail }) => buildCommsRelay(link, detail),
  });
}
