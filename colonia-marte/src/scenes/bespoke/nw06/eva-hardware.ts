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
import { buildRealEvaHelmet } from "../eva-suit-kit";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildEvaSuitStand, type SuitAccentTone } from "../nw05/decon-hardware";

/**
 * HERO 1 — Backlit Recessed Pearl-White EVA Suit Display Alcove Bay.
 * Frames one xEMU Martian pressure suit with overhead life-support umbilical hose & status bar.
 */
export function buildEvaSuitAlcoveBay(
  mats: CoreAerospaceMaterials,
  accent: SuitAccentTone,
): Group {
  const g = new Group();
  g.name = `nw06_suit_alcove_${accent}`;

  const w = 1.26;
  const h = 2.26;
  const d = 0.72;

  // Sculpted outer pearl-white arch shell framing the recessed suitport alcove
  const outer = createRoundedRectShape(w, h, 0.14);
  outer.holes.push(createRoundedRectShape(w - 0.18, h - 0.22, 0.08));
  const shellGeo = new ExtrudeGeometry(outer, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 5,
  });
  shellGeo.translate(0, 0, -d / 2);
  const shell = makeMesh(shellGeo, mats.whiteShell);
  shell.position.set(0, h / 2, 0);
  g.add(shell);

  // Dark matte back panel inside alcove
  const back = makeMesh(new BoxGeometry(w - 0.16, h - 0.20, 0.03), mats.alcantaraSeat, false, true);
  back.position.set(0, h / 2, -d / 2 + 0.02);
  g.add(back);

  // Overhead cyan alcove down-bar illuminating the Artemis OCSS helmet & shoulders
  const topBar = makeMesh(new BoxGeometry(0.74, 0.018, 0.04), mats.cyanAccentEmissive, false, false);
  topBar.position.set(0, h - 0.13, 0.08);
  g.add(topBar);

  // Curved brushed-titanium suit charging umbilical descending from alcove roof
  const hose = new CatmullRomCurve3([
    new Vector3(0.28, h - 0.14, -0.14),
    new Vector3(0.32, 1.72, -0.22),
    new Vector3(0.18, 1.44, -0.18),
  ]);
  g.add(makeMesh(new TubeGeometry(hose, 14, 0.018, 8, false), mats.titaniumFrame));

  // Brushed-aluminum donning & charging pedestal (NASA Artemis OCSS GLB mounts cleanly at y = 0.142)
  const dock = buildEvaSuitStand(mats, accent);
  dock.position.set(0, 0.08, 0.14);
  g.add(dock);
  const support = makeMesh(new CylinderGeometry(0.41,0.43,0.08,16),mats.darkAnodized);
  support.position.set(0,0.04,0.14);
  g.add(support);

  return g;
}

/**
 * HERO 2 — North-Wall Backlit EVA Helmet & Life-Support Charging Rack (hero of View 2!).
 * Houses 4 sculpted white pressure helmets with reflective gold visors on cyan charging rings.
 */
