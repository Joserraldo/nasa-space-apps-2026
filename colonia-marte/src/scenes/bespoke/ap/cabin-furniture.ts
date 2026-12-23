import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import type { CabinSpacecraftMaterials } from "./cabin-materials";

/**
 * HERO 2 — Cantilevered Molded Spacecraft Workstation Console + Ergonomic Carbon/Titanium Flight Chair.
 * Docked flush to the East bulkhead (`REF VIEW 2` hero!). Zero Earth wooden legs or household lamps!
 */
export function buildSpaceshipWorkstation(
  mats: CoreAerospaceMaterials,
  c: CabinSpacecraftMaterials,
  screenMat: Material,
): Group {
  const g = new Group();
  g.name = "ap_spacecraft_workstation";

  // 1. Sculpted Angled Trapezoidal Spacecraft Bulkhead Support Gussets (cleanly fits between ribs!)
  for (const sx of [-0.76, 0.76]) {
    const legCol = makeMesh(new BoxGeometry(0.10, 0.76, 0.56), mats.whiteShell);
    legCol.position.set(sx, 0.38, -0.06);
    g.add(legCol);
    const innerGusset = makeMesh(new BoxGeometry(0.042, 0.68, 0.44), c.graphiteArmor);
    innerGusset.position.set(sx + (sx < 0 ? 0.052 : -0.052), 0.38, -0.08);
    g.add(innerGusset);
    const footShoe = makeMesh(new BoxGeometry(0.14, 0.042, 0.64), c.graphiteArmor);
    footShoe.position.set(sx, 0.021, -0.04);
    g.add(footShoe);
  }

  const baffle = makeMesh(new BoxGeometry(1.44, 0.44, 0.06), c.graphiteArmor, false, true);
  baffle.position.set(0, 0.52, -0.32);
  g.add(baffle);
  const footLed = makeMesh(new BoxGeometry(1.34, 0.018, 0.022), c.warmBerthEmissive, false, false);
  footLed.position.set(0, 0.725, -0.26);
  g.add(footLed);

  // Flush right-side integrated aerospace equipment drawer module
  const eqPod = makeMesh(new BoxGeometry(0.40, 0.54, 0.52), c.graphiteArmor);
  eqPod.position.set(0.49, 0.28, -0.02);
  g.add(eqPod);
  for (const dy of [0.17, 0.39]) {
    const face = makeMesh(new BoxGeometry(0.34, 0.17, 0.018), c.hullCompositeWall, false, true);
    face.position.set(0.49, dy, 0.248);
    g.add(face);
    const latch = makeMesh(new BoxGeometry(0.14, 0.018, 0.020), c.satinTitanium);
    latch.position.set(0.49, dy, 0.262);
    g.add(latch);
  }

  // 2. Cantilevered Chamfered Pearl-White & Graphite Spacecraft Console Desktop (`y = 0.795`, `w = 1.72`)
  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.72, 0.80, 0.08), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  top.position.set(0, 0.795, 0.0);
  g.add(top);

  const frontLip = makeMesh(new BoxGeometry(1.50, 0.022, 0.026), c.graphiteArmor);
  frontLip.position.set(0, 0.772, 0.408);
  g.add(frontLip);

  // Dark matte neoprene anti-static mission workmat + backlit low-profile tactical keyboard & trackball
  const deskPad = makeMesh(new BoxGeometry(0.96, 0.008, 0.40), c.graphiteArmor, false, true);
  deskPad.position.set(-0.10, 0.806, 0.10);
  g.add(deskPad);
  const kb = makeMesh(new BoxGeometry(0.44, 0.014, 0.15), c.loungeCushionMat, false, true);
  kb.position.set(-0.12, 0.816, 0.14);
  g.add(kb);
  const kbStrip = makeMesh(new BoxGeometry(0.40, 0.004, 0.008), c.cyanAccentStrip, false, false);
  kbStrip.position.set(-0.12, 0.824, 0.072);
  g.add(kbStrip);
  const trackballBase = makeMesh(new BoxGeometry(0.11, 0.018, 0.13), c.graphiteArmor);
  trackballBase.position.set(0.22, 0.818, 0.15);
  g.add(trackballBase);
  const trackball = makeMesh(new SphereGeometry(0.024, 12, 10), c.missionOrangeTrim);
  trackball.position.set(0.22, 0.836, 0.15);
  g.add(trackball);

  // 3. Integrated Rear Bulkhead Instrument Hood with Linear LED Task Light + Crew Dragon OLED Monitor
  const riser = makeMesh(new BoxGeometry(1.62, 0.24, 0.12), c.graphiteArmor);
  riser.position.set(0, 0.92, -0.34);
  g.add(riser);
  const taskHood = makeMesh(new BoxGeometry(1.50, 0.044, 0.18), mats.whiteShell);
  taskHood.position.set(0, 1.56, -0.28);
  g.add(taskHood);
  const taskLed = makeMesh(new BoxGeometry(1.32, 0.014, 0.036), c.warmBerthEmissive, false, false);
  taskLed.position.set(0, 1.534, -0.26);
  g.add(taskLed);
  for (const sx of [-0.70, 0.70]) {
    const strut = makeMesh(new BoxGeometry(0.042, 0.76, 0.068), c.satinTitanium);
    strut.position.set(sx, 1.18, -0.34);
    g.add(strut);
  }

  const armPost = makeMesh(new CylinderGeometry(0.022, 0.026, 0.26, 12), c.satinTitanium);
  armPost.position.set(-0.08, 1.04, -0.25);
  g.add(armPost);

  const mon = new Group();
  mon.position.set(-0.08, 1.21, -0.15);
  mon.rotation.x = -0.07;
  mon.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.88, 0.48, 0.026), {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.007,
        bevelSegments: 2,
      }).translate(0, 0, -0.036),
      c.satinTitanium,
    ),
  );
  const monBezel = makeMesh(new BoxGeometry(0.84, 0.44, 0.014), mats.darkAnodized);
  monBezel.position.set(0, 0, 0.006);
  mon.add(monBezel);
  const monFace = makeMesh(new PlaneGeometry(0.79, 0.39), screenMat, false, false);
  monFace.position.set(0, 0, 0.020);
  mon.add(monFace);
  g.add(mon);

  // Secondary angled crew datapad slate docked on left side + stainless thermal canister + bio-terrarium dome
  const tablet = makeMesh(new BoxGeometry(0.24, 0.16, 0.014), c.graphiteArmor);
  tablet.position.set(-0.64, 0.90, -0.10);
  tablet.rotation.set(-0.35, 0.26, 0);
  g.add(tablet);
  const tabGlow = makeMesh(new BoxGeometry(0.21, 0.13, 0.006), c.cyanAccentStrip, false, false);
  tabGlow.position.set(-0.638, 0.902, -0.092);
  tabGlow.rotation.set(-0.35, 0.26, 0);
  g.add(tabGlow);

  const thermos = makeMesh(new CylinderGeometry(0.038, 0.042, 0.15, 16), c.satinTitanium);
  thermos.position.set(0.48, 0.875, 0.12);
  g.add(thermos);
  const thermosBand = makeMesh(new CylinderGeometry(0.040, 0.040, 0.026, 16), c.missionOrangeTrim);
  thermosBand.position.set(0.48, 0.915, 0.12);
  g.add(thermosBand);

  const terrBase = makeMesh(new CylinderGeometry(0.072, 0.080, 0.048, 18), c.graphiteArmor);
  terrBase.position.set(0.68, 0.824, -0.06);
  g.add(terrBase);
  const terrRing = makeMesh(new TorusGeometry(0.068, 0.006, 8, 20).rotateX(Math.PI / 2), c.cyanAccentStrip, false, false);
  terrRing.position.set(0.68, 0.850, -0.06);
  g.add(terrRing);
  const terrDome = makeMesh(new SphereGeometry(0.068, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), c.smokedGlass, false, false);
  terrDome.position.set(0.68, 0.850, -0.06);
  g.add(terrDome);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lf = makeMesh(new SphereGeometry(0.020, 6, 5), mats.botanyLeaf);
    lf.scale.set(0.7, 1.35, 0.45);
    lf.position.set(0.68 + Math.cos(a) * 0.018, 0.876, -0.06 + Math.sin(a) * 0.018);
    lf.rotation.set(0.45, -a + Math.PI / 2, 0);
    g.add(lf);
  }

  // 4. Sculpted Aerospace Ergonomic Carbon-Graphite & Titanium Flight Chair
  const chair = new Group();
  chair.position.set(-0.08, 0, 0.72);
  chair.rotation.y = 0.14;

  const hub = makeMesh(new CylinderGeometry(0.045, 0.052, 0.05, 14), c.graphiteArmor);
  hub.position.set(0, 0.055, 0);
  chair.add(hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = makeMesh(new BoxGeometry(0.28, 0.026, 0.036), c.satinTitanium);
    spoke.position.set(Math.cos(a) * 0.14, 0.045, Math.sin(a) * 0.14);
    spoke.rotation.y = -a;
    chair.add(spoke);
    const wheel = makeMesh(new CylinderGeometry(0.022, 0.022, 0.024, 10).rotateZ(Math.PI / 2), c.graphiteArmor);
    wheel.position.set(Math.cos(a) * 0.27, 0.022, Math.sin(a) * 0.27);
    chair.add(wheel);
  }
  const stem = makeMesh(new CylinderGeometry(0.026, 0.030, 0.38, 12), c.satinTitanium);
  stem.position.set(0, 0.26, 0);
  chair.add(stem);

  const seatShell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.50, 0.46, 0.08), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  seatShell.position.set(0, 0.46, 0);
  chair.add(seatShell);

  const seatPad = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.44, 0.40, 0.07), {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    c.loungeCushionMat,
  );
  seatPad.position.set(0, 0.506, 0);
  chair.add(seatPad);

  const backShell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.46, 0.54, 0.09), {
      depth: 0.040,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    }),
    mats.whiteShell,
  );
  backShell.position.set(0, 0.78, 0.20);
  backShell.rotation.x = -0.12;
  chair.add(backShell);

  const backPad = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.38, 0.44, 0.07), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.010,
      bevelSegments: 2,
    }),
    c.loungeCushionMat,
  );
  backPad.position.set(0, 0.79, 0.175);
  backPad.rotation.x = -0.12;
  chair.add(backPad);

  const lumbarStripe = makeMesh(new BoxGeometry(0.30, 0.032, 0.012), c.missionOrangeTrim, false, true);
  lumbarStripe.position.set(0, 0.80, 0.252);
  lumbarStripe.rotation.x = -0.12;
  chair.add(lumbarStripe);

  for (const ax of [-0.26, 0.26]) {
    const armSt = makeMesh(new BoxGeometry(0.028, 0.18, 0.044), c.satinTitanium);
    armSt.position.set(ax, 0.54, 0.04);
    chair.add(armSt);
    const armPad = makeMesh(new BoxGeometry(0.056, 0.026, 0.26), c.graphiteArmor);
    armPad.position.set(ax, 0.635, 0.02);
    chair.add(armPad);
  }
  g.add(chair);

  return g;
}

export { buildSpaceshipSleepingPod } from "./sleeping-pod";
export {
  buildAerospaceCrewWardrobe,
  buildBulkheadRetentionShelf,
  buildHydroponicBioPod,
  buildSpaceshipLoungeSuite,
} from "./cabin-props";
