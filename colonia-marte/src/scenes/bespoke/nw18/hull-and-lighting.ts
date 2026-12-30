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
import { buildCeilingDomeRing, buildRecessedLinearLuminaire, addCeilingDownlight } from "../ceiling-kit";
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

export const NW18_DIMS = { W: 12.0, D: 12.0, H: 3.04 } as const;
const { W, D, H } = NW18_DIMS;

/** Clean pearl deck with hex-tread satellite cradle pad, observation deck island & silver grating. */
export function buildSatelliteBayFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw18_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Payload Bay beveled dark hex-tread service pad around the Mars orbiter cradle
  addHexTractionPad(g, mats, 6.0, 3.45, 7.60, 4.10, 0.36);
  // Observation Gallery hex-tread control island behind deployment console
  addHexTractionPad(g, mats, 6.0, 8.70, 6.80, 3.60, 0.34);

  // Silver perforated grating runners framing the payload bay & gallery aisles
  addGratingStrip(g, mats, 1.56, 3.45, 0.38, 4.40);
  addGratingStrip(g, mats, 10.44, 3.45, 0.38, 4.40);
  addGratingStrip(g, mats, 1.92, 8.70, 0.36, 3.80);
  addGratingStrip(g, mats, 10.08, 8.70, 0.36, 3.80);

  // Subtle amber safety floor guide strips inside vacuum payload bay
  for (const gx of [1.86, 10.14]) {
    const strip = makeMesh(new BoxGeometry(0.020, 0.005, 4.20), mats.amberLedEmissive, false, false);
    strip.position.set(gx, 0.011, 3.45);
    g.add(strip);
  }

  return g;
}

