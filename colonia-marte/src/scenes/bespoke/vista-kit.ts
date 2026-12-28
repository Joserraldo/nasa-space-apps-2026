import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { createRoundedRectShape, makeMesh } from "./geometry";
import { paintPhotorealisticMarsVista } from "./mars-vista-canvas";
import { makeCanvas, makeScreenTex, type CoreAerospaceMaterials } from "./materials";
import { buildHabitationChair } from "./props-kit";

/**
 * High-resolution per-pixel procedural geological Martian surface vista backdrop mounted deep inside
 * armored colony viewports. Supports Jezero Crater sedimentary mesas or North Polar Chasma Boreale cliffs.
 */
export function createMarsSurfaceVistaMat(
  tracked: Texture[],
  biome: "jezero" | "polar" = "jezero",
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 512);
  paintPhotorealisticMarsVista(ctx, biome);

  const tex = makeScreenTex(c, tracked);
  return new MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new Color("#ffffff"),
    emissiveIntensity: 0.58,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
}

/** Add a recessed armored Mars surface viewport bay with structural titanium retainer clips & optical depth. */
export function addColonyMarsVistaWindow(
  parent: Group,
  mats: CoreAerospaceMaterials,
  vistaMat: Material,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  cornerR = 0.22,
): void {
  const g = new Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const depth = 0.42;
  const frameOuter = createRoundedRectShape(w + 0.26, h + 0.26, cornerR + 0.06);
  frameOuter.holes.push(createRoundedRectShape(w, h, cornerR));
  const frameGeo = new ExtrudeGeometry(frameOuter, {
    depth: 0.084,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 20,
  });
  frameGeo.translate(0, 0, -0.02);
  g.add(makeMesh(frameGeo, mats.whiteShell, true, true));

  const barrelOuter = createRoundedRectShape(w + 0.08, h + 0.08, cornerR + 0.02);
  barrelOuter.holes.push(createRoundedRectShape(w - 0.05, h - 0.05, Math.max(0.04, cornerR - 0.02)));
  const barrelGeo = new ExtrudeGeometry(barrelOuter, {
    depth: depth - 0.02,
    bevelEnabled: false,
    curveSegments: 18,
  });
  barrelGeo.translate(0, 0, -depth);
  g.add(makeMesh(barrelGeo, mats.darkAnodized, true, true));

  // Inner machined titanium pressure-pane retainer ring seated halfway down the deep window reveal
  const innerRing = createRoundedRectShape(w - 0.05, h - 0.05, Math.max(0.04, cornerR - 0.02));
  innerRing.holes.push(createRoundedRectShape(w - 0.13, h - 0.13, Math.max(0.03, cornerR - 0.05)));
  const innerRingGeo = new ExtrudeGeometry(innerRing, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 18,
  });
  innerRingGeo.translate(0, 0, -depth * 0.56);
  g.add(makeMesh(innerRingGeo, mats.titaniumFrame, false, true));

  // Subtle vertical structural mullion on wide panoramic viewports (> 2.4 m) for authentic ISS Cupola scale
  if (w > 2.40) {
    const mullion = makeMesh(new BoxGeometry(0.068, h - 0.04, 0.12), mats.darkAnodized, true, true);
    mullion.position.set(0, 0, -depth * 0.44);
    g.add(mullion);
    const mullionCap = makeMesh(new BoxGeometry(0.034, h - 0.08, 0.024), mats.titaniumFrame, false, true);
    mullionCap.position.set(0, 0, -depth * 0.37);
    g.add(mullionCap);
  }

  // Deep recessed Martian vista plane seated strictly behind inner barrel (z = -depth + 0.035)
  const vista = makeMesh(new PlaneGeometry(w + 0.02, h + 0.02), vistaMat, false, false);
  vista.position.set(0, 0, -depth + 0.035);
  g.add(vista);

  const glass = makeMesh(new PlaneGeometry(w - 0.10, h - 0.10), mats.cupolaGlass, false, false);
  glass.position.set(0, 0, -depth * 0.36);
  g.add(glass);

  parent.add(g);
}

