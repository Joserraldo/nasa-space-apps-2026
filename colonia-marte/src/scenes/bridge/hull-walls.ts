import { BoxGeometry, ExtrudeGeometry, Group, Mesh, Path, PlaneGeometry, Shape, type Material } from "three";
import { BRIDGE_DIMS } from "./hull-floor";
import { createRoundedRectShape, makeMesh, scaleGeometryUVs } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

const { W, D, H } = BRIDGE_DIMS;


function addLowerChine(
  parent: Group,
  length: number,
  x: number,
  z: number,
  rotY: number,
  mats: BridgeMaterialSet,
): void {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.22, 0);
  s.quadraticCurveTo(0.14, 0.14, 0, 0.24);
  s.closePath();
  const geo = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 3 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(-Math.PI / 2);
  const m = makeMesh(geo, mats.darkAnodized, false, true);
  m.position.set(x, 0, z);
  m.rotation.y = rotY;
  parent.add(m);

  const rail = makeMesh(new BoxGeometry(length, 0.028, 0.044), mats.whiteShell, false, true);
  rail.position.set(x, 0.248, z);
  rail.rotation.y = rotY;
  rail.translateZ(0.024);
  parent.add(rail);
}

function addUpperCantedSlope(
  parent: Group,
  length: number,
  x: number,
  z: number,
  rotY: number,
  mats: BridgeMaterialSet,
  withCoveLight = true,
): void {
  const s = new Shape();
  s.moveTo(0.0, 2.34);
  s.lineTo(0.10, 2.34);
  s.quadraticCurveTo(0.26, 2.74, 0.62, H);
  s.lineTo(0.0, H);
  s.closePath();
  const geo = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 3 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(-Math.PI / 2);
  const m = makeMesh(geo, mats.whiteShell, true, true);
  m.position.set(x, 0, z);
  m.rotation.y = rotY;
  parent.add(m);

  const groove = makeMesh(new BoxGeometry(length, 0.042, 0.088), mats.darkAnodized, false, true);
  groove.position.set(x, 2.34, z);
  groove.rotation.y = rotY;
  groove.translateZ(0.044);
  parent.add(groove);

  const lip = makeMesh(new BoxGeometry(length, 0.024, 0.118), mats.whiteShell, true, true);
  lip.position.set(x, 2.312, z);
  lip.rotation.y = rotY;
  lip.translateZ(0.062);
  parent.add(lip);

  if (withCoveLight) {
    const cove = makeMesh(new BoxGeometry(length - 0.36, 0.018, 0.018), mats.coolStripEmissive, false, false);
    cove.position.set(x, 2.346, z);
    cove.rotation.y = rotY;
    cove.translateZ(0.102);
    parent.add(cove);
  }
}

/** Matched left & right sweeping curved pearl-white wall arches terminating cleanly into the ceiling deck. */
export function buildFullTransverseHullRib(mats: BridgeMaterialSet): Group {
  const g = new Group();
  const halfW = W / 2;
  const ribW = 0.24;

  for (const side of [-1, 1] as const) {
    const s = new Shape();
    if (side === -1) {
      s.moveTo(-halfW, 0);
      s.lineTo(-halfW + 0.28, 0);
      s.quadraticCurveTo(-halfW + 0.14, 0.18, -halfW + 0.14, 0.42);
      s.lineTo(-halfW + 0.14, 2.12);
      s.quadraticCurveTo(-halfW + 0.18, 2.66, -halfW + 0.78, H - 0.08);
      s.lineTo(-halfW + 1.98, H - 0.06);
      s.lineTo(-halfW + 1.98, H);
      s.lineTo(-halfW, H);
    } else {
      s.moveTo(halfW, 0);
      s.lineTo(halfW, H);
      s.lineTo(halfW - 1.98, H);
      s.lineTo(halfW - 1.98, H - 0.06);
      s.lineTo(halfW - 0.78, H - 0.08);
      s.quadraticCurveTo(halfW - 0.18, 2.66, halfW - 0.14, 2.12);
      s.lineTo(halfW - 0.14, 0.42);
      s.quadraticCurveTo(halfW - 0.14, 0.18, halfW - 0.28, 0);
    }
    s.closePath();

    const ribGeo = new ExtrudeGeometry(s, {
      depth: ribW,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 1,
      curveSegments: 3,
    });
    ribGeo.translate(0, 0, -ribW / 2);
    g.add(makeMesh(ribGeo, mats.whiteShell, true, true));

    const sx = side < 0 ? -halfW + 0.14 : halfW - 0.14;
    const web = makeMesh(new BoxGeometry(0.024, 1.72, 0.068), mats.darkAnodized, false, true);
    web.position.set(sx + (side < 0 ? 0.018 : -0.018), 1.26, 0);
    g.add(web);
  }
  return g;
}

