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

export const NW14_DIMS = { W: 8.0, D: 6.0, H: 3.04 } as const;
const { W, D, H } = NW14_DIMS;

/** Armored pearl deck with central hex-tread shelter pad, silver grating & amber storm strips. */
export function buildColonyShelterFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw14_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central beveled dark hex-tread radiation shelter floor island
  addHexTractionPad(g, mats, 4.0, 3.10, 4.70, 3.70, 0.30);

  // Flanking silver perforated grating runners
  addGratingStrip(g, mats, 1.18, 3.10, 0.34, 3.80);
  addGratingStrip(g, mats, 6.82, 3.10, 0.34, 3.80);

  // Warm amber storm guide strips strictly proud of deck (0.011 -> ZERO Z-fighting)
  for (const gx of [1.48, 6.52]) {
    const strip = makeMesh(new BoxGeometry(0.020, 0.005, 3.70), mats.amberLedEmissive, false, false);
    strip.position.set(gx, 0.011, 3.10);
    g.add(strip);
  }

  return g;
}

/** Windowless armored monolithic bulkheads with East chamfered blast hatch cutout & swept vault arches. */
export function buildColonyShelterBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw14_hull_bulkheads";

  // Solid North, South & West armored composite bulkheads (windowless bunker for radiation shielding)
  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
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

  // East wall (x = W, rotY = -PI/2 -> local +X maps to world +Z): blast airlock centered at z = 2.35 (localX = -0.65)
  const eastHatchHole = createChamferedHolePath(2.35 - D / 2, 1.08, 1.56, 2.00, 0.22);
  const eastWall = buildMonolithicWall(D, H, 0.24, [eastHatchHole], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // Curved dark-slate kick-chines stopping cleanly outside the East blast airlock portal
  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 1.92, 0.96, D, Math.PI, mats);
  addLowerChine(g, 3.92, 6.04, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, 1.38, W, 0.69, -Math.PI / 2, mats);
  addLowerChine(g, 2.66, W, 4.67, -Math.PI / 2, mats);

  // Curved pearl-white upper armor coves with warm amber storm-bunker accent
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.amberLedEmissive);

  // Two heavy sweeping curved pearl-white vault arches framing the East airlock & West water shield cleanly
  for (const rz of [1.35, 3.55]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.38);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted bunker ceiling coffer with amber louvered skylight dome & recessed linear luminaires. */
export function buildColonyShelterCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw14_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.25;
  const x1 = 6.75;
  const z0 = 1.05;
  const z1 = 4.95;
  const ch = 0.56;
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

  // Matte acoustic coffer roof (zero brown specular glare)
  const roof = makeMesh(new BoxGeometry(6.1, 0.10, 4.5), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  // Beveled pearl-white coffer collar rim
  const pad = 0.16;
  const trimOuter = new Shape();
  trimOuter.moveTo(x0 + ch - pad * 0.4, z0 - pad);
  trimOuter.lineTo(x1 - ch + pad * 0.4, z0 - pad);
  trimOuter.lineTo(x1 + pad, z0 + ch - pad * 0.4);
  trimOuter.lineTo(x1 + pad, z1 - ch + pad * 0.4);
  trimOuter.lineTo(x1 - ch + pad * 0.4, z1 + pad);
  trimOuter.lineTo(x0 + ch - pad * 0.4, z1 + pad);
  trimOuter.lineTo(x0 - pad, z1 - ch + pad * 0.4);
  trimOuter.lineTo(x0 - pad, z0 + ch - pad * 0.4);
  trimOuter.closePath();
  trimOuter.holes.push(hole);

  const trimGeo = new ExtrudeGeometry(trimOuter, {
    depth: 0.10,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  trimGeo.rotateX(Math.PI / 2);
  const cofferTrim = makeMesh(trimGeo, mats.whiteShell, false, true);
  cofferTrim.position.set(0, H + 0.10, 0);
  g.add(cofferTrim);

  // Centered louvered circular ceiling dome with amber storm-shelter telemetry halo
  const dome = buildCeilingDomeRing(mats, 0.72, mats.amberLedEmissive);
  dome.position.set(W / 2, H, D / 2);
  g.add(dome);

  // Left & right recessed architectural linear luminaires flanking the central dome
  for (const lx of [1.85, 6.15]) {
    const lum = buildRecessedLinearLuminaire(mats, 1.36, 0.15, mats.warmStripEmissive);
    lum.position.set(lx, H + 0.42, D / 2);
    lum.rotation.y = Math.PI / 2;
    g.add(lum);
  }

  for (const [fx, fz] of [
    [0.88, 0.80],
    [7.12, 0.80],
    [0.88, 5.20],
    [7.12, 5.20],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.warmStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(W / 2, H, 0.68);
  g.add(sensor);

  return g;
}

/** Calibrated glare-free colony radiation bunker lighting rig. */
export function buildColonyShelterLighting(): Group {
  const g = new Group();
  g.name = "nw14_lighting_rig";

  g.add(new HemisphereLight("#dce6f4", "#363c48", 0.50));

  // Soft warm key spotlight raking diagonally toward North storm telemetry & East blast hatch
  const keySpot = new SpotLight("#fff3e2", 56, 15, Math.PI * 0.48, 0.68, 1.7);
  keySpot.position.set(3.8, 2.80, 4.60);
  keySpot.target.position.set(4.8, 0.90, 1.30);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  keySpot.shadow.camera.near = 0.4;
  keySpot.shadow.camera.far = 12;
  keySpot.shadow.bias = -0.00045;
  keySpot.shadow.normalBias = 0.024;
  keySpot.shadow.radius = 2.4;
  g.add(keySpot, keySpot.target);

  // Lowered central dome fill (y = 2.46 keeps white ceiling rings completely glare-free!)
  const midFill = new PointLight("#eaf0fa", 2.75, 11.5, 1.75);
  midFill.position.set(4.0, 2.46, 3.00);
  g.add(midFill);

  // Subtle translucent sapphire glow across pressurized H2O shield columns & West water wall
  const waterGlow = new PointLight("#66caff", 1.20, 4.2, 2.0);
  waterGlow.position.set(1.45, 1.32, 1.85);
  g.add(waterGlow);

  // Restrained warm amber storm accent ahead of East sealed blast airlock
  const hatchGlow = new PointLight("#ffb65c", 0.85, 3.8, 2.0);
  hatchGlow.position.set(6.55, 2.00, 2.35);
  g.add(hatchGlow);

  return g;
}
