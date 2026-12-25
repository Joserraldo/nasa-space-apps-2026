import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildPressurizedTank } from "../vista-kit";

/**
 * HERO 1 — Central Pressurized Water Tank Triad mounted on a sculpted octagonal hydraulic dais
 * with brushed-titanium overhead collector manifold ring.
 */
export function buildCentralWaterTriad(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw08_central_water_triad";

  // Raised octagonal hydraulic plinth (zero Z-fighting with clean stepped concentric plates)
  const plinth = makeMesh(new CylinderGeometry(1.66, 1.76, 0.08, 8), mats.darkAnodized, false, true);
  plinth.position.set(0, 0.04, 0);
  plinth.rotation.y = Math.PI / 8;
  g.add(plinth);

  const deck = makeMesh(new CylinderGeometry(1.52, 1.56, 0.032, 8), mats.whiteShell, false, true);
  deck.position.set(0, 0.096, 0);
  deck.rotation.y = Math.PI / 8;
  g.add(deck);

  const ringGlow = makeMesh(
    new TorusGeometry(1.58, 0.015, 10, 48).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  ringGlow.position.set(0, 0.090, 0);
  g.add(ringGlow);

  // Triad of pressurized sapphire water storage columns
  const offsets: Array<[number, number, number]> = [
    [-0.72, -0.44, 1.92],
    [0.72, -0.44, 1.92],
    [0.0, 0.74, 1.72],
  ];
  for (const [ox, oz, h] of offsets) {
    const tank = buildPressurizedTank(mats, { radius: 0.34, height: h, tankMat: mats.waterBladder, pipeDirZ: 0 });
    tank.position.set(ox, 0.105, oz);
    g.add(tank);
  }

  // Sculpted overhead circular collector manifold joining all three columns cleanly at y = 2.66
  const topManifold = makeMesh(
    new TorusGeometry(0.76, 0.034, 12, 32).rotateX(Math.PI / 2),
    mats.titaniumFrame,
  );
  topManifold.position.set(0, 2.66, -0.02);
  g.add(topManifold);
  // Tank outlets sit at h + 0.805. Link each to the ring without duplicate pipes.
  for (const [x,z,h] of offsets) {
    const f = .76 / Math.hypot(x,z+.02);
    const start = new Vector3(x,h+.805,z);
    const end = new Vector3(x*f,2.66,(z+.02)*f-.02);
    const delta = end.clone().sub(start);
    const join = makeMesh(new CylinderGeometry(.041, .041, delta.length(), 8), mats.titaniumFrame);
    join.position.lerpVectors(start,end,.5);
    join.quaternion.setFromUnitVectors(new Vector3(0,1,0),delta.normalize());
    g.add(join);
  }

  return g;
}

/**
 * HERO 2 — Sculpted Pearl-White Aerospace O2 Electrolyzer / Sabatier Water-Recycler Reactor Cabinet.
 * Strictly stepped front clearances (+10 mm) guarantee zero Z-fighting in View 2 close-ups.
 */
export function buildElectrolyzerCabinet(
  mats: CoreAerospaceMaterials,
  mode: "oxygen" | "recycler",
): Group {
  const g = new Group();
  g.name = `nw08_eclss_${mode}`;

  const plinth = makeMesh(new BoxGeometry(0.98, 0.08, 0.64), mats.darkAnodized);
  plinth.position.set(0, 0.04, 0);
  g.add(plinth);

  // Molded rounded pearl-white reactor housing (front flat sits at -0.28 + 0.56 + 0.018 = +0.298)
  const body = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.98, 1.94, 0.10), {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    mats.whiteShell,
  );
  body.position.set(0, 1.06, -0.28);
  g.add(body);

  // Recessed dark vertical instrumentation bay strictly proud of body front (0.298 -> 0.310)
  const bay = makeMesh(new BoxGeometry(0.76, 1.54, 0.020), mats.darkAnodized, false, true);
  bay.position.set(0, 1.04, 0.308);
  g.add(bay);

  // Vertical glowing pressurized sight-tube (cyan for O2 electrolysis, emerald for H2O recycling)
  const accentMat = mode === "oxygen" ? mats.cyanAccentEmissive : mats.greenBeaconEmissive;
  const sightTube = makeMesh(new CylinderGeometry(0.068, 0.068, 1.12, 18), mats.waterBladder);
  sightTube.position.set(-0.20, 0.94, 0.355);
  g.add(sightTube);

  const sightCore = makeMesh(new CylinderGeometry(0.022, 0.022, 1.04, 12), accentMat, false, false);
  sightCore.position.set(-0.20, 0.94, 0.355);
  g.add(sightCore);

  for (const cy of [0.56, 0.94, 1.32]) {
    const ring = makeMesh(new TorusGeometry(0.074, 0.011, 8, 18).rotateX(Math.PI / 2), mats.titaniumFrame);
    ring.position.set(-0.20, cy, 0.355);
    g.add(ring);
  }

  // Right side: dual pressure manifolds + brushed-titanium intake louver bars
  for (let i = 0; i < 4; i++) {
    const slat = makeMesh(new BoxGeometry(0.32, 0.042, 0.016), mats.titaniumFrame, false, true);
    slat.position.set(0.16, 0.56 + i * 0.14, 0.326);
    g.add(slat);
  }

  // Top status telemetry LED bar cleanly proud at z = 0.326
  const statusBar = makeMesh(new BoxGeometry(0.58, 0.028, 0.012), accentMat, false, false);
  statusBar.position.set(0, 1.68, 0.326);
  g.add(statusBar);

  // Sweeping overhead brushed-titanium return conduit pipe arching up to main header
  const pipe = new CatmullRomCurve3([
    new Vector3(0, 2.04, 0),
    new Vector3(0, 2.48, 0),
    new Vector3(0, 2.58, -0.34),
  ]);
  g.add(makeMesh(new TubeGeometry(pipe, 12, 0.036, 10, false), mats.titaniumFrame));

  return g;
}
