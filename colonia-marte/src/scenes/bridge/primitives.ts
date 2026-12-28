import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  PlaneGeometry,
  Shape,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import type { BridgeMaterialSet } from "./textures";

export function makeMesh(geo: BufferGeometry, mat: Material, cast = true, receive = true): Mesh {
  const m = new Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** Create a 2D rounded rectangle Shape centered at (0, 0). */
export function createRoundedRectShape(width: number, height: number, radius: number): Shape {
  const s = new Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Create an octagonal-chamfered aerospace bulkhead portal Shape centered at (0, 0). */
export function createChamferedRectShape(width: number, height: number, chamfer: number): Shape {
  const s = new Shape();
  const hw = width / 2;
  const hh = height / 2;
  const c = Math.min(chamfer, hw * 0.6, hh * 0.6);
  s.moveTo(-hw + c, -hh);
  s.lineTo(hw - c, -hh);
  s.lineTo(hw, -hh + c);
  s.lineTo(hw, hh - c);
  s.lineTo(hw - c, hh);
  s.lineTo(-hw + c, hh);
  s.lineTo(-hw, hh - c);
  s.lineTo(-hw, -hh + c);
  s.closePath();
  return s;
}

/** Create a chamfered hole Path centered at (cx, cy). */
export function createChamferedHolePath(
  cx: number,
  cy: number,
  width: number,
  height: number,
  chamfer: number,
): Path {
  const hw = width / 2;
  const hh = height / 2;
  const c = Math.min(chamfer, hw * 0.6, hh * 0.6);
  const p = new Path();
  p.moveTo(cx - hw + c, cy - hh);
  p.lineTo(cx + hw - c, cy - hh);
  p.lineTo(cx + hw, cy - hh + c);
  p.lineTo(cx + hw, cy + hh - c);
  p.lineTo(cx + hw - c, cy + hh);
  p.lineTo(cx - hw + c, cy + hh);
  p.lineTo(cx - hw, cy + hh - c);
  p.lineTo(cx - hw, cy - hh + c);
  p.closePath();
  return p;
}

/** Scale UVs uniformly on a BufferGeometry so tiled PBR maps hold crisp physical texel density. */
export function scaleGeometryUVs(geo: BufferGeometry, repeatU: number, repeatV: number): BufferGeometry {
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeatU, uv.getY(i) * repeatV);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/** Clean 3D sculpted horizontal acoustic baffle panel (white pearl slats over satin silver backing). */
export function buildSculptedAcousticRibPanel(
  mats: BridgeMaterialSet,
  width: number,
  height: number,
): Group {
  const g = new Group();
  const rimT = 0.026;
  const rimD = 0.030;

  const frameShape = createRoundedRectShape(width, height, 0.045);
  frameShape.holes.push(
    createRoundedRectShape(Math.max(0.12, width - rimT * 2), Math.max(0.12, height - rimT * 2), 0.024),
  );
  const frameGeo = new ExtrudeGeometry(frameShape, {
    curveSegments: 3, depth: rimD,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  g.add(makeMesh(frameGeo, mats.whiteShell, false, true));

  const iw = Math.max(0.12, width - rimT * 2);
  const ih = Math.max(0.12, height - rimT * 2);
  const back = makeMesh(new BoxGeometry(iw, ih, 0.012), mats.titaniumFrame, false, true);
  back.position.set(0, 0, 0.006);
  g.add(back);

  const ribCount = Math.max(3, Math.round(ih / 0.11));
  const step = ih / (ribCount + 0.25);
  for (let i = 0; i < ribCount; i++) {
    const ry = -((ribCount - 1) / 2) * step + i * step;
    const rib = makeMesh(new BoxGeometry(iw - 0.024, step * 0.72, 0.014), mats.whiteShell, false, true);
    rib.position.set(0, ry, 0.019);
    g.add(rib);
  }
  return g;
}

/** Smooth curved brushed-steel zero-G mobility handrail bolted horizontally along bulkheads. */
export function buildWallHandrail(mats: BridgeMaterialSet, length = 1.18): Group {
  const g = new Group();
  const hl = length / 2;
  const curve = new CatmullRomCurve3([
    new Vector3(-hl, 0, 0),
    new Vector3(-hl + 0.04, 0, 0.088),
    new Vector3(0, 0, 0.098),
    new Vector3(hl - 0.04, 0, 0.088),
    new Vector3(hl, 0, 0),
  ]);
  g.add(makeMesh(new TubeGeometry(curve, 11, 0.015, 7, false), mats.titaniumFrame));

  for (const fx of [-hl, hl]) {
    const flange = makeMesh(
      new CylinderGeometry(0.030, 0.034, 0.020, 14).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    flange.position.set(fx, 0, 0.010);
    g.add(flange);
  }
  return g;
}

/** Sleek rounded aerodynamic pearl-white overhead pressurized cabin bin (zero coplanar bevel overlaps). */
export function buildOverheadWallLocker(mats: BridgeMaterialSet, width = 1.12, doors = 2): Group {
  const g = new Group();
  g.name = "bridge_overhead_stowage_locker";

  const h = 0.34;
  const depth = 0.28;

  // Shell front flat face sits at (depth - 0.02) + bevelThickness (0.018) = 0.278
  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(width, h, 0.075), {
    depth: depth - 0.02,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 4,
  });
  g.add(makeMesh(shellGeo, mats.whiteShell));

  const underRail = makeMesh(new BoxGeometry(width - 0.14, 0.018, 0.024), mats.darkAnodized, false, true);
  underRail.position.set(0, -h / 2 - 0.008, depth - 0.06);
  g.add(underRail);

  const doorW = (width - 0.14 - (doors - 1) * 0.036) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = -((doors - 1) / 2) * (doorW + 0.036) + i * (doorW + 0.036);
    // Recess back starts at 0.275 (inside shell) and ends cleanly proud at 0.287 (9 mm ahead of 0.278)
    const recess = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(doorW + 0.012, h - 0.095, 0.032), {
        curveSegments: 3, depth: 0.012,
        bevelEnabled: false,
      }),
      mats.darkAnodized,
      false,
      true,
    );
    recess.position.set(dx, 0, 0.275);
    g.add(recess);

    // Door front sits at 0.286 + 0.012 + 0.004 = 0.302 (15 mm ahead of recess front)
    const door = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(doorW - 0.012, h - 0.115, 0.026), {
        curveSegments: 3, depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 1,
      }),
      mats.whiteShell,
      false,
      true,
    );
    door.position.set(dx, 0, 0.286);
    g.add(door);

    // Latch well center at 0.306 (depth 0.010 -> back 0.301 inside door, front 0.311 cleanly proud!)
    const latchWell = makeMesh(new BoxGeometry(0.11, 0.026, 0.010), mats.darkAnodized, false, true);
    latchWell.position.set(dx, -0.044, 0.306);
    g.add(latchWell);
  }
  return g;
}

