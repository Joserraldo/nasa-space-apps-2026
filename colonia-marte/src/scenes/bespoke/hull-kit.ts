import {
  BoxGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  PCFSoftShadowMap,
  Path,
  PlaneGeometry,
  Shape,
  SpotLight,
  type Material,
} from "three";
import { applyQualityToSceneLights } from "../../core/graphics-quality";
import type { createRendering } from "../../core/rendering";
import {
  addCeilingDownlight,
  buildCeilingDomeRing,
  buildRecessedLinearLuminaire,
  makeCeilingAnnulus,
} from "./ceiling-kit";
import {
  createChamferedRectShape,
  createRoundedRectShape,
  makeMesh,
  scaleGeometryUVs,
} from "./geometry";
import type { CoreAerospaceMaterials } from "./materials";

export {
  addCeilingDownlight,
  buildCeilingDomeRing,
  buildRecessedLinearLuminaire,
  makeCeilingAnnulus,
};

export type BespokeQualityTier = "mobile" | "tablet" | "desktop";

/** Detect browser hardware tier cleanly for adaptive AO, shadow maps, and canvas texture budgets. */
export function getBespokeQualityTier(): BespokeQualityTier {
  if (typeof window === "undefined") return "desktop";
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const minSide = Math.min(window.innerWidth || 1280, window.innerHeight || 800);
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const cores = nav?.hardwareConcurrency ?? 8;
  const mem = nav?.deviceMemory ?? 8;
  if ((coarse && minSide <= 640) || (cores <= 4 && mem <= 4)) return "mobile";
  if (coarse || minSide <= 900 || cores <= 4 || mem <= 4) return "tablet";
  return "desktop";
}

/** Calibrated glare-free studio lighting + adaptive 3-tier hardware GPU budget. */
export function applyBespokeRoomCalibration(
  rendering: ReturnType<typeof createRendering>,
  bgHex = "#03060d",
): void {
  const { renderer, scene, ao, bloom, quality } = rendering;

  renderer.shadowMap.enabled = quality.interiorShadowSize > 0;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  // Apply adaptive DPR cap and keep EffectComposer render targets synchronized.
  if (typeof devicePixelRatio === "number") {
    rendering.applyPixelRatio(Math.min(devicePixelRatio, quality.maxPixelRatio));
  }

  scene.background = new Color(bgHex);
  scene.fog = null;
  scene.environmentIntensity = quality.tier === "low" ? 0.68 : 0.56;

  const globalSun = scene.children.find((n): n is DirectionalLight => n instanceof DirectionalLight);
  if (globalSun) {
    globalSun.intensity = 0.0;
    globalSun.castShadow = false;
  }
  const globalHemi = scene.children.find((n): n is HemisphereLight => n instanceof HemisphereLight);
  if (globalHemi) {
    globalHemi.userData.__baseIntensity = quality.tier === "low" ? 0.24 : 0.14;
    globalHemi.intensity = globalHemi.userData.__baseIntensity as number;
  }

  // Scale interior PointLights and static SpotLight shadows cleanly for low/medium/high tiers.
  applyQualityToSceneLights(scene, quality);
  renderer.shadowMap.needsUpdate = true;

  renderer.toneMappingExposure = 0.92;
  if (!quality.enableAO) {
    ao.enabled = false;
  } else {
    ao.enabled = true;
    ao.configuration.halfRes = true;
    ao.setQualityMode("Performance");
    (ao as unknown as { autoDetectTransparency?: boolean }).autoDetectTransparency = false;
    ao.configuration.transparencyAware = false;
    ao.configuration.intensity = 1.38;
    ao.configuration.aoRadius = 0.34;
  }
  bloom.intensity = quality.enableBloom ? (quality.tier === "medium" ? 0.10 : 0.14) : 0;
  bloom.mipmapBlurPass.radius = quality.tier === "medium" ? 0.18 : 0.22;
}

