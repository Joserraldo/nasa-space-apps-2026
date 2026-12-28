import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import {
  buildSculptedAcousticRibPanel,
  buildWallHandrail,
  buildWallVentGrille,
  createRoundedRectShape,
  makeMesh,
} from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Pearl-White Recessed Stowage & Horizontal Acoustic Rib Bay (West-Fwd Bay). */
export function buildSculptedStowageBay(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_sculpted_stowage_bay";

  const w = 1.24;
  const bayD = 0.095;

  const archOuter = createRoundedRectShape(w, 2.00, 0.085);
  archOuter.holes.push(createRoundedRectShape(w - 0.12, 1.88, 0.045));
  const arch = makeMesh(
    new ExtrudeGeometry(archOuter, {
      depth: bayD,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 3,
    }),
    mats.whiteShell,
  );
  arch.position.set(0, 1.28, 0);
  g.add(arch);

  const midShelf = makeMesh(new BoxGeometry(w - 0.04, 0.048, 0.145), mats.whiteShell);
  midShelf.position.set(0, 1.12, 0.0725);
  g.add(midShelf);

  const vent = buildWallVentGrille(mats, 1.00, 0.18);
  vent.position.set(0, 2.09, 0.026);
  g.add(vent);

  const ribPanel = buildSculptedAcousticRibPanel(mats, 1.08, 0.76);
  ribPanel.position.set(0, 1.56, 0.016);
  g.add(ribPanel);

  const grabRail = buildWallHandrail(mats, 1.00);
  grabRail.position.set(0, 1.12, 0.142);
  g.add(grabRail);

  const lowerHousing = makeMesh(new BoxGeometry(1.12, 0.78, 0.132), mats.darkAnodized);
  lowerHousing.position.set(0, 0.71, 0.066);
  g.add(lowerHousing);

  for (const dy of [0.52, 0.90]) {
    // Drawer face front sits at 0.132 + 0.020 + 0.008 = 0.160; pocket/led sit strictly proud!
    const face = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.04, 0.32, 0.044), {
        curveSegments: 3, depth: 0.020,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
      }),
      mats.whiteShell,
    );
    face.position.set(0, dy, 0.132);
    g.add(face);

    const pocket = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.28, 0.056, 0.018), { curveSegments: 3, depth: 0.012, bevelEnabled: false }),
      mats.darkAnodized,
      false,
      true,
    );
    pocket.position.set(0, dy + 0.048, 0.156);
    g.add(pocket);

    const pull = makeMesh(new BoxGeometry(0.20, 0.014, 0.022), mats.titaniumFrame);
    pull.position.set(0, dy + 0.048, 0.168);
    g.add(pull);

    const led = makeMesh(new BoxGeometry(0.040, 0.010, 0.008), mats.cyanAccentEmissive, false, false);
    led.position.set(-0.42, dy + 0.102, 0.165);
    g.add(led);
  }
  return g;
}