/** Monolithic perimeter walls with North Mars orbital cupola, North-East vacuum lock cutout & curved wall arches. */
export function buildSatelliteBayBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw18_hull_bulkheads";

  // North monolithic wall (z = 0, facing +Z): left wide Mars orbital cupola (x=3.80) + right vacuum lock (x=9.00)
  const northWall = buildMonolithicWall(
    W,
    H,
    0.24,
    [
      makeRoundedHolePath(3.80 - W / 2, 1.58, 3.42, 1.48, 0.24),
      createChamferedHolePath(9.00 - W / 2, 1.08, 1.56, 2.00, 0.22),
    ],
    mats.compositeWall,
    1.15,
  );
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const northCupola = buildArmoredViewportBay(mats, 3.40, 1.46, 0.24, 0.44);
  northCupola.position.set(3.80, 1.58, 0.0);
  g.add(northCupola);

  // South, West & East solid monolithic walls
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

  // Lower kick-chines clear of North-East vacuum lock
  addLowerChine(g, 7.80, 3.90, 0.0, 0, mats);
  addLowerChine(g, 2.04, 10.98, 0.0, 0, mats);
  addLowerChine(g, W, W / 2, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Upper curved pearl-white cove slopes (amber inside vacuum bay, cool studio inside observation gallery)
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, 6.0, 0.0, 3.0, Math.PI / 2, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, 5.6, 0.0, 9.2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, 6.0, W, 3.0, -Math.PI / 2, H, mats, mats.amberLedEmissive);
  addUpperCantedSlope(g, 5.6, W, 9.2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Sweeping curved pearl-white architectural wall arches in both zones
  for (const rz of [2.10, 4.80, 7.90, 10.50]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.80);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted dual-zone ceiling: louvered skylight dome over Payload Bay + louvered skylight dome over Gallery. */
export function buildSatelliteBayCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw18_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const addCofferHole = (z0: number, z1: number) => {
    const x0 = 2.00;
    const x1 = 10.00;
    const ch = 0.72;
    const h = new Path();
    h.moveTo(x0 + ch, z0);
    h.lineTo(x1 - ch, z0);
    h.lineTo(x1, z0 + ch);
    h.lineTo(x1, z1 - ch);
    h.lineTo(x1 - ch, z1);
    h.lineTo(x0 + ch, z1);
    h.lineTo(x0, z1 - ch);
    h.lineTo(x0, z0 + ch);
    h.closePath();
    ceilShape.holes.push(h);
  };
  addCofferHole(1.10, 5.30);
  addCofferHole(7.10, 11.10);

  const ceilGeo = new ExtrudeGeometry(ceilShape, { depth: 0.44, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const perim = makeMesh(ceilGeo, mats.whiteShell, true, true);
  perim.position.set(0, H + 0.44, 0);
  g.add(perim);

  // Matte dark-slate acoustic coffer roofs (zero specular smudges!)
  for (const cz of [3.20, 9.10]) {
    const roof = makeMesh(new BoxGeometry(8.5, 0.10, 4.8), mats.alcantaraSeat, false, true);
    roof.position.set(W / 2, H + 0.48, cz);
    g.add(roof);
  }

  // Payload Bay louvered dome (amber vacuum-bay accent) + Observation Gallery dome (cyan accent)
  const bayDome = buildCeilingDomeRing(mats, 0.90, mats.amberLedEmissive);
  bayDome.position.set(W / 2, H, 3.20);
  for (const ax of [-2.95, 2.95]) {
    const lum = buildRecessedLinearLuminaire(mats, 1.60, 0.16, mats.coolStripEmissive);
    lum.position.set(ax, 0.42, 0);
    lum.rotation.y = Math.PI / 2;
    bayDome.add(lum);
  }
  g.add(bayDome);

  const galleryDome = buildCeilingDomeRing(mats, 0.86, mats.cyanAccentEmissive);
  galleryDome.position.set(W / 2, H, 9.10);
  for (const ax of [-2.95, 2.95]) {
    const lum = buildRecessedLinearLuminaire(mats, 1.50, 0.16, mats.coolStripEmissive);
    lum.position.set(ax, 0.42, 0);
    lum.rotation.y = Math.PI / 2;
    galleryDome.add(lum);
  }
  g.add(galleryDome);

  for (const [fx, fz] of [
    [1.35, 1.25],
    [10.65, 1.25],
    [1.35, 10.75],
    [10.65, 10.75],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(W / 2, H, 7.90);
  g.add(sensor);

  return g;
}

/** Balanced, glare-free two-zone lighting rig showcasing the gold-MLI orbiter without burning white walls. */
export function buildSatelliteBayLighting(): Group {
  const g = new Group();
  g.name = "nw18_lighting_rig";

  g.add(new HemisphereLight("#dceaf8", "#323c4a", 0.50));

  // Dramatic warm Martian sunlight raking across the stowed orbiter satellite through North cupola
  const marsSpot = new SpotLight("#ffbe82", 60, 18, Math.PI * 0.40, 0.68, 1.65);
  marsSpot.position.set(3.80, 2.38, 0.52);
  marsSpot.target.position.set(6.10, 0.90, 3.60);
  marsSpot.castShadow = true;
  marsSpot.shadow.mapSize.set(1024, 1024);
  marsSpot.shadow.camera.near = 0.4;
  marsSpot.shadow.camera.far = 16;
  marsSpot.shadow.bias = -0.00045;
  marsSpot.shadow.normalBias = 0.024;
  marsSpot.shadow.radius = 2.6;
  g.add(marsSpot, marsSpot.target);

  // Lowered Payload Bay dome fill highlighting orbiter & robotic arms cleanly
  const bayFill = new PointLight("#e6f2ff", 3.0, 13.0, 1.7);
  bayFill.position.set(6.0, 2.48, 3.40);
  g.add(bayFill);

  // Lowered Observation Gallery dome fill illuminating deployment console evenly without ceiling glare
  const galleryFill = new PointLight("#e8f1fa", 2.45, 13.0, 1.8);
  galleryFill.position.set(6.0, 2.38, 9.35);
  g.add(galleryFill);

  // Restrained accent light at North-East vacuum transfer lock
  const lockAccent = new PointLight("#ffd08a", 0.85, 4.0, 2.0);
  lockAccent.position.set(9.0, 2.02, 1.48);
  g.add(lockAccent);

  return g;
}
