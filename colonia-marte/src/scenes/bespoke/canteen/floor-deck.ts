import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createChamferedRectShape, makeMesh, scaleGeometryUVs } from "../geometry";
import type { CanteenPalette } from "./canteen-materials";

export const CANTEEN_DIMS = { W: 16.0, D: 10.0, H: 3.24 } as const;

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

/** Add a chamfered octagonal equipment/dining floor plinth (Sci-Fi Facility architectural signature). */
function addOctagonalPlinth(
  g: Group,
  pal: CanteenPalette,
  cx: number,
  cz: number,
  w: number,
  d: number,
  chamfer = 0.28,
): void {
  const outerGeo = new ExtrudeGeometry(createChamferedRectShape(w + 0.14, d + 0.14, chamfer + 0.04), {
    depth: 0.020,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const outer = makeMesh(outerGeo, pal.floorSlateLane, false, true);
  outer.position.set(cx, 0.020, cz);
  g.add(outer);

  const innerGeo = new ExtrudeGeometry(createChamferedRectShape(w, d, chamfer), {
    depth: 0.008,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const inner = makeMesh(innerGeo, pal.plinthTopMat, false, true);
  inner.position.set(cx, 0.026, cz);
  g.add(inner);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      putBox(
        g,
        0.24,
        0.005,
        0.036,
        pal.pipePowerMat,
        cx + sx * (w * 0.5 - 0.34),
        0.024,
        cz + sz * (d * 0.5 + 0.035),
        false,
        false,
      );
    }
  }
}

/** Recessed glass subfloor inspection pit revealing color-coded Water/Power/Air pipes underneath. */
function addSubfloorPipeWindow(g: Group, pal: CanteenPalette, cx: number, cz: number, w = 2.30, d = 0.88): void {
  putBox(g, w, 0.02, d, pal.alLiDarkMat, cx, -0.22, cz, false, true);
  putBox(g, w, 0.22, 0.04, pal.alLiDarkMat, cx, -0.11, cz - d / 2, false, true);
  putBox(g, w, 0.22, 0.04, pal.alLiDarkMat, cx, -0.11, cz + d / 2, false, true);
  putBox(g, 0.04, 0.22, d, pal.alLiDarkMat, cx - w / 2, -0.11, cz, false, true);
  putBox(g, 0.04, 0.22, d, pal.alLiDarkMat, cx + w / 2, -0.11, cz, false, true);
  putBox(g, w - 0.16, 0.014, 0.026, pal.ledCyanAccentMat, cx, -0.04, cz - d / 2 + 0.05, false, false);

  const pipes: Array<[number, number, Material]> = [
    [-0.22, 0.044, pal.pipeWaterMat],
    [0.00, 0.036, pal.pipePowerMat],
    [0.22, 0.044, pal.pipeAirMat],
  ];
  for (const [dz, rad, mat] of pipes) {
    const curve = new CatmullRomCurve3([
      new Vector3(cx - w / 2 + 0.06, -0.13, cz + dz),
      new Vector3(cx - w * 0.18, -0.13, cz + dz + 0.03),
      new Vector3(cx + w * 0.18, -0.13, cz + dz - 0.03),
      new Vector3(cx + w / 2 - 0.06, -0.13, cz + dz),
    ]);
    g.add(makeMesh(new TubeGeometry(curve, 7, rad, 6, false), mat, false, true));
    for (const ox of [-0.62, 0.0, 0.62]) {
      const ring = makeMesh(
        new CylinderGeometry(rad + 0.012, rad + 0.012, 0.045, 7).rotateZ(Math.PI / 2),
        pal.brushedSteelMat,
        false,
        true,
      );
      ring.position.set(cx + ox, -0.13, cz + dz);
      g.add(ring);
    }
  }

  const t = 0.065;
  putBox(g, w + t * 2, 0.014, t, pal.alLiMidMat, cx, 0.007, cz - d / 2 - t / 2, false, true);
  putBox(g, w + t * 2, 0.014, t, pal.alLiMidMat, cx, 0.007, cz + d / 2 + t / 2, false, true);
  putBox(g, t, 0.014, d, pal.alLiMidMat, cx - w / 2 - t / 2, 0.007, cz, false, true);
  putBox(g, t, 0.014, d, pal.alLiMidMat, cx + w / 2 + t / 2, 0.007, cz, false, true);

  const glass = makeMesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), pal.glassTrenchMat, false, false);
  glass.position.set(cx, 0.009, cz);
  g.add(glass);

  const legend = makeMesh(new PlaneGeometry(1.48, 0.30).rotateX(-Math.PI / 2), pal.floorStickerPipesMat, false, true);
  legend.position.set(cx, 0.006, cz - d / 2 - 0.24);
  g.add(legend);
}

