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

export const NW01_DIMS = { W: 12.0, D: 8.0, H: 3.04 } as const;
const { W, D, H } = NW01_DIMS;

/** Clean data-center composite deck with hex-tread central hub & long cold-aisle floor grating. */
export function buildServerFloor(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw01_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  addHexTractionPad(g, mats, 6.00, 4.30, 5.40, 4.10, 0.36);

  // Crisp cold-aisle ventilation floor grating directly in front of the 5 North server racks
  addGratingStrip(g, mats, 4.95, 1.38, 5.70, 0.56);
  addGratingStrip(g, mats, 10.62, 4.00, 0.36, 4.80);
  addGratingStrip(g, mats, 1.32, 4.00, 0.36, 4.80);

  return g;
}

/** Monolithic data-center bulkheads with West Mars vista window, South airlock & swept arches. */
export function buildServerBulkheads(mats: CoreAerospaceMaterials, marsVistaMat: Material): Group {
  const g = new Group();
  g.name = "nw01_hull_bulkheads";

  const northWall = buildMonolithicWall(W, H, 0.24, [], mats.compositeWall, 1.15);
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const eastWall = buildMonolithicWall(D, H, 0.24, [], mats.compositeWall, 1.15);
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  const southHole = createChamferedHolePath(W / 2 - 5.00, 1.08, 1.56, 2.00, 0.22);
  const southWall = buildMonolithicWall(W, H, 0.24, [southHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const westHole = makeRoundedHolePath(0.0, 1.56, 3.22, 1.44, 0.24);
  const westWall = buildMonolithicWall(D, H, 0.24, [westHole], mats.compositeWall, 1.15);
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  addColonyMarsVistaWindow(g, mats, marsVistaMat, 3.20, 1.42, 0.0, 1.56, 4.00, Math.PI / 2, 0.24);

  addLowerChine(g, 8.10, 4.05, 0.0, 0, mats);
  addLowerChine(g, 1.80, 11.10, 0.0, 0, mats);
  addLowerChine(g, 4.05, 2.025, D, Math.PI, mats);
  addLowerChine(g, 6.05, 8.975, D, Math.PI, mats);
  addLowerChine(g, D, 0.0, D / 2, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, 0.0, D / 2, Math.PI / 2, H, mats, mats.coolStripEmissive);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, H, mats, mats.coolStripEmissive);

  for (const rz of [2.05, 5.95]) {
    const rib = buildSweptWallArchRib(mats, W, H, 0.24, 1.62);
    rib.position.set(W / 2, 0, rz);
    g.add(rib);
  }

  return g;
}

/** Sculpted compute-center ceiling coffer with centered louvered dome & cool recessed luminaires. */
export function buildServerCeiling(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw01_sculpted_ceiling";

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

  const dome = buildCeilingDomeRing(mats, 0.90, mats.cyanAccentEmissive);
  dome.position.set(6.00, H, 4.20);
  g.add(dome);

  for (const ax of [2.75, 9.25]) {
    const lum = buildRecessedLinearLuminaire(mats, 2.20, 0.16, mats.coolStripEmissive);
    lum.position.set(ax, H + 0.44, 4.00);
    lum.rotation.y = Math.PI / 2;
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

/** Crisp glare-free server-room lighting balancing cool cyan holo-core & warm Jezero sunset light. */
export function buildServerLighting(): Group {
  const g = new Group();
  g.name = "nw01_lighting_rig";

  g.add(new HemisphereLight("#dff0fc", "#323b4a", 0.50));

  const marsSun = new SpotLight("#ffcf9b", 68, 18, Math.PI * 0.46, 0.68, 1.6);
  marsSun.position.set(0.58, 2.15, 4.00);
  marsSun.target.position.set(6.00, 0.88, 4.10);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.6;
  g.add(marsSun, marsSun.target);

  const mainFill = new PointLight("#e8f2fc", 3.00, 13.0, 1.7);
  mainFill.position.set(6.00, 2.48, 4.20);
  g.add(mainFill);

  const coldAisleFill = new PointLight("#dff2ff", 2.35, 10.5, 1.75);
  coldAisleFill.position.set(4.95, 2.38, 1.95);
  g.add(coldAisleFill);

  const holoGlow = new PointLight("#4ce0ff", 1.25, 3.8, 2.0);
  holoGlow.position.set(6.00, 1.42, 4.20);
  g.add(holoGlow);

  return g;
}