export function buildHelmetServiceShelf(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw06_helmet_service_shelf";

  const w = 1.66;
  const h = 1.92;
  const d = 0.48;

  // Molded pearl-white cabinet outer shell
  const outer = createRoundedRectShape(w, h, 0.12);
  outer.holes.push(createRoundedRectShape(w - 0.18, h - 0.20, 0.06));
  const frameGeo = new ExtrudeGeometry(outer, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
  });
  frameGeo.translate(0, 0, -d / 2);
  const frame = makeMesh(frameGeo, mats.whiteShell);
  frame.position.set(0, h / 2, 0);
  g.add(frame);

  const back = makeMesh(new BoxGeometry(w - 0.16, h - 0.18, 0.028), mats.darkAnodized, false, true);
  back.position.set(0, h / 2, -d / 2 + 0.018);
  g.add(back);

  // Two helmet shelves (y = 0.88 & y = 1.38) + lower equipment stowage shelf (y = 0.40)
  for (const sy of [0.40, 0.88, 1.38]) {
    const shelf = makeMesh(new BoxGeometry(w - 0.16, 0.036, d - 0.06), mats.whiteShell);
    shelf.position.set(0, sy, 0.01);
    g.add(shelf);

    // Brushed-titanium retention rail along front of each shelf
    const rail = makeMesh(
      new CylinderGeometry(0.009, 0.009, w - 0.20, 10).rotateZ(Math.PI / 2),
      mats.titaniumFrame,
    );
    rail.position.set(0, sy + 0.055, d / 2 - 0.04);
    g.add(rail);
  }

  // Four authentic NASA EVVA pressure helmets (2 on upper shelf, 2 on mid shelf) with mirrored bronze-gold visors
  const shelfAccents = [mats.darkAnodized, mats.crimsonSafety, mats.ctbFabricBlue, mats.goldAnodized];
  let idx = 0;
  for (const hy of [0.898, 1.398]) {
    for (const hx of [-0.36, 0.36]) {
      const pad = makeMesh(new CylinderGeometry(0.160, 0.172, 0.024, 24), mats.darkAnodized);
      pad.position.set(hx, hy + 0.012, 0.01);
      g.add(pad);

      const glow = makeMesh(new TorusGeometry(0.156, 0.008, 5, 18).rotateX(Math.PI / 2), mats.cyanAccentEmissive, false, false);
      glow.position.set(hx, hy + 0.026, 0.01);
      g.add(glow);

      const helmet = buildRealEvaHelmet(mats, shelfAccents[idx % shelfAccents.length]!, true);
      helmet.position.set(hx, hy + 0.024, 0.01);
      helmet.scale.setScalar(0.92);
      g.add(helmet);
      idx++;
    }
  }

  // Lower shelf oxygen canisters & glove cases
  for (const cx of [-0.42, -0.14, 0.14, 0.42]) {
    const canister = makeMesh(new CylinderGeometry(0.052, 0.052, 0.30, 16), mats.titaniumFrame);
    canister.position.set(cx, 0.57, 0.0);
    g.add(canister);
    const band = makeMesh(new CylinderGeometry(0.055, 0.055, 0.04, 16), mats.crimsonSafety);
    band.position.set(cx, 0.64, 0.0);
    g.add(band);
  }

  const ledTop = makeMesh(new BoxGeometry(w - 0.34, 0.016, 0.032), mats.coolStripEmissive, false, false);
  ledTop.position.set(0, h - 0.11, 0.06);
  g.add(ledTop);

  return g;
}

/**
 * HERO 3 — Sculpted Pearl-White Modular EVA Crew Locker Bank (`count` tall compartments).
 * Strictly stepped door/handle Z offsets (zero Z-fighting).
 */
export function buildEvaLockerBank(mats: CoreAerospaceMaterials, count = 5): Group {
  const g = new Group();
  g.name = "nw06_eva_locker_bank";

  const unitW = 0.86;
  const totalW = count * unitW + 0.16;
  const h = 2.04;
  const d = 0.50;

  // Outer sculpted shell (front flat at d/2 + 0.016 = 0.266)
  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(totalW, h, 0.10), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  shellGeo.translate(0, 0, -d / 2);
  const shell = makeMesh(shellGeo, mats.whiteShell);
  shell.position.set(0, h / 2, 0);
  g.add(shell);

  for (let i = 0; i < count; i++) {
    const lx = -((count - 1) / 2) * unitW + i * unitW;

    // Dark recessed door surround strictly proud of shell (+6 mm -> center at 0.272)
    const trim = makeMesh(new BoxGeometry(unitW - 0.08, h - 0.22, 0.012), mats.darkAnodized, false, true);
    trim.position.set(lx, h / 2, 0.272);
    g.add(trim);

    // Molded locker door panel strictly proud of trim (center at 0.286)
    const door = makeMesh(new BoxGeometry(unitW - 0.13, h - 0.28, 0.014), mats.whiteShell, false, true);
    door.position.set(lx, h / 2, 0.286);
    g.add(door);

    // Brushed-titanium vertical pull bar & top cyan status indicator (center at 0.300)
    const handle = makeMesh(new BoxGeometry(0.024, 0.34, 0.018), mats.titaniumFrame);
    handle.position.set(lx + unitW * 0.28, 1.05, 0.302);
    g.add(handle);

    const vent = makeMesh(new BoxGeometry(unitW - 0.28, 0.022, 0.008), mats.darkAnodized, false, true);
    vent.position.set(lx, 1.72, 0.298);
    g.add(vent);

    const led = makeMesh(new BoxGeometry(0.14, 0.014, 0.008), mats.cyanAccentEmissive, false, false);
    led.position.set(lx - 0.14, 1.82, 0.298);
    g.add(led);
  }

  return g;
}