/** Sculpted rounded pearl-white wall telemetry monitor pod with strictly non-coplanar screen clearance. */
export function buildWallBoard(
  mats: BridgeMaterialSet,
  w: number,
  h: number,
  contentMat: Material,
  withTopLight = false,
): Group {
  const g = new Group();

  // Shell front flat face sits at 0.048 + 0.016 = 0.064
  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(w + 0.14, h + 0.14, 0.072), {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: 4,
  });
  g.add(makeMesh(shellGeo, mats.whiteShell));

  // Bezel placed at z = 0.056 -> front at 0.056 + 0.016 + 0.004 = 0.076 (12 mm proud of shell 0.064)
  const bezelGeo = new ExtrudeGeometry(createRoundedRectShape(w + 0.056, h + 0.056, 0.032), {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 3,
  });
  const bezel = makeMesh(bezelGeo, mats.darkAnodized);
  bezel.position.set(0, 0, 0.056);
  g.add(bezel);

  // Display plane sits at z = 0.082 (6 mm proud of bezel front 0.076 -> ZERO Z-fighting)
  const face = makeMesh(new PlaneGeometry(w, h), contentMat, false, false);
  face.position.set(0, 0, 0.082);
  g.add(face);

  if (withTopLight) {
    const hood = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(w * 0.68, 0.088, 0.036), {
        curveSegments: 3, depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 1,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    hood.position.set(0, h / 2 + 0.115, 0.054);
    g.add(hood);
    const ledTrim = makeMesh(new BoxGeometry(w * 0.62, 0.010, 0.030), mats.darkAnodized, false, true);
    ledTrim.position.set(0, h / 2 + 0.079, 0.070);
    g.add(ledTrim);
    const led = makeMesh(new BoxGeometry(w * 0.56, 0.008, 0.018), mats.coolStripEmissive, false, false);
    led.position.set(0, h / 2 + 0.072, 0.070);
    g.add(led);
  }
  return g;
}

