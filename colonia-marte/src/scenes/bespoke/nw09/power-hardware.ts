import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 1 — Power distribution and battery storage
 * with ten accessible cassettes
 * and foreground Shield Engagement Breaker Lever Console (framed cleanly in View 2!).
 */
export function buildEnergyShieldCore(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw09_energy_shield_core";

  // Raised octagonal power containment plinth
  const plinth = makeMesh(new CylinderGeometry(1.56, 1.68, 0.09, 8), mats.darkAnodized, false, true);
  plinth.position.set(0, 0.045, 0);
  plinth.rotation.y = Math.PI / 8;
  g.add(plinth);

  const deck = makeMesh(new CylinderGeometry(1.42, 1.46, 0.032, 8), mats.whiteShell, false, true);
  deck.position.set(0, 0.106, 0);
  deck.rotation.y = Math.PI / 8;
  g.add(deck);

  const deckGlow = makeMesh(
    new TorusGeometry(1.48, 0.016, 5, 32).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  deckGlow.position.set(0, 0.098, 0);
  g.add(deckGlow);

  // Isolated battery modules on a common bus; no decorative plasma or hovering coils.
  const cabinet = new Group();
  cabinet.rotation.y=.50;
  const casing = makeMesh(new BoxGeometry(1.65,2.12,.78),mats.darkAnodized);
  casing.position.set(0,1.18,-.20);
  cabinet.add(casing);
  for (const side of [-1,1]) {
    const upright = makeMesh(new BoxGeometry(.086,2.14,.89),mats.whiteShell);
    upright.position.set(side*.82,1.18,-.18);
    cabinet.add(upright);
    for (let i=0;i<5;i++) {
      const y=.35+i*.39;
      const tray = makeMesh(new BoxGeometry(.71,.326,.14),mats.titaniumFrame);
      tray.position.set(.388*side,y,.259);
      const vents = makeMesh(new BoxGeometry(.37,.176,.014),mats.gratingMetal,false,true);
      vents.position.set(.388*side,y,.334);
      const latch = makeMesh(new BoxGeometry(.05,.196,.08),mats.goldAnodized);
      latch.position.set(.65*side,y,.348);
      cabinet.add(tray,vents,latch);
    }
  }
  const cap = makeMesh(new BoxGeometry(1.76,.145,.97),mats.whiteShell);
  cap.position.set(0,2.308,-.14);
  cabinet.add(cap);
  const feed = makeMesh(new BoxGeometry(.31,.66,.21),mats.goldAnodized);
  feed.position.set(0,2.71,-.4);
  cabinet.add(feed);
  g.add(cabinet);

  // Local disconnect on the operator side.
  const leverPod = new Group();
  leverPod.position.set(0.58, 0.12, 0.88);
  leverPod.rotation.y = 0.52;

  const podPed = makeMesh(new BoxGeometry(0.46, 0.84, 0.34), mats.whiteShell);
  podPed.position.set(0, 0.42, 0);
  leverPod.add(podPed);

  const podFace = makeMesh(new BoxGeometry(0.38, 0.28, 0.024), mats.darkAnodized, false, true);
  podFace.position.set(0, 0.72, 0.180);
  leverPod.add(podFace);

  const ledReady = makeMesh(new BoxGeometry(0.12, 0.024, 0.012), mats.greenBeaconEmissive, false, false);
  ledReady.position.set(-0.08, 0.80, 0.198);
  leverPod.add(ledReady);

  const ledWarn = makeMesh(new BoxGeometry(0.12, 0.024, 0.012), mats.amberLedEmissive, false, false);
  ledWarn.position.set(0.08, 0.80, 0.198);
  leverPod.add(ledWarn);

  // Heavy gold/crimson aerospace manual throw-lever handle angled cleanly outward (+Z)
  const leverPivot = new Group();
  leverPivot.position.set(0, 0.66, 0.202);
  leverPivot.rotation.x = 0.48;
  for (const sx of [-0.09, 0.09]) {
    const bar = makeMesh(new CylinderGeometry(0.014, 0.014, 0.28, 10), mats.goldAnodized);
    bar.position.set(sx, 0.14, 0);
    leverPivot.add(bar);
  }
  const grip = makeMesh(
    new CylinderGeometry(0.024, 0.024, 0.24, 14).rotateZ(Math.PI / 2),
    mats.crimsonSafety,
  );
  grip.position.set(0, 0.28, 0);
  leverPivot.add(grip);
  leverPod.add(leverPivot);
  g.add(leverPod);

  return g;
}

/**
 * HERO 2 — Sculpted Pearl-White High-Density Lithium-Ion Battery & Power Bus Cabinet.
 * Strictly stepped module faces (+10 mm clear) ensure zero Z-fighting.
 */
export function buildBatteryPowerRack(
  mats: CoreAerospaceMaterials,
  accent: "nominal" | "charging" = "nominal",
): Group {
  const g = new Group();
  g.name = `nw09_battery_rack_${accent}`;

  const plinth = makeMesh(new BoxGeometry(0.96, 0.08, 0.60), mats.darkAnodized);
  plinth.position.set(0, 0.04, 0);
  g.add(plinth);

  // Front flat sits at -0.26 + 0.52 + 0.018 = +0.278
  const chassis = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.96, 1.92, 0.09), {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    mats.whiteShell,
  );
  chassis.position.set(0, 1.04, -0.26);
  g.add(chassis);

  // Recessed dark rack backplane clearly proud at z = 0.290
  const bay = makeMesh(new BoxGeometry(0.76, 1.62, 0.020), mats.darkAnodized, false, true);
  bay.position.set(0, 1.04, 0.290);
  g.add(bay);

  const ledMat = accent === "charging" ? mats.amberLedEmissive : mats.greenBeaconEmissive;

  // 5 stacked removable Li-Ion battery blade cells strictly proud of backplane (z = 0.308)
  for (let i = 0; i < 5; i++) {
    const by = 0.44 + i * 0.29;
    const blade = makeMesh(new BoxGeometry(0.68, 0.21, 0.018), mats.alcantaraAccent, false, true);
    blade.position.set(0, by, 0.308);
    g.add(blade);

    const handle = makeMesh(new BoxGeometry(0.18, 0.020, 0.014), mats.titaniumFrame);
    handle.position.set(-0.20, by, 0.324);
    g.add(handle);

    const chargeBar = makeMesh(new BoxGeometry(0.24, 0.020, 0.010), ledMat, false, false);
    chargeBar.position.set(0.16, by, 0.322);
    g.add(chargeBar);
  }

  // Sweeping overhead brushed-titanium high-voltage conduit elbow
  const pipe = new CatmullRomCurve3([
    new Vector3(0, 2.02, 0),
    new Vector3(0, 2.48, 0),
    new Vector3(0, 2.58, -0.32),
  ]);
  g.add(makeMesh(new TubeGeometry(pipe, 12, 0.034, 10, false), mats.titaniumFrame));

  return g;
}
