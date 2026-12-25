import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Path,
  PointLight,
  Shape,
  SpotLight,
  TorusGeometry,
} from "three";
import { addCeilingDownlight, buildCeilingDomeRing, buildRecessedLinearLuminaire } from "../ceiling-kit";
import { createChamferedHolePath, makeMesh } from "../geometry";
import {
  addFloorSlab,
  addGratingStrip,
  addLowerChine,
  addUpperCantedSlope,
  buildMonolithicWall,
  buildSweptWallArchRib,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";

export const NW04_DIMS = { W: 16.0, D: 16.0, H: 5.60 } as const;
const { W, D, H } = NW04_DIMS;

/** Monumental hangar floor with recessed octagonal dark hex landing pad & blast-deflector grate. */
export function buildHangarFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.8);

  const cx = 7.45;
  const cz = 5.95;

  // Sculpted white octagonal outer landing-pad curb + dark hex inner deck + glowing alignment ring
  const padCurb = makeMesh(new CylinderGeometry(4.15, 4.24, 0.016, 8), mats.whiteShell, false, true);
  padCurb.position.set(cx, 0.008, cz);
  padCurb.rotation.y = Math.PI / 8;
  g.add(padCurb);

  const padDeck = makeMesh(new CylinderGeometry(3.86, 3.88, 0.014, 8), mats.perforatedDeck, false, true);
  padDeck.position.set(cx, 0.019, cz);
  padDeck.rotation.y = Math.PI / 8;
  g.add(padDeck);

  const padRing = makeMesh(
    new TorusGeometry(3.45, 0.022, 8, 48).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  padRing.position.set(cx, 0.032, cz);
  g.add(padRing);

  // Center exhaust blast-deflector titanium grating directly beneath MV-12 lander engines
  addGratingStrip(g, mats, cx, cz, 2.50, 2.50);

  // Service walkway grating strips along West fuel bay & South staging lane
  addGratingStrip(g, mats, 2.55, 5.95, 0.42, 8.20);
  addGratingStrip(g, mats, 7.60, 13.30, 5.60, 0.44);

  return g;
}

