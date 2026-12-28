import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  PlaneGeometry,
  PointLight,
  Shape,
  SpotLight,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createChamferedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import type { CanteenPalette } from "./canteen-materials";
import { buildCanteenFloor, CANTEEN_DIMS } from "./floor-deck";
import type { CanteenScreens } from "./screens";

export { buildCanteenFloor, CANTEEN_DIMS };

const COL_XS = [0.28, 4.00, 10.20, 15.72] as const;

function putBox(
  g: Group,
  w: number,
  h: number,
  d: number,
  mat: Material,
  x: number,
  y: number,
  z: number,
  cast = false,
  recv = true,
): void {
  const m = makeMesh(new BoxGeometry(w, h, d), mat, cast, recv);
  m.position.set(x, y, z);
  g.add(m);
}

function addCableBundle(
  g: Group,
  points: Array<[number, number, number]>,
  radii: Array<[number, number, Material]>,
  clampMat: Material,
): void {
  const basePts = points.map((p) => new Vector3(p[0], p[1], p[2]));
  for (const [offsetY, r, mat] of radii) {
    const shifted = basePts.map((v) => new Vector3(v.x, v.y + offsetY, v.z));
    const curve = new CatmullRomCurve3(shifted);
    g.add(makeMesh(new TubeGeometry(curve, 18, r, 6, false), mat, false, true));
  }
  for (let i = 1; i < basePts.length - 1; i++) {
    const pt = basePts[i]!;
    putBox(g, 0.045, 0.14, 0.06, clampMat, pt.x, pt.y, pt.z, false, true);
  }
}

