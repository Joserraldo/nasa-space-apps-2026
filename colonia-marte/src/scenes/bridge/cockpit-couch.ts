import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Ergonomic SpaceX Crew Dragon Monocoque Flight Couch (facing -Z toward flight deck). */
export function buildCrewDragonCouch(mats: BridgeMaterialSet, umbilicalSide: -1 | 1): Group {
  const root = new Group();
  root.name = "bridge_crew_dragon_couch";

  const pedProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.27, 0.0),
    new Vector2(0.27, 0.028),
    new Vector2(0.22, 0.048),
    new Vector2(0.11, 0.085),
    new Vector2(0.088, 0.34),
    new Vector2(0.135, 0.39),
    new Vector2(0.0, 0.39),
  ];
  root.add(makeMesh(new LatheGeometry(pedProfile, 28), mats.darkAnodized));

  const flangeRing = makeMesh(
    new TorusGeometry(0.24, 0.014, 10, 28).rotateX(Math.PI / 2),
    mats.titaniumFrame,
  );
  flangeRing.position.set(0, 0.028, 0);
  root.add(flangeRing);

  const yoke = makeMesh(new BoxGeometry(0.42, 0.075, 0.34), mats.titaniumFrame);
  yoke.position.set(0, 0.41, 0.02);
  root.add(yoke);

  const shellProfile = new Shape();
  shellProfile.moveTo(-0.29, 0.46);
  shellProfile.quadraticCurveTo(-0.30, 0.41, -0.22, 0.40);
  shellProfile.lineTo(0.14, 0.39);
  shellProfile.quadraticCurveTo(0.25, 0.40, 0.28, 0.50);
  shellProfile.quadraticCurveTo(0.36, 0.80, 0.42, 1.10);
  shellProfile.quadraticCurveTo(0.44, 1.24, 0.40, 1.32);
  shellProfile.lineTo(0.33, 1.33);
  shellProfile.quadraticCurveTo(0.31, 1.22, 0.29, 1.06);
  shellProfile.quadraticCurveTo(0.23, 0.78, 0.16, 0.52);
  shellProfile.quadraticCurveTo(0.13, 0.46, 0.05, 0.46);
  shellProfile.lineTo(-0.24, 0.48);
  shellProfile.closePath();

  const shellGeo = new ExtrudeGeometry(shellProfile, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 3,
  });
  shellGeo.translate(0, 0, -0.24);
  shellGeo.rotateY(-Math.PI / 2);
  root.add(makeMesh(shellGeo, mats.whiteShell));

  const spineCurve = new CatmullRomCurve3([
    new Vector3(0, 0.44, 0.24),
    new Vector3(0, 0.78, 0.375),
    new Vector3(0, 1.12, 0.44),
    new Vector3(0, 1.28, 0.435),
  ]);
  root.add(makeMesh(new TubeGeometry(spineCurve, 12, 0.024, 7, false), mats.titaniumFrame));

  const rearPodGeo = new ExtrudeGeometry(createRoundedRectShape(0.18, 0.22, 0.036), {
    curveSegments: 3, depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 1,
  });
  rearPodGeo.translate(0, 0, -0.022);
  const rearPod = makeMesh(rearPodGeo, mats.darkAnodized);
  rearPod.position.set(0, 0.80, 0.395);
  rearPod.rotation.x = -0.21;
  root.add(rearPod);

  const rearLed = makeMesh(new BoxGeometry(0.072, 0.014, 0.012), mats.cyanAccentEmissive, false, false);
  rearLed.position.set(0, 0.87, 0.428);
  rearLed.rotation.x = -0.21;
  root.add(rearLed);

  const addCushion = (w: number, h: number, r: number, d: number, mat: Material, pos: [number, number, number], rx: number, flat = false) => {
    const geo = new ExtrudeGeometry(createRoundedRectShape(w, h, r), {
      curveSegments: 3, depth: d,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    });
    if (flat) geo.rotateX(Math.PI / 2);
    else geo.translate(0, 0, -d / 2);
    const mesh = makeMesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.x = rx;
    root.add(mesh);
  };

  addCushion(0.42, 0.42, 0.07, 0.055, mats.alcantaraSeat, [0, 0.515, -0.05], 0.06, true);
  addCushion(0.40, 0.28, 0.06, 0.048, mats.alcantaraSeat, [0, 0.69, 0.195], -0.23);
  addCushion(0.38, 0.30, 0.065, 0.046, mats.alcantaraAccent, [0, 0.99, 0.265], -0.21);
  addCushion(0.28, 0.16, 0.05, 0.048, mats.alcantaraSeat, [0, 1.24, 0.315], -0.10);

  const wingOuter = new Shape();
  wingOuter.moveTo(-0.22, 0.435);
  wingOuter.lineTo(0.14, 0.425);
  wingOuter.quadraticCurveTo(0.24, 0.44, 0.28, 0.56);
  wingOuter.quadraticCurveTo(0.35, 0.84, 0.38, 1.12);
  wingOuter.lineTo(0.32, 1.13);
  wingOuter.quadraticCurveTo(0.24, 0.88, 0.16, 0.64);
  wingOuter.quadraticCurveTo(0.11, 0.52, -0.02, 0.515);
  wingOuter.lineTo(-0.22, 0.515);
  wingOuter.closePath();

  const wingGeo = new ExtrudeGeometry(wingOuter, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 1,
    curveSegments: 3,
  });
  wingGeo.translate(0, 0, -0.022);
  wingGeo.rotateY(-Math.PI / 2);

  const wingPadOuter = new Shape();
  wingPadOuter.moveTo(-0.18, 0.46);
  wingPadOuter.lineTo(0.11, 0.455);
  wingPadOuter.quadraticCurveTo(0.20, 0.47, 0.24, 0.58);
  wingPadOuter.quadraticCurveTo(0.30, 0.82, 0.32, 1.04);
  wingPadOuter.lineTo(0.27, 1.05);
  wingPadOuter.quadraticCurveTo(0.21, 0.84, 0.14, 0.62);
  wingPadOuter.quadraticCurveTo(0.09, 0.52, -0.03, 0.51);
  wingPadOuter.lineTo(-0.18, 0.51);
  wingPadOuter.closePath();

  const wingPadGeo = new ExtrudeGeometry(wingPadOuter, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 3,
  });
  wingPadGeo.translate(0, 0, -0.012);
  wingPadGeo.rotateY(-Math.PI / 2);

  for (const sx of [-1, 1] as const) {
    const cheek = makeMesh(wingGeo, mats.whiteShell);
    cheek.position.set(sx * 0.242, 0, 0);
    root.add(cheek);
    const cheekPad = makeMesh(wingPadGeo, mats.alcantaraAccent);
    cheekPad.position.set(sx * 0.218, 0, 0);
    root.add(cheekPad);
  }

  for (const sx of [-0.105, 0.105]) {
    const grommet = makeMesh(new BoxGeometry(0.072, 0.036, 0.024), mats.titaniumFrame);
    grommet.position.set(sx, 1.11, 0.282);
    grommet.rotation.x = -0.21;
    root.add(grommet);
    const strapCurve = new CatmullRomCurve3([
      new Vector3(sx, 1.10, 0.27),
      new Vector3(sx * 0.92, 0.86, 0.195),
      new Vector3(sx * 0.45, 0.62, 0.12),
      new Vector3(sx * 0.18, 0.555, 0.04),
    ]);
    root.add(makeMesh(new TubeGeometry(strapCurve, 9, 0.011, 7, false), mats.darkAnodized));
  }

  const buckle = makeMesh(
    new CylinderGeometry(0.036, 0.036, 0.018, 18).rotateX(Math.PI / 2 - 0.35),
    mats.titaniumFrame,
  );
  buckle.position.set(0, 0.555, 0.035);
  root.add(buckle);

  const releaseBtn = makeMesh(
    new CylinderGeometry(0.018, 0.018, 0.022, 14).rotateX(Math.PI / 2 - 0.35),
    mats.crimsonSafety,
  );
  releaseBtn.position.set(0, 0.558, 0.032);
  root.add(releaseBtn);

  for (const sx of [-0.295, 0.295]) {
    const armCurve = new CatmullRomCurve3([
      new Vector3(sx * 0.72, 0.42, 0.06),
      new Vector3(sx, 0.54, 0.12),
      new Vector3(sx, 0.68, 0.10),
      new Vector3(sx, 0.69, -0.18),
    ]);
    root.add(makeMesh(new TubeGeometry(armCurve, 10, 0.016, 7, false), mats.titaniumFrame));
    const armPad = makeMesh(new BoxGeometry(0.068, 0.026, 0.30), mats.alcantaraSeat);
    armPad.position.set(sx, 0.708, -0.04);
    root.add(armPad);
  }

  const ctrlX = umbilicalSide * 0.295;
  const ctrlBase = makeMesh(new CylinderGeometry(0.026, 0.032, 0.04, 14), mats.darkAnodized);
  ctrlBase.position.set(ctrlX, 0.725, -0.19);
  root.add(ctrlBase);
  const ctrlGrip = makeMesh(new CylinderGeometry(0.016, 0.018, 0.075, 12), mats.titaniumFrame);
  ctrlGrip.position.set(ctrlX, 0.768, -0.205);
  ctrlGrip.rotation.x = -0.30;
  root.add(ctrlGrip);

  const manifoldX = umbilicalSide * 0.34;
  const manifold = makeMesh(new BoxGeometry(0.11, 0.07, 0.15), mats.darkAnodized);
  manifold.position.set(manifoldX, 0.035, 0.24);
  root.add(manifold);
  const manifoldLed = makeMesh(new BoxGeometry(0.035, 0.012, 0.012), mats.greenBeaconEmissive, false, false);
  manifoldLed.position.set(manifoldX, 0.072, 0.20);
  root.add(manifoldLed);

  const hoseCurve = new CatmullRomCurve3([
    new Vector3(manifoldX, 0.07, 0.24),
    new Vector3(manifoldX + umbilicalSide * 0.05, 0.24, 0.34),
    new Vector3(manifoldX * 0.85, 0.50, 0.38),
    new Vector3(umbilicalSide * 0.22, 0.68, 0.32),
    new Vector3(umbilicalSide * 0.12, 0.78, 0.34),
  ]);
  root.add(makeMesh(new TubeGeometry(hoseCurve, 14, 0.019, 7, false), mats.darkAnodized));
  const coupler = makeMesh(new CylinderGeometry(0.026, 0.026, 0.04, 14), mats.titaniumFrame);
  coupler.position.set(manifoldX, 0.09, 0.24);
  root.add(coupler);

  return root;
}

