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

export const NW02_DIMS = { W: 12.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW02_DIMS;

/** Clean greenhouse composite floor with dark hex-tread hydroponic bay & silver drainage grating. */
export function buildGreenhouseFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw02_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central beveled dark hex-tread hydroponic bay beneath the 4 vertical grow towers
  addHexTractionPad(g, mats, 4.40, 3.65, 5.10, 4.30, 0.34);

  // Silver perforated drainage grating along the North water recycling bay & East botany aisle
  addGratingStrip(g, mats, 4.95, 1.02, 5.40, 0.52);
  addGratingStrip(g, mats, 10.62, 3.90, 0.36, 4.80);

  return g;
}

/** Monolithic greenhouse walls with twin West Jezero Mars windows, South airlock & swept arches. */
export function buildGreenhouseBulkheads(mats: CoreAerospaceMaterials, marsVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw02_hull_bulkheads";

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

  // West wall (x = 0, rotY = +PI/2 -> localX = D/2 - worldZ): twin Jezero Mars windows at z = 2.75 & 5.25
  const westHoles = [
    makeRoundedHolePath(D / 2 - 2.75, 1.56, 1.88, 1.42, 0.22),
    makeRoundedHolePath(D / 2 - 5.25, 1.56, 1.88, 1.42, 0.22),
  ];
  const westWall = buildMonolithicWall(D, H, 0.24, westHoles, mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  for (const wz of [2.75, 5.25]) {
    addColonyMarsVistaWindow(g, mats, marsVistaMat, 1.86, 1.40, 0.0, 1.56, wz, Math.PI / 2, 0.22);
  }

  // Curved dark-slate kick-chines stopping cleanly outside South airlock
  addLowerChine(g, 9.85, 4.925, 0.0, 0, mats);
  addLowerChine(g, 4.05, 2.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 8.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Curved pearl-white upper coves with crisp cool daylight perimeter glow
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Three sweeping curved pearl-white architectural wall arches framing BOTH West Mars vista windows cleanly
  for (const rz of [1.55, 4.00, 6.45]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.58);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted biodome ceiling coffer with twin louvered skylight domes & horticultural linear luminaires. */
export function buildGreenhouseCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw02_sculpted_ceiling";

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

  // Twin continuous louvered circular skylight domes over hydroponic aisles & East botany zone
  const growDome = buildCeilingDomeRing(mats, 0.86, mats.cyanAccentEmissive);
  growDome.position.set(4.40, H, 3.85);
  g.add(growDome);

  const labDome = buildCeilingDomeRing(mats, 0.84, mats.cyanAccentEmissive);
  labDome.position.set(8.35, H, 3.85);
  g.add(labDome);

  // Sculpted recessed linear horticultural / daylight luminaires
  for (const lz of [1.80, 6.15]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.20, 0.16, mats.warmStripEmissive);
    lum.position.set(6.30, H + 0.44, lz);
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.15, 1.05],
    [10.85, 1.05],
    [1.15, 6.95],
    [10.85, 6.95],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.warmStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(6.00, H, 0.72);
  g.add(sensor);

  return g;
}

/** Crisp daylight botanical lighting rig balancing emerald crops, sapphire H2O tanks & warm Jezero vista. */
export function buildGreenhouseLighting(): Group {
  const g = new Group();
  g.name = "nw02_lighting_rig";

  g.add(new HemisphereLight("#e8f4fc", "#35423c", 0.56));

  // Warm Martian sunlight pouring through the West twin viewports onto the lush vertical towers
  const marsSun = new SpotLight("#ffdfbc", 56, 18, Math.PI * 0.46, 0.68, 1.6);
  marsSun.position.set(0.60, 2.08, 4.00);
  marsSun.target.position.set(5.40, 0.88, 3.65);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  // Lowered overhead daylight dome fills (glare-free white rings!)
  const growFill = new PointLight("#ffa6ec", 5.6, 12.5, 1.7);
  growFill.position.set(4.40, 2.48, 3.85);
  g.add(growFill);

  const labFill = new PointLight("#eef5fc", 2.95, 12.0, 1.75);
  labFill.position.set(8.35, 2.48, 3.85);
  g.add(labFill);

  // Subtle translucent sapphire highlight across North pressurized water recycling tanks
  const tankGlow = new PointLight("#58c6ff", 1.10, 4.6, 2.0);
  tankGlow.position.set(4.95, 1.35, 1.55);
  g.add(tankGlow);

  return g;
}
