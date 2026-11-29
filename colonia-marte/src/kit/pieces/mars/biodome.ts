import { Group, IcosahedronGeometry, Mesh, Vector3 } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import type { PieceRegistry } from "../../registry";
import { boxCenter } from "../station/helpers";
import { cleanGeodesicDome } from "./buildings";
import { horizontalBand, registerColonyBuilding, type ColonyBuildingDetail } from "./colony-building-details";
import { MISSION_DARK_NAVY_RGB, MISSION_NAVY_RGB, MISSION_STEEL_RGB, tintedBoxCenter } from "./mars-helpers";
import { beam, fusedParts, location, pipe, repeatMesh } from "./transit-details";

const radius = 3.36;
const spring = 0.70;

function biodomeTree(detail: ColonyBuildingDetail) {
  const tree = new Group(), wood = new Group();
  tree.name = "Biodome tree";
  const floor = 0.85;
  wood.add(pipe([[0, floor, 0], [-0.09, 1.54, 0.03], [0.04, 2.22, -0.08], [0.13, 2.95, -0.09]], 0.13, 7, "regolithShade"));
  const branchCount = detail === "near" ? 11 : detail === "middle" ? 8 : 5;
  const crowns = [[], []] as ReturnType<typeof location>[][];
  for (let i = 0; i < branchCount; i++) {
    const angle = i * 2.39996, t = i / branchCount;
    const reach = 1.23 - 0.66 * t;
    const x = Math.cos(angle) * reach, z = Math.sin(angle) * reach;
    const y = 2.23 + 0.77 * t;
    wood.add(pipe([[0.025, 1.49 + 0.97 * t, 0], [x * 0.54, y - 0.26, z * 0.55], [x, y, z]],
      0.072 - 0.032 * t, 5, "regolithShade"));
    const canopy = location(x, y + 0.07, z);
    canopy.rotation.set(i * 0.51, angle, i * 0.4);
    canopy.scale.set(0.64 - 0.1 * t, 0.42, 0.52 + (i % 3) * 0.04);
    crowns[i % 2].push(canopy);
  }
  const crown = location(0.16, 3.02, -0.12);
  crown.scale.set(0.55, 0.42, 0.58);
  crowns[0].push(crown);
  tree.add(fusedParts("Tree trunk and branches", wood));
  for (const [index, tone] of (["leaf", "leafDark"] as const).entries()) {
    const raw = new IcosahedronGeometry(1, detail === "far" ? 0 : 1);
    const leaf = new Mesh(coloredGeometry(raw, tone, { weld: true }), materials.M_palette);
    raw.dispose();
    tree.add(repeatMesh(leaf, `Layered foliage ${tone}`, crowns[index]));
  }
  return tree;
}

