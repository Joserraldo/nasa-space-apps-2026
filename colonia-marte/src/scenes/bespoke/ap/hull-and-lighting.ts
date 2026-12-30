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
import { createChamferedHolePath, createRoundedRectShape, makeMesh } from "../geometry";
import {
  addFloorSlab,
  addLowerChine,
  addUpperCantedSlope,
  buildMonolithicWall,
  buildSweptWallArchRib,
  makeRoundedHolePath,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";
import { addColonyMarsVistaWindow } from "../vista-kit";
import type { CabinSpacecraftMaterials } from "./cabin-materials";

export const AP_DIMS = { W: 8.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = AP_DIMS;

/**
 * Modular Star Citizen / Elysium Planitia aerospace composite floor decking
 * with a beveled technical central deck hatch plate & recessed perimeter LED seam (zero Earth wood!).
 */
export function buildCabinFloor(c: CabinSpacecraftMaterials): Group {
  const g = new Group();
  g.name = "ap_spacecraft_deck_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, c.aerospaceDeckFloor, 1.0);

  // Flush beveled technical central deck access plate (strictly stepped elevations: ZERO Z-fighting!)
  const rimGeo = new ExtrudeGeometry(createRoundedRectShape(3.52, 2.72, 0.16), {
    depth: 0.008,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const rim = makeMesh(rimGeo, c.graphiteArmor, false, true);
  rim.position.set(3.45, 0.009, 4.45);
  g.add(rim);

  // Crisp recessed cool-cyan technical deck seam outline strictly above rim (`y = 0.011..0.014`)
  const ledLoopShape = createRoundedRectShape(3.40, 2.60, 0.13);
  ledLoopShape.holes.push(createRoundedRectShape(3.34, 2.54, 0.11));
  const ledLoop = makeMesh(
    new ExtrudeGeometry(ledLoopShape, { depth: 0.003, bevelEnabled: false }).rotateX(Math.PI / 2),
    c.cyanAccentStrip,
    false,
    false,
  );
  ledLoop.position.set(3.45, 0.014, 4.45);
  g.add(ledLoop);

  // Inner satin-brushed deck hatch strictly proud of rim (`y = 0.011..0.017`)
  const centerGeo = new ExtrudeGeometry(createRoundedRectShape(3.30, 2.50, 0.10), {
    depth: 0.006,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const centerPlate = makeMesh(centerGeo, c.deckCenterPlate, false, true);
  centerPlate.position.set(3.45, 0.017, 4.45);
  g.add(centerPlate);

  // Subtle graphite floor walkway trim strip guiding from cabin airlock toward central deck
  const entryTrim = makeMesh(new BoxGeometry(1.56, 0.008, 0.64), c.graphiteArmor, false, true);
  entryTrim.position.set(6.65, 0.005, 0.56);
  g.add(entryTrim);

  return g;
}

/**
 * Molded pearl-white & brushed-graphite spacecraft pressure bulkheads with Mars porthole,
 * pressurized cabin airlock, dual structural hull arch ribs & recessed vertical rib sconces.
 */
export function buildCabinBulkheads(
  mats: CoreAerospaceMaterials,
  c: CabinSpacecraftMaterials,
  marsVistaMat: Material,
): Group {
  const g = new Group();
  g.name = "ap_spacecraft_bulkheads";

  // North wall (z = 0): Martian viewport inside sleeping pod (x=1.55) + cabin airlock (x=6.65)
  const northHoles = [
    makeRoundedHolePath(1.55 - W / 2, 1.48, 1.66, 1.06, 0.20),
    createChamferedHolePath(6.65 - W / 2, 1.08, 1.56, 2.00, 0.22),
  ];
  const northWall = buildMonolithicWall(W, H, 0.24, northHoles, c.hullCompositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  addColonyMarsVistaWindow(g, mats, marsVistaMat, 1.64, 1.04, 1.55, 1.48, 0.0, 0, 0.24);

  const southWall = buildMonolithicWall(W, H, 0.24, [], c.hullCompositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const westWall = buildMonolithicWall(D, H, 0.24, [], c.hullCompositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const eastWall = buildMonolithicWall(D, H, 0.24, [], c.hullCompositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // Dark graphite lower pressure-hull chine skirts around entire cabin perimeter
  addLowerChine(g, 5.70, 2.85, 0.0, 0, mats);
  addLowerChine(g, 0.42, 7.79, 0.0, 0, mats);
  addLowerChine(g, W, W / 2, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  // Crisp cool-white aerospace perimeter cove slopes (contrasting with warm amber inside sleeping pod!)
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Twin swept spacecraft pressure-hull arch ribs cleanly framing the East workstation bay
  for (const rz of [2.52, 5.48]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.48);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted spacecraft octagonal ceiling coffer in deep graphite with linear & dome aerospace luminaires. */
export function buildCabinCeiling(mats: CoreAerospaceMaterials, c: CabinSpacecraftMaterials): Group {
  const g = new Group();
  g.name = "ap_spacecraft_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.42;
  const x1 = 6.58;
  const z0 = 1.42;
  const z1 = 6.58;
  const ch = 0.64;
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

  const roof = makeMesh(new BoxGeometry(5.8, 0.10, 5.8), c.graphiteArmor, false, true);
  roof.position.set(W / 2, H + 0.46, D / 2);
  g.add(roof);

  const dome = buildCeilingDomeRing(mats, 0.76, mats.coolStripEmissive);
  dome.position.set(W / 2, H, D / 2);
  g.add(dome);

  for (const lx of [2.05, 5.95]) {
    const lum = buildRecessedLinearLuminaire(mats, 1.62, 0.16, mats.coolStripEmissive);
    lum.position.set(lx, H + 0.42, D / 2);
    lum.rotation.y = Math.PI / 2;
    g.add(lum);
  }

  for (const [fx, fz] of [
    [1.00, 1.00],
    [7.00, 1.00],
    [1.00, 7.00],
    [7.00, 7.00],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.coolStripEmissive);
  }

  const sensor = buildCeilingSensorDome(mats);
  sensor.position.set(4.00, H, 0.76);
  g.add(sensor);

  return g;
}

/**
 * Balanced Star Citizen / Elysium Planitia spacecraft lighting rig:
 * Crisp cool-neutral structural hull ambient + warm amber-gold glow INSIDE the recessed sleeping pod
 * + golden Martian sunlight streaming through the viewport across the composite deck!
 */
export function buildCabinLighting(): Group {
  const g = new Group();
  g.name = "ap_spacecraft_lighting";

  // Crisp aerospace hull hemisphere fill (cool pearl overhead, slate deck bounce)
  g.add(new HemisphereLight("#ddebf8", "#323b48", 0.56));

  // Warm Martian dusk light pouring through the sleeping-pod porthole onto the composite deck
  const marsSun = new SpotLight("#ffbd78", 52, 15, Math.PI * 0.46, 0.72, 1.65);
  marsSun.position.set(1.55, 1.98, 0.65);
  marsSun.target.position.set(4.45, 0.65, 4.35);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 14;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  // Neutral spacecraft ceiling dome fill
  const mainFill = new PointLight("#e6f0fa", 2.35, 11.5, 1.75);
  mainFill.position.set(4.00, 2.48, 4.10);
  g.add(mainFill);

  // Signature warm amber-gold indirect glow tucked INSIDE the sculpted recessed sleeping berth pod!
  const berthWarm = new PointLight("#ffc575", 3.15, 4.8, 1.80);
  berthWarm.position.set(1.52, 1.82, 0.78);
  g.add(berthWarm);

  // Crisp neutral-cool workstation task glow over the East cantilevered spacecraft console
  const deskGlow = new PointLight("#d6ebff", 1.75, 4.2, 1.85);
  deskGlow.position.set(6.48, 1.48, 3.65);
  g.add(deskGlow);

  return g;
}
