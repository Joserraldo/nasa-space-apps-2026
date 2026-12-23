import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh, scaleGeometryUVs } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

function buildAxialFanRotor(mats: BridgeMaterialSet, radius = 0.11): Group {
  const rotor = new Group();
  rotor.add(makeMesh(new CylinderGeometry(0.030, 0.030, 0.028, 14).rotateZ(Math.PI / 2), mats.titaniumFrame, false, true));
  const bladeGeo = new BoxGeometry(0.012, radius - 0.018, 0.032);
  for (let i = 0; i < 6; i++) {
    const bWrap = new Group();
    bWrap.rotation.x = (i / 6) * Math.PI * 2;
    const blade = makeMesh(bladeGeo, mats.titaniumFrame, false, true);
    blade.position.set(0, radius * 0.52, 0);
    blade.rotation.y = 0.42;
    bWrap.add(blade);
    rotor.add(bWrap);
  }
  return rotor;
}

/** Sculpted Curved Pearl-White West ECLSS Engineering Pod with Spinning Turbines & Checklist Dock. */
export function buildWestEclssBay(
  mats: BridgeMaterialSet,
  fanRotorsOut: Group[],
  worldOffsetZ: number,
): Group {
  const root = new Group();
  root.name = "bridge_west_eclss_bay";

  const bayW = 2.22;
  const cheekShape = new Shape();
  cheekShape.moveTo(0.0, 0.0);
  cheekShape.lineTo(0.88, 0.0);
  cheekShape.quadraticCurveTo(0.88, 0.72, 0.80, 0.78);
  cheekShape.quadraticCurveTo(0.50, 0.78, 0.44, 0.96);
  cheekShape.lineTo(0.44, 2.08);
  cheekShape.quadraticCurveTo(0.48, 2.30, 0.92, 2.36);
  cheekShape.quadraticCurveTo(0.96, 2.66, 0.56, 3.02);
  cheekShape.lineTo(0.0, 3.02);
  cheekShape.closePath();

  const cheekGeo = new ExtrudeGeometry(cheekShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 3,
  });
  cheekGeo.translate(0, 0, -0.07);

  for (const sz of [-bayW / 2, bayW / 2]) {
    const cheek = makeMesh(cheekGeo, mats.whiteShell);
    cheek.position.set(0.02, 0, sz);
    root.add(cheek);
    const accent = makeMesh(new BoxGeometry(0.044, 1.96, 0.056), mats.darkAnodized);
    accent.position.set(0.465, 1.48, sz);
    root.add(accent);
  }

  const canopyGeo = new ExtrudeGeometry(createRoundedRectShape(0.88, 0.40, 0.12), {
    depth: bayW + 0.14,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 4,
  });
  canopyGeo.translate(0, 0, -(bayW + 0.14) / 2);
  const canopyMain = makeMesh(canopyGeo, mats.whiteShell);
  canopyMain.position.set(0.48, 2.54, 0);
  root.add(canopyMain);

  const canopyTop = makeMesh(new BoxGeometry(0.68, 0.34, bayW + 0.06), mats.whiteShell);
  canopyTop.position.set(0.36, 2.86, 0);
  root.add(canopyTop);

  // Recessed brushed-titanium & dark louver fascia cleanly proud of canopyMain front (0.938 -> 0.960)
  const louverFrame = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(bayW - 0.24, 0.24, 0.085), {
      curveSegments: 4, depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
    }).rotateY(Math.PI / 2),
    mats.darkAnodized,
  );
  louverFrame.position.set(0.922, 2.54, 0);
  root.add(louverFrame);

  for (const fz of [-0.56, 0.56]) {
    const shroud = makeMesh(new TorusGeometry(0.102, 0.013, 12, 32).rotateY(Math.PI / 2), mats.whiteShell);
    shroud.position.set(0.964, 2.54, fz);
    root.add(shroud);
    const innerRim = makeMesh(new TorusGeometry(0.091, 0.006, 8, 28).rotateY(Math.PI / 2), mats.titaniumFrame);
    innerRim.position.set(0.970, 2.54, fz);
    root.add(innerRim);
    const fan = buildAxialFanRotor(mats, 0.088);
    fan.position.set(0.960, 2.54, worldOffsetZ + fz);
    fanRotorsOut.push(fan);
  }

  for (let i = 0; i < 4; i++) {
    const slat = makeMesh(new BoxGeometry(0.014, 0.012, 0.64), mats.whiteShell, false, true);
    slat.position.set(0.964, 2.478 + i * 0.042, 0);
    root.add(slat);
  }

  // Sculpted recessed under-canopy task luminaire strictly below canopyMain bottom (2.322 -> housing 2.304 -> lens 2.292)
  const lumLen = bayW - 0.28;
  const lumHousing = makeMesh(new BoxGeometry(0.145, 0.022, lumLen + 0.04), mats.darkAnodized, false, true);
  lumHousing.position.set(0.72, 2.310, 0);
  root.add(lumHousing);

  const lumBezel = makeMesh(new BoxGeometry(0.120, 0.012, lumLen + 0.01), mats.titaniumFrame, false, true);
  lumBezel.position.set(0.72, 2.299, 0);
  root.add(lumBezel);

  const taskDiffuser = makeMesh(new BoxGeometry(0.082, 0.010, lumLen - 0.04), mats.coolStripEmissive, false, false);
  taskDiffuser.position.set(0.72, 2.292, 0);
  root.add(taskDiffuser);

  // Five brushed-titanium architectural diffuser louver ribs dividing the task light cleanly
  for (let i = -2; i <= 2; i++) {
    const rib = makeMesh(new BoxGeometry(0.092, 0.012, 0.018), mats.darkAnodized, false, true);
    rib.position.set(0.72, 2.291, i * (lumLen * 0.19));
    root.add(rib);
  }

  const rackWallGeo = scaleGeometryUVs(new PlaneGeometry(bayW - 0.16, 2.24), 1.8, 1.4);
  const rackWall = makeMesh(rackWallGeo, mats.serverRack, false, true);
  rackWall.position.set(0.14, 1.20, 0);
  rackWall.rotation.y = Math.PI / 2;
  root.add(rackWall);

  for (const rz of [-0.74, 0.0, 0.74]) {
    const rail = makeMesh(new BoxGeometry(0.036, 2.22, 0.042), mats.titaniumFrame);
    rail.position.set(0.172, 1.20, rz);
    root.add(rail);
  }

  for (const [cz, rad, mat] of [
    [-0.92, 0.020, mats.darkAnodized],
    [-0.86, 0.014, mats.titaniumFrame],
    [0.86, 0.020, mats.darkAnodized],
    [0.92, 0.014, mats.titaniumFrame],
  ] as const) {
    const cableCurve = new CatmullRomCurve3([
      new Vector3(0.15, 0.80, cz),
      new Vector3(0.24, 1.48, cz),
      new Vector3(0.32, 2.05, cz * 0.96),
      new Vector3(0.44, 2.34, cz * 0.92),
    ]);
    root.add(makeMesh(new TubeGeometry(cableCurve, 18, rad, 8, false), mat));
  }

  const desk = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.86, bayW - 0.14, 0.14), {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 1,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  desk.position.set(0.47, 0.775, 0);
  root.add(desk);

  const deskBelly = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.74, bayW - 0.28, 0.10), {
      curveSegments: 4, depth: 0.036,
      bevelEnabled: false,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  deskBelly.position.set(0.43, 0.705, 0);
  root.add(deskBelly);

  const matSurface = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.54, 1.62, 0.06), { curveSegments: 3, depth: 0.008, bevelEnabled: false }).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  matSurface.position.set(0.52, 0.800, -0.06);
  root.add(matSurface);

  const lruBay = makeMesh(new BoxGeometry(0.64, 0.68, 0.56), mats.darkAnodized);
  lruBay.position.set(0.41, 0.36, 0.74);
  root.add(lruBay);

  for (const [my, ledMat] of [
    [0.20, mats.cyanAccentEmissive],
    [0.41, mats.cyanAccentEmissive],
    [0.60, mats.greenBeaconEmissive],
  ] as const) {
    // Drawer face front sits at 0.736 + 0.022 + 0.006 = 0.764; pull/led sit strictly proud at 0.768!
    const face = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.48, 0.15, 0.032), {
        curveSegments: 3, depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 1,
      }).rotateY(Math.PI / 2),
      mats.whiteShell,
    );
    face.position.set(0.736, my, 0.74);
    root.add(face);

    const pullSlot = makeMesh(new BoxGeometry(0.012, 0.032, 0.16), mats.darkAnodized, false, true);
    pullSlot.position.set(0.766, my, 0.74);
    root.add(pullSlot);

    const statusLed = makeMesh(new BoxGeometry(0.010, 0.012, 0.034), ledMat, false, false);
    statusLed.position.set(0.767, my + 0.038, 0.74 - 0.16);
    root.add(statusLed);
  }

  const addMonitor = (z: number, y: number, w: number, h: number, mat: Material, yaw = 0) => {
    const mg = new Group();
    mg.position.set(0.36, y, z);
    mg.rotation.y = Math.PI / 2 + yaw;

    const arm = makeMesh(new BoxGeometry(0.044, 0.044, 0.165), mats.titaniumFrame);
    arm.position.set(0, 0, -0.095);
    mg.add(arm);

    const shell = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(w + 0.095, h + 0.090, 0.052), {
        curveSegments: 3, depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 1,
      }).translate(0, 0, -0.046),
      mats.whiteShell,
    );
    mg.add(shell);

    // Bezel front sits at -0.006 + 0.018 + 0.004 = 0.016; LCD sits at 0.022 (+6 mm clear)
    const chassis = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(w + 0.042, h + 0.042, 0.024), {
        curveSegments: 3, depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 1,
      }).translate(0, 0, -0.006),
      mats.darkAnodized,
    );
    mg.add(chassis);

    const lcd = makeMesh(new PlaneGeometry(w, h), mat, false, false);
    lcd.position.set(0, 0, 0.022);
    mg.add(lcd);
    root.add(mg);
  };

  addMonitor(-0.34, 1.38, 1.04, 0.54, mats.screenPower, 0.05);
  addMonitor(0.55, 1.56, 0.58, 0.30, mats.screenThermal, -0.14);
  addMonitor(0.55, 1.18, 0.58, 0.30, mats.screenEclss, -0.14);

  const laptop = new Group();
  laptop.position.set(0.58, 0.808, -0.32);
  laptop.rotation.y = Math.PI / 2;
  const dockMount = makeMesh(new BoxGeometry(0.38, 0.022, 0.28), mats.whiteShell);
  dockMount.position.set(0, -0.01, 0);
  laptop.add(dockMount);
  for (const cx of [-0.18, 0.18]) {
    const clamp = makeMesh(new BoxGeometry(0.024, 0.038, 0.06), mats.darkAnodized);
    clamp.position.set(cx, 0.008, 0.02);
    laptop.add(clamp);
  }
  laptop.add(makeMesh(new BoxGeometry(0.34, 0.018, 0.24), mats.darkAnodized));
  const kb = makeMesh(new BoxGeometry(0.28, 0.005, 0.13), mats.titaniumFrame, false, true);
  kb.position.set(0, 0.012, 0.02);
  laptop.add(kb);
  const lid = new Group();
  lid.position.set(0, 0.01, -0.115);
  lid.rotation.x = -0.42;
  const lidBack = makeMesh(new BoxGeometry(0.34, 0.20, 0.014), mats.whiteShell);
  lidBack.position.set(0, 0.10, 0);
  lid.add(lidBack);
  const lidScreen = makeMesh(new PlaneGeometry(0.30, 0.16), mats.screenPower, false, false);
  lidScreen.position.set(0, 0.10, 0.010);
  lid.add(lidScreen);
  laptop.add(lid);
  root.add(laptop);

  // Bolted flight checklist dock plate (aligned strictly to STATIONS.clipboard at z = 5.28)
  const checkDock = new Group();
  checkDock.position.set(0.60, 0.802, 0.32);
  checkDock.add(makeMesh(new BoxGeometry(0.26, 0.012, 0.33), mats.titaniumFrame));
  const checkBoard = makeMesh(new BoxGeometry(0.21, 0.010, 0.27), mats.whiteShell);
  checkBoard.position.set(0, 0.012, 0);
  checkDock.add(checkBoard);
  const holdStrap = makeMesh(new BoxGeometry(0.27, 0.008, 0.024), mats.darkAnodized);
  holdStrap.position.set(0, 0.020, 0.04);
  checkDock.add(holdStrap);
  const clipTop = makeMesh(new BoxGeometry(0.08, 0.016, 0.024), mats.darkAnodized);
  clipTop.position.set(0, 0.020, -0.125);
  checkDock.add(clipTop);
  root.add(checkDock);

  const consoleRail = new CatmullRomCurve3([
    new Vector3(0.89, 0.77, -0.82),
    new Vector3(0.94, 0.77, -0.78),
    new Vector3(0.94, 0.77, 0.78),
    new Vector3(0.89, 0.77, 0.82),
  ]);
  root.add(makeMesh(new TubeGeometry(consoleRail, 15, 0.012, 7, false), mats.titaniumFrame));

  return root;
}

