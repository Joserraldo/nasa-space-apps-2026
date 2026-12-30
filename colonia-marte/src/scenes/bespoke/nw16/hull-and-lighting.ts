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
  buildArmoredViewportBay,
  buildCeilingDomeRing,
  buildMonolithicWall,
  buildRecessedLinearLuminaire,
  buildSweptWallArchRib,
  makeRoundedHolePath,
} from "../hull-kit";
import type { CoreAerospaceMaterials } from "../materials";
import { buildCeilingSensorDome } from "../props-kit";

export const NW16_DIMS = { W: 10.0, D: 12.0, H: 3.04 } as const;
const { W, D, H } = NW16_DIMS;

/** Clean pearl-gray composite floor with beveled hex-tread habitation islands & silver perforated grating runners. */
export function buildCommonFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw16_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  // Main beveled dark hex-tread island centered under briefing table & seating
  addHexTractionPad(g, mats, 4.35, 5.65, 4.10, 4.86, 0.34);
  // Secondary hex-tread boarding island approaching South airlock
  addHexTractionPad(g, mats, 5.00, 10.42, 2.86, 1.72, 0.24);

  // Silver perforated floor grating runners flanking the central habitation zone
  addGratingStrip(g, mats, 1.62, 5.65, 0.38, 6.20);
  addGratingStrip(g, mats, 7.12, 5.65, 0.38, 6.20);
  addGratingStrip(g, mats, 4.35, 2.38, 3.80, 0.30);
  addGratingStrip(g, mats, 4.68, 8.76, 3.40, 0.30);

  // Subtle cyan walkway guide inlays strictly proud of floor (0.011 -> zero Z-fighting)
  for (const sx of [1.94, 6.80]) {
    const strip = makeMesh(new BoxGeometry(0.018, 0.005, 5.80), mats.cyanAccentEmissive, false, false);
    strip.position.set(sx, 0.011, 5.65);
    g.add(strip);
  }

  return g;
}

/** Monolithic perimeter bulkheads with 2 wide West Mars panoramic viewports, South chamfered airlock cutout & coves. */
export function buildCommonBulkheads(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw16_hull_bulkheads";

  // North solid monolithic wall (z = 0, facing +Z)
  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  // East solid monolithic wall (x = W, facing -X)
  const eastWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  // South monolithic wall (z = D, facing -Z) with chamfered airlock cutout centered at x = 5.00
  const airlockHole = createChamferedHolePath(0, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [airlockHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  // West monolithic wall (x = 0, facing +X -> local x = D/2 - z_world) with 2 panoramic Mars cutouts
  const westWall = buildMonolithicWall(
    D,
    H,
    0.24,
    [
      makeRoundedHolePath(D / 2 - 3.90, 1.63, 2.48, 1.34, 0.24),
      makeRoundedHolePath(D / 2 - 7.65, 1.63, 2.70, 1.34, 0.24),
    ],
    mats.compositeWall,
    1.15,
  );
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const westVp1 = buildArmoredViewportBay(mats, 2.46, 1.32, 0.24, 0.42);
  westVp1.position.set(0.0, 1.63, 3.90);
  westVp1.rotation.y = Math.PI / 2;
  g.add(westVp1);

  const westVp2 = buildArmoredViewportBay(mats, 2.68, 1.32, 0.24, 0.42);
  westVp2.position.set(0.0, 1.63, 7.65);
  westVp2.rotation.y = Math.PI / 2;
  g.add(westVp2);

  // Subtle brushed-titanium architectural dado rail along North & East open bays
  const eastDado = makeMesh(new BoxGeometry(0.042, 0.042, 3.20), mats.titaniumFrame, false, true);
  eastDado.position.set(W - 0.02, 0.96, 4.15);
  g.add(eastDado);

  // Smooth curved dark-slate kick-chines stopping cleanly outside galley & airlock zones
  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 3.88, 1.94, D, Math.PI, mats);
  addLowerChine(g, 3.88, 8.06, D, Math.PI, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);
  addLowerChine(g, 2.28, 0.0, 1.14, Math.PI / 2, mats);
  addLowerChine(g, 2.48, 0.0, 10.76, Math.PI / 2, mats);

  // Curved pearl-white upper hull cove slopes with crisp studio perimeter coves
  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  // Three sweeping curved pearl-white architectural wall arches (matching nw-15 DNA)
  for (const rz of [2.15, 5.65, 9.65]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.72);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted Subnautica octagonal ceiling coffer with central multi-tiered circular dome ring & linear light blades. */
export function buildCommonCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw16_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.85;
  const x1 = 8.15;
  const z0 = 2.00;
  const z1 = 9.40;
  const ch = 0.85;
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

  const roof = makeMesh(new BoxGeometry(6.9, 0.10, 8.0), mats.alcantaraSeat, false, true);
  roof.position.set(W / 2, H + 0.48, (z0 + z1) / 2);
  g.add(roof);

  // Beveled white coffer perimeter lip
  const pad = 0.18;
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
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  trimGeo.rotateX(Math.PI / 2);
  const cofferTrim = makeMesh(trimGeo, mats.whiteShell, false, true);
  cofferTrim.position.set(0, H + 0.11, 0);
  g.add(cofferTrim);

  // Central tiered Subnautica circular ceiling dome ring centered above briefing table
  const dome = buildCeilingDomeRing(mats, 0.96, mats.cyanAccentEmissive);
  dome.position.set(5.0, H, 5.65);

  // Four tapered white radial tie bridges + 4 sculpted recessed linear luminaires
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bridge = makeMesh(new BoxGeometry(1.36, 0.10, 0.16), mats.whiteShell, false, true);
    bridge.position.set(Math.cos(a) * 2.38, 0.28, Math.sin(a) * 2.38);
    bridge.rotation.y = -a;
    dome.add(bridge);
  }
  for (const [ax, az, rotY] of [
    [-2.05, -2.05, Math.PI / 2 + 0.18],
    [2.05, -2.05, Math.PI / 2 - 0.18],
    [-2.05, 2.05, Math.PI / 2 - 0.18],
    [2.05, 2.05, Math.PI / 2 + 0.18],
  ] as const) {
    const luminaire = buildRecessedLinearLuminaire(mats, 1.56, 0.16, mats.warmStripEmissive);
    luminaire.position.set(ax, 0.42, az);
    luminaire.rotation.y = rotY;
    dome.add(luminaire);
  }
  g.add(dome);

  // Flush perimeter downlights & optical ceiling sensor domes
  for (const [fx, fz] of [
    [1.30, 1.35],
    [8.70, 1.35],
    [1.30, 10.65],
    [8.70, 10.65],
  ] as const) {
    addCeilingDownlight(g, mats, fx, H, fz, mats.warmStripEmissive);
  }
  for (const [sx, sz] of [
    [5.0, 1.25],
    [5.0, 10.65],
  ] as const) {
    const sensor = buildCeilingSensorDome(mats);
    sensor.position.set(sx, H, sz);
    g.add(sensor);
  }

  return g;
}

