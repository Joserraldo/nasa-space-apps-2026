import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import type { CoreAerospaceMaterials } from "../bespoke/materials";
import {
  createChamferedHolePath,
  createChamferedRectShape,
  createRoundedRectShape,
  makeMesh,
  scaleGeometryUVs,
} from "./primitives";

export { createChamferedRectShape, createRoundedRectShape, scaleGeometryUVs };

export type AirlockMaterialSubset = Pick<
  CoreAerospaceMaterials,
  | "darkAnodized"
  | "titaniumFrame"
  | "hazardChevron"
  | "compositeWall"
  | "whiteShell"
  | "perforatedDeck"
  | "warmStripEmissive"
  | "coolStripEmissive"
  | "airlockDoorStencil"
  | "cupolaGlass"
  | "goldAnodized"
  | "crimsonSafety"
> & {
  airlockHeaderSign?: MeshStandardMaterial;
};

export interface AirlockAssemblyResult {
  staticGroup: Group;
  animatedGroup: Group;
  triggerTestCycle: () => void;
  update: (dt: number, onStateChange?: (testing: boolean, kpa: number) => void) => void;
  dispose: () => void;
}

/**
 * Flush Chamfered Spacecraft Bulkhead Airlock (shared by nw-15, nw-16, nw-17).
 * Strictly stepped Z clearances across hatch leaf, stiffeners, and rotary cam-lock cap (ZERO Z-fighting).
 */
