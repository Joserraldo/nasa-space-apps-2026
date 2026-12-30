import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  TorusGeometry,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { addButterheadLettuce, addDwarfPepperBush, type BotanicalPalette } from "../nw02/botany-flora";
import type { CabinSpacecraftMaterials } from "./cabin-materials";

/**
 * HERO 3 — Recessed Molded Aerospace Wall Shelving with Brushed-Titanium Zero-G Retention Rails,
 * technical mission logs, miniature Mars Rover model & sealed aluminum sample cylinders.
 */
export function buildBulkheadRetentionShelf(mats: CoreAerospaceMaterials, c: CabinSpacecraftMaterials): Group {
  const g = new Group();
  g.name = "ap_aerospace_retention_shelf";

  const w = 0.78;
  const h = 0.88;
  const d = 0.26;

  // Chamfered molded pearl-white & graphite recess surround
  const outer = createRoundedRectShape(w, h, 0.06);
  outer.holes.push(createRoundedRectShape(w - 0.12, h - 0.12, 0.03));
  const frameGeo = new ExtrudeGeometry(outer, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  });
  const frame = makeMesh(frameGeo, mats.whiteShell);
  frame.position.set(0, 0.24, 0);
  g.add(frame);

  const back = makeMesh(new BoxGeometry(w - 0.10, h - 0.10, 0.024), c.graphiteArmor, false, true);
  back.position.set(0, 0.24, 0.014);
  g.add(back);

  // Two satin-titanium shelves with horizontal retention bars + overhead subtle cyan LED strip
  for (const sy of [-0.14, 0.28]) {
    const shelf = makeMesh(new BoxGeometry(w - 0.12, 0.026, d - 0.03), c.hullCompositeWall);
    shelf.position.set(0, sy, d / 2);
    g.add(shelf);
    const bar = makeMesh(
      new CylinderGeometry(0.007, 0.007, w - 0.16, 10).rotateZ(Math.PI / 2),
      c.satinTitanium,
    );
    bar.position.set(0, sy + 0.052, d - 0.02);
    g.add(bar);
  }
  const topLed = makeMesh(new BoxGeometry(w - 0.24, 0.014, 0.024), c.warmBerthEmissive, false, false);
  topLed.position.set(0, 0.61, d * 0.45);
  g.add(topLed);

  // Technical mission binders + sealed sample canister on lower shelf (sized for 0.78 m niche)
  const binderPalette = [c.techBlanketNavy, c.hullCompositeWall, c.graphiteArmor, c.missionOrangeTrim, c.satinTitanium];
  for (let i = 0; i < 5; i++) {
    const bh = 0.22 + (i % 2) * 0.035;
    const bk = makeMesh(new BoxGeometry(0.032, bh, 0.16), binderPalette[i]!);
    bk.position.set(-0.26 + i * 0.044, -0.125 + bh / 2, 0.12);
    g.add(bk);
  }
  for (const cx of [0.10, 0.22]) {
    const can = makeMesh(new CylinderGeometry(0.032, 0.032, 0.16, 14), c.satinTitanium);
    can.position.set(cx, -0.045, 0.13);
    g.add(can);
    const cap = makeMesh(new CylinderGeometry(0.034, 0.034, 0.022, 14), c.missionOrangeTrim);
    cap.position.set(cx, 0.025, 0.13);
    g.add(cap);
  }

  // Scale Mars Rover souvenir model + sealed storage case on upper shelf
  const roverBody = makeMesh(new BoxGeometry(0.16, 0.068, 0.11), mats.whiteShell);
  roverBody.position.set(-0.16, 0.352, 0.13);
  g.add(roverBody);
  const roverMast = makeMesh(new CylinderGeometry(0.008, 0.008, 0.10, 8), c.satinTitanium);
  roverMast.position.set(-0.11, 0.422, 0.13);
  g.add(roverMast);
  for (const wx of [-0.21, -0.16, -0.11]) {
    for (const wz of [0.06, 0.20]) {
      const wheel = makeMesh(new CylinderGeometry(0.022, 0.022, 0.016, 10).rotateX(Math.PI / 2), c.graphiteArmor);
      wheel.position.set(wx, 0.322, wz);
      g.add(wheel);
    }
  }
  const gearBox = makeMesh(new BoxGeometry(0.20, 0.16, 0.18), c.graphiteArmor);
  gearBox.position.set(0.16, 0.375, 0.12);
  g.add(gearBox);
  const boxLatch = makeMesh(new BoxGeometry(0.09, 0.024, 0.016), c.missionOrangeTrim);
  boxLatch.position.set(0.16, 0.39, 0.215);
  g.add(boxLatch);

  return g;
}