/** Physically motivated, glare-free common room lighting rig (zero blown-out white walls or airlock burn). */
export function buildCommonLighting(): Group {
  const g = new Group();
  g.name = "nw16_lighting_rig";

  g.add(new HemisphereLight("#dceaf8", "#344050", 0.50));

  // Warm grazing Martian sunlight entering through West panoramic space windows across briefing table
  const marsSun = new SpotLight("#ffba7c", 64, 17, Math.PI * 0.42, 0.68, 1.65);
  marsSun.position.set(0.55, 2.28, 3.90);
  marsSun.target.position.set(5.40, 0.48, 5.55);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  // Lowered cleanly below halo ring so pearl-white ceiling rings stay soft & glare-free
  const domeFill = new PointLight("#eef3fa", 3.1, 13.5, 1.7);
  domeFill.position.set(5.0, 2.48, 5.65);
  g.add(domeFill);

  // Soft forward fill above North mission plan board
  const northFill = new PointLight("#e6f0fa", 1.9, 8.5, 1.85);
  northFill.position.set(4.8, 2.66, 2.40);
  g.add(northFill);

  // Pulled-back soft aft architectural fill (keeps South bulkhead & chamfered airlock glare-free)
  const aftFill = new PointLight("#e6eef8", 1.65, 8.2, 1.9);
  aftFill.position.set(5.0, 2.64, 9.55);
  g.add(aftFill);

  // Subtle focused cyan halo accent at Iris-04 charging dock
  const irisGlow = new PointLight("#8ce2ff", 1.35, 4.4, 2.0);
  irisGlow.position.set(7.70, 1.85, 2.75);
  g.add(irisGlow);

  // Restrained vestibule worklight inside the South airlock recess (zero white burn on hatch!)
  const vestibuleTask = new PointLight("#d8ecff", 0.50, 2.4, 2.1);
  vestibuleTask.position.set(5.00, 1.92, D + 0.20);
  g.add(vestibuleTask);

  return g;
}
