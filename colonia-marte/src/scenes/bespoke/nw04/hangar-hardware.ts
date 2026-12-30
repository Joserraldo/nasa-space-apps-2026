import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 1 — Full-Bay Overhead Aerospace Gantry Crane Bridge (`y = 4.35..4.95 m`).
 * Spans `spanW` across the hangar cleanly above `MV-12` Family Lander (`h ~ 3.50 m`).
 */
export function buildHangarGantryCrane(mats: CoreAerospaceMaterials, spanW = 15.36): Group {
  const g = new Group();
  g.name = "nw04_overhead_gantry_crane";

  // Twin parallel box-girder bridge beams (pearl-white shell + gold-anodized safety stripe)
  for (const bz of [-0.48, 0.48]) {
    const girder = makeMesh(new BoxGeometry(spanW, 0.34, 0.22), mats.whiteShell);
    girder.position.set(0, 4.52, bz);
    g.add(girder);

    const stripe = makeMesh(new BoxGeometry(spanW - 0.80, 0.09, 0.24), mats.goldAnodized, false, true);
    stripe.position.set(0, 4.44, bz);
    g.add(stripe);

    const topRail = makeMesh(new BoxGeometry(spanW - 0.20, 0.05, 0.08), mats.darkAnodized);
    topRail.position.set(0, 4.715, bz);
    g.add(topRail);
  }

  // End-truck bogie carriages riding on East/West wall crane ledges
  for (const ex of [-spanW / 2 + 0.16, spanW / 2 - 0.16]) {
    const truck = makeMesh(new BoxGeometry(0.32, 0.42, 1.56), mats.darkAnodized);
    truck.position.set(ex, 4.46, 0);
    g.add(truck);

    const bumper = makeMesh(new BoxGeometry(0.36, 0.12, 1.66), mats.hazardChevron);
    bumper.position.set(ex, 4.28, 0);
    g.add(bumper);
  }

  // Central wheeled hoist trolley + brushed-titanium cables & lifting hook block (clearly above lander!)
  const trolley = new Group();
  trolley.position.set(0.35, 4.74, 0);

  const carriage = makeMesh(new BoxGeometry(1.48, 0.18, 1.24), mats.darkAnodized);
  carriage.position.set(0, 0.09, 0);
  trolley.add(carriage);

  const winchDrum = makeMesh(new CylinderGeometry(0.20, 0.20, 0.82, 20).rotateZ(Math.PI / 2), mats.titaniumFrame);
  winchDrum.position.set(0, 0.26, 0);
  trolley.add(winchDrum);

  const motor = makeMesh(new CylinderGeometry(0.14, 0.14, 0.32, 16).rotateZ(Math.PI / 2), mats.whiteShell);
  motor.position.set(-0.56, 0.26, 0);
  trolley.add(motor);

  // Twin steel hoist cables descending to a compact lifted hook block at y = 4.10 m (0.60 m clear above lander!)
  for (const cx of [-0.18, 0.18]) {
    const cable = makeMesh(new CylinderGeometry(0.012, 0.012, 0.64, 8), mats.titaniumFrame);
    cable.position.set(cx, -0.32, 0);
    trolley.add(cable);
  }
  const hookBlock = makeMesh(new BoxGeometry(0.54, 0.22, 0.24), mats.goldAnodized);
  hookBlock.position.set(0, -0.62, 0);
  trolley.add(hookBlock);

  const hookRing = makeMesh(new TorusGeometry(0.10, 0.022, 10, 20), mats.darkAnodized);
  hookRing.position.set(0, -0.78, 0);
  trolley.add(hookRing);

  g.add(trolley);
  return g;
}

/**
 * HERO 2 — Double-Level Raised Glazed Hangar Control Booth (HERO OF VIEW 2!).
 * Wrap-around panoramic glass faces BOTH local `+Z` and local `-X`; illuminated Emerald Landing-Light
 * Master Switch Console shines cleanly inside the cab with zero glare or Z-fighting.
 */
