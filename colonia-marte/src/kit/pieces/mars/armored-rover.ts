import { Group, Mesh } from "three";
import { materials } from "../../../materials/shared";
import { cachedGeometry } from "../../primitives/cache";
import type { HiddenFace } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, parseChoice, parseRecord } from "../station/helpers";
import {
  addRecessedLouvers,
  buildArticulatedWheel,
  extrudeSideProfileX,
  fuseVehicleBody,
  latheAlongX,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface ArmoredRoverParams {
  detail: VehicleDetail;
}

export function parseArmoredRover(input: unknown): ArmoredRoverParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

/**
 * `MV-02` — 6x6 Armored Mars Personnel & Recon Rover (`v3-t026.40.jpg`).
 * Faceted ballistic hull, sloped cockpit slits, 6 articulated child wheels on 3 axles, 3 descending LODs.
 */
function buildArmoredRover(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-02_${detail}`;

  const wheelRadius = 0.56;
  const wheelWidth = 0.44;
  const trackX = 1.24;
  const axleZ = [1.72, 0.0, -1.72] as const;
  const wheelDefs = [
    ["fl", -1, axleZ[0]],
    ["fr", 1, axleZ[0]],
    ["ml", -1, axleZ[1]],
    ["mr", 1, axleZ[1]],
    ["rl", -1, axleZ[2]],
    ["rr", 1, axleZ[2]],
  ] as const;

  const bodyGeo = cachedGeometry(["mv02ArmoredBodyV1", detail], () => {
    const opaque = new Group();
    const emissive = new Group();
    const wheelProxies = new Group();

    // 1. Armored V-shaped lower chassis tub + oxide underbody trim (`v3-t026.40.jpg`)
    opaque.add(vColorBox([1.56, 0.36, 4.90], "darkGray", [0, 0.72, 0.0], 0.05));
    opaque.add(vColorBox([1.34, 0.14, 4.46], "oxide", [0, 0.52, 0.02], 0.025));

    // 2. Sculpted ballistic faceted armored hull side-extrusion (`width = 2.16 m`)
    const hullProfile: [number, number][] = [
      [-2.58, 0.84],
      [-2.62, 1.56],
      [-2.24, 2.08],
      [-0.25, 2.18],
      [0.65, 2.14],
      [1.46, 1.72],
      [2.44, 1.46],
      [2.64, 1.06],
      [2.32, 0.66],
      [-2.30, 0.66],
    ];
    opaque.add(extrudeSideProfileX(hullProfile, 2.02, 0.055, "hull", 0));

    // Upper armored glacis hood + raised faceted bridge cupola
    const noseCap: [number, number][] = [
      [1.36, 1.56],
      [2.38, 1.38],
      [2.54, 1.06],
      [2.26, 0.76],
      [1.36, 0.84],
    ];
    opaque.add(extrudeSideProfileX(noseCap, 1.54, 0.04, "steelSlate", 0));
    opaque.add(vColorBox([1.48, 0.18, 0.24], "deepSlate", [0, 0.86, 2.54], 0.03));

    // Angled armored viewport slits (`skylight` / `teal` recessed inside dark frames, `v3-t026.40`)
    const windFrame = vColorBox([1.56, 0.44, 0.18], "deepSlate", [0, 1.84, 1.14], 0.024);
    windFrame.rotation.x = -0.56;
    opaque.add(windFrame);
    for (const wx of [-0.42, 0, 0.42]) {
      const pane = vColorBox([0.34, 0.26, 0.08], "teal", [wx, 1.86, 1.21], 0.01);
      pane.rotation.x = -0.56;
      opaque.add(pane);
    }

    // Twin recessed quad-LED warm headlights & roof marker beacons (`v3-t026.40`)
    for (const side of [-1, 1] as const) {
      opaque.add(vColorBox([0.34, 0.24, 0.12], "black", [side * 0.86, 1.28, 2.40], 0.02));
      emissive.add(vStrip([0.24, 0.14, 0.05], "yellow", [side * 0.86, 1.28, 2.46]));
      emissive.add(vStrip([0.14, 0.06, 0.05], "warning", [side * 0.68, 2.18, 0.62]));
    }

    // 3. Flared side armor sponsons, suspension struts & louvered cooling panels (`x = ±1.12`)
    for (const side of [-1, 1] as const) {
      const omitIn: HiddenFace[] = side > 0 ? ["left"] : ["right"];
      opaque.add(vColorBox([0.34, 0.56, 4.72], "steelSlate", [side * 1.10, 1.48, -0.04], 0.04, omitIn));
      opaque.add(vWhiteBox([0.16, 0.28, 3.84], [side * 1.24, 1.56, -0.10], 0.025, omitIn));
      opaque.add(vColorBox([0.12, 0.09, 4.20], "oxide", [side * 1.16, 1.16, -0.04], 0.014, omitIn));

      for (const wz of axleZ) {
        opaque.add(vStrut([side * 0.72, 0.66, wz], [side * 1.06, wheelRadius, wz], 0.12, "darkGray"));
        if (detail !== "far") {
          opaque.add(vStrut([side * 0.78, 1.12, wz], [side * 1.02, wheelRadius + 0.10, wz], 0.075, "gray"));
        }
      }
      if (detail !== "far") {
        addRecessedLouvers(
          opaque,
          0.92,
          0.22,
          detail === "near" ? 4 : 2,
          [side * 1.32, 1.56, -1.10],
          side * (Math.PI / 2),
        );
        // Side viewport hatches
        for (const sz of [0.35, -0.35]) {
          opaque.add(vColorBox([0.08, 0.18, 0.44], "deepSlate", [side * 1.29, 1.62, sz], 0.014, omitIn));
          opaque.add(vColorBox([0.06, 0.11, 0.34], "teal", [side * 1.31, 1.62, sz], 0.008, omitIn));
        }
      }
    }

    // 4. Roof mission module, comms array, armored hatch & rear crew ramp
    opaque.add(vColorBox([1.42, 0.24, 2.30], "steelSlate", [0, 2.24, -0.82], 0.035, ["bottom"]));
    opaque.add(vWhiteBox([1.14, 0.12, 1.88], [0, 2.38, -0.86], 0.022, ["bottom"]));
    if (detail !== "far") {
      // Roof optics cupola + twin whip antennas
      opaque.add(vColorBox([0.52, 0.22, 0.56], "deepSlate", [0, 2.50, -0.18], 0.025, ["bottom"]));
      emissive.add(vStrip([0.34, 0.06, 0.05], "cyan", [0, 2.52, 0.11]));
      for (const ax of [-0.54, 0.54]) {
        opaque.add(vStrut([ax, 2.40, -1.78], [ax, 3.12, -1.84], 0.036, "gray"));
      }
    }

    // Rear boarding ramp + glowing red/cyan tail lamps
    opaque.add(vColorBox([1.36, 0.94, 0.16], "deepSlate", [0, 1.24, -2.60], 0.024));
    for (const side of [-1, 1] as const) {
      emissive.add(vStrip([0.24, 0.08, 0.04], "doorClosed", [side * 0.86, 1.38, -2.63]));
      emissive.add(vStrip([0.24, 0.06, 0.04], "cyan", [side * 0.86, 1.24, -2.63]));
    }

    // Proxy wheels for accurate wheel-well AO baking
    if (detail === "near") {
      for (const [, sideSign, wz] of wheelDefs) {
        wheelProxies.add(
          latheAlongX(
            [[0, -wheelWidth / 2], [wheelRadius, -wheelWidth / 2], [wheelRadius, wheelWidth / 2], [0, wheelWidth / 2]],
            8,
            "black",
            [sideSign * trackX, wheelRadius, wz],
          ),
        );
      }
    }

    return fuseVehicleBody("mv02-armored-body", opaque, emissive, wheelProxies, detail === "near", 0.78).geometry;
  });

  const bodyMesh = new Mesh(bodyGeo, materials.M_palette);
  bodyMesh.name = "mv02-armored-body";
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Attach 6 independent articulated child wheels on their local X axles
  for (const [wid, sideSign, wz] of wheelDefs) {
    const wheel = buildArticulatedWheel({
      cacheKey: "mv02",
      wheelId: wid,
      radius: wheelRadius,
      width: wheelWidth,
      sideSign,
      detail,
      rimColor: "steelSlate",
      accentColor: "oxide",
    });
    wheel.position.set(sideSign * trackX, wheelRadius, wz);
    root.add(wheel);
  }

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsArmoredRover(registry: PieceRegistry): void {
  registry.register<ArmoredRoverParams>("MV-02", {
    parse: parseArmoredRover,
    variants: {
      near: { detail: "near" },
    },
    metadata: { category: "vehicle", pivot: "base-center" },
    build: ({ detail }) => buildArmoredRover(detail),
  });
}
