import { Group, LatheGeometry, Mesh, Vector2 } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry, type HiddenFace } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import {
  alignBaseCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  type PaletteKey,
} from "../station/helpers";
import { exteriorWhiteGeometry } from "./mars-helpers";
import {
  addRecessedLouvers,
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface CircularCorridorParams {
  detail: VehicleDetail;
}

export function parseCircularCorridor(input: unknown): CircularCorridorParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

/**
 * Watertight revolved profile around the vertical Y axis (`r >= 0.16` everywhere to prevent pole degenerates).
 */
function latheAroundY(
  pts: readonly [number, number][],
  segs: number,
  color: PaletteKey | "extWhite",
): Mesh {
  const key = pts.map(p => `${p[0].toFixed(3)}:${p[1].toFixed(3)}`).join("|");
  const geo = cachedGeometry(["mb12LatheY", key, segs, color], () => {
    const v2 = pts.map(([r, y]) => new Vector2(Math.max(0.16, r), y));
    const raw = finishGeometry(new LatheGeometry(v2, segs));
    if (color === "extWhite") return exteriorWhiteGeometry(raw, true);
    return coloredGeometry(raw, color, { weld: true });
  });
  return new Mesh(geo, materials.M_palette);
}

/** Add one of the white armored docking/airlock nodes straddling the circular corridor (`v3-t044.90`). */
function addWhiteRingNode(
  opaque: Group,
  emissive: Group,
  ringR: number,
  angleRad: number,
  detail: VehicleDetail,
  withExternalCollar = false,
): void {
  const node = new Group();
  node.rotation.y = angleRad;
  const emNode = new Group();
  emNode.rotation.y = angleRad;

  // Main beveled node housing (`3.16 m` tangential x `2.36 m` tall x `2.76 m` radial) centered at `[0, 1.24, ringR]`
  node.add(vColorBox([3.28, 0.28, 2.88], "black", [0, 0.14, ringR], 0.035, ["bottom"]));
  node.add(vWhiteBox([3.12, 2.18, 2.68], [0, 1.32, ringR], 0.11, ["bottom"]));
  // Roof recessed gray equipment tray + transverse clamp straps
  node.add(vColorBox([2.46, 0.14, 1.96], "gray", [0, 2.44, ringR], 0.03, ["bottom"]));
  for (const sx of [-0.88, 0.88]) {
    node.add(vColorBox([0.24, 0.18, 2.74], "darkGray", [sx, 2.42, ringR], 0.025, ["bottom"]));
  }

  // Outer (`+Z`) and Inner (`-Z`) technical faces
  if (withExternalCollar) {
    // Primary spine docking collar facing outward (`+Z` at `ringR + 1.56`) so MB-12 connects to colony tunnels
    node.add(vWhiteBox([2.16, 1.92, 0.56], [0, 1.18, ringR + 1.54], 0.06, ["bottom"]));
    node.add(vColorBox([1.72, 1.56, 0.24], "darkGray", [0, 1.16, ringR + 1.84], 0.03));
    emNode.add(vStrip([1.28, 0.065, 0.05], "cyan", [0, 1.98, ringR + 1.84]));
  } else {
    // Outer sealed hatch + glowing cyan indicator (`v3-t044.90` left/right nodes)
    const omitBack: HiddenFace[] = ["back", "bottom"];
    node.add(vColorBox([1.44, 1.62, 0.16], "darkGray", [0, 1.04, ringR + 1.36], 0.03, omitBack));
    node.add(vColorBox([1.14, 1.38, 0.10], "hull", [0, 1.00, ringR + 1.42], 0.02, omitBack));
    emNode.add(vStrip([0.84, 0.055, 0.045], "cyan", [0, 1.72, ringR + 1.44]));
    if (detail !== "far") {
      addRecessedLouvers(node, 0.68, 0.44, detail === "near" ? 4 : 2, [-1.02, 1.36, ringR + 1.35], 0);
      addRecessedLouvers(node, 0.68, 0.44, detail === "near" ? 4 : 2, [1.02, 1.36, ringR + 1.35], 0);
    }
  }

  // Inner courtyard (`-Z`) diagnostic pods
  if (detail !== "far") {
    node.add(vColorBox([1.68, 0.96, 0.14], "hull", [0, 1.24, ringR - 1.36], 0.025, ["front"]));
    emNode.add(vStrip([1.12, 0.05, 0.04], "cyan", [0, 1.58, ringR - 1.43]));
  }

  opaque.add(node);
  emissive.add(emNode);
}

/** Dark mechanical scrubber/power node straddling the lower-left arc of the ring (`v3-t044.90`). */
function addDarkMechanicalRingNode(
  opaque: Group,
  emissive: Group,
  ringR: number,
  angleRad: number,
  detail: VehicleDetail,
): void {
  const node = new Group();
  node.rotation.y = angleRad;
  const emNode = new Group();
  emNode.rotation.y = angleRad;

  node.add(vColorBox([3.36, 0.30, 2.86], "black", [0, 0.15, ringR], 0.035, ["bottom"]));
  node.add(vColorBox([3.16, 2.12, 2.62], "black", [0, 1.30, ringR], 0.08, ["bottom"]));
  // Contrasting white structural rib cages & radiator fins (`v3-t044.90` bottom-left ring pod!)
  for (const sx of [-1.24, 0, 1.24]) {
    node.add(vWhiteBox([0.28, 2.22, 2.74], [sx, 1.34, ringR], 0.04, ["bottom"]));
  }
  if (detail !== "far") {
    const fins = detail === "near" ? 6 : 3;
    for (let f = 0; f < fins; f++) {
      const fx = -0.92 + (f / (fins - 1)) * 1.84;
      node.add(vColorBox([0.08, 0.42, 2.10], "darkGray", [fx, 2.38, ringR], 0.015, ["bottom"]));
    }
  }
  emNode.add(vStrip([0.76, 0.055, 0.05], "cyan", [-0.62, 1.78, ringR + 1.34]));
  emNode.add(vStrip([0.76, 0.055, 0.05], "warning", [0.62, 1.78, ringR + 1.34]));

  opaque.add(node);
  emissive.add(emNode);
}

/** Slender angled davit lamp post framing the inner & outer perimeter of the ring (`v3-t044.90`). */
function addDavitRingLamp(
  opaque: Group,
  emissive: Group,
  radius: number,
  angleRad: number,
  leanInward: boolean,
  detail: VehicleDetail,
): void {
  const g = new Group();
  g.rotation.y = angleRad;
  const eg = new Group();
  eg.rotation.y = angleRad;

  const dir = leanInward ? -1 : 1;
  g.add(vColorBox([0.36, 0.22, 0.36], "darkGray", [0, 0.11, radius], 0.03, ["bottom"]));
  eg.add(vStrip([0.16, 0.06, 0.06], "yellow", [0, 0.16, radius + dir * 0.18]));

  // Vertical mast (`y = 0.20 .. 2.35`) + angled cantilever arm leaning over the corridor
  g.add(vStrut([0, 0.20, radius], [0, 2.32, radius], 0.065, "darkGray"));
  g.add(vStrut([0, 2.28, radius], [0, 2.74, radius - dir * 0.72], 0.055, "darkGray"));
  if (detail !== "far") {
    g.add(vColorBox([0.18, 0.08, 0.26], "hull", [0, 2.76, radius - dir * 0.76], 0.015));
  }
  eg.add(vStrip([0.12, 0.045, 0.18], "yellow", [0, 2.72, radius - dir * 0.76]));

  opaque.add(g);
  emissive.add(eg);
}

export function buildCircularCorridor(detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `MB-12_${detail}`;

  const bodyGeo = cachedGeometry(["mb12CircularCorridorV1", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    const ringR = 9.40;
    const hubR = 4.65;
    const latheSegs = detail === "near" ? 36 : detail === "middle" ? 24 : 16;

    // 1. Central Saucer Hub (`r = 0 .. 4.82 m, y = 0 .. 3.88 m`, `v3-t044.90` center!)
    // Dark stepped foundation plinth
    const hubPlinth = extrudedMesh(polygonShape(hubR + 0.32, detail === "far" ? 12 : 20), 0.34, 0.035, "black", [0, 0.17, 0]);
    hubPlinth.rotation.x = -Math.PI / 2;
    opaque.add(hubPlinth);

    // Revolved undercut cylindrical drum + sleek saucer dome shell (`v3-t044.90` saucer silhouette)
    opaque.add(
      latheAroundY(
        [
          [2.05, 0.30],
          [hubR - 0.52, 0.30],
          [hubR - 0.38, 0.48],
          [hubR - 0.32, 1.72],
          [hubR, 1.96],
          [hubR - 0.08, 2.26],
          [4.05, 2.66],
          [3.18, 3.02],
          [2.16, 3.28],
          [1.92, 3.28],
          [1.92, 0.30],
        ],
        latheSegs,
        "extWhite",
      ),
    );

    // Prominent equatorial dark-slate collar ring (`y = 1.94 .. 2.26 m`) + 12 radial clamp brackets (`v3-t044.90`)
    opaque.add(
      latheAroundY(
        [
          [hubR - 0.16, 1.94],
          [hubR + 0.18, 1.98],
          [hubR + 0.18, 2.20],
          [hubR - 0.14, 2.26],
          [hubR - 0.16, 1.94],
        ],
        latheSegs,
        "darkGray",
      ),
    );
    if (detail !== "far") {
      const clampCount = detail === "near" ? 12 : 8;
      for (let i = 0; i < clampCount; i++) {
        const a = (i / clampCount) * Math.PI * 2;
        const clamp = vColorBox([0.22, 0.42, 0.26], "hull", [Math.sin(a) * (hubR + 0.12), 2.10, Math.cos(a) * (hubR + 0.12)], 0.025);
        clamp.rotation.y = a;
        opaque.add(clamp);
      }
    }

    // Iconic 8-Spoke Geared Observatory/Turbine Crown at Dome Apex (`v3-t044.90` center!)
    const crownSegs = detail === "far" ? 10 : 16;
    const crownWell = extrudedMesh(polygonShape(1.98, crownSegs), 0.22, 0.02, "black", [0, 3.22, 0]);
    crownWell.rotation.x = -Math.PI / 2;
    const crownRim = extrudedMesh(polygonRing(2.18, 1.72, crownSegs), 0.24, 0.03, "gray", [0, 3.36, 0]);
    crownRim.rotation.x = -Math.PI / 2;
    const crownHub = extrudedMesh(polygonShape(0.86, crownSegs), 0.26, 0.03, "gray", [0, 3.38, 0]);
    crownHub.rotation.x = -Math.PI / 2;
    const crownEye = extrudedMesh(polygonShape(0.38, 8), 0.28, 0.02, "darkGray", [0, 3.41, 0]);
    crownEye.rotation.x = -Math.PI / 2;
    opaque.add(crownWell, crownRim, crownHub, crownEye);

    const spokeCount = detail === "far" ? 4 : 8;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI;
      const spoke = vColorBox([0.36, 0.20, 3.68], "gray", [0, 3.37, 0], 0.025);
      spoke.rotation.y = a;
      opaque.add(spoke);
    }

    // Stadium-rounded glowing visor bay on front-left of central saucer hub (`angle = 2.35 rad`, `v3-t044.90`)
    {
      const visorAngle = 2.68;
      const vg = new Group();
      vg.rotation.y = visorAngle;
      const veg = new Group();
      veg.rotation.y = visorAngle;

      vg.add(vWhiteBox([2.36, 1.08, 0.56], [0, 1.32, hubR - 0.14], 0.14));
      vg.add(vColorBox([1.96, 0.74, 0.24], "black", [0, 1.32, hubR + 0.08], 0.08));
      // Glowing stadium frame
      veg.add(vStrip([1.68, 0.055, 0.05], "cyan", [0, 1.66, hubR + 0.19]));
      veg.add(vStrip([1.68, 0.055, 0.05], "cyan", [0, 0.98, hubR + 0.19]));
      for (const sx of [-0.86, 0.86]) {
        veg.add(vStrip([0.055, 0.64, 0.05], "cyan", [sx, 1.32, hubR + 0.19]));
      }
      opaque.add(vg);
      emissive.add(veg);
    }

    // 2. Outer Toroidal Chamfered Corridor Ring (`r = 8.32 .. 10.48 m, y = 0.28 .. 2.08 m`)
    opaque.add(
      latheAroundY(
        [
          [ringR - 0.78, 0.28],
          [ringR + 0.78, 0.28],
          [ringR + 1.08, 0.56],
          [ringR + 1.08, 1.76],
          [ringR + 0.76, 2.08],
          [ringR - 0.76, 2.08],
          [ringR - 1.08, 1.76],
          [ringR - 1.08, 0.56],
          [ringR - 0.78, 0.28],
        ],
        latheSegs,
        "extWhite",
      ),
    );

    // Support pedestals & circumferential expansion-joint collars around the ring (`12` stations)
    const nodeAngles = [0, 1.96, 3.36, 4.42] as const;
    const collarCount = 12;
    for (let i = 0; i < collarCount; i++) {
      const a = (i / collarCount) * Math.PI * 2 + Math.PI / 12;
      const nearNode = nodeAngles.some(na => {
        const d = Math.abs(((a - na + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        return d < 0.24;
      });
      const cg = new Group();
      cg.rotation.y = a;
      // Ground support cradle under ring
      cg.add(vColorBox([0.62, 0.34, 2.28], "darkGray", [0, 0.17, ringR], 0.035, ["bottom"]));
      cg.add(vColorBox([0.74, 0.12, 2.44], "black", [0, 0.06, ringR], 0.02, ["bottom"]));
      if (!nearNode && detail !== "far") {
        // Raised gray structural joint collar straddling the corridor tube
        cg.add(vColorBox([0.28, 1.90, 2.28], "gray", [0, 1.18, ringR], 0.05));
      }
      opaque.add(cg);
    }

    // 3. Radial Arched Pressurized Connector Bridge (`angle = 0`, spanning `r = 4.35 .. 8.55 m`, `v3-t044.90` right-of-hub!)
    opaque.add(vColorBox([1.72, 0.32, 4.10], "darkGray", [0, 0.16, 6.50], 0.035, ["bottom"]));
    opaque.add(vWhiteBox([1.96, 1.66, 4.36], [0, 1.18, 6.48], 0.12, ["bottom"]));
    opaque.add(vWhiteBox([1.42, 0.24, 4.20], [0, 2.08, 6.48], 0.06, ["bottom"]));
    // 3 dark saddle arch ribs straddling the radial bridge (`v3-t044.90`)
    for (const bz of [5.15, 6.48, 7.80]) {
      opaque.add(vColorBox([2.14, 1.84, 0.26], "darkGray", [0, 1.22, bz], 0.045, ["bottom"]));
    }
    for (const sx of [-1.00, 1.00]) {
      emissive.add(vStrip([0.055, 0.12, 3.40], "cyan", [sx, 1.32, 6.48]));
    }

    // 4. Four Distinct Junction / Airlock / Substation Nodes Around the Ring (`v3-t044.90`)
    addWhiteRingNode(opaque, emissive, ringR, 0, detail, true);
    addWhiteRingNode(opaque, emissive, ringR, 1.96, detail, false);
    addDarkMechanicalRingNode(opaque, emissive, ringR, 3.36, detail);
    addWhiteRingNode(opaque, emissive, ringR, 4.42, detail, false);

    // 5. Perimeter Angled Davit Lamp Posts Around Inner Courtyard & Outer Ring (`v3-t044.90`)
    const outerLampAngles = detail === "far"
      ? [0.65, 2.65, 3.95, 5.35]
      : [0.52, 1.28, 2.64, 3.92, 5.02, 5.72];
    for (const la of outerLampAngles) {
      addDavitRingLamp(opaque, emissive, ringR + 1.48, la, true, detail);
    }
    if (detail !== "far") {
      for (const ia of [0.95, 2.68, 4.95]) {
        addDavitRingLamp(opaque, emissive, ringR - 1.44, ia, false, detail);
      }
    }

    return fuseVehicleBody("mb12-circular-corridor", opaque, emissive, null, detail === "near", 1.20).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "mb12-corridor-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsCircularCorridor(registry: PieceRegistry): void {
  registry.register<CircularCorridorParams>("MB-12", {
    parse: parseCircularCorridor,
    variants: {
      near: { detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ detail }) => buildCircularCorridor(detail),
  });
}