function buildMonolithicWall(
  w: number,
  h: number,
  t: number,
  holes: Path[],
  mat: Material,
  tileM = 1.15,
): Mesh {
  const shape = new Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();
  for (const hole of holes) shape.holes.push(hole);

  const geo = new ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 3 });
  geo.translate(0, 0, -t);
  scaleGeometryUVs(geo, 1 / tileM, 1 / tileM);
  return makeMesh(geo, mat, true, true);
}

function makeRoundedHolePath(cx: number, cy: number, w: number, h: number, r: number): Path {
  const pts = createRoundedRectShape(w, h, r).getPoints(18);
  return new Path(pts.map(p => p.clone().add({ x: cx, y: cy } as never)));
}

function buildArmoredViewportBay(
  mats: BridgeMaterialSet,
  w: number,
  h: number,
  cornerR: number,
  depth = 0.44,
): Group {
  const g = new Group();

  const frameOuter = createRoundedRectShape(w + 0.24, h + 0.24, cornerR + 0.06);
  frameOuter.holes.push(createRoundedRectShape(w, h, cornerR));
  const frameGeo = new ExtrudeGeometry(frameOuter, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 1,
    curveSegments: 3,
  });
  frameGeo.translate(0, 0, -0.02);
  g.add(makeMesh(frameGeo, mats.whiteShell, true, true));

  const barrelOuter = createRoundedRectShape(w + 0.08, h + 0.08, cornerR + 0.02);
  barrelOuter.holes.push(createRoundedRectShape(w - 0.05, h - 0.05, Math.max(0.04, cornerR - 0.02)));
  const barrelGeo = new ExtrudeGeometry(barrelOuter, {
    depth: depth - 0.026,
    bevelEnabled: false,
    curveSegments: 3,
  });
  barrelGeo.translate(0, 0, -depth);
  g.add(makeMesh(barrelGeo, mats.darkAnodized, true, true));

  const innerRingOuter = createRoundedRectShape(w - 0.06, h - 0.06, Math.max(0.04, cornerR - 0.02));
  innerRingOuter.holes.push(createRoundedRectShape(w - 0.14, h - 0.14, Math.max(0.03, cornerR - 0.05)));
  const innerRingGeo = new ExtrudeGeometry(innerRingOuter, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 3,
  });
  innerRingGeo.translate(0, 0, -depth * 0.62);
  g.add(makeMesh(innerRingGeo, mats.titaniumFrame, false, true));

  const glass = makeMesh(new PlaneGeometry(w - 0.12, h - 0.12), mats.cupolaGlass, false, false);
  glass.position.set(0, 0, -depth * 0.54);
  g.add(glass);

  return g;
}

/** North Bow 3-Bay Sculpted White-Framed Mars Observation Cupola. */
export function buildNorthMarsCupola(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_north_mars_cupola";

  const northWall = buildMonolithicWall(
    W,
    H,
    0.24,
    [
      makeRoundedHolePath(1.70 - W / 2, 1.63, 2.14, 1.34, 0.24),
      makeRoundedHolePath(6.00 - W / 2, 1.63, 5.34, 1.34, 0.28),
      makeRoundedHolePath(10.30 - W / 2, 1.63, 2.14, 1.34, 0.24),
    ],
    mats.compositeWall,
    1.15,
  );
  northWall.position.set(W / 2, 0, 0);
  g.add(northWall);

  const sill = makeMesh(new BoxGeometry(W - 0.16, 0.048, 0.24), mats.whiteShell, true, true);
  sill.position.set(W / 2, 0.82, 0.03);
  g.add(sill);

  for (const mx of [3.06, 8.94]) {
    const mullion = makeMesh(new BoxGeometry(0.22, 2.98, 0.22), mats.whiteShell, true, true);
    mullion.position.set(mx, 1.49, 0.05);
    g.add(mullion);
    const web = makeMesh(new BoxGeometry(0.068, 2.74, 0.022), mats.darkAnodized, false, true);
    web.position.set(mx, 1.44, 0.168);
    g.add(web);
  }

  const portBay = buildArmoredViewportBay(mats, 2.12, 1.32, 0.24, 0.44);
  portBay.position.set(1.70, 1.63, 0.0);
  g.add(portBay);

  const centerBay = buildArmoredViewportBay(mats, 5.32, 1.32, 0.28, 0.48);
  centerBay.position.set(6.00, 1.63, 0.0);
  g.add(centerBay);

  const starboardBay = buildArmoredViewportBay(mats, 2.12, 1.32, 0.24, 0.44);
  starboardBay.position.set(10.30, 1.63, 0.0);
  g.add(starboardBay);

  return g;
}