/** Double-height 5.60 m monumental hangar bulkheads with crane rail corbels & sweeping ribs. */
export function buildHangarBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.28, [], mats.compositeWall, 1.4);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  // South wall (z = D, rotY = PI -> localX = W/2 - worldX): twin habitat airlocks at x = 3.00 & 13.00
  const southHoles = [
    createChamferedHolePath(W / 2 - 3.00, 1.08, 1.56, 2.00, 0.22),
    createChamferedHolePath(W / 2 - 13.00, 1.08, 1.56, 2.00, 0.22),
  ];
  const southWall = buildMonolithicWall(W, H, 0.28, southHoles, mats.compositeWall, 1.4);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const westWall = buildMonolithicWall(D, H, 0.28, [], mats.compositeWall, 1.4);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const eastWall = buildMonolithicWall(D, H, 0.28, [], mats.compositeWall, 1.4);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // Mid-height architectural datum band (y = 2.75 m) + overhead gantry crane rail ledges (y = 4.24 m)
  for (const [x, z, rotY, len] of [
    [0.06, D / 2, Math.PI / 2, D],
    [W - 0.06, D / 2, -Math.PI / 2, D],
  ] as const) {
    const datum = makeMesh(new BoxGeometry(len, 0.10, 0.14), mats.darkAnodized, false, true);
    datum.position.set(x, 2.76, z);
    datum.rotation.y = rotY;
    g.add(datum);

    const railLedge = makeMesh(new BoxGeometry(len, 0.18, 0.34), mats.titaniumFrame);
    railLedge.position.set(x + (x < 1 ? 0.12 : -0.12), 4.24, z);
    railLedge.rotation.y = rotY;
    g.add(railLedge);
  }

  // Lower curved chines broken cleanly around North blast doors & South twin airlocks
  addLowerChine(g, 2.95, 1.475, 0.0, 0, mats);
  addLowerChine(g, 2.95, 14.525, 0.0, 0, mats);
  addLowerChine(g, 2.05, 1.025, D, Math.PI, mats);
  addLowerChine(g, 8.10, 8.00, D, Math.PI, mats);
  addLowerChine(g, 2.05, 14.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Upper canted hull slopes at H = 5.60 m
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Monumental sweeping double-height white architectural hangar arches
  for (const rz of [3.20, 8.00, 12.80]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.34, 2.15);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** High-bay sculpted hangar coffer ceiling (y = 5.60 m) with twin giant louvered skylight rings. */
export function buildHangarCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 2.10;
  const x1 = 13.90;
  const z0 = 2.10;
  const z1 = 13.90;
  const ch = 1.05;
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

  const ceilGeo = new ExtrudeGeometry(ceilShape, { depth: 0.56, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const perim = makeMesh(ceilGeo, mats.whiteShell, true, true);
  perim.position.set(0, H + 0.56, 0);
  g.add(perim);

  const roof = makeMesh(new BoxGeometry(12.6, 0.12, 12.6), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.60, D / 2);
  g.add(roof);

  // Twin giant high-bay louvered hangar skylight rings
  for (const dx of [5.35, 10.65]) {
    const dome = buildCeilingDomeRing(mats, 1.32, mats.cyanAccentEmissive);
    dome.position.set(dx, H, 6.20);
    g.add(dome);
  }

  // High-bay recessed linear luminaires flanking North & South roof spans
  for (const lz of [3.20, 11.40]) {
    for (const lx of [5.35, 10.65]) {
      const lum = buildRecessedLinearLuminaire(mats, 2.80, 0.20, mats.coolStripEmissive);
      lum.position.set(lx, H + 0.56, lz);
      g.add(lum);
    }
  }

  for (const [fx, fz] of [
    [1.35, 1.35],
    [14.65, 1.35],
    [1.35, 14.65],
    [14.65, 14.65],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(8.00, H, 1.25);
  g.add(sensor);

  return g;
}

/** Monumental high-bay lighting highlighting MV-12 Family Lander, gantry crane & control booth. */
export function buildHangarLighting(): Group {
  const g = new Group();
  g.name = "nw04_lighting_rig";

  g.add(new HemisphereLight("#eaf3ff", "#364050", 0.68));

  // Primary high-bay shadow key spotlight sweeping cleanly over MV-12 lander & octagonal pad
  const padKey = new SpotLight("#f6f8ff", 145, 28, Math.PI * 0.56, 0.68, 1.35);
  padKey.position.set(7.45, 5.15, 8.40);
  padKey.target.position.set(7.45, 1.20, 5.95);
  padKey.castShadow = true;
  padKey.shadow.mapSize.set(1024, 1024);
  padKey.shadow.camera.near = 0.6;
  padKey.shadow.camera.far = 22;
  padKey.shadow.bias = -0.00045;
  padKey.shadow.normalBias = 0.026;
  padKey.shadow.radius = 2.6;
  g.add(padKey, padKey.target);

  for (const [lx, ly, lz, intensity] of [
    [7.45, 4.60, 2.80, 3.8],
    [12.35, 3.45, 9.15, 3.6],
    [3.20, 3.90, 9.20, 3.2],
    [7.80, 4.45, 13.00, 3.2],
  ] as const) {
    const fill = new PointLight("#eef5fc", intensity, 16.0, 1.55);
    fill.position.set(lx, ly, lz);
    g.add(fill);
  }

  // Dedicated soft emerald bounce inside the raised control booth for View 2 switch clarity
  const boothGlow = new PointLight("#46f09e", 1.35, 3.6, 1.9);
  boothGlow.position.set(12.25, 2.95, 9.20);
  g.add(boothGlow);

  return g;
}
