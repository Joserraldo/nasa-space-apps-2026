import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  TorusGeometry,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 1 — Sculpted Pearl-White Bio-Diagnostic MRI/CT Scanner Bed
 * with overhead circular diagnostic arch ring & soft cyan scanning illuminator.
 */
export function buildMedDiagnosticScanner(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw07_med_diagnostic_scanner";

  // Heavy molded clinical base & pearl-white cantilevered bed chassis
  const shoe = makeMesh(new BoxGeometry(0.92, 0.08, 1.96), mats.darkAnodized);
  shoe.position.set(0, 0.04, 0);
  g.add(shoe);

  const ped = makeMesh(new BoxGeometry(0.76, 0.56, 1.56), mats.whiteShell);
  ped.position.set(0, 0.36, 0.08);
  g.add(ped);

  const deck = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.98, 2.12, 0.14), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  deck.position.set(0, 0.72, 0);
  g.add(deck);

  // Contoured dark-slate clinical mattress pad & headrest pillow (top of deck ~0.734 -> pad at 0.80)
  const mattress = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.84, 1.94, 0.10), {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.alcantaraAccent,
  );
  mattress.position.set(0, 0.805, 0);
  g.add(mattress);

  const pillow = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.54, 0.30, 0.06), {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  pillow.position.set(0, 0.865, -0.74);
  g.add(pillow);

  // Sculpted circular bio-diagnostic scanner gantry arch spanning over the bed cleanly
  const gantry = new Group();
  gantry.position.set(0, 0.96, -0.28);

  const archOuter = makeMesh(
    new TorusGeometry(0.68, 0.11, 16, 36, Math.PI),
    mats.whiteShell,
  );
  gantry.add(archOuter);

  const archInner = makeMesh(
    new TorusGeometry(0.58, 0.032, 12, 32, Math.PI),
    mats.darkAnodized,
  );
  gantry.add(archInner);

  const scanGlow = makeMesh(
    new TorusGeometry(0.555, 0.012, 10, 32, Math.PI),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  gantry.add(scanGlow);

  for (const sx of [-0.68, 0.68]) {
    const leg = makeMesh(new BoxGeometry(0.18, 0.92, 0.24), mats.whiteShell);
    leg.position.set(sx, -0.46, 0);
    gantry.add(leg);
  }
  g.add(gantry);

  return g;
}

/**
 * HERO 2 — Sculpted Pearl-White Clinical Recovery Bed with brushed-titanium guardrails & raised headrest.
 */
export function buildMedRecoveryBed(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw07_med_recovery_bed";

  const shoe = makeMesh(new BoxGeometry(0.92, 0.08, 1.94), mats.darkAnodized);
  shoe.position.set(0, 0.04, 0);
  g.add(shoe);

  const ped = makeMesh(new BoxGeometry(0.76, 0.56, 1.50), mats.whiteShell);
  ped.position.set(0, 0.36, 0);
  g.add(ped);

  const deck = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.98, 2.08, 0.14), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  deck.position.set(0, 0.72, 0);
  g.add(deck);

  const mattress = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.84, 1.90, 0.10), {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.ctbFabricBlue,
  );
  mattress.position.set(0, 0.808, 0);
  g.add(mattress);

  const pillow = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.56, 0.30, 0.06), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  pillow.position.set(0, 0.872, -0.72);
  g.add(pillow);

  // Sculpted white headboard + crimson medical cross badge clearly proud
  const head = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.94, 0.56, 0.09), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }),
    mats.whiteShell,
  );
  head.position.set(0, 0.96, -1.04);
  g.add(head);

  // Side safety rails
  for (const sx of [-0.48, 0.48]) {
    const rail = makeMesh(
      new CylinderGeometry(0.014, 0.014, 0.96, 10).rotateX(Math.PI / 2),
      mats.titaniumFrame,
    );
    rail.position.set(sx, 0.92, -0.05);
    g.add(rail);
    for (const sz of [-0.46, 0.36]) {
      const post = makeMesh(new CylinderGeometry(0.012, 0.012, 0.22, 8), mats.darkAnodized);
      post.position.set(sx, 0.81, sz);
      g.add(post);
    }
  }

  return g;
}

/** Sculpted wheeled Bedside Vitals Telemetry & IV Infusion Cart. */
export function buildMedVitalsCart(mats: CoreAerospaceMaterials, screenMat: Material): Group {
  const g = new Group();

  const base = makeMesh(new CylinderGeometry(0.28, 0.32, 0.06, 16), mats.darkAnodized);
  base.position.set(0, 0.03, 0);
  g.add(base);

  const stand = makeMesh(new CylinderGeometry(0.032, 0.040, 1.18, 12), mats.titaniumFrame);
  stand.position.set(0, 0.64, 0);
  g.add(stand);

  // Sculpted tray shelf at mid-height
  const tray = makeMesh(new BoxGeometry(0.46, 0.036, 0.36), mats.whiteShell);
  tray.position.set(0, 0.84, 0.04);
  g.add(tray);

  // Angled vitals OLED monitor pod (non-coplanar screen at +8 mm clear)
  const mon = new Group();
  mon.position.set(0, 1.24, 0.02);
  mon.rotation.x = -0.18;

  const shell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.50, 0.34, 0.04), {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 2,
    }).translate(0, 0, -0.040),
    mats.whiteShell,
  );
  mon.add(shell);

  const bezel = makeMesh(new BoxGeometry(0.44, 0.28, 0.014), mats.darkAnodized);
  bezel.position.set(0, 0, 0.006);
  mon.add(bezel);

  const face = makeMesh(new PlaneGeometry(0.40, 0.24), screenMat, false, false);
  face.position.set(0, 0, 0.020);
  mon.add(face);
  g.add(mon);

  // Tall IV pole with glowing translucent saline pouch
  const ivPole = makeMesh(new CylinderGeometry(0.012, 0.012, 0.72, 8), mats.titaniumFrame);
  ivPole.position.set(0.18, 1.48, -0.08);
  g.add(ivPole);

  const ivBag = makeMesh(new BoxGeometry(0.09, 0.16, 0.045), mats.waterBladder);
  ivBag.position.set(0.18, 1.66, -0.02);
  g.add(ivBag);

  return g;
}
