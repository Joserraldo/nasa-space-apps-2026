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
import { createChamferedHolePath, makeMesh } from "../geometry";
import {
  addCeilingDownlight,
  addFloorSlab,
  addGratingStrip,
  addHexTractionPad,
  addLowerChine,
  addUpperCantedSlope,
  buildCeilingDomeRing,
  buildMonolithicWall,
  buildRecessedLinearLuminaire,
  buildSweptWallArchRib,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";

export const NW17_DIMS = { W: 6.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW17_DIMS;

/** Armored pearl-gray deck with dark hex-tread central shelter aisle, silver grating & amber storm guide strips. */
export function buildShelterFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Central beveled dark hex-tread shelter traction deck
  addHexTractionPad(g, mats, 3.0, 4.0, 2.66, 6.24, 0.28);

  // Flanking silver perforated floor grating runners
  addGratingStrip(g, mats, 1.18, 4.0, 0.34, 5.80);
  addGratingStrip(g, mats, 4.82, 4.0, 0.34, 5.80);

  // Warm amber storm-evacuation guide strips strictly proud of deck (0.011 -> ZERO Z-fighting)
  for (const gx of [1.48, 4.52]) {
    const strip = makeMesh(new BoxGeometry(0.020, 0.005, 5.80), mats.amberLedEmissive, false, false);
    strip.position.set(gx, 0.011, 4.0);
    g.add(strip);
  }

  return g;
}

/** Windowless monolithic armored radiation-vault bulkheads with North chamfered airlock cutout & swept arches. */
export function buildShelterBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_hull_bulkheads";

  // North monolithic wall (z = 0, facing +Z) with chamfered blast airlock cutout centered at x = 3.00
  const airlockHole = createChamferedHolePath(0, 1.08, 1.56, 2.00, 0.22);
  const northWall = buildMonolithicWall(W, H, 0.24, [airlockHole], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  // Solid windowless South, West & East armored composite walls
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

  // Curved dark-slate kick-chines stopping cleanly outside the North airlock portal
  addLowerChine(g, 1.92, 0.96, 0.0, 0, mats);
  addLowerChine(g, 1.92, 5.04, 0.0, 0, mats);
  addLowerChine(g, 1.96, 0.98, D, Math.PI, mats);
  addLowerChine(g, 1.96, 5.02, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Curved pearl-white upper armor cove slopes with warm amber storm-lock alert coves
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.amberLedEmissive);

  // Three heavy sweeping curved pearl-white vault arches matching nw-15 & nw-16 architectural DNA
  for (const rz of [1.65, 3.85, 6.05]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.32);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted compact Subnautica ceiling vault coffer with amber-accented circular ring dome & linear luminaires. */
export function buildShelterCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.40;
  const x1 = 4.60;
  const z0 = 1.15;
  const z1 = 6.85;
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

  const roof = makeMesh(new BoxGeometry(3.8, 0.10, 6.3), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  // Beveled pearl-white coffer rim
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

  // Compact circular Subnautica vault dome ring with warm amber storm-lock telemetry accents
  const dome = buildCeilingDomeRing(mats, 0.66, mats.amberLedEmissive);
  dome.position.set(W / 2, H, 4.0);
  g.add(dome);

  // Fore & aft sculpted recessed linear vault luminaires inside the dark ceiling trough
  for (const lz of [2.05, 5.95]) {
    const luminaire = buildRecessedLinearLuminaire(mats, 1.24, 0.15, mats.warmStripEmissive);
    luminaire.position.set(W / 2, H + 0.42, lz);
    g.add(luminaire);
  }

  // Corner flush downlights + ceiling sensor domes
  for (const [fx, fz] of [
    [0.92, 0.85],
    [5.08, 0.85],
    [0.92, 7.15],
    [5.08, 7.15],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.warmStripEmissive);
  }
  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(W / 2, H, 0.72);
  g.add(sensor);

  return g;
}

/** Physically motivated, glare-free storm shelter vault lighting rig (zero blown-out white walls). */
export function buildShelterLighting(): Group {
  const g = new Group();
  g.name = "nw17_lighting_rig";

  g.add(new HemisphereLight("#dce6f4", "#343b48", 0.48));

  // Crisp neutral vault overhead key spot grazing forward onto water shields & North sealed blast airlock
  const keySpot = new SpotLight("#fff2e0", 54, 14, Math.PI * 0.46, 0.68, 1.7);
  keySpot.position.set(3.0, 2.82, 5.25);
  keySpot.target.position.set(3.0, 0.86, 1.15);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  keySpot.shadow.camera.near = 0.4;
  keySpot.shadow.camera.far = 12;
  keySpot.shadow.bias = -0.00045;
  keySpot.shadow.normalBias = 0.024;
  keySpot.shadow.radius = 2.4;
  g.add(keySpot, keySpot.target);

  // Lowered cleanly below vault dome halo so white ceiling rings stay glare-free
  const midVault = new PointLight("#eaf0fa", 2.55, 10.5, 1.8);
  midVault.position.set(3.0, 2.46, 3.95);
  g.add(midVault);

  // Soft aft fill above benches & CTB provision racks
  const aftVault = new PointLight("#eaf0fa", 2.0, 9.0, 1.85);
  aftVault.position.set(3.0, 2.74, 6.20);
  g.add(aftVault);

  // Subtle translucent sapphire accent on West & East pressurized H2O radiation walls
  const waterGlowW = new PointLight("#66caff", 1.25, 3.8, 2.0);
  waterGlowW.position.set(1.25, 1.32, 2.75);
  g.add(waterGlowW);

  const waterGlowE = new PointLight("#66caff", 1.25, 3.8, 2.0);
  waterGlowE.position.set(4.75, 1.32, 2.75);
  g.add(waterGlowE);

  // Restrained warm storm-lock accent ahead of North sealed blast airlock (keeps header text crisp!)
  const stormAirlockGlow = new PointLight("#ffb65c", 0.85, 3.8, 2.0);
  stormAirlockGlow.position.set(3.0, 2.02, 1.48);
  g.add(stormAirlockGlow);

  return g;
}