/** Add a flat rectangular floor plate whose top surface sits strictly at y = 0.00. */
export function addFloorSlab(
  parent: Group,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  mat: Material,
  tileMeters = 1.4,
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

/** Sculpted dark hex anti-slip floor island framed by a true-cutout white curb (ZERO Z-fighting). */
export function addHexTractionPad(
  parent: Group,
  mats: CoreAerospaceMaterials,
  cx: number,
  cz: number,
  w: number,
  d: number,
  chamfer = 0.24,
): void {
  const outerShape = createChamferedRectShape(w + 0.16, d + 0.16, chamfer + 0.05);
  const innerPts = createChamferedRectShape(w - 0.02, d - 0.02, Math.max(0.05, chamfer - 0.01)).getPoints();
  outerShape.holes.push(new Path(innerPts));
  const outerGeo = new ExtrudeGeometry(outerShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  outerGeo.rotateX(Math.PI / 2);
  const frame = makeMesh(outerGeo, mats.whiteShell, false, true);
  frame.position.set(cx, 0.012, cz);
  parent.add(frame);

  const padGeo = new ExtrudeGeometry(createChamferedRectShape(w, d, chamfer), {
    depth: 0.010,
    bevelEnabled: false,
  });
  padGeo.rotateX(Math.PI / 2);
  scaleGeometryUVs(padGeo, 1 / 0.78, 1 / 0.78);
  const pad = makeMesh(padGeo, mats.perforatedDeck, false, true);
  pad.position.set(cx, 0.011, cz);
  parent.add(pad);
}

/** Silver perforated ventilation floor grating runner set in a clean stepped white curb. */
export function addGratingStrip(
  parent: Group,
  mats: CoreAerospaceMaterials,
  cx: number,
  cz: number,
  w: number,
  d: number,
): void {
  const curb = makeMesh(new BoxGeometry(w + 0.08, 0.008, d + 0.08), mats.whiteShell, false, true);
  curb.position.set(cx, 0.004, cz);
  parent.add(curb);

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
  parent.add(mesh);
}

/** Monolithic extruded composite wall with clean cutout holes (zero corner seams or coplanar tiles). */
export function buildMonolithicWall(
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

  const geo = new ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 12 });
  geo.translate(0, 0, -t);
  scaleGeometryUVs(geo, 1 / tileM, 1 / tileM);
  return makeMesh(geo, mat, true, true);
}

export function makeRoundedHolePath(cx: number, cy: number, w: number, h: number, r: number): Path {
  const pts = createRoundedRectShape(w, h, r).getPoints(12);
  return new Path(pts.map((p) => p.clone().add({ x: cx, y: cy } as never)));
}

/** Smooth curved dark-slate kick-chine with pearl-white top trim rail (matching nw-15). */
export function addLowerChine(
  parent: Group,
  length: number,
  x: number,
  z: number,
  rotY: number,
  mats: CoreAerospaceMaterials,
): void {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.22, 0);
  s.quadraticCurveTo(0.14, 0.14, 0, 0.24);
  s.closePath();
  const geo = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 7 });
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

/** Smooth curved pearl-white upper hull cove slope with dark shadow groove & recessed LED band. */
export function addUpperCantedSlope(
  parent: Group,
  length: number,
  x: number,
  z: number,
  rotY: number,
  height: number,
  mats: CoreAerospaceMaterials,
  coveMat?: Material,
): void {
  const yBase = height - 0.70;
  const s = new Shape();
  s.moveTo(0.0, yBase);
  s.lineTo(0.10, yBase);
  s.quadraticCurveTo(0.26, height - 0.30, 0.62, height);
  s.lineTo(0.0, height);
  s.closePath();
  const geo = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 9 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(-Math.PI / 2);
  const m = makeMesh(geo, mats.whiteShell, true, true);
  m.position.set(x, 0, z);
  m.rotation.y = rotY;
  parent.add(m);

  const groove = makeMesh(new BoxGeometry(length, 0.042, 0.088), mats.darkAnodized, false, true);
  groove.position.set(x, yBase, z);
  groove.rotation.y = rotY;
  groove.translateZ(0.044);
  parent.add(groove);

  const lip = makeMesh(new BoxGeometry(length, 0.024, 0.118), mats.whiteShell, true, true);
  lip.position.set(x, yBase - 0.028, z);
  lip.rotation.y = rotY;
  lip.translateZ(0.062);
  parent.add(lip);

  if (coveMat) {
    const cove = makeMesh(new BoxGeometry(Math.max(0.4, length - 0.36), 0.018, 0.018), coveMat, false, false);
    cove.position.set(x, yBase + 0.006, z);
    cove.rotation.y = rotY;
    cove.translateZ(0.102);
    parent.add(cove);
  }
}

