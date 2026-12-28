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

export const NW07_DIMS = { W: 10.0, D: 10.0, H: 3.04 } as const;
const { W, D, H } = NW07_DIMS;

/** Sterile pearl-white clinical floor with central hex-tread triage aisle & perimeter grating. */
export function buildInfirmaryFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw07_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central beveled dark hex-tread clinical walk pad between diagnostic scanner & recovery beds
  addHexTractionPad(g, mats, 5.00, 4.60, 5.80, 5.00, 0.36);

  // Crisp silver air-filtration grating runners
  addGratingStrip(g, mats, 1.42, 4.60, 0.34, 5.20);
  addGratingStrip(g, mats, 8.58, 4.60, 0.34, 5.20);

  return g;
}

/** Monolithic clinical bulkheads with East Jezero Mars vista window, South airlock & swept arches. */
export function buildInfirmaryBulkheads(mats: CoreAerospaceMaterials, marsVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw07_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  // South wall (z = D, rotY = PI -> localX = W/2 - worldX): main medical airlock at world x = 3.00
  const southHole = createChamferedHolePath(W / 2 - 3.00, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // East wall (x = W, rotY = -PI/2 -> localX = worldZ - D/2): Jezero Mars window at z = 4.20 (localX = -0.80)
  const eastHole = makeRoundedHolePath(4.20 - D / 2, 1.56, 3.22, 1.44, 0.24);
  const eastWall = buildMonolithicWall(D, H, 0.24, [eastHole], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  addColonyMarsVistaWindow(g, mats, marsVistaMat, 3.20, 1.42, W, 1.56, 4.20, -Math.PI / 2, 0.24);

  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 2.05, 1.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 6.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Sweeping curved pearl-white wall arches cleanly framing the East Mars vista window (`z = 2.60..5.80`)
  for (const rz of [2.15, 6.25]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.62);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted clinical ceiling coffer with grand louvered skylight dome & clean daylight luminaires. */
export function buildInfirmaryCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw07_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.65;
  const x1 = 8.35;
  const z0 = 1.65;
  const z1 = 8.35;
  const ch = 0.72;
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

  const roof = makeMesh(new BoxGeometry(7.2, 0.10, 7.2), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, D / 2);
  g.add(roof);

  const dome = buildCeilingDomeRing(mats, 0.92, mats.cyanAccentEmissive);
  dome.position.set(5.00, H, 4.75);
  g.add(dome);

  for (const lz of [2.35, 7.45]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.10, 0.16, mats.coolStripEmissive);
    lum.position.set(5.00, H + 0.44, lz);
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
  sensor.position.set(5.00, H, 0.82);
  g.add(sensor);

  return g;
}

/** Bright, serene, glare-free clinical daylight + warm East Martian sunset fill. */
export function buildInfirmaryLighting(): Group {
  const g = new Group();
  g.name = "nw07_lighting_rig";

  g.add(new HemisphereLight("#eaf4ff", "#38424e", 0.56));

  // Warm Martian daylight entering through East panoramic vista window
  const marsSun = new SpotLight("#ffd4a6", 68, 18, Math.PI * 0.46, 0.68, 1.6);
  marsSun.position.set(W - 0.58, 2.15, 4.20);
  marsSun.target.position.set(4.60, 0.88, 4.00);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  const mainFill = new PointLight("#f2f8ff", 3.15, 13.0, 1.7);
  mainFill.position.set(5.00, 2.48, 4.75);
  g.add(mainFill);

  const foreFill = new PointLight("#eef5fc", 2.25, 10.0, 1.75);
  foreFill.position.set(5.00, 2.42, 7.60);
  g.add(foreFill);

  const scannerGlow = new PointLight("#58d6ff", 0.95, 3.2, 2.0);
  scannerGlow.position.set(2.85, 1.48, 3.75);
  g.add(scannerGlow);

  return g;
}
