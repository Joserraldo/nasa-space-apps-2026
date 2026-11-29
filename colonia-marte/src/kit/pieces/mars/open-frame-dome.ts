import { Group, Mesh, Vector3 } from "three";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { boxCenter } from "../station/helpers";
import { cleanGeodesicDome, extractDomeEdgesAndNodes } from "./buildings";
import { horizontalBand, registerColonyBuilding, type ColonyBuildingDetail } from "./colony-building-details";
import { fusedParts, location, repeatMesh } from "./transit-details";

function buildDome(detail: ColonyBuildingDetail) {
  const group = new Group();
  const subdivision = detail === "near" ? 2 : detail === "middle" ? 1 : 0;
  const sides = detail === "far" ? 12 : 20;
  const radius = 3.7;
  const spring = 0.69;
  // Stepped 3D-printed Martian regolith radiation berm (ESA/CHAPEA) + composite pressure collar + soft-hatch airlock
  group.add(
    horizontalBand(4.10, 0.24, 0.12, sides, "regolithShade"),
    horizontalBand(3.98, 0.24, 0.34, sides, "oxide"),
    horizontalBand(3.88, 0.38, 0.60, sides, "offWhite", 3.34),
    horizontalBand(3.82, 0.14, 0.84, sides, "darkGray", 3.38),
    horizontalBand(3.52, 0.12, 0.42, sides, "gray"),
    horizontalBand(1.42, 0.23, 0.59, 12, "darkGray"),
    // Pressurized airlock vestibule (+Z) with ribbed bellows collar & circular bulkhead hatch
    boxCenter([2.04, 2.12, 0.16], "darkGray", [0, 1.32, 3.04], 0.03),
    boxCenter([1.98, 2.08, 0.68], "offWhite", [0, 1.32, 3.46], 0.12),
    boxCenter([2.04, 0.14, 0.74], "darkGray", [0, 2.38, 3.46], 0.04),
    boxCenter([1.56, 1.74, 0.24], "darkGray", [0, 1.24, 3.82], 0.07),
    boxCenter([1.06, 1.06, 0.14], "hull", [0, 1.24, 3.92], 0.09),
    boxCenter([0.34, 0.34, 0.08], "darkGray", [0, 1.28, 3.98], 0.04),
    boxCenter([1.32, 0.058, 0.062], "cyan", [0, 2.24, 3.89], 0.012),
    // Apex pressure-relief vent cap & toroidal water/thermal crown collar
    horizontalBand(0.84, 0.15, spring + radius - 0.05, 12, "offWhite"),
    horizontalBand(0.44, 0.16, spring + radius + 0.06, 12, "darkGray"),
  );
  const shell = new Mesh(cleanGeodesicDome(radius, subdivision), materials.M_glass);
  shell.position.y = spring;
  group.add(shell);
  const { edges, nodes } = extractDomeEdgesAndNodes(radius + 0.02, subdivision);
  const up = new Vector3(0, 1, 0);
  const struts = edges.filter(([a, b]) => a.distanceToSquared(b) > 0.025).map(([a, b]) => {
    const midpoint = a.clone().lerp(b, 0.5);
    const placement = location(midpoint.x, midpoint.y + spring, midpoint.z);
    const axis = b.clone().sub(a);
    placement.scale.y = axis.length() + 0.04;
    placement.quaternion.setFromUnitVectors(up, axis.normalize());
    return placement;
  });
  const repeat = [repeatMesh(boxCenter([0.128, 1, 0.128], "offWhite", [0, 0, 0], 0.022), "White geodesic struts", struts)];
  if (detail !== "far") {
    repeat.push(repeatMesh(boxCenter([0.185, 0.15, 0.185], "darkGray", [0, 0, 0], 0.025), "Recessed joint collars",
      nodes.map(node => location(node.x, node.y + spring, node.z))));
    for (const z of [-1.25, 1.25]) {
      group.add(boxCenter([1.32, 0.39, 0.38], "offWhite", [0, 0.79, z], 0.055));
    }
    // External ECLSS scrubber + vertical freestanding thermal radiator wing (-Z rear, NASA/JSC)
    group.add(
      boxCenter([1.52, 0.78, 0.44], "hull", [0, 0.52, -3.76], 0.05),
      boxCenter([0.52, 0.56, 0.18], "darkGray", [-0.40, 0.56, -3.92], 0.022),
      boxCenter([0.52, 0.56, 0.18], "darkGray", [0.40, 0.56, -3.92], 0.022),
      boxCenter([1.04, 0.05, 0.05], "cyan", [0, 0.92, -3.90], 0.012),
      boxCenter([1.86, 0.96, 0.07], "offWhite", [0, 1.54, -3.86], 0.018),
      boxCenter([1.90, 0.07, 0.11], "darkGray", [0, 2.02, -3.86], 0.014),
      boxCenter([1.90, 0.07, 0.11], "darkGray", [0, 1.06, -3.86], 0.014),
    );
  }
  if (detail === "near") {
    for (const rx of [-0.58, 0, 0.58]) {
      group.add(boxCenter([0.045, 0.88, 0.10], "darkGray", [rx, 1.54, -3.86], 0.008));
    }
    for (const side of [-1, 1]) {
      for (const z of [-1.9, 0, 1.9]) {
        group.add(
          boxCenter([0.38, 0.34, 1.12], "darkGray", [side * 2.20, 0.63, z], 0.035),
          boxCenter([0.30, 0.10, 0.96], "leaf", [side * 2.20, 0.84, z], 0.022),
        );
      }
    }
  }
  return fusedParts("Structure and glazed atrium", group, detail === "near", repeat);
}

export function registerOpenFrameDome(registry: PieceRegistry): void {
  registerColonyBuilding(registry, "MB-05", buildDome);
}
