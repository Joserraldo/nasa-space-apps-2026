import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./geometry";
import type { CoreAerospaceMaterials } from "./materials";

/** Machined SpaceX Crew Dragon / ISS RWS satin-titanium wall monitor chassis with tactile chin bar. */
export function buildWallBoard(
  mats: CoreAerospaceMaterials,
  w: number,
  h: number,
  contentMat: Material,
  withTopLight = false,
): Group {
  const g = new Group();

  // Machined satin-titanium chamfered outer chassis (front flat sits at 0.036 + 0.008 = 0.044)
  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(w + 0.072, h + 0.072, 0.034), {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  g.add(makeMesh(shellGeo, mats.titaniumFrame));

  // Recessed deep dark-anodized bezel (front flat sits at 0.044 + 0.016 + 0.004 = 0.064)
  const bezelGeo = new ExtrudeGeometry(createRoundedRectShape(w + 0.036, h + 0.036, 0.020), {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const bezel = makeMesh(bezelGeo, mats.darkAnodized);
  bezel.position.set(0, 0, 0.044);
  g.add(bezel);

  // Display glass plane at z = 0.070 (+6 mm clear of bezel front -> ZERO Z-fighting)
  const face = makeMesh(new PlaneGeometry(w, h), contentMat, false, false);
  face.position.set(0, 0, 0.070);
  g.add(face);

  // 4 corner machined mounting studs + top-right live telemetry status pip
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const stud = makeMesh(
        new CylinderGeometry(0.008, 0.008, 0.010, 10).rotateX(Math.PI / 2),
        mats.darkAnodized,
        false,
        true,
      );
      stud.position.set(sx * (w / 2 + 0.022), sy * (h / 2 + 0.022), 0.046);
      g.add(stud);
    }
  }
  const statusPip = makeMesh(new BoxGeometry(0.028, 0.008, 0.006), mats.cyanAccentEmissive, false, false);
  statusPip.position.set(w / 2 - 0.04, h / 2 + 0.010, 0.068);
  g.add(statusPip);

  // Crew Dragon physical tactile control strip along bottom edge of larger telemetry displays
  if (w >= 1.15) {
    const chinW = Math.min(w * 0.78, 1.48);
    const chin = makeMesh(new BoxGeometry(chinW, 0.048, 0.042), mats.darkAnodized, false, true);
    chin.position.set(0, -h / 2 - 0.056, 0.030);
    g.add(chin);
    const chinTrim = makeMesh(new BoxGeometry(chinW + 0.016, 0.010, 0.044), mats.titaniumFrame, false, true);
    chinTrim.position.set(0, -h / 2 - 0.032, 0.030);
    g.add(chinTrim);

    for (let i = 0; i < 5; i++) {
      const bx = -chinW * 0.34 + i * (chinW * 0.13);
      const btn = makeMesh(new BoxGeometry(0.056, 0.020, 0.012), mats.alcantaraAccent, false, true);
      btn.position.set(bx, -h / 2 - 0.056, 0.056);
      g.add(btn);
    }
    const dial = makeMesh(
      new CylinderGeometry(0.016, 0.018, 0.018, 14).rotateX(Math.PI / 2),
      mats.titaniumFrame,
    );
    dial.position.set(chinW * 0.36, -h / 2 - 0.056, 0.058);
    g.add(dial);
  }

  if (withTopLight) {
    const hood = makeMesh(new BoxGeometry(w * 0.56, 0.022, 0.068), mats.darkAnodized);
    hood.position.set(0, h / 2 + 0.064, 0.046);
    g.add(hood);
    const led = makeMesh(new BoxGeometry(w * 0.48, 0.008, 0.016), mats.coolStripEmissive, false, false);
    led.position.set(0, h / 2 + 0.050, 0.056);
    g.add(led);
  }
  return g;
}

/**
 * Authentic ISS Water Recovery System (WRS) Brushed 316L Stainless Filter Manifold Rack.
 * Features skeletal aluminum chassis, 3 clustered stainless filter cartridges with flared collars,
 * arched braided stainless flex hoses & anodized gold/blue quick-disconnect fittings.
 */
export function buildIssWrsFilterManifold(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "iss_wrs_filter_manifold";

  const frameBack = makeMesh(new BoxGeometry(0.68, 1.08, 0.036), mats.darkAnodized, false, true);
  frameBack.position.set(0, 1.24, 0.018);
  g.add(frameBack);

  for (const sx of [-0.32, 0.32]) {
    const rail = makeMesh(new BoxGeometry(0.036, 1.12, 0.14), mats.titaniumFrame);
    rail.position.set(sx, 1.24, 0.07);
    g.add(rail);
  }
  for (const sy of [0.72, 1.76]) {
    const bar = makeMesh(new BoxGeometry(0.68, 0.036, 0.14), mats.titaniumFrame);
    bar.position.set(0, sy, 0.07);
    g.add(bar);
  }

  for (const [cx, h, qdMat] of [
    [-0.18, 0.68, mats.goldAnodized],
    [0.0, 0.76, mats.ctbFabricBlue],
    [0.18, 0.68, mats.goldAnodized],
  ] as const) {
    const canister = makeMesh(new CylinderGeometry(0.056, 0.056, h, 18), mats.titaniumFrame);
    canister.position.set(cx, 1.24, 0.14);
    g.add(canister);

    for (const fy of [-h * 0.44, h * 0.44]) {
      const collar = makeMesh(new CylinderGeometry(0.072, 0.072, 0.026, 18), mats.darkAnodized);
      collar.position.set(cx, 1.24 + fy, 0.14);
      g.add(collar);
    }
    const qd = makeMesh(new CylinderGeometry(0.024, 0.024, 0.068, 12), qdMat);
    qd.position.set(cx, 1.24 + h * 0.5 + 0.034, 0.14);
    g.add(qd);

    const hose = new CatmullRomCurve3([
      new Vector3(cx, 1.24 + h * 0.5 + 0.06, 0.14),
      new Vector3(cx * 0.7, 1.78, 0.24),
      new Vector3(cx * 0.4, 1.72, 0.06),
    ]);
    g.add(makeMesh(new TubeGeometry(hose, 12, 0.011, 7, false), mats.titaniumFrame));
  }

  const grab = makeMesh(new CylinderGeometry(0.012, 0.012, 0.88, 10), mats.ctbFabricBlue);
  grab.position.set(0.37, 1.24, 0.15);
  g.add(grab);

  return g;
}
