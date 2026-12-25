import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Path,
  PointLight,
  Shape,
  SpotLight,
  type Material,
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
  makeRoundedHolePath,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";
import { addColonyMarsVistaWindow } from "../vista-kit";

export const NW19_DIMS = { W: 10.0, D: 10.0, H: 3.04 } as const;
const { W, D, H } = NW19_DIMS;

/** Clean arctic station floor with central hex walkway & twin meltwater drainage grates. */
export function buildPolarFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw19_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central hex-tread walkway linking South airlocks to the North Polar Map & prep counter
  addHexTractionPad(g, mats, 5.00, 5.20, 2.35, 6.20, 0.30);

  // West Drill Chamber & East Thermal Melter meltwater drainage grating pads
  addGratingStrip(g, mats, 2.85, 4.45, 2.25, 2.85);
  addGratingStrip(g, mats, 7.15, 4.95, 2.25, 2.65);

  return g;
}

/** Monolithic polar bulkheads with panoramic East North-Polar Escarpment window & South airlock. */
export function buildPolarBulkheads(mats: CoreAerospaceMaterials, polarVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw19_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  // South wall (z = D, rotY = PI -> localX = W/2 - worldX): main polar airlock at x = 3.00
  const southHole = createChamferedHolePath(W / 2 - 3.00, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // East wall (x = W, rotY = -PI/2 -> localX = worldZ - D/2): panoramic North Polar ice escarpment vista!
  const eastHole = makeRoundedHolePath(4.10 - D / 2, 1.56, 3.30, 1.44, 0.24);
  const eastWall = buildMonolithicWall(D, H, 0.24, [eastHole], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  addColonyMarsVistaWindow(g, mats, polarVistaMat, 3.28, 1.42, W, 1.56, 4.10, -Math.PI / 2, 0.24);

  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 2.05, 1.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 6.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  for (const rz of [2.15, 6.10, 8.65]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.60);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Dual-dome arctic coffer ceiling framing the drill collar & thermal melter station. */
export function buildPolarCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw19_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.65;
  const x1 = 8.35;
  const z0 = 1.55;
  const z1 = 8.45;
  const ch = 0.68;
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

  const roof = makeMesh(new BoxGeometry(7.2, 0.10, 7.4), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  // Twin louvered skylight rings positioned over the West Drill Chamber & East Thermal Melter
  const drillDome = buildCeilingDomeRing(mats, 0.84, mats.cyanAccentEmissive);
  drillDome.position.set(3.05, H, 4.45);
  g.add(drillDome);

  const melterDome = buildCeilingDomeRing(mats, 0.84, mats.cyanAccentEmissive);
  melterDome.position.set(7.05, H, 4.85);
  g.add(melterDome);

  for (const lz of [2.45, 7.55]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.20, 0.16, mats.coolStripEmissive);
    lum.position.set(5.00, H + 0.42, lz);
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.15, 1.15],
    [8.85, 1.15],
    [1.15, 8.85],
    [8.85, 8.85],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(5.00, H, 0.92);
  g.add(sensor);

  return g;
}

/** Crisp arctic polar-daylight lighting rig balancing glacial blue skylight & cryo glow. */
export function buildPolarLighting(): Group {
  const g = new Group();
  g.name = "nw19_lighting_rig";

  g.add(new HemisphereLight("#dff2ff", "#2e4054", 0.58));

  // Cool glacial sunlight streaming cleanly through the East North-Polar escarpment window
  const polarSun = new SpotLight("#cdeaff", 72, 18, Math.PI * 0.50, 0.68, 1.55);
  polarSun.position.set(W - 0.55, 2.20, 4.10);
  polarSun.target.position.set(3.40, 0.90, 4.45);
  polarSun.castShadow = true;
  polarSun.shadow.mapSize.set(1024, 1024);
  polarSun.shadow.camera.near = 0.4;
  polarSun.shadow.camera.far = 16;
  polarSun.shadow.bias = -0.00045;
  polarSun.shadow.normalBias = 0.024;
  polarSun.shadow.radius = 2.6;
  g.add(polarSun, polarSun.target);

  for (const [lx, lz] of [
    [5.00, 2.60],
    [5.00, 7.10],
  ] as const) {
    const fill = new PointLight("#eef7ff", 2.55, 11.5, 1.72);
    fill.position.set(lx, 2.48, lz);
    g.add(fill);
  }

  // Focused cool cryo glow inside the pressurized ice-core drill chamber for View 2 clarity
  const cryoGlow = new PointLight("#58dcff", 1.85, 4.2, 1.90);
  cryoGlow.position.set(3.05, 1.35, 4.45);
  g.add(cryoGlow);

  return g;
}
