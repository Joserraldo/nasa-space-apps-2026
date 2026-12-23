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

export const NW06_DIMS = { W: 8.0, D: 10.0, H: 3.04 } as const;
const { W, D, H } = NW06_DIMS;

/** Clean EVA staging deck: central hex-tread donning aisle + North airlock boot-drain grating. */
export function buildEvaFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw06_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central hex-tread staging aisle between suit bays & crew lockers
  addHexTractionPad(g, mats, 4.05, 4.85, 3.60, 6.20, 0.34);

  // North-East airlock approach perforated grating strip
  addGratingStrip(g, mats, 5.65, 1.05, 1.88, 0.96);

  return g;
}

/** Monolithic EVA Suit Room bulkheads with North airlock cutout & swept architectural wall ribs. */
export function buildEvaBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw06_hull_bulkheads";

  // North wall (z = 0, rotY = 0 -> localX = worldX - W/2): airlock access door at x = 5.65
  const northHole = createChamferedHolePath(5.65 - W / 2, 1.08, 1.56, 2.00, 0.22);
  const northWall = buildMonolithicWall(W, H, 0.24, [northHole], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const southWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const eastWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // Lower curved chines broken cleanly around North airlock
  addLowerChine(g, 4.68, 2.34, 0.0, 0, mats);
  addLowerChine(g, 1.40, 7.30, 0.0, 0, mats);
  addLowerChine(g, W, W / 2, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Upper canted hull slopes with cool-white cove bands
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Swept white architectural ribs framing the West suit bays & benches
  for (const rz of [2.85, 5.95, 8.65]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.22, 1.45);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Dual-dome coffer ceiling over EVA dressing aisle with matte roof & linear luminaires. */
export function buildEvaCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw06_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.42;
  const x1 = 6.58;
  const z0 = 1.45;
  const z1 = 8.55;
  const ch = 0.58;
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

  const ceilGeo = new ExtrudeGeometry(ceilShape, { depth: 0.42, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const perim = makeMesh(ceilGeo, mats.whiteShell, true, true);
  perim.position.set(0, H + 0.42, 0);
  g.add(perim);

  const roof = makeMesh(new BoxGeometry(5.6, 0.10, 7.6), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  for (const dz of [3.25, 6.75]) {
    const dome = buildCeilingDomeRing(mats, 0.80, mats.cyanAccentEmissive);
    dome.position.set(4.00, H, dz);
    g.add(dome);
  }

  for (const lx of [2.15, 5.85]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.20, 0.15, mats.coolStripEmissive);
    lum.position.set(lx, H + 0.42, 5.00);
    lum.rotation.y = Math.PI / 2;
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.10, 1.10],
    [6.90, 1.10],
    [1.10, 8.95],
    [6.90, 8.95],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(4.00, H, 0.90);
  g.add(sensor);

  return g;
}

/** Crisp studio lighting highlighting the West EVA suits, gold visors & North helmet rack. */
export function buildEvaLighting(): Group {
  const g = new Group();
  g.name = "nw06_lighting_rig";

  g.add(new HemisphereLight("#e6f2fc", "#323c4c", 0.58));

  const mainSpot = new SpotLight("#f6f8ff", 64, 18, Math.PI * 0.54, 0.68, 1.60);
  mainSpot.position.set(4.15, 2.68, 5.00);
  mainSpot.target.position.set(2.80, 1.00, 3.20);
  mainSpot.castShadow = true;
  mainSpot.shadow.mapSize.set(1024, 1024);
  mainSpot.shadow.camera.near = 0.4;
  mainSpot.shadow.camera.far = 16;
  mainSpot.shadow.bias = -0.00045;
  mainSpot.shadow.normalBias = 0.024;
  mainSpot.shadow.radius = 2.6;
  g.add(mainSpot, mainSpot.target);

  for (const lz of [2.35, 6.80]) {
    const fill = new PointLight("#eef5fc", 2.45, 11.0, 1.75);
    fill.position.set(4.00, 2.42, lz);
    g.add(fill);
  }

  return g;
}
