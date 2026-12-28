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
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import type { CabinSpacecraftMaterials } from "./cabin-materials";

/**
 * HERO 1 — Star Citizen Carrack / Elysium Planitia Sculpted Chamfered Spacecraft Sleeping Pod.
 * Built flush against North bulkhead (`z = 0.02`) and West wall (`x = 0.02`), wrapping cleanly
 * around the Martian Viewport (`x = 0.72..2.38, y = 0.96..2.00`) with ZERO occlusion!
 * Includes warm amber interior LED canopy, acoustic padded berth headwall, bedside telemetry
 * touchscreen, tubular titanium bunk grab rail, 3 flush under-bunk cargo drawers & East gear column.
 */
export function buildSpaceshipSleepingPod(
  mats: CoreAerospaceMaterials,
  c: CabinSpacecraftMaterials,
  berthScreenMat: Material,
): Group {
  const g = new Group();
  g.name = "ap_spacecraft_sleeping_pod";

  // 1. Structural Recessed Plinth + Under-Berth Warm Linear Cove Light + 3 Flush Cargo Drawers
  const plinth = makeMesh(new BoxGeometry(2.96, 0.11, 1.24), c.graphiteArmor);
  plinth.position.set(0.0, 0.055, -0.02);
  g.add(plinth);

  const floorGlow = makeMesh(new BoxGeometry(2.86, 0.014, 0.022), c.warmBerthEmissive, false, false);
  floorGlow.position.set(0.0, 0.088, 0.615);
  g.add(floorGlow);

  // Lower molded pearl-white bunk chassis housing (`y = 0.11..0.52`, `lx = -1.50..+1.10`)
  const bunkDeck = makeMesh(new BoxGeometry(2.60, 0.41, 1.36), mats.whiteShell);
  bunkDeck.position.set(-0.20, 0.315, -0.02);
  g.add(bunkDeck);

  // Three flush graphite-bezel under-bunk crew stowage drawers facing cabin (+Z)
  for (const dx of [-0.96, -0.20, 0.56]) {
    const bezel = makeMesh(new BoxGeometry(0.70, 0.28, 0.018), c.graphiteArmor, false, true);
    bezel.position.set(dx, 0.315, 0.666);
    g.add(bezel);
    const front = makeMesh(new BoxGeometry(0.64, 0.22, 0.018), c.hullCompositeWall, false, true);
    front.position.set(dx, 0.315, 0.678);
    g.add(front);
    const pull = makeMesh(new BoxGeometry(0.22, 0.022, 0.024), c.satinTitanium);
    pull.position.set(dx, 0.365, 0.692);
    g.add(pull);
  }

  // 2. Sculpted Chamfered Outer Pod Frame Arch (West Pillar + East Gear Column + Overhead Canopy)
  const westPillar = makeMesh(new BoxGeometry(0.38, 2.38, 1.40), mats.whiteShell);
  westPillar.position.set(-1.33, 1.19, -0.01);
  g.add(westPillar);
  const westTrim = makeMesh(new BoxGeometry(0.06, 2.26, 0.06), c.graphiteArmor);
  westTrim.position.set(-1.14, 1.19, 0.68);
  g.add(westTrim);

  // Interior dark-slate ribbed acoustic headliner pad on West berth wall (`lx = -1.13`)
  const acousticWall = makeMesh(new BoxGeometry(0.036, 1.48, 1.24), c.berthAcousticPad, false, true);
  acousticWall.position.set(-1.12, 1.30, -0.02);
  g.add(acousticWall);

  // Bedside recessed personal environmental & alarm OLED screen mounted inside West berth wall
  const screenBezel = makeMesh(new BoxGeometry(0.026, 0.29, 0.44), c.graphiteArmor);
  screenBezel.position.set(-1.092, 1.18, 0.14);
  g.add(screenBezel);
  const screenFace = makeMesh(new PlaneGeometry(0.40, 0.24), berthScreenMat, false, false);
  screenFace.position.set(-1.076, 1.18, 0.14);
  screenFace.rotation.y = Math.PI / 2;
  g.add(screenFace);

  // Recessed illuminated bedside shelf cubby tucked under the bedside screen
  const cubbyShelf = makeMesh(new BoxGeometry(0.14, 0.022, 0.48), c.satinTitanium);
  cubbyShelf.position.set(-1.03, 0.88, 0.14);
  g.add(cubbyShelf);
  const cubbyBook = makeMesh(new BoxGeometry(0.10, 0.024, 0.18), c.missionOrangeTrim);
  cubbyBook.position.set(-1.03, 0.903, 0.22);
  g.add(cubbyBook);
  const cubbyCup = makeMesh(new CylinderGeometry(0.032, 0.028, 0.088, 14), c.satinTitanium);
  cubbyCup.position.set(-1.03, 0.935, 0.00);
  g.add(cubbyCup);

  // East structural column housing (`world x = 2.64..3.06` -> clear of window at `x <= 2.38`)
  const eastCol = makeMesh(new BoxGeometry(0.42, 2.38, 1.40), mats.whiteShell);
  eastCol.position.set(1.30, 1.19, -0.01);
  g.add(eastCol);
  const eastAccent = makeMesh(new BoxGeometry(0.044, 2.24, 0.052), c.graphiteArmor);
  eastAccent.position.set(1.09, 1.19, 0.68);
  g.add(eastAccent);

  // Recessed illuminated front gear niches + flush lower locker door on East column (+Z face)
  const eastLowerDoor = makeMesh(new BoxGeometry(0.32, 0.78, 0.022), c.graphiteArmor, false, true);
  eastLowerDoor.position.set(1.30, 0.52, 0.695);
  g.add(eastLowerDoor);
  const eastHandle = makeMesh(new BoxGeometry(0.022, 0.24, 0.022), c.satinTitanium);
  eastHandle.position.set(1.19, 0.56, 0.712);
  g.add(eastHandle);

  for (const ny of [1.14, 1.62]) {
    const nicheBack = makeMesh(new BoxGeometry(0.32, 0.36, 0.022), c.graphiteArmor, false, true);
    nicheBack.position.set(1.30, ny, 0.694);
    g.add(nicheBack);
    const nicheLed = makeMesh(new BoxGeometry(0.28, 0.014, 0.024), c.warmBerthEmissive, false, false);
    nicheLed.position.set(1.30, ny + 0.165, 0.698);
    g.add(nicheLed);
    const nicheLip = makeMesh(new BoxGeometry(0.30, 0.018, 0.056), c.satinTitanium);
    nicheLip.position.set(1.30, ny - 0.17, 0.710);
    g.add(nicheLip);
  }
  // Small stocked aerospace crew items inside the two illuminated East cubby niches
  const cubbyCase = makeMesh(new BoxGeometry(0.16, 0.10, 0.044), c.hullCompositeWall);
  cubbyCase.position.set(1.26, 1.03, 0.715);
  g.add(cubbyCase);
  const cubbyCaseLatch = makeMesh(new BoxGeometry(0.06, 0.018, 0.010), c.missionOrangeTrim);
  cubbyCaseLatch.position.set(1.26, 1.04, 0.740);
  g.add(cubbyCaseLatch);
  const cubbyCylinder = makeMesh(new CylinderGeometry(0.028, 0.028, 0.14, 14), c.satinTitanium);
  cubbyCylinder.position.set(1.38, 1.05, 0.718);
  g.add(cubbyCylinder);

  const upperLogA = makeMesh(new BoxGeometry(0.036, 0.18, 0.046), c.missionOrangeTrim);
  upperLogA.position.set(1.22, 1.55, 0.715);
  g.add(upperLogA);
  const upperLogB = makeMesh(new BoxGeometry(0.036, 0.16, 0.046), c.hullCompositeWall);
  upperLogB.position.set(1.27, 1.54, 0.715);
  g.add(upperLogB);
  const upperBadge = makeMesh(new BoxGeometry(0.11, 0.14, 0.026), c.satinTitanium);
  upperBadge.position.set(1.36, 1.53, 0.714);
  g.add(upperBadge);
  const colStripe = makeMesh(new BoxGeometry(0.32, 0.045, 0.022), c.missionOrangeTrim, false, true);
  colStripe.position.set(1.30, 2.02, 0.695);
  g.add(colStripe);

  // Sculpted chamfered overhead pod canopy hood (`y = 2.08..2.38`, cleanly above Mars porthole)
  const canopy = makeMesh(new BoxGeometry(3.04, 0.30, 1.42), mats.whiteShell);
  canopy.position.set(-0.01, 2.23, 0.00);
  g.add(canopy);
  const canopyTrim = makeMesh(new BoxGeometry(2.22, 0.056, 0.056), c.graphiteArmor);
  canopyTrim.position.set(-0.02, 2.10, 0.69);
  g.add(canopyTrim);

  // Chamfered 45-degree Star Citizen structural corner gussets framing the sleeping pod entrance
  for (const [gx, gzRot] of [
    [-1.04, Math.PI / 4],
    [1.00, -Math.PI / 4],
  ] as const) {
    const gusset = makeMesh(new BoxGeometry(0.28, 0.08, 1.34), c.graphiteArmor);
    gusset.position.set(gx, 2.00, 0.00);
    gusset.rotation.z = gzRot;
    g.add(gusset);
  }

  // Warm recessed linear LED light bar tucked under the pod ceiling (`y = 2.075`)
  const canopyLed = makeMesh(new BoxGeometry(1.96, 0.020, 0.095), c.warmBerthEmissive, false, false);
  canopyLed.position.set(-0.02, 2.075, 0.24);
  g.add(canopyLed);

  // Subtle acoustic back soffit panel below the Mars porthole (`y = 0.52..0.92`)
  const backPad = makeMesh(new BoxGeometry(2.20, 0.42, 0.040), c.berthAcousticPad, false, true);
  backPad.position.set(-0.02, 0.72, -0.68);
  g.add(backPad);

  // 3. Signature Star Citizen Brushed-Titanium Tubular Bunk Grab Rail along right-front lip
  const railCurve = new CatmullRomCurve3([
    new Vector3(0.32, 0.53, 0.64),
    new Vector3(0.32, 0.73, 0.64),
    new Vector3(1.04, 0.73, 0.64),
    new Vector3(1.04, 0.53, 0.64),
  ]);
  g.add(makeMesh(new TubeGeometry(railCurve, 20, 0.015, 10, false), c.satinTitanium));

  // 4. Tailored Astronaut Crew Mattress, Quilted Technical Duvet, Folded Navy Blanket & Pillows
  const mattress = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(2.14, 1.18, 0.10), {
      depth: 0.17,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 4,
    }).rotateX(Math.PI / 2),
    c.techDuvetLight,
  );
  mattress.position.set(-0.02, 0.70, 0.02);
  g.add(mattress);

  const blanket = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.76, 1.21, 0.07), {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    }).rotateX(Math.PI / 2),
    c.techBlanketNavy,
  );
  blanket.position.set(0.66, 0.752, 0.02);
  g.add(blanket);

  const orangeBand = makeMesh(new BoxGeometry(0.065, 0.024, 1.19), c.missionOrangeTrim, false, true);
  orangeBand.position.set(0.34, 0.750, 0.02);
  g.add(orangeBand);

  for (const pz of [-0.28, 0.28]) {
    const pillow = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.36, 0.50, 0.08), {
        depth: 0.095,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.020,
        bevelSegments: 3,
      }).rotateX(Math.PI / 2),
      c.techDuvetLight,
    );
    pillow.position.set(-0.84, 0.815, pz);
    pillow.rotation.z = -0.18;
    g.add(pillow);
  }
  const bolster = makeMesh(new CylinderGeometry(0.085, 0.085, 0.86, 18).rotateX(Math.PI / 2), c.techBlanketNavy);
  bolster.position.set(-0.62, 0.80, 0.02);
  g.add(bolster);

  return g;
}
