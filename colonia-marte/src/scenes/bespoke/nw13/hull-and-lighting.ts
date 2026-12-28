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
  buildArmoredViewportBay,
  buildMonolithicWall,
  buildSweptWallArchRib,
  makeRoundedHolePath,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";

export const NW13_DIMS = { W: 12.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW13_DIMS;

/** Clean pearl comms deck with central beveled dark hex-tread arc pad & silver grating strips. */
export function buildCommsFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw13_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Beveled dark hex-tread comms operator floor pad
  addHexTractionPad(g, mats, 5.55, 4.35, 5.20, 4.10, 0.36);

  // Silver perforated ventilation grating runners
  addGratingStrip(g, mats, 1.28, 4.00, 0.36, 4.80);
  addGratingStrip(g, mats, 10.62, 4.00, 0.36, 4.80);
  addGratingStrip(g, mats, 5.05, 1.18, 4.40, 0.34);

  return g;
}

/** Monolithic bulkheads with TRUE transparent West DSN dish viewport, South airlock & swept arches. */
export function buildCommsBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw13_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const eastWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // South wall (z = D, rotY = PI): chamfered airlock cutout at world x = 5.00 (localX = +1.00)
  const southAirlockHole = createChamferedHolePath(W / 2 - 5.00, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southAirlockHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // West wall (x = 0, rotY = +PI/2): wide TRUE transparent viewport opening onto 3D exterior DSN dish!
  const westHole = makeRoundedHolePath(0.0, 1.56, 3.24, 1.46, 0.24);
  const westWall = buildMonolithicWall(D, H, 0.24, [westHole], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const westViewport = buildArmoredViewportBay(mats, 3.22, 1.44, 0.24, 0.42);
  westViewport.position.set(0.0, 1.56, 4.00);
  westViewport.rotation.y = Math.PI / 2;
  g.add(westViewport);

  // Curved dark-slate kick-chines stopping cleanly outside South airlock
  addLowerChine(g, 7.90, 3.95, 0.0, 0, mats);
  addLowerChine(g, 2.04, 10.98, 0.0, 0, mats);
  addLowerChine(g, 4.05, 2.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 8.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Curved pearl-white upper coves with cool studio cyan perimeter glow
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Sweeping curved pearl-white wall arches cleanly framing West panoramic DSN dish window
  for (const rz of [2.05, 5.95]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.62);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted dual-dome deep-space comms ceiling coffer with matte roof & recessed linear luminaires. */
export function buildCommsCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw13_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.75;
  const x1 = 10.25;
  const z0 = 1.25;
  const z1 = 6.75;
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

  const ceilGeo = new ExtrudeGeometry(ceilShape, { depth: 0.44, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const perim = makeMesh(ceilGeo, mats.whiteShell, true, true);
  perim.position.set(0, H + 0.44, 0);
  g.add(perim);

  const roof = makeMesh(new BoxGeometry(9.0, 0.10, 6.0), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, D / 2);
  g.add(roof);

  const westDome = buildCeilingDomeRing(mats, 0.86, mats.cyanAccentEmissive);
  westDome.position.set(4.30, H, 4.00);
  g.add(westDome);

  const eastDome = buildCeilingDomeRing(mats, 0.84, mats.cyanAccentEmissive);
  eastDome.position.set(8.10, H, 4.00);
  g.add(eastDome);

  for (const lz of [1.80, 6.20]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.20, 0.16, mats.coolStripEmissive);
    lum.position.set(6.15, H + 0.44, lz);
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.15, 1.05],
    [10.85, 1.05],
    [1.15, 6.95],
    [10.85, 6.95],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(6.00, H, 0.72);
  g.add(sensor);

  return g;
}

/** Calibrated interior + exterior Martian dish sunlight rig (zero glare on interior white hulls). */
export function buildCommsLighting(): Group {
  const g = new Group();
  g.name = "nw13_lighting_rig";

  g.add(new HemisphereLight("#e0eefc", "#3a3942", 0.52));

  // Warm Martian daylight pouring in from the West viewport onto the comms arc
  const marsSun = new SpotLight("#ffcb96", 70, 18, Math.PI * 0.44, 0.68, 1.6);
  marsSun.position.set(0.58, 2.15, 4.00);
  marsSun.target.position.set(6.00, 0.86, 4.10);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  // Lowered twin interior dome fills (y = 2.48 keeps white ceiling rings crisp)
  const westFill = new PointLight("#eaf2fc", 2.95, 12.5, 1.7);
  westFill.position.set(4.30, 2.48, 4.00);
  g.add(westFill);

  const eastFill = new PointLight("#eaf2fc", 2.85, 12.5, 1.7);
  eastFill.position.set(8.10, 2.48, 4.00);
  g.add(eastFill);

  // Dedicated warm exterior Mars daylight illuminating the 3D parabolic dish outside the West window!
  const exteriorSun = new PointLight("#ffd8b2", 14.0, 14.0, 1.35);
  exteriorSun.position.set(-1.60, 3.60, 4.80);
  g.add(exteriorSun);

  const dishFill = new PointLight("#70c4ff", 2.4, 8.0, 1.6);
  dishFill.position.set(-2.20, 1.60, 2.00);
  g.add(dishFill);

  return g;
}