/**
 * Three-Layer Aerospace Composite Floor: satin light-grey PBR slabs, dark-slate guide lanes,
 * flush metal side grates, 2 glass pipe inspection windows, floor stickers & octagonal plinths.
 */
export function buildCanteenFloor(pal: CanteenPalette): Group {
  const g = new Group();
  g.name = "canteen_jezero_floor";
  const { W, D } = CANTEEN_DIMS;

  const addDeckPatch = (x0: number, x1: number, z0: number, z1: number) => {
    const pw = x1 - x0;
    const pd = z1 - z0;
    const geo = new PlaneGeometry(pw, pd).rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv!;
    const pos = geo.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + (x0 + x1) * 0.5) / W, (pos.getZ(i) + (z0 + z1) * 0.5) / D);
    }
    const m = makeMesh(geo, pal.floorSatinDeck, false, true);
    m.position.set((x0 + x1) * 0.5, 0.0, (z0 + z1) * 0.5);
    g.add(m);
  };

  addDeckPatch(0, W, 0, 4.46);
  addDeckPatch(0, W, 5.34, D);
  addDeckPatch(0, 4.45, 4.46, 5.34);
  addDeckPatch(6.75, 10.45, 4.46, 5.34);
  addDeckPatch(12.75, W, 4.46, 5.34);

  putBox(g, W - 1.2, 0.006, 0.16, pal.floorSlateLane, W * 0.5, 0.003, 3.92, false, true);
  putBox(g, W - 1.2, 0.006, 0.16, pal.floorSlateLane, W * 0.5, 0.003, 5.88, false, true);
  for (let gx = 1.6; gx <= 14.6; gx += 2.6) {
    putBox(g, 0.48, 0.007, 0.022, pal.ledCyanAccentMat, gx, 0.004, 3.92, false, false);
    putBox(g, 0.48, 0.007, 0.022, pal.ledCyanAccentMat, gx, 0.004, 5.88, false, false);
  }

  const northGrate = makeMesh(scaleGeometryUVs(new PlaneGeometry(W - 0.8, 0.44).rotateX(-Math.PI / 2), 1, 1), pal.floorGrateMat, false, true);
  northGrate.position.set(W * 0.5, 0.004, 0.94);
  g.add(northGrate);
  const southGrate = makeMesh(scaleGeometryUVs(new PlaneGeometry(W - 0.8, 0.44).rotateX(-Math.PI / 2), 1, 1), pal.floorGrateMat, false, true);
  southGrate.position.set(W * 0.5, 0.004, D - 0.56);
  g.add(southGrate);

  addSubfloorPipeWindow(g, pal, 5.60, 4.90, 2.30, 0.88);
  addSubfloorPipeWindow(g, pal, 11.60, 4.90, 2.30, 0.88);

  const aisleSticker = makeMesh(new PlaneGeometry(2.40, 0.80).rotateX(-Math.PI / 2), pal.floorStickerAisleMat, false, true);
  aisleSticker.position.set(8.60, 0.006, 4.90);
  g.add(aisleSticker);

  const harvestSticker = makeMesh(new PlaneGeometry(1.75, 0.55).rotateX(-Math.PI / 2), pal.floorStickerZoneMat, false, true);
  harvestSticker.position.set(7.35, 0.006, 3.36);
  g.add(harvestSticker);

  addOctagonalPlinth(g, pal, 7.40, 7.65, 3.65, 2.65, 0.32);
  addOctagonalPlinth(g, pal, 12.20, 7.65, 3.65, 2.65, 0.32);
  addOctagonalPlinth(g, pal, 2.30, 5.00, 3.10, 4.50, 0.36);

  return g;
}