/** Monolithic South, West, and East bulkheads with chamfered airlock cutout, side portholes & curved coving. */
export function buildHullBulkheads(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_hull_bulkheads";

  const hw = 0.78;
  const hh = 1.00;
  const ch = 0.22;
  const cx = W / 2 - 5.00;
  const cy = 1.08;
  const airlockHole = new Path();
  airlockHole.moveTo(cx - hw + ch, cy - hh);
  airlockHole.lineTo(cx + hw - ch, cy - hh);
  airlockHole.lineTo(cx + hw, cy - hh + ch);
  airlockHole.lineTo(cx + hw, cy + hh - ch);
  airlockHole.lineTo(cx + hw - ch, cy + hh);
  airlockHole.lineTo(cx - hw + ch, cy + hh);
  airlockHole.lineTo(cx - hw, cy + hh - ch);
  airlockHole.lineTo(cx - hw, cy - hh + ch);
  airlockHole.closePath();

  const southWall = buildMonolithicWall(W, H, 0.24, [airlockHole], mats.compositeWall, 1.15);
  southWall.position.set(W / 2, 0, D);
  southWall.rotation.y = Math.PI;
  g.add(southWall);

  const addDado = (x0: number, x1: number, z: number) => {
    const rail = makeMesh(new BoxGeometry(x1 - x0, 0.042, 0.042), mats.titaniumFrame, false, true);
    rail.position.set((x0 + x1) / 2, 0.99, z);
    g.add(rail);
  };
  addDado(1.82, 3.68, D - 0.02);
  addDado(6.32, 8.40, D - 0.02);
  addDado(10.64, 11.85, D - 0.02);

  const westWall = buildMonolithicWall(
    D,
    H,
    0.24,
    [makeRoundedHolePath(D / 2 - 1.00, 1.54, 1.10, 1.08, 0.24)],
    mats.compositeWall,
    1.15,
  );
  westWall.position.set(0, 0, D / 2);
  westWall.rotation.y = Math.PI / 2;
  g.add(westWall);

  const westPorthole = buildArmoredViewportBay(mats, 1.08, 1.06, 0.24, 0.38);
  westPorthole.position.set(0.0, 1.54, 1.00);
  westPorthole.rotation.y = Math.PI / 2;
  g.add(westPorthole);

  const eastWall = buildMonolithicWall(
    D,
    H,
    0.24,
    [makeRoundedHolePath(1.00 - D / 2, 1.54, 1.10, 1.08, 0.24)],
    mats.compositeWall,
    1.15,
  );
  eastWall.position.set(W, 0, D / 2);
  eastWall.rotation.y = -Math.PI / 2;
  g.add(eastWall);

  const eastPorthole = buildArmoredViewportBay(mats, 1.08, 1.06, 0.24, 0.38);
  eastPorthole.position.set(W, 1.54, 1.00);
  eastPorthole.rotation.y = -Math.PI / 2;
  g.add(eastPorthole);

  const eastDado = makeMesh(new BoxGeometry(0.045, 0.048, 5.80), mats.titaniumFrame, false, true);
  eastDado.position.set(W - 0.02, 0.86, 4.95);
  g.add(eastDado);

  addLowerChine(g, W, W / 2, 0.0, 0, mats);
  addLowerChine(g, 3.92, 1.96, D, Math.PI, mats);
  addLowerChine(g, 5.92, 9.04, D, Math.PI, mats);
  addLowerChine(g, 3.66, 0.0, 1.83, Math.PI / 2, mats);
  addLowerChine(g, 1.74, 0.0, 7.13, Math.PI / 2, mats);
  addLowerChine(g, D, W, D / 2, -Math.PI / 2, mats);

  addUpperCantedSlope(g, W, W / 2, 0.0, 0, mats, true);
  addUpperCantedSlope(g, W, W / 2, D, Math.PI, mats, true);
  addUpperCantedSlope(g, 3.66, 0.0, 1.83, Math.PI / 2, mats, true);
  addUpperCantedSlope(g, 1.74, 0.0, 7.13, Math.PI / 2, mats, true);
  addUpperCantedSlope(g, D, W, D / 2, -Math.PI / 2, mats, true);

  return g;
}

