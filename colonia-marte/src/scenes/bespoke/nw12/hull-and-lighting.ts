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

export const NW12_DIMS = { W: 12.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW12_DIMS;

/** Clean pearl tactical deck with hex-tread command arc pad & silver grating runners. */
export function buildCommandFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw12_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Beveled dark hex-tread command floor island beneath the 3-operator arc console
  addHexTractionPad(g, mats, 4.25, 4.45, 4.50, 4.10, 0.34);

  // Crisp silver ventilation grating strips framing West vista walk, North gallery & East counter
  addGratingStrip(g, mats, 1.28, 4.00, 0.36, 4.80);
  addGratingStrip(g, mats, 10.62, 4.00, 0.36, 4.80);
  addGratingStrip(g, mats, 5.05, 1.18, 4.20, 0.34);

  return g;
}

/** Monolithic bulkheads with panoramic West Jezero Mars vista window, South airlock & swept arches. */
export function buildCommandBulkheads(mats: CoreAerospaceMaterials, marsVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw12_hull_bulkheads";

  // Solid North & East walls
  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const eastWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // South wall (z = D, rotY = PI -> local +X maps to world -X): airlock at world x = 5.00 (localX = +1.00)
  const southAirlockHole = createChamferedHolePath(W / 2 - 5.00, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southAirlockHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // West wall (x = 0, rotY = +PI/2): wide panoramic Jezero Mars surface vista viewport centered at z = 4.00
  const westHole = makeRoundedHolePath(0.0, 1.56, 3.22, 1.44, 0.24);
  const westWall = buildMonolithicWall(D, H, 0.24, [westHole], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  addColonyMarsVistaWindow(g, mats, marsVistaMat, 3.20, 1.42, 0.0, 1.56, 4.00, Math.PI / 2, 0.24);

  // Curved dark-slate kick-chines stopping cleanly clear of South airlock portal
  addLowerChine(g, 9.85, 4.925, 0.0, 0, mats);
  addLowerChine(g, 4.05, 2.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 8.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Curved pearl-white upper coves with cool studio cyan perimeter glow
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Sweeping curved pearl-white architectural wall arches framing West Mars window & East counter cleanly
  for (const rz of [2.05, 5.95]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.62);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted grand dual-dome command center ceiling with matte coffer roof & recessed luminaires. */
export function buildCommandCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw12_sculpted_ceiling";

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

  // Matte dark-slate acoustic coffer roof (zero brown glare smudges!)
  const roof = makeMesh(new BoxGeometry(9.0, 0.10, 6.0), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, D / 2);
  g.add(roof);

  // Twin continuous louvered circular ceiling domes over Command Arc & Tactical Holotable
  const cmdDome = buildCeilingDomeRing(mats, 0.86, mats.cyanAccentEmissive);
  cmdDome.position.set(4.25, H, 4.00);
  g.add(cmdDome);

  const holoDome = buildCeilingDomeRing(mats, 0.86, mats.cyanAccentEmissive);
  holoDome.position.set(8.05, H, 4.00);
  g.add(holoDome);

  // Sculpted recessed linear luminaires framing the North & South coffer bays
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

/** Balanced warm Jezero window key + clean glare-free overhead dome fills + subtle holo uplight. */
export function buildCommandLighting(): Group {
  const g = new Group();
  g.name = "nw12_lighting_rig";

  g.add(new HemisphereLight("#e0eefc", "#343e4c", 0.52));

  // Warm Martian afternoon daylight streaming through West Jezero vista viewport
  const marsSun = new SpotLight("#ffcf9b", 76, 18, Math.PI * 0.44, 0.68, 1.6);
  marsSun.position.set(0.58, 2.30, 4.00);
  marsSun.target.position.set(6.20, 0.86, 3.85);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  // Lowered twin dome fills (y = 2.48 keeps white ceiling halo rings crisp & glare-free)
  const cmdFill = new PointLight("#eaf2fc", 3.10, 12.5, 1.7);
  cmdFill.position.set(4.25, 2.48, 4.00);
  g.add(cmdFill);

  const holoFill = new PointLight("#e6f2ff", 3.00, 12.5, 1.7);
  holoFill.position.set(8.05, 2.48, 4.00);
  g.add(holoFill);

  // Subtle cyan holographic glow localized over the octagonal Jezero holotable
  const holoGlow = new PointLight("#4ce0ff", 1.15, 3.6, 2.0);
  holoGlow.position.set(8.00, 1.42, 4.00);
  g.add(holoGlow);

  return g;
}