/** Matched left & right sweeping curved pearl-white architectural wall arches (Subnautica DNA). */
export function buildSweptWallArchRib(
  mats: CoreAerospaceMaterials,
  width: number,
  height: number,
  ribW = 0.24,
  reachIn?: number,
): Group {
  const g = new Group();
  const halfW = width / 2;
  const roofReach = reachIn ?? Math.min(1.65, width * 0.18);

  for (const side of [-1, 1] as const) {
    const s = new Shape();
    if (side === -1) {
      s.moveTo(-halfW, 0);
      s.lineTo(-halfW + 0.28, 0);
      s.quadraticCurveTo(-halfW + 0.14, 0.18, -halfW + 0.14, 0.42);
      s.lineTo(-halfW + 0.14, height - 0.92);
      s.quadraticCurveTo(-halfW + 0.18, height - 0.38, -halfW + 0.78, height - 0.08);
      s.lineTo(-halfW + roofReach, height - 0.06);
      s.lineTo(-halfW + roofReach, height);
      s.lineTo(-halfW, height);
    } else {
      s.moveTo(halfW, 0);
      s.lineTo(halfW, height);
      s.lineTo(halfW - roofReach, height);
      s.lineTo(halfW - roofReach, height - 0.06);
      s.lineTo(halfW - 0.78, height - 0.08);
      s.quadraticCurveTo(halfW - 0.18, height - 0.38, halfW - 0.14, height - 0.92);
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
      curveSegments: 10,
    });
    ribGeo.translate(0, 0, -ribW / 2);
    g.add(makeMesh(ribGeo, mats.whiteShell, true, true));

    const sx = side < 0 ? -halfW + 0.14 : halfW - 0.14;
    const web = makeMesh(new BoxGeometry(0.024, height - 1.32, 0.068), mats.darkAnodized, false, true);
    web.position.set(sx + (side < 0 ? 0.018 : -0.018), (height - 0.52) / 2, 0);
    g.add(web);
  }
  return g;
}

/** Sculpted beveled pearl-white spacecraft viewport bay matching nw-15 bow cupola finish. */
export function buildArmoredViewportBay(
  mats: CoreAerospaceMaterials,
  w: number,
  h: number,
  cornerR: number,
  depth = 0.42,
): Group {
  const g = new Group();

  const frameOuter = createRoundedRectShape(w + 0.24, h + 0.24, cornerR + 0.06);
  frameOuter.holes.push(createRoundedRectShape(w, h, cornerR));
  const frameGeo = new ExtrudeGeometry(frameOuter, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 12,
  });
  frameGeo.translate(0, 0, -0.02);
  g.add(makeMesh(frameGeo, mats.whiteShell, true, true));

  const barrelOuter = createRoundedRectShape(w + 0.08, h + 0.08, cornerR + 0.02);
  barrelOuter.holes.push(createRoundedRectShape(w - 0.05, h - 0.05, Math.max(0.04, cornerR - 0.02)));
  const barrelGeo = new ExtrudeGeometry(barrelOuter, {
    depth: depth - 0.026,
    bevelEnabled: false,
    curveSegments: 12,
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
    curveSegments: 12,
  });
  innerRingGeo.translate(0, 0, -depth * 0.62);
  g.add(makeMesh(innerRingGeo, mats.titaniumFrame, false, true));

  const glass = makeMesh(new PlaneGeometry(w - 0.12, h - 0.12), mats.cupolaGlass, false, false);
  glass.position.set(0, 0, -depth * 0.54);
  g.add(glass);

  return g;
}