export function buildRaisedControlBooth(
  mats: CoreAerospaceMaterials,
  mainScreen: Material,
  switchScreen: Material,
): Group {
  const g = new Group();
  g.name = "nw04_raised_control_booth";

  const w = 2.68;
  const d = 2.28;
  const deckY = 1.92;
  const roofY = 3.74;

  // 1. Lower Armored Utility Support Core (y = 0..1.92)
  const lowerCore = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w - 0.18, d - 0.18, 0.16), {
      depth: deckY - 0.08,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  lowerCore.position.set(0, deckY - 0.06, 0);
  g.add(lowerCore);

  // Dark recessed utility cabinet doors on front lower wall (local +Z)
  const lowerDoor = makeMesh(new BoxGeometry(1.12, 1.38, 0.024), mats.darkAnodized, false, true);
  lowerDoor.position.set(0, 0.86, d / 2 - 0.05);
  g.add(lowerDoor);

  const lowerStripe = makeMesh(new BoxGeometry(w - 0.42, 0.04, 0.018), mats.cyanAccentEmissive, false, false);
  lowerStripe.position.set(0, 1.72, d / 2 - 0.04);
  g.add(lowerStripe);

  // 2. Cantilevered Beveled Upper Cab Floor Deck (y = 1.92)
  const cabDeck = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w + 0.36, d + 0.36, 0.22), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  cabDeck.position.set(0, deckY + 0.08, 0);
  g.add(cabDeck);

  const cabFloorMat = makeMesh(new BoxGeometry(w - 0.12, 0.016, d - 0.12), mats.perforatedDeck, false, true);
  cabFloorMat.position.set(0, deckY + 0.106, 0);
  g.add(cabFloorMat);

  // 3. Lower Waist Sill Wall wrapping the cab (low profile so Emerald Switch Console shines in View 2!)
  const sillFront = makeMesh(new BoxGeometry(w, 0.40, 0.12), mats.whiteShell);
  sillFront.position.set(0, deckY + 0.28, d / 2 - 0.02);
  g.add(sillFront);
  const sillLeft = makeMesh(new BoxGeometry(0.12, 0.40, d), mats.whiteShell);
  sillLeft.position.set(-w / 2 + 0.02, deckY + 0.28, 0);
  g.add(sillLeft);
  const rearWall = makeMesh(new BoxGeometry(w, roofY - deckY, 0.16), mats.compositeWall);
  rearWall.position.set(0, (deckY + roofY) / 2, -d / 2 + 0.04);
  g.add(rearWall);
  const rightWall = makeMesh(new BoxGeometry(0.16, roofY - deckY, d), mats.compositeWall);
  rightWall.position.set(w / 2 - 0.04, (deckY + roofY) / 2, 0);
  g.add(rightWall);

  // 4. Sculpted Dark Mullion Corner Posts (clear center span for unobstructed View 2 sightline!)
  for (const [mx, mz] of [
    [-w / 2 + 0.04, d / 2 - 0.04],
    [w / 2 - 0.04, d / 2 - 0.04],
    [-w / 2 + 0.04, -d / 2 + 0.04],
  ] as const) {
    const post = makeMesh(new BoxGeometry(0.10, roofY - deckY - 0.08, 0.10), mats.darkAnodized);
    post.position.set(mx, (deckY + roofY) / 2, mz);
    g.add(post);
  }

  const frontGlass = makeMesh(new PlaneGeometry(w - 0.24, 1.20), mats.cupolaGlass, false, false);
  frontGlass.position.set(0, deckY + 1.12, d / 2 - 0.02);
  g.add(frontGlass);

  const leftGlass = makeMesh(new PlaneGeometry(d - 0.24, 1.20), mats.cupolaGlass, false, false);
  leftGlass.position.set(-w / 2 + 0.02, deckY + 1.12, 0);
  leftGlass.rotation.y = -Math.PI / 2;
  g.add(leftGlass);

  // 5. Overhanging Beveled Pearl-White Control Cab Canopy Roof (y = 3.74)
  const canopy = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w + 0.44, d + 0.44, 0.24), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.020,
      bevelSize: 0.018,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  canopy.position.set(0, roofY + 0.10, 0);
  g.add(canopy);

  const cabLight = makeMesh(new BoxGeometry(1.48, 0.024, 0.26), mats.coolStripEmissive, false, false);
  cabLight.position.set(0, roofY - 0.06, 0);
  g.add(cabLight);

  // 6. HERO INTERIOR — Prominent Emerald Landing-Light Master Switch Console & Dual Telemetry Screens!
  const consoleDesk = makeMesh(new BoxGeometry(1.88, 0.10, 0.62), mats.darkAnodized);
  consoleDesk.position.set(-0.10, deckY + 0.72, d / 2 - 0.46);
  g.add(consoleDesk);

  // Raised glowing Emerald Landing-Light Master Switch Pedestal cleanly visible above front sill!
  const switchPod = makeMesh(new BoxGeometry(0.58, 0.22, 0.34), mats.whiteShell);
  switchPod.position.set(-0.22, deckY + 0.88, d / 2 - 0.44);
  g.add(switchPod);

  const switchBezel = makeMesh(new BoxGeometry(0.46, 0.06, 0.24), mats.darkAnodized);
  switchBezel.position.set(-0.22, deckY + 1.00, d / 2 - 0.44);
  g.add(switchBezel);

  const emeraldSwitch = makeMesh(new BoxGeometry(0.32, 0.08, 0.16), mats.greenBeaconEmissive, false, false);
  emeraldSwitch.position.set(-0.22, deckY + 1.05, d / 2 - 0.44);
  g.add(emeraldSwitch);

  const leverBar = makeMesh(
    new CylinderGeometry(0.016, 0.016, 0.24, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  leverBar.position.set(0.36, deckY + 0.94, d / 2 - 0.44);
  g.add(leverBar);

  // Two large crisp glowing telemetry displays mounted on cab rear wall facing View 2!
  const scrLeft = makeMesh(new PlaneGeometry(0.88, 0.50), switchScreen, false, false);
  scrLeft.position.set(-0.50, deckY + 1.24, -d / 2 + 0.16);
  g.add(scrLeft);

  const scrRight = makeMesh(new PlaneGeometry(0.88, 0.50), mainScreen, false, false);
  scrRight.position.set(0.50, deckY + 1.24, -d / 2 + 0.16);
  g.add(scrRight);

  // 7. Brushed-Titanium Steel Access Staircase with Twin Structural Stringer Beams (+X side)
  const stairSteps = 8;
  for (let i = 0; i < stairSteps; i++) {
    const t = (i + 0.5) / stairSteps;
    const step = makeMesh(new BoxGeometry(0.74, 0.045, 0.26), mats.titaniumFrame);
    step.position.set(w / 2 + 0.52, t * deckY, -d / 2 + 0.30 + (1 - t) * 2.15);
    g.add(step);
  }
  for (const sx of [w / 2 + 0.18, w / 2 + 0.86]) {
    const stringerCurve = new CatmullRomCurve3([
      new Vector3(sx, 0.04, d / 2 + 0.26),
      new Vector3(sx, deckY - 0.02, -d / 2 + 0.28),
    ]);
    g.add(makeMesh(new TubeGeometry(stringerCurve, 12, 0.042, 8, false), mats.darkAnodized));
  }
  const railCurve = new CatmullRomCurve3([
    new Vector3(w / 2 + 0.86, 0.88, d / 2 + 0.26),
    new Vector3(w / 2 + 0.86, deckY + 0.94, -d / 2 + 0.28),
  ]);
  g.add(makeMesh(new TubeGeometry(railCurve, 12, 0.022, 8, false), mats.goldAnodized));

  return g;
}

/**
 * HERO 3 — Sculpted Electric Mars Hangar Cargo Forklift carrying a CTB Pallet.
 */
export function buildHangarCargoForklift(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_cargo_forklift";

  // Rounded pearl-white counterweight chassis
  const body = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.12, 1.56, 0.18), {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.022,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  body.position.set(0, 0.82, -0.18);
  g.add(body);

  const bumper = makeMesh(new BoxGeometry(1.16, 0.18, 0.22), mats.goldAnodized);
  bumper.position.set(0, 0.34, -0.94);
  g.add(bumper);

  // 4 Heavy solid wheels
  for (const [wx, wz] of [
    [-0.58, 0.36],
    [0.58, 0.36],
    [-0.54, -0.68],
    [0.54, -0.68],
  ] as const) {
    const wheel = makeMesh(new CylinderGeometry(0.24, 0.24, 0.18, 18).rotateZ(Math.PI / 2), mats.darkAnodized);
    wheel.position.set(wx, 0.24, wz);
    g.add(wheel);
    const hub = makeMesh(new CylinderGeometry(0.11, 0.11, 0.19, 14).rotateZ(Math.PI / 2), mats.titaniumFrame);
    hub.position.set(wx, 0.24, wz);
    g.add(hub);
  }

  // Operator seat & tubular dark roll cage + amber beacon
  const seat = makeMesh(new BoxGeometry(0.46, 0.42, 0.44), mats.alcantaraSeat);
  seat.position.set(0, 1.08, -0.28);
  g.add(seat);

  for (const [px, pz] of [
    [-0.48, 0.38],
    [0.48, 0.38],
    [-0.48, -0.78],
    [0.48, -0.78],
  ] as const) {
    const pillar = makeMesh(new CylinderGeometry(0.026, 0.026, 1.18, 10), mats.darkAnodized);
    pillar.position.set(px, 1.42, pz);
    g.add(pillar);
  }
  const roof = makeMesh(new BoxGeometry(1.04, 0.06, 1.24), mats.darkAnodized);
  roof.position.set(0, 2.02, -0.20);
  g.add(roof);

  const strobe = makeMesh(new CylinderGeometry(0.06, 0.07, 0.11, 14), mats.amberLedEmissive, false, false);
  strobe.position.set(0, 2.10, -0.60);
  g.add(strobe);

  // Twin vertical hydraulic mast rails + forged lifting forks carrying a neat blue/white CTB crate
  for (const mx of [-0.30, 0.30]) {
    const mast = makeMesh(new BoxGeometry(0.08, 1.98, 0.12), mats.titaniumFrame);
    mast.position.set(mx, 1.16, 0.70);
    g.add(mast);

    const fork = makeMesh(new BoxGeometry(0.11, 0.045, 0.94), mats.darkAnodized);
    fork.position.set(mx, 0.20, 1.18);
    g.add(fork);
  }
  const crate = makeMesh(new BoxGeometry(0.86, 0.56, 0.78), mats.ctbFabricBlue);
  crate.position.set(0, 0.50, 1.18);
  g.add(crate);

  return g;
}

/**
 * HERO 4 — Tall Pressurized Cryogenic Methalox / LOX Propellant Tank Cradle (`h = 3.45 m`).
 */
export function buildHangarFuelTank(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_cryo_fuel_tank";

  const plinth = makeMesh(new BoxGeometry(1.48, 0.14, 1.48), mats.darkAnodized);
  plinth.position.set(0, 0.07, 0);
  g.add(plinth);

  const tank = makeMesh(new CylinderGeometry(0.54, 0.54, 2.86, 28), mats.whiteShell);
  tank.position.set(0, 1.58, 0);
  g.add(tank);

  const cap = makeMesh(new CylinderGeometry(0.42, 0.54, 0.32, 28), mats.titaniumFrame);
  cap.position.set(0, 3.17, 0);
  g.add(cap);

  for (const by of [0.85, 1.60, 2.35]) {
    const band = makeMesh(new TorusGeometry(0.555, 0.022, 10, 28).rotateX(Math.PI / 2), mats.darkAnodized);
    band.position.set(0, by, 0);
    g.add(band);
  }
  const hazardBand = makeMesh(new CylinderGeometry(0.552, 0.552, 0.18, 28), mats.goldAnodized);
  hazardBand.position.set(0, 2.66, 0);
  g.add(hazardBand);

  // Structural corner pipe stanchions & overhead transfer elbow
  for (const [sx, sz] of [
    [-0.64, -0.64],
    [0.64, -0.64],
    [-0.64, 0.64],
    [0.64, 0.64],
  ] as const) {
    const post = makeMesh(new CylinderGeometry(0.032, 0.032, 3.24, 10), mats.titaniumFrame);
    post.position.set(sx, 1.69, sz);
    g.add(post);
  }

  return g;
}

/**
 * HERO 5 — Sculpted Corner Hangar Landing-Pad Runway Beacon (`NX-02` aesthetic upgrade).
 */
export function buildLandingPadBeacon(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw04_pad_beacon";

  const base = makeMesh(new CylinderGeometry(0.24, 0.28, 0.08, 8), mats.whiteShell);
  base.position.set(0, 0.04, 0);
  g.add(base);

  const hood = makeMesh(new CylinderGeometry(0.18, 0.22, 0.11, 8), mats.darkAnodized);
  hood.position.set(0, 0.135, 0);
  g.add(hood);

  const lens = makeMesh(new CylinderGeometry(0.12, 0.14, 0.04, 16), mats.greenBeaconEmissive, false, false);
  lens.position.set(0, 0.20, 0);
  g.add(lens);

  return g;
}
