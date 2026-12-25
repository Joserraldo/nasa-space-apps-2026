import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Pearl-White Rounded Aerospace HERA Solar Radiation Telemetry Pod (West-Aft Bay). */
export function buildNasaEvaMissionLocker(mats: BridgeMaterialSet): {
  staticLocker: Group;
  stormBeacon: Mesh;
  setStormBeacon: (active: boolean) => void;
  disposeEva: () => void;
} {
  const staticLocker = new Group();
  staticLocker.name = "bridge_nasa_hera_radiation_rack";

  const base = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.04, 0.62, 0.12), {
      curveSegments: 4, depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  base.position.set(0, 0.062, 0);
  staticLocker.add(base);

  const body = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.98, 0.56, 0.11), {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.020,
      bevelSize: 0.018,
      bevelSegments: 1,
      curveSegments: 4,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  body.position.set(0, 0.85, 0);
  staticLocker.add(body);

  const frontRecess = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.84, 0.64, 0.06), { curveSegments: 3, depth: 0.022, bevelEnabled: false }),
    mats.darkAnodized,
    false,
    true,
  );
  frontRecess.position.set(0, 0.45, 0.278);
  staticLocker.add(frontRecess);

  for (const dx of [-0.205, 0.205]) {
    // Hatch front sits at 0.296 + 0.016 + 0.005 = 0.317; reliefs sit cleanly proud at 0.323!
    const hatch = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.36, 0.56, 0.04), {
        curveSegments: 3, depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 1,
      }),
      mats.whiteShell,
    );
    hatch.position.set(dx, 0.45, 0.296);
    staticLocker.add(hatch);

    const ventPanel = makeMesh(new BoxGeometry(0.26, 0.12, 0.010), mats.darkAnodized, false, true);
    ventPanel.position.set(dx, 0.29, 0.322);
    staticLocker.add(ventPanel);

    const pullWell = makeMesh(new BoxGeometry(0.14, 0.032, 0.010), mats.darkAnodized, false, true);
    pullWell.position.set(dx, 0.58, 0.322);
    staticLocker.add(pullWell);

    const statusLed = makeMesh(new BoxGeometry(0.036, 0.010, 0.010), mats.cyanAccentEmissive, false, false);
    statusLed.position.set(dx - 0.10, 0.65, 0.322);
    staticLocker.add(statusLed);
  }

  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.92, 0.50, 0.09), { curveSegments: 4, depth: 0.016, bevelEnabled: false }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  top.position.set(0, 0.878, 0);
  staticLocker.add(top);

  const railLoop = new CatmullRomCurve3([
    new Vector3(-0.44, 0.905, -0.22),
    new Vector3(0.44, 0.905, -0.22),
    new Vector3(0.44, 0.905, 0.22),
    new Vector3(-0.44, 0.905, 0.22),
    new Vector3(-0.44, 0.905, -0.22),
  ]);
  staticLocker.add(makeMesh(new TubeGeometry(railLoop, 17, 0.009, 7, false), mats.titaniumFrame));

  const flightCase = new Group();
  flightCase.position.set(-0.21, 0.88, 0.0);
  const caseGeo = new ExtrudeGeometry(createRoundedRectShape(0.38, 0.24, 0.052), {
    curveSegments: 3, depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 1,
  });
  caseGeo.translate(0, 0, -0.14);
  const caseBody = makeMesh(caseGeo, mats.whiteShell);
  caseBody.position.set(0, 0.135, 0);
  flightCase.add(caseBody);

  const caseSeam = makeMesh(new BoxGeometry(0.405, 0.014, 0.305), mats.darkAnodized);
  caseSeam.position.set(0, 0.195, 0);
  flightCase.add(caseSeam);

  for (const sx of [-0.11, 0.11]) {
    const strapTop = makeMesh(new BoxGeometry(0.026, 0.012, 0.33), mats.darkAnodized);
    strapTop.position.set(sx, 0.272, 0);
    flightCase.add(strapTop);
    for (const sz of [-0.158, 0.158]) {
      const strapSide = makeMesh(new BoxGeometry(0.026, 0.26, 0.012), mats.darkAnodized);
      strapSide.position.set(sx, 0.135, sz);
      flightCase.add(strapSide);
    }
    const camBuckle = makeMesh(new BoxGeometry(0.044, 0.028, 0.016), mats.titaniumFrame);
    camBuckle.position.set(sx, 0.155, 0.162);
    flightCase.add(camBuckle);
  }
  staticLocker.add(flightCase);

  const dock = new Group();
  dock.position.set(0.24, 0.88, 0.02);
  dock.rotation.y = -0.18;
  const dockBase = makeMesh(new BoxGeometry(0.30, 0.046, 0.22), mats.titaniumFrame);
  dockBase.position.set(0, 0.023, 0);
  dock.add(dockBase);

  for (const bx of [-0.115, 0.115]) {
    const bracket = makeMesh(new BoxGeometry(0.024, 0.11, 0.068), mats.darkAnodized);
    bracket.position.set(bx, 0.088, -0.006);
    dock.add(bracket);
  }

  const heraBody = makeMesh(new BoxGeometry(0.19, 0.13, 0.042), mats.goldAnodized);
  heraBody.position.set(0, 0.105, -0.01);
  heraBody.rotation.x = -0.34;
  dock.add(heraBody);
  const heraScreen = makeMesh(new BoxGeometry(0.15, 0.088, 0.012), mats.darkAnodized);
  heraScreen.position.set(0, 0.108, 0.012);
  heraScreen.rotation.x = -0.34;
  dock.add(heraScreen);
  const heraAntenna = makeMesh(new CylinderGeometry(0.005, 0.007, 0.07, 10), mats.darkAnodized);
  heraAntenna.position.set(0.068, 0.185, -0.032);
  dock.add(heraAntenna);

  const jumperCurve = new CatmullRomCurve3([
    new Vector3(-0.08, 0.04, -0.09),
    new Vector3(-0.10, 0.06, -0.18),
    new Vector3(-0.12, 0.01, -0.24),
  ]);
  dock.add(makeMesh(new TubeGeometry(jumperCurve, 6, 0.009, 7, false), mats.darkAnodized));
  staticLocker.add(dock);

  const stormBeaconMat = new MeshStandardMaterial({
    color: "#8ee8ff",
    emissive: new Color("#4ec8f5"),
    emissiveIntensity: 1.2,
    roughness: 0.22,
  });
  const stormBeacon = makeMesh(new BoxGeometry(0.16, 0.014, 0.014), stormBeaconMat, false, false);

  const setStormBeacon = (active: boolean) => {
    stormBeaconMat.color.set(active ? "#ffaa44" : "#8ee8ff");
    stormBeaconMat.emissive.set(active ? "#ff5228" : "#4ec8f5");
    stormBeaconMat.emissiveIntensity = active ? 2.4 : 1.2;
  };

  return { staticLocker, stormBeacon, setStormBeacon, disposeEva: () => stormBeaconMat.dispose() };
}