/**
 * HERO 4 — Sculpted Pearl-White & Graphite Spacecraft Crew Lounge Banquette + Cantilevered Tactical
 * Smoked-Glass Briefing Table (replaces Earth sofa, wooden coffee table & standing floor lamp!).
 */
export function buildSpaceshipLoungeSuite(mats: CoreAerospaceMaterials, c: CabinSpacecraftMaterials): Group {
  const g = new Group();
  g.name = "ap_spacecraft_lounge_suite";

  // 1. Low-Profile Molded Aerospace Crew Banquette (`z = +0.58`)
  const seatGrp = new Group();
  seatGrp.position.set(0, 0, 0.58);

  // Recessed dark-graphite structural base + subtle cyan ambient deck glow underneath
  const baseShoe = makeMesh(new BoxGeometry(1.86, 0.14, 0.78), c.graphiteArmor);
  baseShoe.position.set(0, 0.07, 0);
  seatGrp.add(baseShoe);
  const underLed = makeMesh(new BoxGeometry(1.76, 0.014, 0.020), c.cyanAccentStrip, false, false);
  underLed.position.set(0, 0.045, -0.395);
  seatGrp.add(underLed);

  // Molded pearl-white composite wrap-around seat shell (Star Citizen / Normandy lounge style!)
  const shellBase = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(2.04, 0.88, 0.09), {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  shellBase.position.set(0, 0.24, 0);
  seatGrp.add(shellBase);

  const shellBack = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(2.04, 0.56, 0.09), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).translate(0, 0, -0.06),
    mats.whiteShell,
  );
  shellBack.position.set(0, 0.50, 0.36);
  shellBack.rotation.x = 0.12;
  seatGrp.add(shellBack);

  // Sculpted rear graphite armor panel, mission-orange index stripe & brushed-titanium grab bar on backrest
  const rearPlate = makeMesh(new BoxGeometry(1.66, 0.26, 0.018), c.graphiteArmor, false, true);
  rearPlate.position.set(0, 0.48, 0.435);
  rearPlate.rotation.x = 0.12;
  seatGrp.add(rearPlate);
  const rearStripe = makeMesh(new BoxGeometry(0.46, 0.026, 0.012), c.missionOrangeTrim, false, true);
  rearStripe.position.set(0, 0.57, 0.448);
  rearStripe.rotation.x = 0.12;
  seatGrp.add(rearStripe);
  const rearRail = makeMesh(
    new CylinderGeometry(0.011, 0.011, 1.48, 12).rotateZ(Math.PI / 2),
    c.satinTitanium,
  );
  rearRail.position.set(0, 0.67, 0.465);
  seatGrp.add(rearRail);

  // Twin contoured dark-slate ribbed flight-seat cushions + bolsters + subtle orange accent piping
  for (const sx of [-0.42, 0.42]) {
    const seatPad = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.80, 0.72, 0.07), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.020,
        bevelSegments: 3,
      }).rotateX(Math.PI / 2),
      c.loungeCushionMat,
    );
    seatPad.position.set(sx, 0.40, -0.02);
    seatGrp.add(seatPad);

    const backPad = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.80, 0.42, 0.07), {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.020,
        bevelSize: 0.018,
        bevelSegments: 3,
      }).translate(0, 0, -0.06),
      c.loungeCushionMat,
    );
    backPad.position.set(sx, 0.58, 0.24);
    backPad.rotation.x = 0.16;
    seatGrp.add(backPad);
  }

  // Sculpted white-and-graphite console armrest end-caps with subtle status indicator & titanium grab rail
  for (const ax of [-0.94, 0.94]) {
    const pod = makeMesh(new BoxGeometry(0.18, 0.40, 0.84), mats.whiteShell);
    pod.position.set(ax, 0.42, 0.02);
    seatGrp.add(pod);
    const pad = makeMesh(new BoxGeometry(0.16, 0.036, 0.76), c.graphiteArmor);
    pad.position.set(ax, 0.635, 0.02);
    seatGrp.add(pad);
    const btn = makeMesh(new BoxGeometry(0.06, 0.010, 0.04), c.cyanAccentStrip, false, false);
    btn.position.set(ax, 0.656, -0.24);
    seatGrp.add(btn);
    const sideStripe = makeMesh(new BoxGeometry(0.014, 0.048, 0.68), c.missionOrangeTrim, false, true);
    sideStripe.position.set(ax + (ax < 0 ? -0.094 : 0.094), 0.46, 0.02);
    seatGrp.add(sideStripe);
  }
  g.add(seatGrp);

  // 2. Cantilevered Molded Spacecraft Smoked-Glass Briefing / Lounge Table (`z = -0.34`)
  const tbl = new Group();
  tbl.position.set(0, 0, -0.34);

  for (const lx of [-0.46, 0.46]) {
    const leg = makeMesh(new BoxGeometry(0.08, 0.37, 0.46), mats.whiteShell);
    leg.position.set(lx, 0.185, 0);
    tbl.add(leg);
    const foot = makeMesh(new BoxGeometry(0.11, 0.028, 0.52), c.graphiteArmor);
    foot.position.set(lx, 0.014, 0);
    tbl.add(foot);
  }

  // Lower titanium deck tray + subtle illuminated data frame visible beneath the smoked glass top!
  const lowerTray = makeMesh(new BoxGeometry(0.92, 0.024, 0.44), c.graphiteArmor);
  lowerTray.position.set(0, 0.29, 0);
  tbl.add(lowerTray);
  const deckGlow = makeMesh(new BoxGeometry(0.80, 0.008, 0.34), c.cyanAccentStrip, false, false);
  deckGlow.position.set(0, 0.305, 0);
  tbl.add(deckGlow);

  // Open-holed aerospace perimeter table rim so smoked glass sits cleanly inside with ZERO Z-fighting!
  const rimOuter = createRoundedRectShape(1.16, 0.58, 0.07);
  rimOuter.holes.push(createRoundedRectShape(0.96, 0.40, 0.04));
  const tableRim = makeMesh(
    new ExtrudeGeometry(rimOuter, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  tableRim.position.set(0, 0.405, 0);
  tbl.add(tableRim);

  const glassTop = makeMesh(new BoxGeometry(0.96, 0.012, 0.40), c.smokedGlass, false, true);
  glassTop.position.set(0, 0.398, 0);
  tbl.add(glassTop);

  // Crew datapad slate + brushed titanium mug cleanly above glass top (`y = 0.404`)
  const slate = makeMesh(new BoxGeometry(0.26, 0.014, 0.18), c.graphiteArmor);
  slate.position.set(-0.22, 0.415, 0.02);
  slate.rotation.y = 0.16;
  tbl.add(slate);
  const slateUi = makeMesh(new BoxGeometry(0.22, 0.006, 0.14), c.cyanAccentStrip, false, false);
  slateUi.position.set(-0.22, 0.424, 0.02);
  slateUi.rotation.y = 0.16;
  tbl.add(slateUi);

  const mug = makeMesh(new CylinderGeometry(0.036, 0.034, 0.092, 16), c.satinTitanium);
  mug.position.set(0.24, 0.454, -0.04);
  tbl.add(mug);

  g.add(tbl);
  return g;
}

/**
 * Sleek Cylindrical Aerospace Micro-Hydroponics Bio-Pod with overhead LED grow-ring arch
 * and lush curved botanical foliage (biophilic sci-fi, zero terracotta Earth pots!).
 */
export function buildHydroponicBioPod(
  mats: CoreAerospaceMaterials,
  c: CabinSpacecraftMaterials,
  flora: BotanicalPalette,
): Group {
  const g = new Group();
  g.name = "ap_hydroponic_biopod";

  const baseFoot = makeMesh(new CylinderGeometry(0.26, 0.29, 0.06, 24), c.graphiteArmor);
  baseFoot.position.set(0, 0.03, 0);
  g.add(baseFoot);

  const drum = makeMesh(new CylinderGeometry(0.25, 0.24, 0.36, 24), mats.whiteShell);
  drum.position.set(0, 0.24, 0);
  g.add(drum);

  const ledCollar = makeMesh(new TorusGeometry(0.245, 0.010, 8, 24).rotateX(Math.PI / 2), c.cyanAccentStrip, false, false);
  ledCollar.position.set(0, 0.415, 0);
  g.add(ledCollar);

  const soil = makeMesh(new CylinderGeometry(0.22, 0.22, 0.024, 20), flora.soil, false, true);
  soil.position.set(0, 0.42, 0);
  g.add(soil);

  // Twin slender titanium struts holding overhead circular grow-light halo
  for (const sx of [-0.21, 0.21]) {
    const strut = makeMesh(new CylinderGeometry(0.010, 0.010, 0.56, 10), c.satinTitanium);
    strut.position.set(sx, 0.70, 0);
    g.add(strut);
  }
  const haloFrame = makeMesh(new TorusGeometry(0.21, 0.016, 10, 28).rotateX(Math.PI / 2), c.graphiteArmor);
  haloFrame.position.set(0, 0.98, 0);
  g.add(haloFrame);
  const haloLed = makeMesh(new TorusGeometry(0.196, 0.008, 8, 28).rotateX(Math.PI / 2), c.warmBerthEmissive, false, false);
  haloLed.position.set(0, 0.968, 0);
  g.add(haloLed);

  addDwarfPepperBush(g, flora, 0.0, 0.43, 0.0, 1.55, 3);
  addButterheadLettuce(g, flora, -0.07, 0.43, 0.05, 1.12, 7);
  addButterheadLettuce(g, flora, 0.07, 0.43, -0.04, 1.08, 11);

  return g;
}

/** Flush 2-Bay Molded Pearl-White & Graphite Pressurized Aerospace Crew Gear & Suit Wardrobe. */
export function buildAerospaceCrewWardrobe(mats: CoreAerospaceMaterials, c: CabinSpacecraftMaterials): Group {
  const g = new Group();
  g.name = "ap_aerospace_crew_wardrobe";

  const shoe = makeMesh(new BoxGeometry(1.36, 0.08, 0.58), c.graphiteArmor);
  shoe.position.set(0, 0.04, 0);
  g.add(shoe);

  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(1.38, 2.04, 0.09), {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  shellGeo.translate(0, 0, -0.26);
  const body = makeMesh(shellGeo, mats.whiteShell);
  body.position.set(0, 1.10, 0);
  g.add(body);

  for (const dx of [-0.31, 0.31]) {
    const surround = makeMesh(new BoxGeometry(0.56, 1.76, 0.014), c.graphiteArmor, false, true);
    surround.position.set(dx, 1.08, 0.278);
    g.add(surround);

    const door = makeMesh(new BoxGeometry(0.50, 1.70, 0.016), c.hullCompositeWall, false, true);
    door.position.set(dx, 1.08, 0.292);
    g.add(door);

    const handle = makeMesh(new BoxGeometry(0.024, 0.36, 0.020), c.satinTitanium);
    handle.position.set(dx + (dx < 0 ? 0.17 : -0.17), 1.08, 0.310);
    g.add(handle);

    const louver = makeMesh(new BoxGeometry(0.32, 0.026, 0.010), c.graphiteArmor, false, true);
    louver.position.set(dx, 1.76, 0.304);
    g.add(louver);

    const led = makeMesh(new BoxGeometry(0.14, 0.014, 0.010), c.cyanAccentStrip, false, false);
    led.position.set(dx - 0.10, 1.85, 0.304);
    g.add(led);
  }

  const topStripe = makeMesh(new BoxGeometry(1.16, 0.036, 0.016), c.missionOrangeTrim, false, true);
  topStripe.position.set(0, 2.01, 0.278);
  g.add(topStripe);

  return g;
}
