import {
  BoxGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildHabitationChair } from "../props-kit";

export interface LabSpecimenMats {
  martianRock: MeshStandardMaterial;
  polarIce: MeshStandardMaterial;
  dispose: () => void;
}

export function createLabSpecimenMats(): LabSpecimenMats {
  const martianRock = new MeshStandardMaterial({
    color: "#9a4c32",
    roughness: 0.90,
    metalness: 0.04,
    flatShading: true,
    envMapIntensity: 0.30,
  });
  const polarIce = new MeshStandardMaterial({
    color: "#8ce0ff",
    roughness: 0.22,
    metalness: 0.06,
    envMapIntensity: 0.88,
  });
  return {
    martianRock,
    polarIce,
    dispose: () => {
      martianRock.dispose();
      polarIce.dispose();
    },
  };
}

/**
 * HERO 1 & 2 — Sculpted Pearl-White Sealed Martian Sample Glovebox Containment Chamber
 * housing either a Jezero Basalt Rock Core or a Polar Water-Ice Cryo Core on an illuminated stage.
 */
export function buildSampleGloveboxChamber(
  mats: CoreAerospaceMaterials,
  specimens: LabSpecimenMats,
  mode: "rock" | "ice",
): Group {
  const g = new Group();
  g.name = `nw10_glovebox_${mode}`;

  // Lower sculpted pearl-white lab pedestal + dark recessed drawers
  const shoe = makeMesh(new BoxGeometry(1.56, 0.08, 0.86), mats.darkAnodized);
  shoe.position.set(0, 0.04, 0);
  g.add(shoe);

  const ped = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.58, 0.88, 0.10), {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  ped.position.set(0, 0.86, 0);
  g.add(ped);

  for (const dx of [-0.38, 0.38]) {
    const drawer = makeMesh(new BoxGeometry(0.62, 0.28, 0.016), mats.darkAnodized, false, true);
    drawer.position.set(dx, 0.44, 0.456);
    g.add(drawer);
    const pull = makeMesh(new BoxGeometry(0.18, 0.022, 0.018), mats.titaniumFrame);
    pull.position.set(dx, 0.50, 0.470);
    g.add(pull);
  }

  // Dark internal containment floor + illuminated rotating sample turntable
  const floor = makeMesh(new BoxGeometry(1.44, 0.028, 0.74), mats.darkAnodized, false, true);
  floor.position.set(0, 0.885, 0);
  g.add(floor);

  const stage = makeMesh(new CylinderGeometry(0.24, 0.28, 0.06, 24), mats.titaniumFrame);
  stage.position.set(0, 0.925, 0);
  g.add(stage);

  const stageRing = makeMesh(
    new TorusGeometry(0.26, 0.012, 8, 28).rotateX(Math.PI / 2),
    mode === "ice" ? mats.cyanAccentEmissive : mats.amberLedEmissive,
    false,
    false,
  );
  stageRing.position.set(0, 0.955, 0);
  g.add(stageRing);

  // Authentic 3D Martian specimen inside chamber!
  if (mode === "rock") {
    for (const [rx, ry, rz, rad, sx, sy, sz, rot] of [
      [0.0, 1.11, 0.0, 0.16, 1.26, 0.84, 0.94, 0.5],
      [-0.14, 1.05, 0.06, 0.09, 1.12, 0.78, 0.90, 1.2],
      [0.14, 1.06, -0.05, 0.10, 0.94, 1.05, 0.88, 2.1],
    ] as const) {
      const rock = makeMesh(new DodecahedronGeometry(rad, 0), specimens.martianRock);
      rock.scale.set(sx, sy, sz);
      rock.position.set(rx, ry, rz);
      rock.rotation.set(rot * 0.4, rot, rot * 0.25);
      g.add(rock);
    }
  } else {
    const iceCore = makeMesh(new CylinderGeometry(0.10, 0.11, 0.38, 14), specimens.polarIce);
    iceCore.position.set(0, 1.16, 0);
    iceCore.rotation.z = 0.08;
    g.add(iceCore);
    const cryoClamp = makeMesh(new TorusGeometry(0.125, 0.014, 8, 20).rotateX(Math.PI / 2), mats.titaniumFrame);
    cryoClamp.position.set(0, 1.04, 0);
    g.add(cryoClamp);
  }

  // 4 brushed-titanium corner posts + sculpted pearl-white overhead filtration hood
  for (const sx of [-0.70, 0.70]) {
    for (const sz of [-0.36, 0.36]) {
      const post = makeMesh(new CylinderGeometry(0.022, 0.022, 0.78, 12), mats.titaniumFrame);
      post.position.set(sx, 1.27, sz);
      g.add(post);
    }
  }

  const hood = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.58, 0.88, 0.10), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  hood.position.set(0, 1.78, 0);
  g.add(hood);

  // Overhead specimen task luminaire inside hood (strictly non-coplanar)
  const taskBaffle = makeMesh(new BoxGeometry(1.16, 0.016, 0.14), mats.darkAnodized, false, true);
  taskBaffle.position.set(0, 1.622, 0);
  g.add(taskBaffle);
  const taskLed = makeMesh(
    new BoxGeometry(1.08, 0.010, 0.09),
    mode === "ice" ? mats.cyanAccentEmissive : mats.coolStripEmissive,
    false,
    false,
  );
  taskLed.position.set(0, 1.609, 0);
  g.add(taskLed);

  // Front transparent containment window + twin circular titanium glove-port bezels!
  const frontGlass = makeMesh(new PlaneGeometry(1.36, 0.72), mats.cupolaGlass, false, false);
  frontGlass.position.set(0, 1.26, 0.38);
  g.add(frontGlass);

  for (const gx of [-0.32, 0.32]) {
    const port = makeMesh(new TorusGeometry(0.115, 0.018, 10, 24), mats.titaniumFrame);
    port.position.set(gx, 1.18, 0.395);
    g.add(port);
    const ringDark = makeMesh(new TorusGeometry(0.095, 0.010, 8, 20), mats.darkAnodized);
    ringDark.position.set(gx, 1.18, 0.402);
    g.add(ringDark);
  }

  return g;
}