/** Unified Flush Sculpted Pearl-White Comms & Audio Wall Bay (South-West Bulkhead). */
export function buildRecessedCommsBay(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_recessed_comms_bay";

  const w = 0.94;
  const bayD = 0.105;

  const outerShape = createRoundedRectShape(w, 1.94, 0.080);
  outerShape.holes.push(createRoundedRectShape(w - 0.11, 1.83, 0.045));
  const outerFrame = makeMesh(
    new ExtrudeGeometry(outerShape, {
      curveSegments: 3, depth: bayD,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  outerFrame.position.set(0, 1.27, 0);
  g.add(outerFrame);

  for (const hy of [1.06, 1.70]) {
    const bar = makeMesh(new BoxGeometry(w - 0.06, 0.042, bayD), mats.whiteShell);
    bar.position.set(0, hy, bayD / 2);
    g.add(bar);
  }

  const upperRibs = buildSculptedAcousticRibPanel(mats, 0.80, 0.44);
  upperRibs.position.set(0, 1.96, 0.016);
  g.add(upperRibs);

  const alcoveBack = makeMesh(new BoxGeometry(0.84, 0.60, 0.022), mats.darkAnodized, false, true);
  alcoveBack.position.set(0, 1.38, 0.011);
  g.add(alcoveBack);

  const alcoveLight = makeMesh(new BoxGeometry(0.56, 0.012, 0.018), mats.cyanAccentEmissive, false, false);
  alcoveLight.position.set(0, 1.668, 0.064);
  g.add(alcoveLight);

  for (const hx of [-0.19, 0.19]) {
    const peg = makeMesh(new CylinderGeometry(0.013, 0.015, 0.072, 12).rotateX(Math.PI / 2), mats.titaniumFrame);
    peg.position.set(hx, 1.50, 0.054);
    g.add(peg);
    const band = makeMesh(new TorusGeometry(0.084, 0.013, 10, 22, Math.PI), mats.alcantaraSeat);
    band.position.set(hx, 1.42, 0.072);
    g.add(band);
    for (const ex of [-0.082, 0.082]) {
      const cup = makeMesh(new CylinderGeometry(0.039, 0.036, 0.040, 14).rotateZ(Math.PI / 2), mats.whiteShell);
      cup.position.set(hx + ex, 1.40, 0.072);
      g.add(cup);
    }
    const boomCurve = new CatmullRomCurve3([
      new Vector3(hx - 0.080, 1.375, 0.082),
      new Vector3(hx - 0.052, 1.318, 0.112),
      new Vector3(hx + 0.010, 1.305, 0.112),
    ]);
    g.add(makeMesh(new TubeGeometry(boomCurve, 8, 0.0045, 6, false), mats.darkAnodized));
  }

  const atuBack = makeMesh(new BoxGeometry(0.84, 0.70, 0.052), mats.darkAnodized, false, true);
  atuBack.position.set(0, 0.69, 0.026);
  g.add(atuBack);

  // ATU face front sits at 0.052 + 0.016 + 0.004 = 0.072; speaker/controls sit cleanly proud at 0.077..0.086!
  const atuFace = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.72, 0.36, 0.032), {
      curveSegments: 3, depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    }),
    mats.whiteShell,
    false,
    true,
  );
  atuFace.position.set(0, 0.74, 0.052);
  g.add(atuFace);

  const spkWell = makeMesh(new BoxGeometry(0.24, 0.22, 0.010), mats.darkAnodized, false, true);
  spkWell.position.set(-0.18, 0.74, 0.077);
  g.add(spkWell);
  for (let i = 0; i < 6; i++) {
    const slat = makeMesh(new BoxGeometry(0.20, 0.009, 0.006), mats.titaniumFrame, false, true);
    slat.position.set(-0.18, 0.665 + i * 0.030, 0.084);
    g.add(slat);
  }

  for (let i = 0; i < 3; i++) {
    const knob = makeMesh(new CylinderGeometry(0.017, 0.020, 0.022, 14).rotateX(Math.PI / 2), mats.darkAnodized);
    knob.position.set(0.06 + i * 0.072, 0.79, 0.084);
    g.add(knob);
  }
  const pttBtn = makeMesh(new BoxGeometry(0.092, 0.044, 0.018), mats.crimsonSafety);
  pttBtn.position.set(0.132, 0.68, 0.084);
  g.add(pttBtn);

  const linkLed = makeMesh(new BoxGeometry(0.072, 0.012, 0.008), mats.cyanAccentEmissive, false, false);
  linkLed.position.set(0.132, 0.855, 0.078);
  g.add(linkLed);

  const lowerBar = buildWallHandrail(mats, 0.72);
  lowerBar.position.set(0, 0.44, 0.052);
  g.add(lowerBar);

  return g;
}

