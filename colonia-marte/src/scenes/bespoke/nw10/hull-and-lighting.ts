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

export const NW10_DIMS = { W: 12.0, D: 12.0, H: 3.04 } as const;
const { W, D, H } = NW10_DIMS;

/** Clean science lab floor with central hex-tread containment island & air-filtration grating. */
export function buildLabFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw10_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  addHexTractionPad(g, mats, 6.00, 5.80, 6.40, 5.80, 0.38);

  addGratingStrip(g, mats, 1.56, 5.80, 0.36, 6.20);
  addGratingStrip(g, mats, 10.44, 5.80, 0.36, 6.20);

  return g;
}

/** Monolithic science lab bulkheads with twin East Mars vista windows, South airlock & swept arches. */
export function buildLabBulkheads(mats: CoreAerospaceMaterials, marsVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw10_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  // South wall (z = D, rotY = PI -> localX = W/2 - worldX): main lab airlock at world x = 3.40
  const southHole = createChamferedHolePath(W / 2 - 3.40, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // East wall (x = W, rotY = -PI/2 -> localX = worldZ - D/2): twin panoramic Jezero Mars windows!
  const eastHoles = [
    makeRoundedHolePath(3.90 - D / 2, 1.56, 2.82, 1.44, 0.24),
    makeRoundedHolePath(8.10 - D / 2, 1.56, 2.82, 1.44, 0.24),
  ];
  const eastWall = buildMonolithicWall(D, H, 0.24, eastHoles, mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  for (const ez of [3.90, 8.10]) {
    addColonyMarsVistaWindow(g, mats, marsVistaMat, 2.80, 1.42, W, 1.56, ez, -Math.PI / 2, 0.24);
  }

  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 2.45, 1.225, D, Math.PI, mats);
  addLowerChine(g, 7.65, 8.175, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  for (const rz of [2.00, 6.00, 10.00]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.75);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Grand dual-dome science laboratory ceiling coffer with matte roof & cool daylight luminaires. */
export function buildLabCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw10_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.90;
  const x1 = 10.10;
  const z0 = 1.65;
  const z1 = 10.35;
  const ch = 0.76;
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

  const roof = makeMesh(new BoxGeometry(8.8, 0.10, 9.2), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, D / 2);
  g.add(roof);

  for (const dz of [3.95, 8.05]) {
    const dome = buildCeilingDomeRing(mats, 0.88, mats.cyanAccentEmissive);
    dome.position.set(6.00, H, dz);
    g.add(dome);
  }

  for (const lx of [2.95, 9.05]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.40, 0.16, mats.coolStripEmissive);
    lum.position.set(lx, H + 0.44, 6.00);
    lum.rotation.y = Math.PI / 2;
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.25, 1.25],
    [10.75, 1.25],
    [1.25, 10.75],
    [10.75, 10.75],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(6.00, H, 0.88);
  g.add(sensor);

  return g;
}

/** Crisp daylight laboratory lighting balancing East Martian sunlight & specimen gloveboxes. */
export function buildLabLighting(): Group {
  const g = new Group();
  g.name = "nw10_lighting_rig";

  g.add(new HemisphereLight("#e6f2fc", "#353e4c", 0.54));

  const marsSun = new SpotLight("#ffcf9b", 76, 20, Math.PI * 0.48, 0.68, 1.55);
  marsSun.position.set(W - 0.60, 2.15, 6.00);
  marsSun.target.position.set(5.40, 0.90, 5.40);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 18;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  for (const lz of [4.10, 7.90]) {
    const fill = new PointLight("#eef5fc", 3.05, 13.0, 1.72);
    fill.position.set(6.00, 2.48, lz);
    g.add(fill);
  }

  const cryoAccent = new PointLight("#58d6ff", 0.95, 3.2, 2.0);
  cryoAccent.position.set(7.45, 1.35, 4.55);
  g.add(cryoAccent);

  return g;
}
