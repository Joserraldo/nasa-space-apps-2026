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

export const NW05_DIMS = { W: 8.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW05_DIMS;

/** Clean airlock deck: NW decontamination drainage grating bay + central-east hex staging pad. */
export function buildAirlockFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw05_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // NW Decontamination shower drainage grating bay
  addGratingStrip(g, mats, 2.00, 1.75, 2.64, 2.24);

  // Dry staging hex-tread pad covering East & South approach
  addHexTractionPad(g, mats, 5.45, 4.45, 3.30, 4.70, 0.32);

  // South approach runner leading from corridor hatch toward decon bay
  addHexTractionPad(g, mats, 2.20, 5.20, 2.10, 2.60, 0.24);

  return g;
}

/** Monolithic bulkheads with North exterior airlock cutout, East interior airlock cutout & swept arches. */
export function buildAirlockBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw05_hull_bulkheads";

  // North wall (z = 0, rotY = 0 -> localX = worldX - W/2): exterior Mars airlock at x = 2.00
  const northHole = createChamferedHolePath(2.00 - W / 2, 1.08, 1.56, 2.00, 0.22);
  const northWall = buildMonolithicWall(W, H, 0.24, [northHole], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  // East wall (x = W, rotY = -PI/2 -> localX = worldZ - D/2): interior habitat airlock at z = 3.65
  const eastHole = createChamferedHolePath(3.65 - D / 2, 1.08, 1.56, 2.00, 0.22);
  const eastWall = buildMonolithicWall(D, H, 0.24, [eastHole], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const southWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // Lower curved chines broken cleanly around airlocks
  addLowerChine(g, 1.04, 0.52, 0.0, 0, mats);
  addLowerChine(g, 5.04, 5.48, 0.0, 0, mats);
  addLowerChine(g, 2.70, W, 1.35, -Math.PI / 2, mats);
  addLowerChine(g, 3.40, W, 6.30, -Math.PI / 2, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, W, W / 2, D, Math.PI, mats);

  // Upper canted hull slopes with crisp LED coving
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Swept architectural wall arches framing decon bay & main staging chamber
  for (const rz of [3.25, 6.20]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.48);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted coffer ceiling with louvered skylight dome, cyan decon luminaire & matte alcantara roof. */
export function buildAirlockCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw05_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.40;
  const x1 = 6.60;
  const z0 = 1.30;
  const z1 = 6.70;
  const ch = 0.60;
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

  const roof = makeMesh(new BoxGeometry(5.6, 0.10, 5.8), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  // Louvered central staging skylight dome
  const dome = buildCeilingDomeRing(mats, 0.84, mats.cyanAccentEmissive);
  dome.position.set(4.65, H, 4.55);
  g.add(dome);

  // Dedicated recessed linear luminaires over decon bay & East airlock lane
  const deconLum = buildRecessedLinearLuminaire(mats, 1.80, 0.16, mats.cyanAccentEmissive);
  deconLum.position.set(2.25, H + 0.42, 2.20);
  g.add(deconLum);

  const stageLum = buildRecessedLinearLuminaire(mats, 2.00, 0.16, mats.coolStripEmissive);
  stageLum.position.set(5.45, H + 0.42, 2.25);
  g.add(stageLum);

  for (const [fx, fz] of [
    [1.10, 6.95],
    [6.90, 6.95],
    [6.90, 1.10],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(4.00, H, 0.90);
  g.add(sensor);

  return g;
}

/** Balanced airlock lighting pairing crisp white staging light with cool cyan UV decon wash. */
export function buildAirlockLighting(): Group {
  const g = new Group();
  g.name = "nw05_lighting_rig";

  g.add(new HemisphereLight("#e4f2ff", "#2e3948", 0.56));

  const mainKey = new SpotLight("#f4f8ff", 58, 16, Math.PI * 0.52, 0.68, 1.65);
  mainKey.position.set(4.55, 2.68, 4.35);
  mainKey.target.position.set(4.20, 0.80, 2.40);
  mainKey.castShadow = true;
  mainKey.shadow.mapSize.set(1024, 1024);
  mainKey.shadow.camera.near = 0.4;
  mainKey.shadow.camera.far = 14;
  mainKey.shadow.bias = -0.00045;
  mainKey.shadow.normalBias = 0.024;
  mainKey.shadow.radius = 2.6;
  g.add(mainKey, mainKey.target);

  // Cyan UV decontamination wash cleanly scoped inside NW shower bay
  const deconUv = new PointLight("#3ce4ff", 2.45, 4.8, 1.85);
  deconUv.position.set(2.00, 2.12, 1.75);
  g.add(deconUv);

  const southFill = new PointLight("#edf4fc", 2.20, 10.0, 1.75);
  southFill.position.set(3.80, 2.38, 6.10);
  g.add(southFill);

  return g;
}
