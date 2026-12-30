import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildHabitationChair } from "../props-kit";

export { buildStowedMarsOrbiter } from "./orbiter";

/**
 * HERO 2 — ISS Canadarm2 / Dextre-Inspired Multi-Axis Aerospace Robotic Manipulator Arm.
 * Cylindrical rotary pitch/yaw/roll actuators, twin tubular truss booms, flexible umbilical harness
 * cables, wrist alignment camera & 3-prong mechanical end-effector snare.
 */
export function buildRoboticGrappleArm(mats: CoreAerospaceMaterials, side: -1 | 1): Group {
  const g = new Group();
  g.name = "nw18_robotic_grapple_arm";

  const plinth = makeMesh(new CylinderGeometry(0.42, 0.48, 0.14, 24), mats.darkAnodized);
  plinth.position.set(0, 0.07, 0);
  g.add(plinth);

  const azimuthRing = makeMesh(new CylinderGeometry(0.32, 0.35, 0.22, 20), mats.titaniumFrame);
  azimuthRing.position.set(0, 0.25, 0);
  g.add(azimuthRing);

  const turretHousing = makeMesh(new BoxGeometry(0.34, 0.26, 0.34), mats.whiteShell);
  turretHousing.position.set(0, 0.44, 0);
  g.add(turretHousing);

  const shoulder = makeMesh(new CylinderGeometry(0.125, 0.125, 0.38, 20).rotateX(Math.PI / 2), mats.darkAnodized);
  shoulder.position.set(0, 0.62, 0);
  g.add(shoulder);
  for (const sz of [-0.195, 0.195]) {
    const cap = makeMesh(new CylinderGeometry(0.11, 0.11, 0.022, 18).rotateX(Math.PI / 2), mats.titaniumFrame);
    cap.position.set(0, 0.62, sz);
    g.add(cap);
  }

  const boom1Pivot = new Group();
  boom1Pivot.position.set(0, 0.62, 0);
  boom1Pivot.rotation.z = side * 0.34;
  for (const oz of [-0.075, 0.075]) {
    const spar = makeMesh(new CylinderGeometry(0.044, 0.052, 0.98, 14), mats.whiteShell);
    spar.position.set(0, 0.50, oz);
    boom1Pivot.add(spar);
  }
  for (const by of [0.28, 0.56, 0.82]) {
    const clamp = makeMesh(new BoxGeometry(0.12, 0.045, 0.22), mats.darkAnodized);
    clamp.position.set(0, by, 0);
    boom1Pivot.add(clamp);
  }
  g.add(boom1Pivot);

  const elbowX = -side * 0.34;
  const elbowY = 1.54;
  const elbow = makeMesh(new CylinderGeometry(0.105, 0.105, 0.30, 18).rotateX(Math.PI / 2), mats.darkAnodized);
  elbow.position.set(elbowX, elbowY, 0);
  g.add(elbow);

  const elbowCollar = makeMesh(new TorusGeometry(0.108, 0.014, 8, 20), mats.goldAnodized);
  elbowCollar.position.set(elbowX, elbowY, 0.11);
  g.add(elbowCollar);

  const boom2 = makeMesh(new CylinderGeometry(0.056, 0.068, 0.86, 16).rotateZ(Math.PI / 2), mats.whiteShell);
  boom2.position.set(elbowX - side * 0.44, elbowY, 0);
  g.add(boom2);

  const harness = new CatmullRomCurve3([
    new Vector3(elbowX, elbowY - 0.12, 0.08),
    new Vector3(elbowX - side * 0.28, elbowY - 0.16, 0.10),
    new Vector3(elbowX - side * 0.64, elbowY - 0.10, 0.07),
    new Vector3(elbowX - side * 0.84, elbowY - 0.04, 0.04),
  ]);
  g.add(makeMesh(new TubeGeometry(harness, 14, 0.015, 8, false), mats.darkAnodized));

  const wristX = elbowX - side * 0.90;
  const wrist = makeMesh(new CylinderGeometry(0.082, 0.088, 0.16, 18).rotateZ(Math.PI / 2), mats.titaniumFrame);
  wrist.position.set(wristX, elbowY, 0);
  g.add(wrist);

  const wristCam = makeMesh(new BoxGeometry(0.11, 0.064, 0.072), mats.darkAnodized);
  wristCam.position.set(wristX + side * 0.04, elbowY + 0.105, 0);
  g.add(wristCam);

  for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const finger = makeMesh(new BoxGeometry(0.22, 0.026, 0.036), mats.darkAnodized);
    finger.position.set(wristX - side * 0.16, elbowY + Math.cos(ang) * 0.068, Math.sin(ang) * 0.068);
    g.add(finger);
  }
  const sensorLed = makeMesh(new CylinderGeometry(0.016, 0.016, 0.014, 10).rotateZ(Math.PI / 2), mats.cyanAccentEmissive, false, false);
  sensorLed.position.set(wristX - side * 0.09, elbowY, 0);
  g.add(sensorLed);

  return g;
}