/** Sculpted pearl-white Subnautica cantilevered operator workstation pod + non-coplanar monitor + swivel chair. */
export function buildSculptedWorkstation(
  mats: CoreAerospaceMaterials,
  screenMat: Material,
  options?: { width?: number; withChair?: boolean; chairOffsetZ?: number },
): Group {
  const g = new Group();
  const w = options?.width ?? 1.48;

  // Sculpted tapered pedestals
  const pedShape = new Shape();
  pedShape.moveTo(-0.24, 0);
  pedShape.lineTo(0.24, 0);
  pedShape.lineTo(0.16, 0.70);
  pedShape.lineTo(-0.16, 0.70);
  pedShape.closePath();
  const pedGeo = new ExtrudeGeometry(pedShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  });
  pedGeo.translate(0, 0, -0.045);
  pedGeo.rotateY(Math.PI / 2);

  for (const sx of [-(w / 2 - 0.22), w / 2 - 0.22]) {
    const shoe = makeMesh(new BoxGeometry(0.16, 0.032, 0.56), mats.darkAnodized);
    shoe.position.set(sx, 0.016, 0);
    g.add(shoe);
    const ped = makeMesh(pedGeo, mats.whiteShell);
    ped.position.set(sx, 0.032, 0);
    g.add(ped);
  }

  // Beveled pearl-white desk top (top flat sits at 0.785 + 0.014 = 0.799)
  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w, 0.74, 0.12), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
      curveSegments: 16,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  top.position.set(0, 0.785, 0);
  g.add(top);

  // Dark underside skirt & flush keyboard mat strictly proud (+6 mm)
  const skirt = makeMesh(new BoxGeometry(w - 0.20, 0.05, 0.56), mats.darkAnodized);
  skirt.position.set(0, 0.705, 0);
  g.add(skirt);

  const kbPad = makeMesh(new BoxGeometry(0.56, 0.010, 0.26), mats.darkAnodized, false, true);
  kbPad.position.set(0, 0.806, 0.14);
  g.add(kbPad);

  // Articulated VESA monitor arm & sleek satin-titanium + dark-anodized Crew Dragon desktop display
  const mw = Math.min(0.96, w * 0.62);
  const mh = 0.48;
  const armBase = makeMesh(new CylinderGeometry(0.068, 0.078, 0.026, 18), mats.darkAnodized);
  armBase.position.set(0, 0.818, -0.22);
  g.add(armBase);
  const monStand = makeMesh(new CylinderGeometry(0.024, 0.028, 0.30, 14), mats.titaniumFrame);
  monStand.position.set(0, 0.96, -0.22);
  g.add(monStand);
  const vesaJoint = makeMesh(new BoxGeometry(0.11, 0.09, 0.07), mats.darkAnodized);
  vesaJoint.position.set(0, 1.12, -0.19);
  g.add(vesaJoint);

  const mon = new Group();
  mon.position.set(0, 1.16, -0.14);
  mon.rotation.x = -0.12;

  const monShell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(mw + 0.056, mh + 0.056, 0.026), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    }).translate(0, 0, -0.036),
    mats.titaniumFrame,
  );
  mon.add(monShell);

  const monBezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(mw + 0.028, mh + 0.028, 0.016), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    }).translate(0, 0, -0.004),
    mats.darkAnodized,
  );
  mon.add(monBezel);

  const chin = makeMesh(new BoxGeometry(mw * 0.64, 0.032, 0.026), mats.darkAnodized);
  chin.position.set(0, -mh / 2 - 0.032, 0.004);
  mon.add(chin);

  const monFace = makeMesh(new PlaneGeometry(mw, mh), screenMat, false, false);
  monFace.position.set(0, 0, 0.018);
  mon.add(monFace);
  g.add(mon);

  if (options?.withChair !== false) {
    const chair = buildHabitationChair(mats);
    chair.position.set(0, 0, options?.chairOffsetZ ?? 0.66);
    g.add(chair);
  }

  return g;
}

