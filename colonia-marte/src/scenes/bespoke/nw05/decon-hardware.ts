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
import { type SuitAccentTone } from "../eva-suit-kit";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

export type { SuitAccentTone };

/**
 * HERO 1 — Sculpted Pearl-White & Brushed-Titanium Airlock Decontamination Shower Arch Bay.
 * Spans over the NW drainage grate bay (`x = 0.55..3.45, z = 0.70..2.90`) leading to the exterior airlock.
 */
export function buildDeconShowerBay(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw05_decon_shower_bay";

  // Twin sweeping tubular mist/UV decontamination arches
  for (const az of [1.15, 2.35]) {
    const archCurve = new CatmullRomCurve3([
      new Vector3(0.62, 0.04, az),
      new Vector3(0.62, 2.02, az),
      new Vector3(1.12, 2.52, az),
      new Vector3(2.88, 2.52, az),
      new Vector3(3.38, 2.02, az),
      new Vector3(3.38, 0.04, az),
    ]);
    g.add(makeMesh(new TubeGeometry(archCurve, 32, 0.052, 14, false), mats.whiteShell));

    // Floor anchor boots
    for (const ax of [0.62, 3.38]) {
      const boot = makeMesh(new CylinderGeometry(0.09, 0.11, 0.08, 16), mats.darkAnodized);
      boot.position.set(ax, 0.04, az);
      g.add(boot);

      // Vertical brushed-titanium mist sprayer bars with nozzles facing inward
      const bar = makeMesh(new CylinderGeometry(0.018, 0.018, 1.56, 10), mats.titaniumFrame);
      bar.position.set(ax + (ax < 2 ? 0.08 : -0.08), 1.18, az);
      g.add(bar);

      for (const ny of [0.62, 1.02, 1.42, 1.82]) {
        const nozzle = makeMesh(
          new CylinderGeometry(0.014, 0.022, 0.042, 10).rotateZ(Math.PI / 2),
          mats.darkAnodized,
        );
        nozzle.position.set(ax + (ax < 2 ? 0.105 : -0.105), ny, az);
        g.add(nozzle);
      }
    }

    // Recessed dark housing + cyan UV sterilization strip along the top span
    const uvHood = makeMesh(new BoxGeometry(1.76, 0.056, 0.11), mats.darkAnodized, false, true);
    uvHood.position.set(2.00, 2.46, az);
    g.add(uvHood);

    const uvStrip = makeMesh(new BoxGeometry(1.60, 0.016, 0.044), mats.cyanAccentEmissive, false, false);
    uvStrip.position.set(2.00, 2.422, az);
    g.add(uvStrip);
  }

  // Longitudinal overhead tie rails connecting both arches + central mist manifold dome
  for (const tx of [1.18, 2.82]) {
    const tie = makeMesh(
      new CylinderGeometry(0.024, 0.024, 1.24, 10).rotateX(Math.PI / 2),
      mats.titaniumFrame,
    );
    tie.position.set(tx, 2.52, 1.75);
    g.add(tie);
  }

  // Clean open-frame transparent splash partition on East side separating decon zone from dry staging
  for (const pz of [1.15, 2.35]) {
    const post = makeMesh(new BoxGeometry(0.055, 1.88, 0.055), mats.darkAnodized);
    post.position.set(3.42, 0.98, pz);
    g.add(post);
  }
  for (const py of [0.10, 1.90]) {
    const rail = makeMesh(new BoxGeometry(0.055, 0.055, 1.26), mats.darkAnodized);
    rail.position.set(3.42, py, 1.75);
    g.add(rail);
  }
  const partGlass = makeMesh(new BoxGeometry(0.016, 1.72, 1.14), mats.holoGlass, false, false);
  partGlass.position.set(3.42, 1.00, 1.75);
  g.add(partGlass);

  // Subtle floor curb divider bar along the East border of the wet decon zone
  const curb = makeMesh(new BoxGeometry(0.10, 0.042, 2.45), mats.hazardChevron, false, true);
  curb.position.set(3.46, 0.021, 1.75);
  g.add(curb);

  return g;
}

/**
 * HERO 2 — Sculpted Pearl-White Freestanding Airlock Pressure Cycling Control Kiosk.
 * Strictly non-coplanar screen clearance (+6 mm) and guarded crimson purge button.
 */