/**
 * HERO 3 — Sweeping Pressurized Observation Bulkhead + Authentic Aerospace Flight-Control Console.
 */
export function buildObservationBulkheadAndConsole(
  mats: CoreAerospaceMaterials,
  orbitScreen: MeshStandardMaterial,
  deployScreen: MeshStandardMaterial,
  roomW: number,
): { bulkhead: Group; console: Group } {
  const bulkhead = new Group();
  bulkhead.name = "nw18_vacuum_observation_bulkhead";
  bulkhead.position.set(roomW / 2, 0, 6.20);

  const outer = new Shape();
  outer.moveTo(-roomW / 2, 0);
  outer.lineTo(roomW / 2, 0);
  outer.lineTo(roomW / 2, 3.04);
  outer.lineTo(-roomW / 2, 3.04);
  outer.closePath();

  const winShape = createRoundedRectShape(9.40, 1.46, 0.24);
  const winPts = winShape.getPoints(20).map((p) => p.clone().add({ x: 0, y: 1.62 } as never));
  outer.holes.push(new Shape(winPts));

  const wallGeo = new ExtrudeGeometry(outer, { depth: 0.24, bevelEnabled: false, curveSegments: 20 });
  wallGeo.translate(0, 0, -0.12);
  bulkhead.add(makeMesh(wallGeo, mats.whiteShell, true, true));

  const frameOuter = createRoundedRectShape(9.64, 1.68, 0.28);
  frameOuter.holes.push(createRoundedRectShape(9.36, 1.42, 0.22));
  const frameGeo = new ExtrudeGeometry(frameOuter, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 20,
  });
  frameGeo.translate(0, 0, -0.14);
  const frame = makeMesh(frameGeo, mats.alcantaraSeat, true, true);
  frame.position.set(0, 1.62, 0);
  bulkhead.add(frame);

  const warnBar = makeMesh(new BoxGeometry(8.80, 0.022, 0.016), mats.amberLedEmissive, false, false);
  warnBar.position.set(0, 2.48, 0.142);
  bulkhead.add(warnBar);

  const glass = makeMesh(new PlaneGeometry(9.32, 1.38), mats.cupolaGlass, false, false);
  glass.position.set(0, 1.62, 0);
  bulkhead.add(glass);

  const console = new Group();
  console.name = "nw18_deployment_console";
  console.position.set(roomW / 2, 0, 7.32);

  for (const px of [-2.40, 0.0, 2.40]) {
    const leg = makeMesh(new BoxGeometry(0.24, 0.74, 0.44), mats.darkAnodized);
    leg.position.set(px, 0.37, 0);
    console.add(leg);
  }

  const deck = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(6.40, 0.84, 0.18), {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
      curveSegments: 18,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  deck.position.set(0, 0.78, 0);
  console.add(deck);

  for (const [sx, screenMat] of [
    [-1.65, orbitScreen],
    [1.65, deployScreen],
  ] as const) {
    const pod = new Group();
    // Steeper ergonomic Crew Dragon display tilt (-0.48 rad) so screens face camera cleanly without grazing blur
    pod.position.set(sx, 1.02, -0.10);
    pod.rotation.x = -0.48;

    const arm = makeMesh(new CylinderGeometry(0.040, 0.048, 0.26, 12), mats.titaniumFrame);
    arm.position.set(0, -0.18, -0.06);
    arm.rotation.x = 0.48;
    pod.add(arm);

    const chassis = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.42, 0.72, 0.030), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).translate(0, 0, -0.040),
      mats.titaniumFrame,
    );
    pod.add(chassis);

    const bezel = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.36, 0.66, 0.018), {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      }).translate(0, 0, -0.002),
      mats.darkAnodized,
    );
    pod.add(bezel);

    // Physical Crew Dragon tactile control bar directly below touchscreen glass
    const chinBar = makeMesh(new BoxGeometry(1.32, 0.072, 0.030), mats.darkAnodized);
    chinBar.position.set(0, -0.37, 0.006);
    pod.add(chinBar);
    const rotary = makeMesh(
      new CylinderGeometry(0.022, 0.024, 0.022, 16).rotateX(Math.PI / 2),
      mats.titaniumFrame,
    );
    rotary.position.set(-0.48, -0.37, 0.026);
    pod.add(rotary);
    for (let k = 0; k < 5; k++) {
      const btn = makeMesh(new BoxGeometry(0.085, 0.026, 0.012), mats.alcantaraAccent);
      btn.position.set(-0.18 + k * 0.14, -0.37, 0.024);
      pod.add(btn);
    }

    const face = makeMesh(new PlaneGeometry(1.28, 0.58), screenMat, false, false);
    face.position.set(0, 0, 0.022);
    pod.add(face);
    console.add(pod);
  }

  const switchPanel = new Group();
  switchPanel.position.set(0, 0.822, 0.0);
  switchPanel.rotation.x = -0.22;

  switchPanel.add(makeMesh(new BoxGeometry(1.12, 0.036, 0.44), mats.darkAnodized));

  for (let i = 0; i < 4; i++) {
    const tx = -0.40 + i * 0.11;
    const guard = makeMesh(new BoxGeometry(0.046, 0.036, 0.072), mats.titaniumFrame);
    guard.position.set(tx, 0.028, -0.06);
    switchPanel.add(guard);
    const toggle = makeMesh(new CylinderGeometry(0.008, 0.010, 0.056, 8), mats.whiteShell);
    toggle.position.set(tx, 0.042, -0.06);
    toggle.rotation.x = i < 2 ? -0.35 : 0.35;
    switchPanel.add(toggle);
    const led = makeMesh(
      new CylinderGeometry(0.010, 0.010, 0.008, 10),
      i < 2 ? mats.greenBeaconEmissive : mats.cyanAccentEmissive,
      false,
      false,
    );
    led.position.set(tx, 0.022, -0.14);
    switchPanel.add(led);
  }

  for (const rx of [0.12, 0.26]) {
    const knob = makeMesh(new CylinderGeometry(0.034, 0.038, 0.032, 16), mats.titaniumFrame);
    knob.position.set(rx, 0.032, -0.04);
    switchPanel.add(knob);
    const cap = makeMesh(new CylinderGeometry(0.022, 0.022, 0.010, 14), mats.darkAnodized);
    cap.position.set(rx, 0.052, -0.04);
    switchPanel.add(cap);
  }

  const deployGuard = makeMesh(new BoxGeometry(0.11, 0.044, 0.11), mats.crimsonSafety);
  deployGuard.position.set(0.42, 0.036, -0.04);
  switchPanel.add(deployGuard);

  const wristBolster = makeMesh(new BoxGeometry(1.06, 0.028, 0.085), mats.alcantaraSeat);
  wristBolster.position.set(0, 0.024, 0.16);
  switchPanel.add(wristBolster);

  console.add(switchPanel);

  for (const cx of [-1.65, 1.65]) {
    const chair = buildHabitationChair(mats);
    chair.position.set(cx, 0, 0.78);
    console.add(chair);
  }

  return { bulkhead, console };
}