/**
 * Authentic NASA/ISS Aerospace COPV (Composite Overwrapped Pressure Vessel) for water, O2 & nutrient storage.
 * Features Lathe-domed pressure heads, brushed-titanium/matte composite shell, recessed vertical sight-glass
 * fluid level gauge, analog pressure dial, crimson shutoff valve handwheel & overhead manifold elbow.
 */
export function buildPressurizedTank(
  mats: CoreAerospaceMaterials,
  options?: { radius?: number; height?: number; tankMat?: Material; pipeDirZ?: number },
): Group {
  const g = new Group();
  const r = options?.radius ?? 0.34;
  const h = options?.height ?? 1.92;
  const shellMat = options?.tankMat ?? mats.titaniumFrame;
  const dirZ = options?.pipeDirZ ?? -0.28;

  // Heavy bolted circular floor skirt cradle
  const base = makeMesh(new CylinderGeometry(r + 0.05, r + 0.10, 0.14, 28), mats.darkAnodized);
  base.position.set(0, 0.07, 0);
  g.add(base);

  // Domed elliptical pressure vessel body via smooth LatheGeometry profile
  const domeH = r * 0.56;
  const cylH = Math.max(0.60, h - domeH * 2);
  const y0 = 0.14;
  const profile: Vector2[] = [new Vector2(0.0, y0)];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    profile.push(new Vector2(Math.sin(a) * r, y0 + domeH - Math.cos(a) * domeH));
  }
  profile.push(new Vector2(r, y0 + domeH + cylH));
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    profile.push(new Vector2(Math.cos(a) * r, y0 + domeH + cylH + Math.sin(a) * domeH));
  }
  profile.push(new Vector2(0.0, y0 + h));
  g.add(makeMesh(new LatheGeometry(profile, 20), shellMat));

  // Matte dark composite mid-wrap sleeve & machined structural clamping hoops
  const wrapBand = makeMesh(new CylinderGeometry(r + 0.008, r + 0.008, cylH * 0.68, 20), options?.tankMat ?? mats.whiteShell);
  wrapBand.position.set(0, y0 + domeH + cylH * 0.5, 0);
  g.add(wrapBand);

  for (const frac of [0.16, 0.50, 0.84]) {
    const hoop = makeMesh(new TorusGeometry(r + 0.016, 0.014, 5, 20).rotateX(Math.PI / 2), mats.darkAnodized);
    hoop.position.set(0, y0 + domeH + cylH * frac, 0);
    g.add(hoop);
  }

  // Narrow vertical armored sight-glass channel on front (+Z) revealing realistic dark-slate water level
  const sightH = cylH * 0.62;
  const sightY = y0 + domeH + cylH * 0.5;
  const sightHousing = makeMesh(new BoxGeometry(0.11, sightH + 0.06, 0.044), mats.darkAnodized);
  sightHousing.position.set(0, sightY, r + 0.012);
  g.add(sightHousing);

  const sightLiquid = makeMesh(new CylinderGeometry(0.024, 0.024, sightH * 0.78, 14), mats.waterBladder);
  sightLiquid.position.set(0, sightY - sightH * 0.06, r + 0.032);
  g.add(sightLiquid);

  // Subtle horizontal graduated sight-glass tick bars
  for (let i = -2; i <= 2; i++) {
    const tick = makeMesh(new BoxGeometry(0.064, 0.008, 0.010), mats.titaniumFrame, false, true);
    tick.position.set(0, sightY + i * (sightH * 0.16), r + 0.056);
    g.add(tick);
  }

  // Top bolted valve manifold flange, analog pressure dial gauge & crimson manual shutoff handwheel
  const neckY = y0 + h;
  const boss = makeMesh(new CylinderGeometry(0.095, 0.115, 0.12, 20), mats.darkAnodized);
  boss.position.set(0, neckY + 0.04, 0);
  g.add(boss);

  const gaugeBody = makeMesh(new CylinderGeometry(0.052, 0.052, 0.032, 18).rotateX(Math.PI / 2), mats.darkAnodized);
  gaugeBody.position.set(-0.08, neckY + 0.12, 0.09);
  g.add(gaugeBody);
  const gaugeFace = makeMesh(new CylinderGeometry(0.042, 0.042, 0.008, 18).rotateX(Math.PI / 2), mats.whiteShell, false, false);
  gaugeFace.position.set(-0.08, neckY + 0.12, 0.110);
  g.add(gaugeFace);

  const valveWheel = makeMesh(new TorusGeometry(0.054, 0.010, 8, 18), mats.crimsonSafety);
  valveWheel.position.set(0.09, neckY + 0.14, 0.08);
  g.add(valveWheel);

  const pipeCurve = new CatmullRomCurve3([
    new Vector3(0, neckY + 0.08, 0),
    new Vector3(0, neckY + 0.42, 0),
    new Vector3(0, neckY + 0.56, dirZ),
  ]);
  g.add(makeMesh(new TubeGeometry(pipeCurve, 12, 0.030, 10, false), mats.titaniumFrame));
  return g;
}