/** Unified Sculpted Pearl-White Recessed Safety & Life-Support Utility Chase (South-East Bulkhead). */
export function buildRecessedSafetyAndLifeSupportBay(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_recessed_safety_lifesupport_bay";

  const w = 2.16;
  const bayD = 0.138;

  const outerShape = createRoundedRectShape(w, 1.94, 0.090);
  outerShape.holes.push(createRoundedRectShape(w - 0.12, 1.82, 0.050));
  const outerFrame = makeMesh(
    new ExtrudeGeometry(outerShape, {
      curveSegments: 3, depth: bayD,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  outerFrame.position.set(0, 1.27, 0);
  g.add(outerFrame);

  for (const sx of [-0.54, 0.04]) {
    const mullion = makeMesh(new BoxGeometry(0.056, 1.88, bayD), mats.whiteShell);
    mullion.position.set(sx, 1.27, bayD / 2);
    g.add(mullion);
  }

  // 1. Recessed Emergency Fire & Trauma Bay (West column)
  const safetyDivider = makeMesh(new BoxGeometry(0.96, 0.044, bayD), mats.whiteShell);
  safetyDivider.position.set(0.55, 0.84, bayD / 2);
  g.add(safetyDivider);

  const safetyBack = makeMesh(new BoxGeometry(0.96, 1.34, 0.024), mats.darkAnodized, false, true);
  safetyBack.position.set(0.55, 1.53, 0.012);
  g.add(safetyBack);

  const safetyLightHousing = makeMesh(new BoxGeometry(0.72, 0.012, 0.028), mats.darkAnodized, false, true);
  safetyLightHousing.position.set(0.55, 2.158, 0.088);
  g.add(safetyLightHousing);

  const safetyLight = makeMesh(new BoxGeometry(0.66, 0.010, 0.016), mats.coolStripEmissive, false, false);
  safetyLight.position.set(0.55, 2.150, 0.088);
  g.add(safetyLight);

  const extGroup = new Group();
  extGroup.position.set(0.76, 1.14, 0.095);
  const tankProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.068, 0.0),
    new Vector2(0.072, 0.02),
    new Vector2(0.072, 0.34),
    new Vector2(0.064, 0.39),
    new Vector2(0.042, 0.43),
    new Vector2(0.020, 0.445),
    new Vector2(0.020, 0.475),
    new Vector2(0.0, 0.475),
  ];
  extGroup.add(makeMesh(new LatheGeometry(tankProfile, 22), mats.crimsonSafety));

  const valve = makeMesh(new CylinderGeometry(0.022, 0.022, 0.052, 14), mats.titaniumFrame);
  valve.position.set(0, 0.495, 0);
  extGroup.add(valve);
  const lever = makeMesh(new BoxGeometry(0.105, 0.015, 0.024), mats.darkAnodized);
  lever.position.set(0.038, 0.532, 0);
  lever.rotation.z = 0.22;
  extGroup.add(lever);

  const hoseCurve = new CatmullRomCurve3([
    new Vector3(-0.024, 0.492, 0.01),
    new Vector3(-0.096, 0.455, 0.036),
    new Vector3(-0.106, 0.28, 0.042),
    new Vector3(-0.092, 0.14, 0.025),
  ]);
  extGroup.add(makeMesh(new TubeGeometry(hoseCurve, 10, 0.009, 7, false), mats.darkAnodized));
  const horn = makeMesh(new CylinderGeometry(0.013, 0.030, 0.105, 14), mats.darkAnodized);
  horn.position.set(-0.092, 0.088, 0.025);
  extGroup.add(horn);

  for (const cy of [0.12, 0.29]) {
    const clamp = makeMesh(new TorusGeometry(0.077, 0.008, 8, 22).rotateX(Math.PI / 2), mats.titaniumFrame);
    clamp.position.set(0, cy, 0);
    extGroup.add(clamp);
  }
  g.add(extGroup);

  const medGroup = new Group();
  medGroup.position.set(0.34, 1.46, 0.084);
  medGroup.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.33, 0.38, 0.068), {
        curveSegments: 4, depth: 0.096,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 1,
      }).translate(0, 0, -0.048),
      mats.whiteShell,
    ),
  );
  const crossV = makeMesh(new BoxGeometry(0.040, 0.135, 0.012), mats.crimsonSafety);
  crossV.position.set(0, 0, 0.068);
  medGroup.add(crossV);
  const crossH = makeMesh(new BoxGeometry(0.135, 0.040, 0.012), mats.crimsonSafety);
  crossH.position.set(0, 0, 0.068);
  medGroup.add(crossH);

  const handleCurve = new CatmullRomCurve3([
    new Vector3(-0.058, 0.19, 0),
    new Vector3(-0.048, 0.232, 0),
    new Vector3(0.048, 0.232, 0),
    new Vector3(0.058, 0.19, 0),
  ]);
  medGroup.add(makeMesh(new TubeGeometry(handleCurve, 8, 0.010, 7, false), mats.titaniumFrame));
  g.add(medGroup);

  const lowerSafetyBack = makeMesh(new BoxGeometry(0.96, 0.48, 0.060), mats.darkAnodized, false, true);
  lowerSafetyBack.position.set(0.55, 0.58, 0.030);
  g.add(lowerSafetyBack);
  const vent = buildWallVentGrille(mats, 0.78, 0.24);
  vent.position.set(0.55, 0.58, 0.064);
  g.add(vent);

  // 2. Center column: Acoustic rib panel + Flush Emergency O2 pod locker
  const o2Ribs = buildSculptedAcousticRibPanel(mats, 0.48, 0.54);
  o2Ribs.position.set(-0.25, 1.90, 0.022);
  g.add(o2Ribs);

  const o2Divider = makeMesh(new BoxGeometry(0.54, 0.040, bayD), mats.whiteShell);
  o2Divider.position.set(-0.25, 1.58, bayD / 2);
  g.add(o2Divider);

  const o2Body = makeMesh(new BoxGeometry(0.50, 1.20, 0.105), mats.darkAnodized);
  o2Body.position.set(-0.25, 0.96, 0.0525);
  g.add(o2Body);

  // O2 door front sits at 0.108 + 0.022 + 0.008 = 0.138; window & pocket sit cleanly proud at 0.136..0.146!
  const o2Door = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.45, 1.12, 0.052), {
      curveSegments: 3, depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  o2Door.position.set(-0.25, 0.96, 0.108);
  g.add(o2Door);

  const o2Window = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.28, 0.24, 0.036), { curveSegments: 3, depth: 0.010, bevelEnabled: false }),
    mats.darkAnodized,
    false,
    true,
  );
  o2Window.position.set(-0.25, 1.24, 0.136);
  g.add(o2Window);
  const o2Led = makeMesh(new BoxGeometry(0.18, 0.012, 0.008), mats.cyanAccentEmissive, false, false);
  o2Led.position.set(-0.25, 1.31, 0.149);
  g.add(o2Led);

  const o2Pocket = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.24, 0.095, 0.024), { curveSegments: 3, depth: 0.010, bevelEnabled: false }),
    mats.darkAnodized,
    false,
    true,
  );
  o2Pocket.position.set(-0.25, 0.72, 0.136);
  g.add(o2Pocket);

  const pullHandleCurve = new CatmullRomCurve3([
    new Vector3(-0.32, 0.72, 0.140),
    new Vector3(-0.32, 0.72, 0.174),
    new Vector3(-0.18, 0.72, 0.174),
    new Vector3(-0.18, 0.72, 0.140),
  ]);
  g.add(makeMesh(new TubeGeometry(pullHandleCurve, 8, 0.009, 7, false), mats.crimsonSafety));

  // 3. East column: Recessed vertical ECLSS pipe & valve chase
  const chaseBack = makeMesh(new BoxGeometry(0.46, 1.84, 0.022), mats.darkAnodized, false, true);
  chaseBack.position.set(-0.80, 1.27, 0.011);
  g.add(chaseBack);

  for (const [px, rad, pipeMat, handleMat] of [
    [-0.90, 0.022, mats.titaniumFrame, mats.crimsonSafety],
    [-0.70, 0.018, mats.whiteShell, mats.titaniumFrame],
  ] as const) {
    const pipe = makeMesh(new CylinderGeometry(rad, rad, 1.82, 12), pipeMat);
    pipe.position.set(px, 1.27, 0.072);
    g.add(pipe);
    for (const cy of [0.62, 1.24, 1.84]) {
      const clamp = makeMesh(new BoxGeometry(0.072, 0.032, 0.076), mats.titaniumFrame);
      clamp.position.set(px, cy, 0.056);
      g.add(clamp);
    }
    const collar = makeMesh(new CylinderGeometry(0.032, 0.032, 0.068, 14), mats.darkAnodized);
    collar.position.set(px, 1.06, 0.072);
    g.add(collar);
    const tHandle = makeMesh(new BoxGeometry(0.088, 0.016, 0.018), handleMat);
    tHandle.position.set(px, 1.06, 0.108);
    g.add(tHandle);
  }

  for (const gy of [0.54, 0.92, 1.48, 1.92]) {
    const guard = makeMesh(new CylinderGeometry(0.008, 0.008, 0.44, 10).rotateZ(Math.PI / 2), mats.titaniumFrame);
    guard.position.set(-0.80, gy, 0.122);
    g.add(guard);
  }
  return g;
}