function buildBiodome(detail: ColonyBuildingDetail) {
  const building = new Group(), base = new Group();
  const ribs = detail === "near" ? 12 : detail === "middle" ? 8 : 6;
  const panels = detail === "far" ? 12 : 20;
  // Stepped 3D-printed Martian regolith radiation-shielding berm (ESA / CHAPEA) + composite pressure collar
  base.add(
    horizontalBand(3.66, 0.24, 0.12, panels, "regolithShade"),
    horizontalBand(3.56, 0.24, 0.34, panels, "oxide"),
    horizontalBand(3.48, 0.36, 0.62, panels, "offWhite", 3.10),
    horizontalBand(3.44, 0.14, 0.86, panels, "darkGray", 3.12),
    horizontalBand(3.22, 0.12, 0.72, panels, "gray"),
    horizontalBand(1.43, 0.18, 0.78, panels, "darkGray", 1.22),
    horizontalBand(1.24, 0.13, 0.78, panels, "oxide"),
    // Pressurized airlock vestibule (+Z) with ribbed soft-hatch bellows collar, navy frame, amber hood & ramp handrails
    tintedBoxCenter([1.56, 1.88, 0.14], MISSION_DARK_NAVY_RGB, "mb06BellowsA", [0, 1.06, 2.94], 0.03),
    tintedBoxCenter([1.54, 1.86, 0.14], MISSION_NAVY_RGB, "mb06BellowsB", [0, 1.06, 3.08], 0.03),
    boxCenter([1.48, 1.84, 0.62], "offWhite", [0, 1.04, 3.36], 0.09),
    tintedBoxCenter([1.56, 0.14, 0.68], MISSION_STEEL_RGB, "mb06HoodSteel", [0, 1.94, 3.36], 0.04),
    tintedBoxCenter([1.14, 1.50, 0.22], MISSION_DARK_NAVY_RGB, "mb06HatchFrame", [0, 1.06, 3.68], 0.06),
    tintedBoxCenter([0.82, 0.88, 0.14], MISSION_NAVY_RGB, "mb06HatchLeaf", [0, 1.06, 3.77], 0.08),
    boxCenter([0.28, 0.28, 0.08], "darkGray", [0, 1.12, 3.83], 0.04),
    boxCenter([0.86, 0.055, 0.060], "cyan", [0, 1.84, 3.76], 0.014),
    boxCenter([1.56, 0.22, 0.88], "gray", [0, 0.11, 3.52], 0.05),
  );
  if (detail === "near") {
    // Grated airlock boarding ramp handrails (Mars Ice Home)
    for (const hx of [-0.72, 0.72]) {
      base.add(
        beam([hx, 0.22, 3.92], [hx, 0.92, 3.92], 0.045, "offWhite"),
        beam([hx, 0.92, 3.92], [hx, 1.06, 3.66], 0.045, "offWhite"),
      );
    }
  }
  // 8 structural bedrock anchor buttresses + leveling pads
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * Math.PI / 4;
    const x = Math.cos(angle), z = Math.sin(angle);
    base.add(beam([x * 3.14, 0.72, z * 3.14], [x * 3.60, 0.12, z * 3.60], 0.20, "hull"));
    const foot = boxCenter([0.40, 0.11, 0.36], "darkGray", [x * 3.58, 0.055, z * 3.58], 0.028);
    foot.rotation.y = -angle;
    base.add(foot);
  }
  // External ECLSS scrubber + NASA/JSC freestanding vertical heat-rejection thermal radiator wing (-Z rear)
  if (detail !== "far") {
    base.add(
      boxCenter([1.28, 0.86, 0.46], "hull", [0, 0.52, -3.40], 0.05),
      boxCenter([0.44, 0.64, 0.20], "darkGray", [-0.34, 0.58, -3.56], 0.024),
      boxCenter([0.44, 0.64, 0.20], "darkGray", [0.34, 0.58, -3.56], 0.024),
      boxCenter([0.92, 0.06, 0.06], "cyan", [0, 0.96, -3.54], 0.012),
      // Vertical corrugated radiator wing mounted above ECLSS skid on A-frame struts
      boxCenter([1.64, 0.92, 0.07], "offWhite", [0, 1.56, -3.52], 0.018),
      boxCenter([1.68, 0.07, 0.11], "darkGray", [0, 2.02, -3.52], 0.014),
      boxCenter([1.68, 0.07, 0.11], "darkGray", [0, 1.10, -3.52], 0.014),
    );
    if (detail === "near") {
      // Radiator cooling channel fins + twin pressurized O2/N2 buffer cylinders + manifold conduit
      for (const rx of [-0.52, 0, 0.52]) {
        base.add(boxCenter([0.045, 0.86, 0.10], "darkGray", [rx, 1.56, -3.52], 0.008));
      }
      for (const tx of [-0.78, 0.78]) {
        base.add(
          boxCenter([0.24, 0.72, 0.24], "offWhite", [tx, 0.52, -3.38], 0.07),
          boxCenter([0.27, 0.07, 0.27], "warning", [tx, 0.74, -3.38], 0.02),
          beam([tx, 0.92, -3.38], [tx, 1.14, -3.52], 0.05, "gray"),
        );
      }
      base.add(
        pipe([[-0.65, 0.78, -3.38], [-0.65, 0.78, -3.14]], 0.05, 6, "gray"),
        pipe([[0.65, 0.78, -3.38], [0.65, 0.78, -3.14]], 0.05, 6, "gray"),
      );
    }
  }
  // Apex pressure-relief skylight crown hub + Mars Ice Home water-reservoir collar
  base.add(
    horizontalBand(0.84, 0.15, spring + radius - 0.07, 12, "offWhite"),
    horizontalBand(0.48, 0.16, spring + radius + 0.04, 12, "darkGray"),
  );

  const strata = detail === "near" ? 6 : detail === "middle" ? 5 : 4;
  const meridians = [];
  const vertical = new Vector3(0, 1, 0);
  for (let rib = 0; rib < ribs; rib++) {
    const azimuth = (rib + 0.5) * 2 * Math.PI / ribs;
    const point = (step: number) => {
      const angle = step * Math.PI / 2 / strata;
      return new Vector3(Math.cos(azimuth) * Math.cos(angle) * radius, spring + Math.sin(angle) * radius,
        Math.sin(azimuth) * Math.cos(angle) * radius);
    };
    for (let step = 0; step < strata; step++) {
      const a = point(step), b = point(step + 1), center = a.clone().lerp(b, 0.5);
      const axis = b.sub(a);
      const transform = location(center.x, center.y, center.z);
      transform.scale.y = axis.length() + 0.025;
      transform.quaternion.setFromUnitVectors(vertical, axis.normalize());
      meridians.push(transform);
    }
  }
  // Horizontal latitudinal hoop tension rings intersecting the meridian ribs (real pressure-vessel physics)
  const ringAngles = detail === "far" ? [0.55] : [0.36, 0.84];
  for (const lat of ringAngles) {
    const ringR = Math.cos(lat) * (radius + 0.01);
    const ringY = spring + Math.sin(lat) * radius;
    const segs = ribs;
    for (let i = 0; i < segs; i++) {
      const a0 = (i + 0.5) * 2 * Math.PI / segs;
      const a1 = (i + 1.5) * 2 * Math.PI / segs;
      const p0 = new Vector3(Math.cos(a0) * ringR, ringY, Math.sin(a0) * ringR);
      const p1 = new Vector3(Math.cos(a1) * ringR, ringY, Math.sin(a1) * ringR);
      const mid = p0.clone().lerp(p1, 0.5);
      const axis = p1.sub(p0);
      const t = location(mid.x, mid.y, mid.z);
      t.scale.y = axis.length() + 0.02;
      t.quaternion.setFromUnitVectors(vertical, axis.normalize());
      meridians.push(t);
    }
  }
  const glazedShell = new Mesh(cleanGeodesicDome(radius - 0.045, detail === "far" ? 1 : 2), materials.M_glass);
  glazedShell.name = "Biodome glazing";
  glazedShell.position.y = spring;
  building.add(fusedParts("Biodome plinth and entrance", base, detail === "near", [
    repeatMesh(boxCenter([0.095, 1, 0.095], "offWhite", [0, 0, 0], 0.018), "Biodome pressure ribs", meridians),
  ]), glazedShell, biodomeTree(detail));
  return building;
}

export function registerBiodome(registry: PieceRegistry): void {
  registerColonyBuilding(registry, "MB-06", buildBiodome);
}
