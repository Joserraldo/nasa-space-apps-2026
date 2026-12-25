import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  TorusGeometry,
} from "three";
import { createChamferedHolePath, createChamferedRectShape, createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 3 — Sculpted Pearl-White Crash-Padded Crew Storm Bench
 * with contoured dark Alcantara cushions, under-bench stowage drawers & crimson harness buckles.
 */
export function buildShelterCrashBench(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_shelter_crash_bench";

  // Rounded pearl-white pedestal base (front flat sits at 0.0 + 0.48 + 0.016 = 0.496)
  const base = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.42, 0.39, 0.07), {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    }),
    mats.whiteShell,
  );
  base.position.set(0, 0.21, 0.0);
  g.add(base);

  // Twin recessed under-bench emergency stowage drawers strictly proud of base front (0.496 -> 0.506)
  for (const dx of [-0.34, 0.34]) {
    const recess = makeMesh(new BoxGeometry(0.56, 0.22, 0.012), mats.darkAnodized, false, true);
    recess.position.set(dx, 0.20, 0.502);
    g.add(recess);

    const pull = makeMesh(new BoxGeometry(0.18, 0.022, 0.018), mats.titaniumFrame);
    pull.position.set(dx, 0.24, 0.514);
    g.add(pull);
  }

  // Contoured Alcantara seat cushion cleanly above base top (base top ~0.42 -> cushion bottom 0.41, top 0.494)
  const cushion = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.34, 0.46, 0.07), {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.alcantaraSeat,
  );
  cushion.position.set(0, 0.486, 0.26);
  g.add(cushion);

  // Contoured Alcantara backrest cushion (front flat at 0.075 + 0.032 + 0.014 = 0.121)
  const back = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.34, 0.54, 0.07), {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).translate(0, 0, -0.032),
    mats.alcantaraAccent,
  );
  back.position.set(0, 0.80, 0.075);
  g.add(back);

  // Twin vertical dark harness straps + crimson restraint buckles clearly proud of backrest (0.121 -> 0.132)
  for (const bx of [-0.34, 0.34]) {
    const strap = makeMesh(new BoxGeometry(0.044, 0.46, 0.012), mats.darkAnodized);
    strap.position.set(bx, 0.80, 0.129);
    g.add(strap);

    const buckle = makeMesh(new BoxGeometry(0.064, 0.044, 0.020), mats.crimsonSafety);
    buckle.position.set(bx, 0.53, 0.32);
    g.add(buckle);
  }

  return g;
}

/**
 * HERO 4 — Sculpted Pearl-White Portable CDRA CO2 Scrubber & Emergency Battery Pod.
 */
export function buildEmergencyScrubberUnit(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_emergency_scrubber";

  const plinth = makeMesh(new BoxGeometry(0.58, 0.06, 0.48), mats.darkAnodized);
  plinth.position.set(0, 0.03, 0);
  g.add(plinth);

  // Molded rounded pearl-white vertical shroud (front flat at -0.20 + 0.40 + 0.018 = +0.218)
  const chassis = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.58, 0.86, 0.09), {
      depth: 0.40,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    }),
    mats.whiteShell,
  );
  chassis.position.set(0, 0.48, -0.20);
  g.add(chassis);

  // Recessed dark front instrumentation header strictly proud of chassis (0.218 -> 0.230)
  const topPanel = makeMesh(new BoxGeometry(0.46, 0.14, 0.020), mats.darkAnodized, false, true);
  topPanel.position.set(0, 0.78, 0.228);
  g.add(topPanel);

  const greenLed = makeMesh(new BoxGeometry(0.16, 0.020, 0.010), mats.greenBeaconEmissive, false, false);
  greenLed.position.set(-0.11, 0.78, 0.244);
  g.add(greenLed);

  const amberLed = makeMesh(new BoxGeometry(0.16, 0.020, 0.010), mats.amberLedEmissive, false, false);
  amberLed.position.set(0.11, 0.78, 0.244);
  g.add(amberLed);

  // Twin vertical pressurized zeolite CO2 scrubber canisters mounted cleanly on front face
  for (const cx of [-0.14, 0.14]) {
    const can = makeMesh(new CylinderGeometry(0.082, 0.082, 0.50, 18), mats.whiteShell);
    can.position.set(cx, 0.40, 0.255);
    g.add(can);
    for (const cy of [0.24, 0.56]) {
      const collar = makeMesh(new TorusGeometry(0.088, 0.011, 8, 20).rotateX(Math.PI / 2), mats.titaniumFrame);
      collar.position.set(cx, cy, 0.255);
      g.add(collar);
    }
  }

  return g;
}

