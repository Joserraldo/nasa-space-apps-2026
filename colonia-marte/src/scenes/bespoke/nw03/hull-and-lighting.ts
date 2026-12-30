import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Path,
  PointLight,
  Shape,
  SpotLight,
} from "three";
import { addCeilingDownlight, buildCeilingDomeRing, buildRecessedLinearLuminaire } from "../ceiling-kit";
import { createChamferedHolePath, makeMesh } from "../geometry";
import {
  addFloorSlab,
  addGratingStrip,
  addHexTractionPad,
  addLowerChine,
  addUpperCantedSlope,
  buildMonolithicWall,
  buildSweptWallArchRib,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";

export const NW03_DIMS = { W: 14.0, D: 12.0, H: 3.04 } as const;
const { W, D, H } = NW03_DIMS;

/** Clean vehicle garage deck: central hex pedestrian lane, rover bay pads & North dust-drain grates. */
export function buildGarageFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw03_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.5);

  // Central hex-tread pedestrian corridor leading straight to the North Wall Charge Meter
  addHexTractionPad(g, mats, 7.00, 6.45, 2.05, 8.80, 0.28);

  // Left (MV-01) & Right (MV-03) rover bay parking pads
  addHexTractionPad(g, mats, 3.90, 5.15, 3.30, 5.20, 0.30);
  addHexTractionPad(g, mats, 10.10, 5.15, 3.30, 5.20, 0.30);

  // North roll-up door regolith-wash drainage grates
  addGratingStrip(g, mats, 3.90, 1.32, 3.40, 0.96);
  addGratingStrip(g, mats, 10.10, 1.32, 3.40, 0.96);

  return g;
}

/** Monolithic garage bulkheads with East airlock cutout, wide swept arch ribs & cove strips. */
export function buildGarageBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw03_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.2);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const southWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.2);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.2);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  // East wall (x = W, rotY = -PI/2 -> localX = worldZ - D/2): habitat airlock at z = 2.85
  const eastHole = createChamferedHolePath(2.85 - D / 2, 1.08, 1.56, 2.00, 0.22);
  const eastWall = buildMonolithicWall(D, H, 0.24, [eastHole], mats.compositeWall, 1.2);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // Lower chines broken cleanly around garage doors & East airlock
  addLowerChine(g, 1.85, 0.925, 0.0, 0, mats);
  addLowerChine(g, 2.10, 7.00, 0.0, 0, mats);
  addLowerChine(g, 1.85, 13.075, 0.0, 0, mats);
  addLowerChine(g, W, W / 2, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, 1.90, W, 0.95, -Math.PI / 2, mats);
  addLowerChine(g, 8.20, W, 7.90, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  for (const rz of [3.40, 6.80, 9.80]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.26, 1.85);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Twin-bay vehicle garage ceiling coffer with dual louvered skylight domes & linear bay lights. */
export function buildGarageCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw03_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.90;
  const x1 = 12.10;
  const z0 = 1.65;
  const z1 = 10.35;
  const ch = 0.78;
  const hole = new Path();
  hole.moveTo(x0 + ch, z0);
  hole.lineTo(x1 - ch, z0);
  hole.lineTo(x1, z0 + ch);
  hole.lineTo(x1, z1 - ch);
  hole.lineTo(x1 - ch, z1);
  hole.lineTo(x0 + ch, z1);
  hole.lineTo(x0, z1 - ch);
  hole.lineTo(x0, z0 + ch);
  hole.closePath();
  ceilShape.holes.push(hole);

  const ceilGeo = new ExtrudeGeometry(ceilShape, { depth: 0.44, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const perim = makeMesh(ceilGeo, mats.whiteShell, true, true);
  perim.position.set(0, H + 0.44, 0);
  g.add(perim);

  const roof = makeMesh(new BoxGeometry(10.8, 0.10, 9.2), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, D / 2);
  g.add(roof);

  // Twin louvered skylight rings centered cleanly over both rover bays
  for (const dx of [4.15, 9.85]) {
    const dome = buildCeilingDomeRing(mats, 0.94, mats.cyanAccentEmissive);
    dome.position.set(dx, H, 5.55);
    g.add(dome);
  }

  // Center spine & bay linear recessed luminaires
  for (const lz of [3.20, 8.60]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.40, 0.16, mats.coolStripEmissive);
    lum.position.set(7.00, H + 0.44, lz);
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.20, 1.20],
    [12.80, 1.20],
    [1.20, 10.80],
    [12.80, 10.80],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(7.00, H, 0.95);
  g.add(sensor);

  return g;
}

/** Crisp bright workshop lighting revealing both rovers, the lift bay & North charge meter. */
export function buildGarageLighting(): Group {
  const g = new Group();
  g.name = "nw03_lighting_rig";

  g.add(new HemisphereLight("#e8f2fc", "#343e4e", 0.62));

  const baySpot = new SpotLight("#f6f8ff", 82, 22, Math.PI * 0.56, 0.68, 1.50);
  baySpot.position.set(7.00, 2.75, 6.20);
  baySpot.target.position.set(7.00, 0.60, 4.40);
  baySpot.castShadow = true;
  baySpot.shadow.mapSize.set(1024, 1024);
  baySpot.shadow.camera.near = 0.4;
  baySpot.shadow.camera.far = 18;
  baySpot.shadow.bias = -0.00045;
  baySpot.shadow.normalBias = 0.024;
  baySpot.shadow.radius = 2.6;
  g.add(baySpot, baySpot.target);

  for (const [lx, lz] of [
    [3.90, 4.80],
    [10.10, 4.80],
    [7.00, 2.25],
    [7.00, 9.20],
  ] as const) {
    const fill = new PointLight("#eef5fc", 2.85, 13.0, 1.70);
    fill.position.set(lx, 2.52, lz);
    g.add(fill);
  }

  return g;
}
