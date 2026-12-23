import { BoxGeometry, ExtrudeGeometry, Group, Path, type Material } from "three";
import { createChamferedRectShape, makeMesh, scaleGeometryUVs } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

export const BRIDGE_DIMS = { W: 12.0, D: 8.0, H: 3.04 } as const;
const { W, D } = BRIDGE_DIMS;

/** Add a flat rectangular floor plate whose top surface sits strictly at y = 0.00. */
function addFloorSlab(
  parent: Group,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  mat: Material,
  tileMeters: number,
): void {
  const w = x1 - x0;
  const d = z1 - z0;
  const h = 0.16;
  const geo = new BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (w / tileMeters), uv.getY(i) * (d / tileMeters));
    }
    uv.needsUpdate = true;
  }
  const mesh = makeMesh(geo, mat, false, true);
  mesh.position.set((x0 + x1) / 2, -h / 2, (z0 + z1) / 2);
  parent.add(mesh);
}

/** Sculpted clean pearl-gray deck with dark hex anti-slip islands (true curb holes) & silver grating runners. */
export function buildBridgeFloor(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_hull_floor";

  addFloorSlab(g, 0.0, 0.0, W, D, mats.compositeDeck, 1.4);

  const addHexTractionPad = (cx: number, cz: number, w: number, d: number, chamfer: number) => {
    const outerShape = createChamferedRectShape(w + 0.16, d + 0.16, chamfer + 0.05);
    const innerPts = createChamferedRectShape(w - 0.02, d - 0.02, Math.max(0.05, chamfer - 0.01)).getPoints();
    outerShape.holes.push(new Path(innerPts));
    const outerGeo = new ExtrudeGeometry(outerShape, {
      curveSegments: 3, depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.005,
      bevelSegments: 1,
    });
    outerGeo.rotateX(Math.PI / 2);
    const frame = makeMesh(outerGeo, mats.whiteShell, false, true);
    frame.position.set(cx, 0.012, cz);
    g.add(frame);

    const padGeo = new ExtrudeGeometry(createChamferedRectShape(w, d, chamfer), {
      depth: 0.010,
      bevelEnabled: false,
    });
    padGeo.rotateX(Math.PI / 2);
    scaleGeometryUVs(padGeo, 1 / 0.78, 1 / 0.78);
    const pad = makeMesh(padGeo, mats.perforatedDeck, false, true);
    pad.position.set(cx, 0.011, cz);
    g.add(pad);
  };

  const addGratingStrip = (cx: number, cz: number, w: number, d: number) => {
    const curb = makeMesh(new BoxGeometry(w + 0.08, 0.008, d + 0.08), mats.whiteShell, false, true);
    curb.position.set(cx, 0.004, cz);
    g.add(curb);

    const geo = new BoxGeometry(w, 0.008, d);
    const uv = geo.attributes.uv;
    if (uv) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (w / 0.36), uv.getY(i) * (d / 0.36));
      }
      uv.needsUpdate = true;
    }
    const mesh = makeMesh(geo, mats.gratingMetal, false, true);
    mesh.position.set(cx, 0.010, cz);
    g.add(mesh);
  };

  addHexTractionPad(6.0, 2.24, 7.36, 2.94, 0.34);
  addHexTractionPad(6.0, 4.92, 2.66, 1.46, 0.22);
  addHexTractionPad(6.0, 6.64, 2.66, 1.46, 0.22);

  addGratingStrip(4.12, 5.78, 0.40, 3.44);
  addGratingStrip(7.88, 5.78, 0.40, 3.44);
  addGratingStrip(6.0, 3.92, 3.42, 0.26);
  addGratingStrip(1.36, 4.96, 0.36, 2.22);
  addGratingStrip(8.62, 4.96, 0.36, 2.22);

  for (const sx of [4.42, 7.58]) {
    const strip = makeMesh(new BoxGeometry(0.020, 0.005, 3.24), mats.cyanAccentEmissive, false, false);
    strip.position.set(sx, 0.011, 5.78);
    g.add(strip);
  }
  return g;
}