/** Recessed cabin air-return / supply louver grille bolted flush onto bulkheads. */
export function buildWallVentGrille(mats: BridgeMaterialSet, w = 0.62, h = 0.24): Group {
  const g = new Group();
  g.add(makeMesh(new BoxGeometry(w, h, 0.018), mats.titaniumFrame, false, true));
  const recess = makeMesh(new BoxGeometry(w - 0.05, h - 0.05, 0.010), mats.darkAnodized, false, true);
  recess.position.set(0, 0, 0.012);
  g.add(recess);
  const rows = Math.max(3, Math.round((h - 0.06) / 0.038));
  for (let i = 0; i < rows; i++) {
    const ly = -((rows - 1) / 2) * 0.036 + i * 0.036;
    const louver = makeMesh(new BoxGeometry(w - 0.07, 0.010, 0.012), mats.titaniumFrame, false, true);
    louver.position.set(0, ly, 0.024);
    louver.rotation.x = 0.32;
    g.add(louver);
  }
  return g;
}

/** Vertical recessed RF waveguide & avionics conduit chase with junction box and P-clamps. */
export function buildVerticalConduitCluster(mats: BridgeMaterialSet, height = 1.98): Group {
  const g = new Group();
  const chaseBack = makeMesh(new BoxGeometry(0.18, height, 0.018), mats.darkAnodized, false, true);
  chaseBack.position.set(0, 0, 0.009);
  g.add(chaseBack);

  for (const [px, rad, mat] of [
    [-0.044, 0.018, mats.darkAnodized],
    [0.0, 0.014, mats.titaniumFrame],
    [0.042, 0.013, mats.titaniumFrame],
  ] as const) {
    const pipe = makeMesh(new CylinderGeometry(rad, rad, height - 0.04, 10), mat);
    pipe.position.set(px, 0, 0.038);
    g.add(pipe);
  }
  for (const cy of [-height * 0.34, 0, height * 0.34]) {
    const clamp = makeMesh(new BoxGeometry(0.15, 0.032, 0.056), mats.titaniumFrame);
    clamp.position.set(0, cy, 0.030);
    g.add(clamp);
  }
  const jbox = makeMesh(new BoxGeometry(0.16, 0.22, 0.072), mats.darkAnodized);
  jbox.position.set(0, -height * 0.16, 0.044);
  g.add(jbox);
  const jLed = makeMesh(new BoxGeometry(0.038, 0.012, 0.008), mats.greenBeaconEmissive, false, false);
  jLed.position.set(0, -height * 0.16 + 0.065, 0.084);
  g.add(jLed);
  return g;
}

/** Flush ceiling optical smoke / CO2 / cabin pressure sensor dome. */
export function buildCeilingSensorDome(mats: BridgeMaterialSet): Group {
  const g = new Group();
  const base = makeMesh(new CylinderGeometry(0.095, 0.105, 0.028, 18), mats.whiteShell, false, true);
  base.position.set(0, -0.014, 0);
  g.add(base);
  const grille = makeMesh(new CylinderGeometry(0.068, 0.072, 0.024, 16), mats.darkAnodized, false, true);
  grille.position.set(0, -0.036, 0);
  g.add(grille);
  const led = makeMesh(new CylinderGeometry(0.009, 0.009, 0.008, 10), mats.cyanAccentEmissive, false, false);
  led.position.set(0.048, -0.048, 0);
  g.add(led);
  return g;
}