/**
 * HERO 3 — Central Optical Microscope & Spectrometry Workbench Island + 2 Contoured Lab Seats.
 */
export function buildMicroscopeWorkbench(mats: CoreAerospaceMaterials, screenMat: Material): Group {
  const g = new Group();
  g.name = "nw10_microscope_workbench";

  for (const sx of [-0.88, 0.88]) {
    const shoe = makeMesh(new BoxGeometry(0.24, 0.04, 0.74), mats.darkAnodized);
    shoe.position.set(sx, 0.02, 0);
    g.add(shoe);
    const leg = makeMesh(new BoxGeometry(0.16, 0.74, 0.62), mats.whiteShell);
    leg.position.set(sx, 0.40, 0);
    g.add(leg);
  }

  // Pearl-white beveled lab bench top (top flat sits at 0.80 + 0.014 = 0.814)
  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(2.28, 1.02, 0.14), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  top.position.set(0, 0.80, 0);
  g.add(top);

  const workMat = makeMesh(new BoxGeometry(1.88, 0.010, 0.68), mats.darkAnodized, false, true);
  workMat.position.set(0, 0.822, 0);
  g.add(workMat);

  // Precision Optical Binocular Microscope (left-center)
  const scope = new Group();
  scope.position.set(-0.46, 0.828, 0.04);
  scope.add(makeMesh(new BoxGeometry(0.24, 0.04, 0.28), mats.whiteShell));
  const arm = makeMesh(new BoxGeometry(0.06, 0.34, 0.08), mats.whiteShell);
  arm.position.set(0, 0.19, -0.08);
  scope.add(arm);
  const stage = makeMesh(new BoxGeometry(0.16, 0.018, 0.16), mats.darkAnodized);
  stage.position.set(0, 0.14, 0.02);
  scope.add(stage);
  const tube = makeMesh(new CylinderGeometry(0.036, 0.042, 0.22, 14), mats.titaniumFrame);
  tube.position.set(0, 0.31, 0.02);
  tube.rotation.x = 0.26;
  scope.add(tube);
  g.add(scope);

  // Angled lab spectrometry display monitor (right-center)
  const monStand = makeMesh(new BoxGeometry(0.07, 0.22, 0.07), mats.darkAnodized);
  monStand.position.set(0.42, 0.93, -0.14);
  g.add(monStand);

  const mon = new Group();
  mon.position.set(0.42, 1.14, -0.10);
  mon.rotation.x = -0.16;
  mon.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.76, 0.44, 0.04), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.010,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).translate(0, 0, -0.040),
      mats.whiteShell,
    ),
  );
  const bezel = makeMesh(new BoxGeometry(0.68, 0.36, 0.014), mats.darkAnodized);
  bezel.position.set(0, 0, 0.006);
  mon.add(bezel);
  const face = makeMesh(new PlaneGeometry(0.64, 0.32), screenMat, false, false);
  face.position.set(0, 0, 0.020);
  mon.add(face);
  g.add(mon);

  // Twin contoured lab seats facing each side of the workbench
  for (const [cx, ry] of [
    [-1.48, -Math.PI / 2],
    [1.48, Math.PI / 2],
  ] as const) {
    const chair = buildHabitationChair(mats);
    chair.position.set(cx, 0, 0);
    chair.rotation.y = ry;
    g.add(chair);
  }

  return g;
}