export function buildPressureControlKiosk(mats: CoreAerospaceMaterials, screenMat: Material): Group {
  const g = new Group();
  g.name = "nw05_pressure_kiosk";

  const base = makeMesh(new BoxGeometry(0.56, 0.05, 0.46), mats.darkAnodized);
  base.position.set(0, 0.025, 0);
  g.add(base);

  const ped = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.46, 0.34, 0.07), {
      depth: 1.02,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  ped.position.set(0, 1.06, 0);
  g.add(ped);

  // Angled upper touch-console head facing +Z
  const head = new Group();
  head.position.set(0, 1.20, 0.04);
  head.rotation.x = -0.46;

  const shell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.54, 0.40, 0.024), {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }).translate(0, 0, -0.048),
    mats.titaniumFrame,
  );
  head.add(shell);

  const bezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.49, 0.35, 0.016), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }).translate(0, 0, 0.004),
    mats.darkAnodized,
  );
  head.add(bezel);

  const screen = makeMesh(new PlaneGeometry(0.45, 0.31), screenMat, false, false);
  screen.position.set(0, 0, 0.026);
  head.add(screen);

  // Guarded crimson emergency equalise button at bottom-right lip
  const guard = makeMesh(new BoxGeometry(0.09, 0.056, 0.036), mats.darkAnodized);
  guard.position.set(0.18, -0.25, 0.01);
  head.add(guard);

  const btn = makeMesh(new CylinderGeometry(0.020, 0.022, 0.026, 16).rotateX(Math.PI / 2), mats.crimsonSafety);
  btn.position.set(0.18, -0.25, 0.034);
  head.add(btn);

  g.add(head);

  // Subtle cyan status bar on pedestal front
  const led = makeMesh(new BoxGeometry(0.28, 0.016, 0.012), mats.cyanAccentEmissive, false, false);
  led.position.set(0, 0.84, 0.194);
  g.add(led);

  return g;
}

/**
 * HERO 3 — NASA JSC Tubular Brushed-Aluminum EVA Suit Donning & Charging Dock Pedestal.
 * Houses the NASA Artemis OCSS International-Orange Spacesuit GLB mounted at y = 0.062 m.
 */
export function buildEvaSuitStand(mats: CoreAerospaceMaterials, accent: SuitAccentTone = "white"): Group {
  const g = new Group();
  g.name = `eva_suit_donning_dock_${accent}`;

  const ringMat =
    accent === "crimson"
      ? mats.crimsonSafety
      : accent === "gold"
        ? mats.goldAnodized
        : mats.cyanAccentEmissive;

  // Chamfered aluminum charging & telemetry circular baseplate (top strictly at y = 0.06 m)
  const basePlate = makeMesh(new CylinderGeometry(0.44, 0.48, 0.06, 28), mats.darkAnodized);
  basePlate.position.set(0, 0.03, 0);
  g.add(basePlate);

  const deckInset = makeMesh(new CylinderGeometry(0.38, 0.39, 0.012, 24), mats.titaniumFrame, false, true);
  deckInset.position.set(0, 0.062, 0);
  g.add(deckInset);

  const statusRing = makeMesh(new TorusGeometry(0.42, 0.010, 8, 32).rotateX(Math.PI / 2), ringMat, false, false);
  statusRing.position.set(0, 0.064, 0);
  g.add(statusRing);

  // Sleek stealth rear-only spinal support stanchion behind suit (z = -0.26 -> ZERO arm/wrist clipping!)
  const rearFoot = makeMesh(new CylinderGeometry(0.042, 0.052, 0.046, 16), mats.darkAnodized);
  rearFoot.position.set(0, 0.075, -0.26);
  g.add(rearFoot);

  const rearSpine = makeMesh(new CylinderGeometry(0.017, 0.021, 1.24, 16), mats.darkAnodized);
  rearSpine.position.set(0, 0.70, -0.26);
  g.add(rearSpine);

  const lumbarBracket = makeMesh(new BoxGeometry(0.22, 0.048, 0.07), mats.darkAnodized);
  lumbarBracket.position.set(0, 1.18, -0.22);
  g.add(lumbarBracket);

  return g;
}

/**
 * HERO 4 — Sculpted Pearl-White Cantilevered EVA Donning Bench with dark Alcantara top & boot bar.
 * Reusable across `nw-05` Airlock and `nw-06` EVA Suit Room!
 */
export function buildEvaDonningBench(mats: CoreAerospaceMaterials, length = 1.68): Group {
  const g = new Group();
  g.name = "eva_donning_bench";

  for (const lx of [-(length / 2 - 0.24), length / 2 - 0.24]) {
    const foot = makeMesh(new BoxGeometry(0.14, 0.032, 0.56), mats.darkAnodized);
    foot.position.set(lx, 0.016, 0);
    g.add(foot);

    const leg = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.10, 0.40, 0.03), {
        depth: 0.46,
        bevelEnabled: true,
        bevelThickness: 0.010,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).translate(0, 0, -0.23),
      mats.whiteShell,
    );
    leg.position.set(lx, 0.23, 0);
    g.add(leg);
  }

  // Brushed-titanium under-bench boot-rest rail
  const bootBar = makeMesh(
    new CylinderGeometry(0.016, 0.016, length - 0.44, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  bootBar.position.set(0, 0.14, 0);
  g.add(bootBar);

  // Molded white bench shell + contoured Alcantara pad cleanly above
  const shell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length, 0.54, 0.10), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  shell.position.set(0, 0.465, 0);
  g.add(shell);

  const cushion = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length - 0.10, 0.44, 0.08), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.alcantaraSeat,
  );
  cushion.position.set(0, 0.514, 0);
  g.add(cushion);

  // Subtle recessed cyan under-bench deck marker strip
  const underLed = makeMesh(new BoxGeometry(length - 0.52, 0.012, 0.016), mats.cyanAccentEmissive, false, false);
  underLed.position.set(0, 0.392, 0);
  g.add(underLed);

  return g;
}