/** Sculpted Subnautica octagonal tactical holotable dais with frosted holographic colony projection dome. */
export function buildHoloCommandDais(mats: CoreAerospaceMaterials, mapScreen: Material): Group {
  const g = new Group();

  // Raised octagonal deck plinth with crisp recessed cyan ring
  const daisBase = makeMesh(new CylinderGeometry(1.78, 1.88, 0.09, 8), mats.darkAnodized, false, true);
  daisBase.position.set(0, 0.045, 0);
  daisBase.rotation.y = Math.PI / 8;
  g.add(daisBase);

  const daisTop = makeMesh(new CylinderGeometry(1.62, 1.66, 0.036, 8), mats.whiteShell, false, true);
  daisTop.position.set(0, 0.106, 0);
  daisTop.rotation.y = Math.PI / 8;
  g.add(daisTop);

  const daisGlow = makeMesh(
    new TorusGeometry(1.68, 0.016, 10, 48).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  daisGlow.position.set(0, 0.100, 0);
  g.add(daisGlow);

  // Tapered central pedestal + sculpted pearl-white octagonal tactical ring table
  const ped = makeMesh(new CylinderGeometry(0.46, 0.62, 0.74, 8), mats.darkAnodized);
  ped.position.set(0, 0.49, 0);
  ped.rotation.y = Math.PI / 8;
  g.add(ped);

  const rim = makeMesh(new CylinderGeometry(1.06, 0.96, 0.11, 8), mats.whiteShell);
  rim.position.set(0, 0.90, 0);
  rim.rotation.y = Math.PI / 8;
  g.add(rim);

  const bezel = makeMesh(new CylinderGeometry(0.84, 0.86, 0.024, 8), mats.darkAnodized);
  bezel.position.set(0, 0.964, 0);
  bezel.rotation.y = Math.PI / 8;
  g.add(bezel);

  // Non-coplanar tactical projection glass surface (+6 mm clear above bezel top 0.976 -> 0.982)
  const mapDisc = makeMesh(new CylinderGeometry(0.74, 0.74, 0.008, 32), mapScreen, false, false);
  mapDisc.position.set(0, 0.982, 0);
  g.add(mapDisc);

  const holoRing = makeMesh(
    new TorusGeometry(0.76, 0.014, 10, 40).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  holoRing.position.set(0, 0.988, 0);
  g.add(holoRing);

  // Subtle frosted translucent holographic Mars Jezero dome projection hovering above the table
  const dome = makeMesh(
    new SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.holoGlass,
    false,
    false,
  );
  dome.position.set(0, 0.992, 0);
  g.add(dome);

  // Tiny holographic geodesic colony rings inside the projection
  for (const [hx, hz, hr] of [
    [0, 0, 0.14],
    [-0.18, 0.10, 0.08],
    [0.16, -0.09, 0.09],
  ] as const) {
    const mini = makeMesh(
      new SphereGeometry(hr, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.cyanAccentEmissive,
      false,
      false,
    );
    mini.position.set(hx, 0.994, hz);
    g.add(mini);
  }

  return g;
}

export { buildIssWrsFilterManifold } from "./hardware-kit";
