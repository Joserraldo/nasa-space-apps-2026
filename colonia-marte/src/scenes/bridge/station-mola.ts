import {
  BoxGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  Shape,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Seamoth-Inspired Starboard Tactical Planning Console Pod. */
export function buildMolaPlanningTable(mats: BridgeMaterialSet): { staticTable: Group } {
  const staticTable = new Group();
  staticTable.name = "bridge_mola_planning_table";

  const plinth = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.84, 1.48, 0.34), {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.010,
      bevelSegments: 1,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  plinth.position.set(0, 0.048, 0);
  staticTable.add(plinth);

  const collarRing = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.76, 1.38, 0.30), {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  collarRing.position.set(0, 0.064, 0);
  staticTable.add(collarRing);

  const pedShape = new Shape();
  pedShape.moveTo(-0.34, 0.0);
  pedShape.lineTo(0.34, 0.0);
  pedShape.quadraticCurveTo(0.24, 0.34, 0.30, 0.70);
  pedShape.lineTo(-0.30, 0.70);
  pedShape.quadraticCurveTo(-0.24, 0.34, -0.34, 0.0);
  pedShape.closePath();

  const pedGeo = new ExtrudeGeometry(pedShape, {
    depth: 1.06,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.036,
    bevelSegments: 1,
    curveSegments: 3,
  });
  pedGeo.translate(0, 0, -0.53);
  const centerPed = makeMesh(pedGeo, mats.whiteShell);
  centerPed.position.set(0, 0.06, 0);
  staticTable.add(centerPed);

  const pedWaist = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.60, 0.96, 0.22), {
      curveSegments: 6, depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  pedWaist.position.set(0, 0.54, 0);
  staticTable.add(pedWaist);

  const underSkirt = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.06, 1.82, 0.28), {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.020,
      bevelSegments: 1,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  underSkirt.position.set(0, 0.765, 0);
  staticTable.add(underSkirt);

  const tableTop = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.24, 2.00, 0.30), {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.026,
      bevelSegments: 1,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  tableTop.position.set(0, 0.855, 0);
  staticTable.add(tableTop);

  const rimGlow = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.14, 1.90, 0.28), {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  rimGlow.position.set(0, 0.772, 0);
  staticTable.add(rimGlow);

  // Bezel top sits at 0.888 + 0.010 = 0.898; mapPlane sits at 0.904 (+6 mm), glass at 0.909
  const bezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.98, 1.68, 0.14), {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.010,
      bevelSegments: 1,
      curveSegments: 6,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  bezel.position.set(0, 0.888, 0);
  staticTable.add(bezel);

  const mapPlane = makeMesh(new PlaneGeometry(1.50, 0.84), mats.molaMapTable, false, false);
  mapPlane.rotation.x = -Math.PI / 2;
  mapPlane.rotation.z = -Math.PI / 2;
  mapPlane.position.set(0, 0.904, 0);
  staticTable.add(mapPlane);

  const glassPane = makeMesh(new PlaneGeometry(1.52, 0.86), mats.cupolaGlass, false, false);
  glassPane.rotation.x = -Math.PI / 2;
  glassPane.rotation.z = -Math.PI / 2;
  glassPane.position.set(0, 0.909, 0);
  staticTable.add(glassPane);

  const ctrlPod = makeMesh(new BoxGeometry(0.056, 0.016, 0.36), mats.darkAnodized, false, true);
  ctrlPod.position.set(-0.545, 0.888, 0);
  staticTable.add(ctrlPod);
  for (let i = 0; i < 3; i++) {
    const key = makeMesh(new BoxGeometry(0.024, 0.012, 0.048), mats.titaniumFrame, false, true);
    key.position.set(-0.545, 0.899, -0.10 + i * 0.10);
    staticTable.add(key);
  }
  const statusLed = makeMesh(new BoxGeometry(0.012, 0.008, 0.046), mats.cyanAccentEmissive, false, false);
  statusLed.position.set(-0.545, 0.900, -0.155);
  staticTable.add(statusLed);

  for (const sx of [-0.63, 0.63]) {
    for (const sz of [-0.46, 0.46]) {
      const gripCurve = new CatmullRomCurve3([
        new Vector3(sx * 0.94, 0.81, sz - 0.16),
        new Vector3(sx * 1.05, 0.81, sz - 0.12),
        new Vector3(sx * 1.05, 0.81, sz + 0.12),
        new Vector3(sx * 0.94, 0.81, sz + 0.16),
      ]);
      staticTable.add(makeMesh(new TubeGeometry(gripCurve, 9, 0.012, 7, false), mats.titaniumFrame));
    }
  }
  return { staticTable };
}