function addOctagonalColumn(g: Group, pal: CanteenPalette, x: number, z: number): void {
  const { H } = CANTEEN_DIMS;
  putBox(g, 0.44, 0.24, 0.44, pal.alLiDarkMat, x, 0.12, z, true, true);
  putBox(g, 0.36, 0.16, 0.36, pal.alLiMidMat, x, 0.30, z, true, true);
  const shaftGeo = new ExtrudeGeometry(createChamferedRectShape(0.30, 0.30, 0.065), {
    depth: H - 0.62,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);
  const shaft = makeMesh(shaftGeo, pal.alLiDarkMat, true, true);
  shaft.position.set(x, 0.36, z);
  g.add(shaft);
  putBox(g, 0.34, 0.12, 0.34, pal.alLiMidMat, x, 1.56, z, false, true);
  putBox(g, 0.44, 0.26, 0.44, pal.alLiDarkMat, x, H - 0.13, z, false, true);
  const faceDir = z < CANTEEN_DIMS.D * 0.5 ? 1 : -1;
  putBox(g, 0.14, 0.028, 0.018, pal.ledCyanAccentMat, x, 1.56, z + faceDir * 0.175, false, false);
  putBox(g, 0.18, 0.022, 0.018, pal.pipePowerMat, x, 0.42, z + faceDir * 0.16, false, false);
}

function addFramedNasaPoster(
  g: Group,
  pal: CanteenPalette,
  posterMat: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
): void {
  const frame = new Group();
  frame.position.set(x, y, z);
  frame.rotation.y = rotY;
  putBox(frame, w + 0.12, h + 0.12, 0.045, pal.alLiDarkMat, 0, 0, 0.022, true, true);
  putBox(frame, w + 0.04, h + 0.04, 0.052, pal.brushedSteelMat, 0, 0, 0.026, false, true);
  const art = makeMesh(new PlaneGeometry(w, h), posterMat, false, false);
  art.position.set(0, 0, 0.055);
  frame.add(art);
  putBox(frame, w * 0.62, 0.024, 0.075, pal.alLiDarkMat, 0, h * 0.5 + 0.07, 0.045, false, false);
  putBox(frame, w * 0.54, 0.012, 0.020, pal.ledCircadianMat, 0, h * 0.5 + 0.056, 0.062, false, false);
  g.add(frame);
}

/** Modular Nomex Bulkheads, Octagonal Al-Li Columns, CHAPEA Basalt Windows, Real NASA Posters & Cables. */
export function buildCanteenBulkheads(
  pal: CanteenPalette,
  mats: CoreAerospaceMaterials,
  screens: CanteenScreens,
): Group {
  const g = new Group();
  g.name = "canteen_jezero_bulkheads";
  const { W, D, H } = CANTEEN_DIMS;

  putBox(g, W, H, 0.12, pal.nomexWallMat, W * 0.5, H * 0.5, -0.06, false, true);
  putBox(g, W, H, 0.12, pal.nomexWallMat, W * 0.5, H * 0.5, D + 0.06, false, true);
  putBox(g, W, 0.46, 0.10, pal.alLiDarkMat, W * 0.5, 0.23, 0.05, false, true);
  putBox(g, W, 0.46, 0.10, pal.alLiDarkMat, W * 0.5, 0.23, D - 0.05, false, true);
  putBox(g, W, 0.035, 0.11, pal.alLiMidMat, W * 0.5, 0.47, 0.055, false, true);
  putBox(g, W, 0.035, 0.11, pal.alLiMidMat, W * 0.5, 0.47, D - 0.055, false, true);
  putBox(g, 0.12, H, D, pal.nomexWallMat, W + 0.06, H * 0.5, D * 0.5, false, true);
  putBox(g, 0.10, 0.46, D, pal.alLiDarkMat, W - 0.05, 0.23, D * 0.5, false, true);

  // West Mars Panoramic Bulkhead built with CHAPEA 3D-printed Martian basalt reveal
  const westWallShape = new Shape();
  westWallShape.moveTo(0, 0);
  westWallShape.lineTo(D, 0);
  westWallShape.lineTo(D, H);
  westWallShape.lineTo(0, H);
  westWallShape.closePath();

  const winSpans: Array<[number, number]> = [[1.95, 4.55], [5.45, 8.05]];
  for (const [z0, z1] of winSpans) {
    const hole = new Shape();
    hole.moveTo(z0, 0.92);
    hole.lineTo(z1, 0.92);
    hole.lineTo(z1, 2.46);
    hole.lineTo(z0, 2.46);
    hole.closePath();
    westWallShape.holes.push(hole);
  }
  const westGeo = new ExtrudeGeometry(westWallShape, { depth: 0.24, bevelEnabled: false });
  westGeo.rotateY(Math.PI / 2);
  westGeo.translate(-0.22, 0, D);
  g.add(makeMesh(westGeo, pal.basaltIsruMat, false, true));

  for (const [z0, z1] of winSpans) {
    const cz = (z0 + z1) * 0.5;
    const ww = z1 - z0;
    putBox(g, 0.26, 0.09, ww + 0.16, pal.alLiDarkMat, 0.02, 0.90, cz, false, true);
    putBox(g, 0.26, 0.09, ww + 0.16, pal.alLiDarkMat, 0.02, 2.48, cz, false, true);
    putBox(g, 0.26, 1.66, 0.09, pal.alLiDarkMat, 0.02, 1.69, z0 - 0.04, false, true);
    putBox(g, 0.26, 1.66, 0.09, pal.alLiDarkMat, 0.02, 1.69, z1 + 0.04, false, true);
    putBox(g, 0.02, 0.022, ww - 0.16, pal.ledAmberAccentMat, 0.11, 2.43, cz, false, false);
    const pane = makeMesh(new PlaneGeometry(ww, 1.54).rotateY(Math.PI / 2), pal.glassClearMat, false, false);
    pane.position.set(-0.04, 1.69, cz);
    g.add(pane);
  }

  for (const cx of COL_XS) {
    addOctagonalColumn(g, pal, cx, 0.24);
    addOctagonalColumn(g, pal, cx, D - 0.24);
  }
  // Center pier framing between the two Mars viewports — terminates cleanly below the header stencil
  putBox(g, 0.34, 2.50, 0.36, pal.alLiDarkMat, 0.16, 1.25, 5.00, true, true);
  putBox(g, 0.38, 0.10, 0.40, pal.alLiMidMat, 0.16, 2.50, 5.00, false, true);
  putBox(g, 0.02, 0.18, 0.028, pal.ledAmberAccentMat, 0.34, 1.65, 5.00, false, false);
  addOctagonalColumn(g, pal, W - 0.24, 2.95);
  addOctagonalColumn(g, pal, W - 0.24, 6.85);

  for (const [rx, ry, rz, len, rotY] of [
    [2.15, 0.98, 0.12, 2.40, 0],
    [13.00, 0.98, D - 0.12, 3.80, 0],
    [2.15, 0.98, D - 0.12, 2.40, 0],
    [W - 0.12, 0.98, 1.60, 1.90, Math.PI / 2],
    [W - 0.12, 0.98, 8.35, 1.90, Math.PI / 2],
  ] as const) {
    const rail = makeMesh(new CylinderGeometry(0.016, 0.016, len, 10).rotateZ(Math.PI / 2), pal.brushedSteelMat, false, true);
    rail.position.set(rx, ry, rz);
    rail.rotation.y = rotY;
    g.add(rail);
  }

  addCableBundle(
    g,
    [[0.45, 3.00, 0.14], [4.0, 3.00, 0.14], [10.2, 3.00, 0.14], [15.5, 3.00, 0.14]],
    [[0.045, 0.018, pal.cableDarkMat], [0.0, 0.016, pal.pipeWaterMat], [-0.045, 0.016, pal.pipePowerMat]],
    pal.alLiMidMat,
  );
  addCableBundle(
    g,
    [[0.45, 2.98, D - 0.14], [4.0, 2.98, D - 0.14], [10.2, 2.98, D - 0.14], [15.5, 2.98, D - 0.14]],
    [[0.042, 0.018, pal.cableDarkMat], [-0.01, 0.016, pal.pipeAirMat]],
    pal.alLiMidMat,
  );

  addFramedNasaPoster(g, pal, pal.posterFarmersMat, 14.52, 1.72, 0.05, 0.86, 1.36, 0);
  addFramedNasaPoster(g, pal, pal.posterMarsVisionsMat, 2.15, 1.72, D - 0.05, 0.88, 1.32, Math.PI);

  const addWallDecal = (mat: Material, w: number, h: number, x: number, y: number, z: number, rotY: number) => {
    const p = makeMesh(new PlaneGeometry(w, h), mat, false, false);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    g.add(p);
  };
  addWallDecal(pal.wallStencilMainMat, 3.25, 0.50, 8.15, 2.83, 0.04, 0);
  putBox(g, 1.76, 0.42, 0.02, pal.nomexWallMat, 5.48, 2.26, 0.114, false, false);
  addWallDecal(pal.wallStencilPantryMat, 1.72, 0.42, 5.48, 2.26, 0.13, 0);
  addWallDecal(pal.wallStencilCodeM03Mat, 0.92, 0.92, 11.15, 1.88, D - 0.04, Math.PI);
  addWallDecal(pal.wallStencilVistaMat, 2.75, 0.54, 0.08, 2.82, 5.00, Math.PI / 2);

  for (let i = 0; i < 4; i++) {
    const lx = 5.55 + i * 0.96;
    putBox(g, 0.90, 1.85, 0.42, pal.alLiDarkMat, lx, 1.38, D - 0.22, true, true);
    for (const dy of [-0.46, 0.44]) {
      putBox(g, 0.82, 0.82, 0.04, pal.nomexWallMat, lx, 1.38 + dy, D - 0.43, false, true);
      putBox(g, 0.76, 0.045, 0.025, pal.pipeWaterMat, lx, 1.38 + dy, D - 0.455, false, false);
      putBox(g, 0.14, 0.022, 0.032, pal.brushedSteelMat, lx + 0.26, 1.38 + dy - 0.28, D - 0.46, false, true);
    }
  }

  void mats;
  return g;
}

/** Technical Aerospace Truss Ceiling with Ventilation Grates, Pipes & Warm Circadian LED Panels. */
export function buildCanteenCeiling(pal: CanteenPalette): Group {
  const g = new Group();
  g.name = "canteen_jezero_ceiling";
  const { W, D, H } = CANTEEN_DIMS;

  putBox(g, W, 0.10, D, pal.alLiDarkMat, W * 0.5, H + 0.06, D * 0.5, false, false);
  for (const tz of [1.85, 4.90, 8.15]) {
    putBox(g, W - 0.4, 0.16, 0.22, pal.alLiDarkMat, W * 0.5, H - 0.08, tz, false, true);
    putBox(g, W - 0.4, 0.03, 0.26, pal.alLiMidMat, W * 0.5, H - 0.16, tz, false, true);
  }
  for (const cx of COL_XS) {
    putBox(g, 0.28, 0.20, D - 0.4, pal.alLiDarkMat, cx, H - 0.10, D * 0.5, false, true);
  }

  const spineGrate = makeMesh(new PlaneGeometry(W - 1.2, 1.05).rotateX(Math.PI / 2), pal.floorGrateMat, false, false);
  spineGrate.position.set(W * 0.5, H - 0.02, 4.90);
  g.add(spineGrate);

  for (const [oz, r, mat] of [[-0.28, 0.032, pal.brushedSteelMat], [0.0, 0.028, pal.pipeAirMat], [0.28, 0.028, pal.pipePowerMat]] as const) {
    const p = makeMesh(new CylinderGeometry(r, r, W - 0.8, 8).rotateZ(Math.PI / 2), mat, false, false);
    p.position.set(W * 0.5, H - 0.07, 4.90 + oz);
    g.add(p);
  }

  const ledBays: Array<[number, number, number, number]> = [
    [2.15, 3.20, 2.20, 0.56],
    [2.15, 6.75, 2.20, 0.56],
    [7.10, 2.60, 4.20, 0.62],
    [7.10, 7.20, 4.20, 0.62],
    [12.90, 2.60, 3.80, 0.62],
    [12.90, 7.20, 3.80, 0.62],
  ];
  for (const [lx, lz, lw, ld] of ledBays) {
    putBox(g, lw + 0.14, 0.06, ld + 0.14, pal.alLiMidMat, lx, H - 0.03, lz, false, false);
    putBox(g, lw, 0.022, ld, pal.ledCircadianMat, lx, H - 0.062, lz, false, false);
  }
  return g;
}

/** Balanced Circadian Lighting (clean across High, Medium, and Low hardware tiers). */
export function buildCanteenLighting(): Group {
  const g = new Group();
  g.name = "canteen_jezero_lighting";

  g.add(new HemisphereLight("#fff3de", "#6a5964", 1.05));

  const keySpot = new SpotLight("#fff6e8", 38, 22, Math.PI * 0.44, 0.58, 1.45);
  keySpot.position.set(8.6, 3.08, 4.9);
  keySpot.target.position.set(8.2, 0.0, 5.4);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  keySpot.shadow.bias = -0.0004;
  keySpot.shadow.normalBias = 0.03;
  keySpot.shadow.camera.near = 0.5;
  keySpot.shadow.camera.far = 18;
  g.add(keySpot, keySpot.target);

  const diningFill = new PointLight("#ffb66b", 8.6, 13.0, 1.55);
  diningFill.position.set(9.8, 2.68, 7.4);
  g.add(diningFill);

  const pantryFill = new PointLight("#ffdfa9", 6.4, 11.5, 1.55);
  pantryFill.position.set(7.1, 2.25, 2.15);
  g.add(pantryFill);

  const marsWindowBounce = new PointLight("#ff955b", 8.2, 10.5, 1.55);
  marsWindowBounce.position.set(1.8, 2.15, 5.0);
  g.add(marsWindowBounce);

  return g;
}