/**
 * Sculpted Pearl-White Framed PMAD Power Distribution Panel (strictly stepped Z — ZERO bezel Z-fighting!).
 * outerPod front = 0.070 | innerBezel front = 0.076 | faceplate = 0.081 | hardware = 0.084..0.098
 */
export function buildPmadBreakerPanel(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_pmad_breaker_panel";

  const w = 1.06;
  const h = 0.70;

  // Outer white pod front flat face sits at 0.056 + 0.014 = 0.070
  const outerPod = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w + 0.12, h + 0.12, 0.056), {
      curveSegments: 3, depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  g.add(outerPod);

  // Dark inner bezel starts at 0.064 (inside outerPod) and ends strictly proud at 0.076 (+6 mm clear!)
  const innerBezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w + 0.04, h + 0.04, 0.024), {
      curveSegments: 3, depth: 0.012,
      bevelEnabled: false,
    }),
    mats.darkAnodized,
    false,
    true,
  );
  innerBezel.position.set(0, 0, 0.064);
  g.add(innerBezel);

  // Faceplate sits at z = 0.081 (+5 mm clear of innerBezel!)
  const faceplate = makeMesh(new PlaneGeometry(w, h), mats.pmadBreakerFace, false, false);
  faceplate.position.set(0, 0, 0.081);
  g.add(faceplate);

  for (const fx of [-w / 2 + 0.025, w / 2 - 0.025]) {
    for (const fy of [-h / 2 + 0.025, h / 2 - 0.025]) {
      const dzus = makeMesh(new CylinderGeometry(0.009, 0.009, 0.010, 10).rotateX(Math.PI / 2), mats.titaniumFrame, false, true);
      dzus.position.set(fx, fy, 0.084);
      g.add(dzus);
    }
  }

  const breakerGeo = new CylinderGeometry(0.011, 0.012, 0.022, 10).rotateX(Math.PI / 2);
  for (const busOffsetX of [-0.252, 0.252]) {
    for (let r = 0; r < 3; r++) {
      const by = 0.165 - r * 0.094;
      for (let ci = 0; ci < 4; ci++) {
        const bx = busOffsetX - 0.180 + ci * 0.120;
        const cap = makeMesh(breakerGeo, mats.whiteShell, false, true);
        cap.position.set(bx, by, 0.092);
        g.add(cap);
      }
    }
  }

  for (let i = 0; i < 6; i++) {
    const sx = -0.415 + i * 0.166;
    const sy = -0.228;
    for (const gx of [-0.022, 0.022]) {
      const guard = makeMesh(new BoxGeometry(0.005, 0.056, 0.032), mats.titaniumFrame, false, true);
      guard.position.set(sx + gx, sy, 0.096);
      g.add(guard);
    }
    if (i >= 4) {
      const cover = makeMesh(new BoxGeometry(0.034, 0.052, 0.030), mats.crimsonSafety, false, true);
      cover.position.set(sx, sy + 0.004, 0.098);
      g.add(cover);
    } else {
      const toggle = makeMesh(new CylinderGeometry(0.005, 0.007, 0.032, 8).rotateX(Math.PI / 2 - 0.35), mats.titaniumFrame, false, true);
      toggle.position.set(sx, sy, 0.096);
      g.add(toggle);
    }
    const ledMat = i >= 4 ? mats.amberLedEmissive : mats.cyanAccentEmissive;
    const led = makeMesh(new BoxGeometry(0.024, 0.008, 0.008), ledMat, false, false);
    led.position.set(sx, sy + 0.044, 0.086);
    g.add(led);
  }
  return g;
}