export function buildAirlockAssembly(
  mats: AirlockMaterialSubset,
  options?: { stormAlert?: boolean },
): AirlockAssemblyResult {
  const staticGroup = new Group();
  staticGroup.name = "bridge_pressurized_airlock_static";

  const animatedGroup = new Group();
  animatedGroup.name = "bridge_pressurized_airlock_animated";

  const portalCenterY = 1.08;
  const stormAlert = options?.stormAlert ?? false;
  const dynamicBeaconMat = new MeshStandardMaterial({
    color: stormAlert ? "#ffd47a" : "#ccecf5",
    emissive: new Color(stormAlert ? "#e89834" : "#62c2e8"),
    emissiveIntensity: stormAlert ? 1.85 : 1.35,
    roughness: 0.24,
  });

  // 1. Flush composite backing surround (zero wall seam leaks across nw-15/16/17)
  const surroundShape = new Shape();
  surroundShape.moveTo(-1.18, 0.0);
  surroundShape.lineTo(1.18, 0.0);
  surroundShape.lineTo(1.18, 2.32);
  surroundShape.lineTo(-1.18, 2.32);
  surroundShape.closePath();
  surroundShape.holes.push(createChamferedHolePath(0, portalCenterY, 1.50, 1.94, 0.20));
  const surroundGeo = new ExtrudeGeometry(surroundShape, { curveSegments: 3, depth: 0.04, bevelEnabled: false });
  scaleGeometryUVs(surroundGeo, 0.72, 0.72);
  const surround = makeMesh(surroundGeo, mats.compositeWall, false, true);
  surround.position.set(0, 0, -0.055);
  staticGroup.add(surround);

  // 2. Heavy Flush Chamfered Aerospace Portal Frame
  const frameOuter = createChamferedRectShape(1.94, 2.06, 0.25);
  frameOuter.holes.push(createChamferedHolePath(0, 0.03, 1.50, 1.94, 0.20));
  const portalFrame = makeMesh(
    new ExtrudeGeometry(frameOuter, {
      curveSegments: 3, depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  portalFrame.position.set(0, 1.05, -0.008);
  staticGroup.add(portalFrame);

  const linerOuter = createChamferedRectShape(1.60, 2.02, 0.22);
  linerOuter.holes.push(createChamferedHolePath(0, 0, 1.48, 1.90, 0.19));
  const liner = makeMesh(
    new ExtrudeGeometry(linerOuter, {
      curveSegments: 3, depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
    mats.titaniumFrame,
  );
  liner.position.set(0, portalCenterY, 0.030);
  staticGroup.add(liner);

  // Low-profile machined steel floor boarding threshold plate
  const sillBase = makeMesh(new BoxGeometry(1.78, 0.024, 0.28), mats.darkAnodized, false, true);
  sillBase.position.set(0, 0.012, 0.14);
  staticGroup.add(sillBase);

  const sillPlate = makeMesh(new BoxGeometry(1.56, 0.010, 0.20), mats.titaniumFrame, false, true);
  sillPlate.position.set(0, 0.028, 0.14);
  staticGroup.add(sillPlate);

  for (let i = 0; i < 3; i++) {
    const groove = makeMesh(new BoxGeometry(1.44, 0.005, 0.022), mats.darkAnodized, false, true);
    groove.position.set(0, 0.035, 0.08 + i * 0.055);
    staticGroup.add(groove);
  }

  // 3. Recessed 0.56 m Deep Pressurized Transfer Vestibule Tunnel
  const vestOuter = createChamferedRectShape(1.62, 2.04, 0.22);
  vestOuter.holes.push(createChamferedHolePath(0, 0, 1.48, 1.90, 0.19));
  const vestibule = makeMesh(new ExtrudeGeometry(vestOuter, { curveSegments: 3, depth: 0.58, bevelEnabled: false }), mats.darkAnodized);
  vestibule.position.set(0, portalCenterY, -0.58);
  staticGroup.add(vestibule);

  const ribOuter = createChamferedRectShape(1.50, 1.92, 0.195);
  ribOuter.holes.push(createChamferedHolePath(0, 0, 1.44, 1.86, 0.18));
  const ribGeo = new ExtrudeGeometry(ribOuter, { curveSegments: 3, depth: 0.032, bevelEnabled: false });
  for (const rz of [-0.14, -0.34]) {
    const rib = makeMesh(ribGeo, mats.titaniumFrame, false, true);
    rib.position.set(0, portalCenterY, rz);
    staticGroup.add(rib);
  }

  const vestFloor = makeMesh(
    scaleGeometryUVs(new BoxGeometry(1.46, 0.09, 0.58), 1.4, 0.8),
    mats.perforatedDeck,
    false,
    true,
  );
  vestFloor.position.set(0, 0.065, -0.27);
  staticGroup.add(vestFloor);

  const vestLightHousing = makeMesh(new BoxGeometry(0.68, 0.032, 0.09), mats.titaniumFrame, false, true);
  vestLightHousing.position.set(0, 2.01, -0.24);
  staticGroup.add(vestLightHousing);

  const vestLight = makeMesh(new BoxGeometry(0.58, 0.014, 0.044), mats.coolStripEmissive, false, false);
  vestLight.position.set(0, 1.99, -0.24);
  staticGroup.add(vestLight);

  // 4. Subtle Illuminated Inner Corridor Chamber behind circular hatch porthole
  const corridorBack = makeMesh(new BoxGeometry(1.90, 2.20, 0.08), mats.compositeWall, false, true);
  corridorBack.position.set(0, 1.15, -1.08);
  staticGroup.add(corridorBack);
  const corridorSideL = makeMesh(new BoxGeometry(0.08, 2.00, 0.56), mats.darkAnodized, false, true);
  corridorSideL.position.set(-0.52, 1.15, -0.82);
  staticGroup.add(corridorSideL);
  const corridorSideR = makeMesh(new BoxGeometry(0.08, 2.00, 0.56), mats.darkAnodized, false, true);
  corridorSideR.position.set(0.52, 1.15, -0.82);
  staticGroup.add(corridorSideR);
  const corridorLight = makeMesh(new BoxGeometry(0.46, 0.022, 0.06), mats.warmStripEmissive, false, false);
  corridorLight.position.set(0, 1.82, -0.86);
  staticGroup.add(corridorLight);

  // 5. Monolithic Sculpted Aerospace Hatch Leaf (front flat face sits at -0.54 + 0.075 + 0.014 = -0.451)
  const hatchShape = createChamferedRectShape(1.44, 1.86, 0.18);
  const portholeY = 0.42;
  const portCutout = new Path();
  portCutout.absarc(0, portholeY, 0.155, 0, Math.PI * 2, true);
  hatchShape.holes.push(portCutout);

  const hatchLeaf = makeMesh(
    new ExtrudeGeometry(hatchShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 18,
    }),
    mats.whiteShell,
  );
  hatchLeaf.position.set(0, portalCenterY, -0.54);
  staticGroup.add(hatchLeaf);

  // Stamped architectural relief bands strictly proud of hatchLeaf (-0.451 -> -0.443)
  const upperBand = makeMesh(new BoxGeometry(1.12, 0.024, 0.014), mats.titaniumFrame, false, true);
  upperBand.position.set(0, 1.24, -0.445);
  staticGroup.add(upperBand);

  const lowerBand = makeMesh(new BoxGeometry(1.12, 0.024, 0.014), mats.titaniumFrame, false, true);
  lowerBand.position.set(0, 0.68, -0.445);
  staticGroup.add(lowerBand);

  for (const sx of [-0.46, 0.46]) {
    const sideTrim = makeMesh(new BoxGeometry(0.20, 0.46, 0.008), mats.titaniumFrame, false, true);
    sideTrim.position.set(sx, 0.40, -0.447);
    staticGroup.add(sideTrim);
    const sideStiff = makeMesh(new BoxGeometry(0.18, 0.44, 0.012), mats.whiteShell, false, true);
    sideStiff.position.set(sx, 0.40, -0.439);
    staticGroup.add(sideStiff);
  }

  // Clean recessed circular pressure porthole bezel
  const portRingOuter = new Shape();
  portRingOuter.absarc(0, 0, 0.21, 0, Math.PI * 2, false);
  const portRingHole = new Path();
  portRingHole.absarc(0, 0, 0.152, 0, Math.PI * 2, true);
  portRingOuter.holes.push(portRingHole);
  const portRing = makeMesh(
    new ExtrudeGeometry(portRingOuter, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 20,
    }),
    mats.darkAnodized,
  );
  portRing.position.set(0, portalCenterY + portholeY, -0.468);
  staticGroup.add(portRing);

  const portInnerRim = makeMesh(new TorusGeometry(0.158, 0.010, 10, 32), mats.titaniumFrame, false, true);
  portInnerRim.position.set(0, portalCenterY + portholeY, -0.418);
  staticGroup.add(portInnerRim);

  const portGlass = makeMesh(new PlaneGeometry(0.30, 0.30), mats.cupolaGlass, false, false);
  portGlass.position.set(0, portalCenterY + portholeY, -0.435);
  staticGroup.add(portGlass);

  for (const hy of [0.58, 1.56]) {
    const hinge = makeMesh(new BoxGeometry(0.068, 0.14, 0.048), mats.darkAnodized);
    hinge.position.set(-0.69, hy, -0.448);
    staticGroup.add(hinge);
  }

  // 6. Heavy Recessed Rotary Cam-Lock Mechanism (strictly stepped Z -> ZERO hub/lever Z-fighting!)
  const lockY = 0.96;
  const lockZ = -0.432;

  const lockDishOuter = makeMesh(
    new CylinderGeometry(0.185, 0.195, 0.032, 28).rotateX(Math.PI / 2),
    mats.titaniumFrame,
  );
  lockDishOuter.position.set(0, lockY, -0.448);
  staticGroup.add(lockDishOuter);

  const lockDishWell = makeMesh(
    new CylinderGeometry(0.152, 0.152, 0.018, 28).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  lockDishWell.position.set(0, lockY, -0.432);
  staticGroup.add(lockDishWell);

  for (const sx of [-1, 1]) {
    const channel = makeMesh(new BoxGeometry(0.32, 0.072, 0.022), mats.darkAnodized, false, true);
    channel.position.set(sx * 0.36, lockY, -0.444);
    staticGroup.add(channel);

    const receiver = makeMesh(new BoxGeometry(0.088, 0.11, 0.056), mats.darkAnodized);
    receiver.position.set(sx * 0.67, lockY, -0.440);
    staticGroup.add(receiver);
  }

  const leftBolt = makeMesh(new BoxGeometry(0.28, 0.042, 0.028), mats.titaniumFrame);
  leftBolt.position.set(-0.52, lockY, -0.432);
  animatedGroup.add(leftBolt);

  const rightBolt = makeMesh(new BoxGeometry(0.28, 0.042, 0.028), mats.titaniumFrame);
  rightBolt.position.set(0.52, lockY, -0.432);
  animatedGroup.add(rightBolt);

  // Animated rotary cam-lock lever:
  // camHub front = 0.038 | leverArm front = 0.047 | camCenterCap front = 0.057 (+10 mm clear!)
  const camLeverPivot = new Group();
  camLeverPivot.position.set(0, lockY, lockZ);

  const camHub = makeMesh(
    new CylinderGeometry(0.058, 0.066, 0.048, 24).rotateX(Math.PI / 2),
    mats.titaniumFrame,
  );
  camHub.position.set(0, 0, 0.014);
  camLeverPivot.add(camHub);

  const leverArm = makeMesh(new BoxGeometry(0.30, 0.044, 0.022), mats.titaniumFrame);
  leverArm.position.set(0.05, 0, 0.036);
  camLeverPivot.add(leverArm);

  const camCenterCap = makeMesh(
    new CylinderGeometry(0.028, 0.030, 0.014, 20).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  camCenterCap.position.set(0, 0, 0.050);
  camLeverPivot.add(camCenterCap);

  const gripPad = makeMesh(new BoxGeometry(0.11, 0.052, 0.028), mats.darkAnodized);
  gripPad.position.set(0.145, 0, 0.046);
  camLeverPivot.add(gripPad);

  const lockIndicator = makeMesh(new BoxGeometry(0.048, 0.012, 0.008), dynamicBeaconMat, false, false);
  lockIndicator.position.set(-0.065, 0, 0.053);
  camLeverPivot.add(lockIndicator);

  animatedGroup.add(camLeverPivot);

  // 7. Illuminated Bulkhead Header Sign (100% clear of portal frame & ceiling coving)
  const signHousing = makeMesh(new BoxGeometry(1.18, 0.175, 0.056), mats.darkAnodized);
  signHousing.position.set(0, 2.205, 0.044);
  staticGroup.add(signHousing);

  if (mats.airlockHeaderSign) {
    const signFace = makeMesh(new PlaneGeometry(1.12, 0.145), mats.airlockHeaderSign, false, false);
    signFace.position.set(0, 2.205, 0.076);
    staticGroup.add(signFace);
  }

  const headerLed = makeMesh(new BoxGeometry(0.96, 0.012, 0.012), dynamicBeaconMat, false, false);
  headerLed.position.set(0, 2.112, 0.078);
  animatedGroup.add(headerLed);

  // 8. Compact Flush Airlock Interlock Keypad on Portal Jamb
  const keypad = new Group();
  keypad.position.set(-1.12, 1.24, 0.015);
  keypad.add(makeMesh(new BoxGeometry(0.15, 0.24, 0.032), mats.darkAnodized));
  const kpScreen = makeMesh(new BoxGeometry(0.105, 0.055, 0.008), mats.coolStripEmissive, false, false);
  kpScreen.position.set(0, 0.062, 0.021);
  keypad.add(kpScreen);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const btn = makeMesh(new BoxGeometry(0.022, 0.020, 0.008), mats.titaniumFrame, false, true);
      btn.position.set(-0.032 + c * 0.032, -0.005 - r * 0.032, 0.021);
      keypad.add(btn);
    }
  }
  const kpLed = makeMesh(new BoxGeometry(0.085, 0.010, 0.008), dynamicBeaconMat, false, false);
  kpLed.position.set(-1.12, 1.142, 0.037);
  animatedGroup.add(kpLed);
  staticGroup.add(keypad);

  // 9. Brushed-Steel Vertical Bulkhead Grab Rails
  for (const sx of [1.14, -1.26]) {
    const railCurve = new CatmullRomCurve3([
      new Vector3(sx, 0.72, 0.0),
      new Vector3(sx, 0.74, 0.072),
      new Vector3(sx, 1.18, 0.080),
      new Vector3(sx, 1.62, 0.072),
      new Vector3(sx, 1.64, 0.0),
    ]);
    staticGroup.add(makeMesh(new TubeGeometry(railCurve, 12, 0.015, 7, false), mats.titaniumFrame));
    for (const fy of [0.72, 1.64]) {
      const flange = makeMesh(
        new CylinderGeometry(0.032, 0.036, 0.020, 14).rotateX(Math.PI / 2),
        mats.darkAnodized,
      );
      flange.position.set(sx, fy, 0.010);
      staticGroup.add(flange);
    }
  }

  let cycleTime = -1;
  let lastNotifiedTesting = false;
  let lastNotifiedKpa = 101.3;
  const nominalCol = new Color("#62c2e8");
  const amberCol = new Color("#e89834");
  const tmpCol = new Color();

  const triggerTestCycle = () => {
    cycleTime = 0;
  };

  const update = (dt: number, onStateChange?: (testing: boolean, kpa: number) => void) => {
    if (cycleTime < 0) return;
    cycleTime += Math.min(dt, 0.1);
    const duration = 4.2;

    if (cycleTime >= duration) {
      cycleTime = -1;
      camLeverPivot.rotation.z = 0;
      leftBolt.position.x = -0.52;
      rightBolt.position.x = 0.52;
      dynamicBeaconMat.emissive.copy(nominalCol);
      dynamicBeaconMat.color.set("#ccecf5");
      if (lastNotifiedTesting || Math.abs(lastNotifiedKpa - 101.3) > 0.05) {
        lastNotifiedTesting = false;
        lastNotifiedKpa = 101.3;
        onStateChange?.(false, 101.3);
      }
      return;
    }

    const p = cycleTime / duration;
    let phase = 0;
    if (p < 0.35) phase = Math.sin((p / 0.35) * (Math.PI / 2));
    else if (p < 0.65) phase = 1.0;
    else phase = Math.cos(((p - 0.65) / 0.35) * (Math.PI / 2));

    camLeverPivot.rotation.z = phase * (Math.PI / 2);
    const retract = phase * 0.09;
    leftBolt.position.x = -0.52 + retract;
    rightBolt.position.x = 0.52 - retract;

    const kpa = 101.3 - phase * 4.9;
    const blink = 0.5 + 0.5 * Math.sin(cycleTime * 9.0);
    tmpCol.copy(nominalCol).lerp(amberCol, 0.35 + blink * 0.65);
    dynamicBeaconMat.emissive.copy(tmpCol);
    dynamicBeaconMat.color.copy(tmpCol);

    if (!lastNotifiedTesting) {
      lastNotifiedTesting = true;
      lastNotifiedKpa = 96.4;
      onStateChange?.(true, 96.4);
    }
  };

  return {
    staticGroup,
    animatedGroup,
    triggerTestCycle,
    update,
    dispose: () => dynamicBeaconMat.dispose(),
  };
}