/**
 * Flush Chamfered Rear Pressure Bulkhead Hatch matching nw-15's clean Subnautica airlock silhouette
 * (stays 68 cm clear behind Camera 1; strictly stepped Z clearances -> ZERO Z-fighting).
 */
export function buildRearSealedHatch(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw17_rear_sealed_hatch";

  // Outer chamfered pearl-white frame (front at 0.072 + 0.014 = 0.086)
  const frameOuter = createChamferedRectShape(1.76, 2.04, 0.24);
  frameOuter.holes.push(createChamferedHolePath(0, 0, 1.38, 1.78, 0.18));
  const frame = makeMesh(
    new ExtrudeGeometry(frameOuter, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
    mats.whiteShell,
  );
  frame.position.set(0, 1.06, 0.0);
  g.add(frame);

  // Dark inner chamfered gasket liner
  const linerOuter = createChamferedRectShape(1.42, 1.82, 0.19);
  linerOuter.holes.push(createChamferedHolePath(0, 0, 1.32, 1.72, 0.17));
  const liner = makeMesh(new ExtrudeGeometry(linerOuter, { depth: 0.068, bevelEnabled: false }), mats.darkAnodized);
  liner.position.set(0, 1.06, 0.010);
  g.add(liner);

  // Recessed chamfered hatch leaf (front at 0.012 + 0.036 + 0.008 = 0.056)
  const door = makeMesh(
    new ExtrudeGeometry(createChamferedRectShape(1.30, 1.70, 0.16), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
    mats.whiteShell,
  );
  door.position.set(0, 1.06, 0.012);
  g.add(door);

  // Horizontal architectural relief ribs strictly proud of door (0.056 -> 0.064)
  for (const ry of [0.70, 1.36]) {
    const rib = makeMesh(new BoxGeometry(1.02, 0.022, 0.012), mats.titaniumFrame, false, true);
    rib.position.set(0, ry, 0.062);
    g.add(rib);
  }

  // Clean stepped rotary cam-lock hub (dish 0.064 -> core 0.074 -> lever 0.088 -> center cap 0.098)
  const dish = makeMesh(
    new CylinderGeometry(0.16, 0.17, 0.018, 28).rotateX(Math.PI / 2),
    mats.titaniumFrame,
  );
  dish.position.set(0, 1.02, 0.065);
  g.add(dish);

  const dishCore = makeMesh(
    new CylinderGeometry(0.125, 0.125, 0.014, 28).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  dishCore.position.set(0, 1.02, 0.075);
  g.add(dishCore);

  const lever = makeMesh(new BoxGeometry(0.28, 0.044, 0.016), mats.titaniumFrame);
  lever.position.set(0.06, 1.02, 0.088);
  g.add(lever);

  const centerCap = makeMesh(
    new CylinderGeometry(0.034, 0.034, 0.012, 16).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  centerCap.position.set(0, 1.02, 0.100);
  g.add(centerCap);

  // Subtle amber sealed-bulkhead beacon above hatch
  const beaconBar = makeMesh(new BoxGeometry(0.76, 0.058, 0.044), mats.darkAnodized, false, true);
  beaconBar.position.set(0, 2.22, 0.022);
  g.add(beaconBar);

  const beacon = makeMesh(new BoxGeometry(0.62, 0.020, 0.012), mats.amberLedEmissive, false, false);
  beacon.position.set(0, 2.22, 0.048);
  g.add(beacon);

  return g;
}
