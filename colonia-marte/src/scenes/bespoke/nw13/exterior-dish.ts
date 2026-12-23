import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

export interface ExteriorDsnResult {
  group: Group;
  dispose: () => void;
}

/**
 * HERO Exterior 3D Mars Jezero Deep-Space Parabolic Dish Array framed directly outside the
 * West transparent armored viewport (`x < 0`), showcased prominently in `nw-13` View 2.
 */
export function buildExteriorDsnArray(
  mats: CoreAerospaceMaterials,
  marsBackdropMat: Material,
): ExteriorDsnResult {
  const g = new Group();
  g.name = "nw13_exterior_dsn_array";

  const regolithMat = new MeshStandardMaterial({
    color: "#985236",
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.25,
  });
  const boulderMat = new MeshStandardMaterial({
    color: "#6e3b28",
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.20,
  });

  // Sunlit Jezero Martian regolith exterior plain outside the West viewport
  const ground = makeMesh(new BoxGeometry(11.0, 0.40, 12.0), regolithMat, false, true);
  ground.position.set(-5.6, -0.22, 4.0);
  g.add(ground);

  // Subtle sculpted Martian rocks for natural foreground parallax
  for (const [rx, ry, rz, sx, sy, sz] of [
    [-2.4, 0.08, 5.2, 0.42, 0.22, 0.36],
    [-4.8, 0.14, 1.8, 0.72, 0.34, 0.54],
    [-5.4, 0.22, 5.8, 0.95, 0.48, 0.72],
    [-1.9, 0.06, 2.0, 0.30, 0.16, 0.28],
  ] as const) {
    const rock = makeMesh(new SphereGeometry(1.0, 10, 7), boulderMat);
    rock.scale.set(sx, sy, sz);
    rock.position.set(rx, ry, rz);
    g.add(rock);
  }

  // Wide atmospheric Martian Jezero mesa horizon backdrop behind the exterior antenna array
  const backdrop = makeMesh(new PlaneGeometry(16.0, 7.6), marsBackdropMat, false, false);
  backdrop.position.set(-9.4, 2.35, 3.85);
  backdrop.rotation.y = Math.PI / 2;
  g.add(backdrop);

  // HERO Steerable Deep-Space Parabolic Dish positioned right in View 2's sightline!
  const dishSite = new Group();
  dishSite.position.set(-3.15, 0.0, 3.15);
  dishSite.rotation.y = 0.65;

  const pad = makeMesh(new CylinderGeometry(0.95, 1.12, 0.18, 8), mats.darkAnodized);
  pad.position.set(0, 0.09, 0);
  dishSite.add(pad);

  const tower = makeMesh(new CylinderGeometry(0.32, 0.48, 1.18, 20), mats.whiteShell);
  tower.position.set(0, 0.76, 0);
  dishSite.add(tower);

  const azRing = makeMesh(new CylinderGeometry(0.38, 0.38, 0.12, 20), mats.goldAnodized);
  azRing.position.set(0, 1.38, 0);
  dishSite.add(azRing);

  // Sculpted yoke arms supporting the tilted parabolic reflector dish
  for (const sx of [-0.30, 0.30]) {
    const arm = makeMesh(new BoxGeometry(0.10, 0.56, 0.22), mats.whiteShell);
    arm.position.set(sx, 1.66, 0);
    dishSite.add(arm);
  }

  const reflector = new Group();
  reflector.position.set(0, 1.92, 0.08);
  reflector.rotation.x = -0.44;

  const dishProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.24, 0.025),
    new Vector2(0.56, 0.110),
    new Vector2(0.88, 0.265),
    new Vector2(1.12, 0.420),
    new Vector2(1.09, 0.455),
    new Vector2(0.85, 0.300),
    new Vector2(0.54, 0.145),
    new Vector2(0.22, 0.060),
    new Vector2(0.0, 0.048),
  ];
  const dishMesh = makeMesh(new LatheGeometry(dishProfile, 32), mats.whiteShell);
  dishMesh.rotation.x = Math.PI / 2;
  reflector.add(dishMesh);

  const rimRing = makeMesh(new TorusGeometry(1.10, 0.028, 10, 36), mats.titaniumFrame);
  rimRing.position.set(0, 0, 0.435);
  reflector.add(rimRing);

  const feedHorn = makeMesh(new CylinderGeometry(0.055, 0.090, 0.22, 16).rotateX(Math.PI / 2), mats.darkAnodized);
  feedHorn.position.set(0, 0, 0.66);
  reflector.add(feedHorn);

  const feedBeacon = makeMesh(new TorusGeometry(0.072, 0.012, 8, 20), mats.cyanAccentEmissive, false, false);
  feedBeacon.position.set(0, 0, 0.72);
  reflector.add(feedBeacon);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const curve = new CatmullRomCurve3([
      new Vector3(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0.26),
      new Vector3(Math.cos(a) * 0.40, Math.sin(a) * 0.40, 0.48),
      new Vector3(0, 0, 0.65),
    ]);
    reflector.add(makeMesh(new TubeGeometry(curve, 10, 0.016, 8, false), mats.titaniumFrame));
  }
  dishSite.add(reflector);
  g.add(dishSite);

  // Secondary telemetry beacon pylon further downrange for exterior depth
  const pylon = new Group();
  pylon.position.set(-4.75, 0, 5.25);
  const pBase = makeMesh(new CylinderGeometry(0.28, 0.34, 0.16, 12), mats.darkAnodized);
  pBase.position.set(0, 0.08, 0);
  pylon.add(pBase);
  const pMast = makeMesh(new CylinderGeometry(0.05, 0.07, 2.25, 12), mats.titaniumFrame);
  pMast.position.set(0, 1.24, 0);
  pylon.add(pMast);
  const pLamp = makeMesh(new SphereGeometry(0.08, 12, 10), mats.cyanAccentEmissive, false, false);
  pLamp.position.set(0, 2.40, 0);
  pylon.add(pLamp);
  g.add(pylon);

  return {
    group: g,
    dispose: () => {
      regolithMat.dispose();
      boulderMat.dispose();
    },
  };
}
