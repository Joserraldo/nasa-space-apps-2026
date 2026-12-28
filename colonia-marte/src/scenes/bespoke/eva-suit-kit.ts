import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  MeshPhysicalMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./geometry";
import type { CoreAerospaceMaterials } from "./materials";

export type SuitAccentTone = "white" | "crimson" | "cyan" | "gold";

interface LoftRing {
  c: [number, number, number];
  rx: number;
  rz: number;
}

/** Smooth closed elliptical lofted mesh for authentic bulky pressurized fabric garments. */
function buildLoftedGarment(rings: LoftRing[], sides: number, mat: Material): ReturnType<typeof makeMesh> {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  rings.forEach((ring, rIdx) => {
    const v = rIdx / Math.max(1, rings.length - 1);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      positions.push(
        ring.c[0] + Math.cos(a) * ring.rx,
        ring.c[1],
        ring.c[2] + Math.sin(a) * ring.rz,
      );
      uvs.push(i / sides, v);
    }
  });

  for (let r = 0; r < rings.length - 1; r++) {
    const r0 = r * sides;
    const r1 = (r + 1) * sides;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      indices.push(r0 + i, r1 + i, r1 + j);
      indices.push(r0 + i, r1 + j, r0 + j);
    }
  }
  for (let i = 1; i < sides - 1; i++) indices.push(0, i, i + 1);
  const top = (rings.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++) indices.push(top, top + i + 1, top + i);

  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return makeMesh(geo, mat);
}

/** Pressurized articulated limb segment with optional soft accordion-pleated bellows mobility folds. */
function buildPressurizedLimb(
  p0: [number, number, number],
  p1: [number, number, number],
  r0: number,
  r1: number,
  sides: number,
  mat: Material,
  bulge = 1.09,
  bellows = 0,
): ReturnType<typeof makeMesh> {
  const a = new Vector3(...p0);
  const b = new Vector3(...p1);
  const axis = b.clone().sub(a).normalize();
  const ref = Math.abs(axis.x) < 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = ref.clone().sub(axis.clone().multiplyScalar(ref.dot(axis))).normalize();
  const v = new Vector3().crossVectors(axis, u).normalize();

  const stops: [number, number][] = [];
  if (bellows > 0) {
    const steps = bellows * 2;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const baseR = r0 + (r1 - r0) * t;
      const rib = k % 2 === 1 ? 1.13 : 0.90;
      stops.push([t, baseR * rib]);
    }
  } else {
    stops.push([0, r0], [0.28, (r0 * 0.72 + r1 * 0.28) * bulge], [0.72, (r0 * 0.28 + r1 * 0.72) * bulge], [1, r1]);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  stops.forEach(([t, rad], sIdx) => {
    const center = a.clone().lerp(b, t);
    const vCoord = sIdx / Math.max(1, stops.length - 1);
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const pt = center
        .clone()
        .addScaledVector(u, Math.cos(ang) * rad)
        .addScaledVector(v, Math.sin(ang) * rad);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(i / sides, vCoord);
    }
  });

  for (let r = 0; r < stops.length - 1; r++) {
    const rA = r * sides;
    const rB = (r + 1) * sides;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      indices.push(rA + i, rA + j, rB + j);
      indices.push(rA + i, rB + j, rB + i);
    }
  }
  for (let i = 1; i < sides - 1; i++) indices.push(0, i + 1, i);
  const top = (stops.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++) indices.push(top, top + i, top + i + 1);

  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return makeMesh(geo, mat);
}

/** Shared high-clearcoat obsidian polycarbonate mirror visor material matching Artemis OCSS helmets. */
let cachedVisorMat: MeshPhysicalMaterial | null = null;
function getEvaVisorMaterial(): MeshPhysicalMaterial {
  if (!cachedVisorMat) {
    cachedVisorMat = new MeshPhysicalMaterial({
      color: "#090d14",
      metalness: 0.38,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      envMapIntensity: 1.35,
    });
  }
  return cachedVisorMat;
}

/**
 * Authentic NASA Artemis OCSS Aerodynamic Pressure Helmet:
 * fluted dark-titanium & brushed-steel neck disconnect rings, gloss-white aerodynamic dome,
 * large seamless curved mirror-black polycarbonate bubble visor, ear pivot hubs & chin bail.
 */
export function buildRealEvaHelmet(
  mats: CoreAerospaceMaterials,
  accentMat: Material,
  _withWorklamps = true,
): Group {
  const g = new Group();
  g.name = "nasa_artemis_ocss_helmet";
  const visorMat = getEvaVisorMaterial();

  // Multi-ring fluted dark-titanium & brushed-steel neck disconnect collar (lean segments)
  const neckBase = makeMesh(new TorusGeometry(0.118, 0.017, 6, 18).rotateX(Math.PI / 2), mats.darkAnodized);
  neckBase.position.set(0, 0.018, 0);
  g.add(neckBase);

  const neckRing = makeMesh(new TorusGeometry(0.123, 0.009, 5, 18).rotateX(Math.PI / 2), mats.titaniumFrame);
  neckRing.position.set(0, 0.036, 0);
  g.add(neckRing);

  const lockLatch = makeMesh(new CylinderGeometry(0.120, 0.122, 0.014, 18), accentMat);
  lockLatch.position.set(0, 0.048, 0);
  g.add(lockLatch);

  // Disjoint white shell & bubble visor sharing a sealed gasket torus (0% Z-fighting / sawtooth!)
  const head = new Group();
  head.position.set(0, 0.192, -0.004);
  head.rotation.x = 0.05;

  const outerShell = makeMesh(
    new SphereGeometry(0.150, 16, 9, 0, Math.PI * 2, 0.86, Math.PI - 0.86).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  outerShell.scale.set(0.98, 1.04, 1.08);
  head.add(outerShell);

  const visorDome = makeMesh(
    new SphereGeometry(0.146, 16, 8, 0, Math.PI * 2, 0, 0.86).rotateX(Math.PI / 2),
    visorMat,
  );
  visorDome.scale.set(0.98, 1.04, 1.08);
  visorDome.position.set(0, 0, 0.003);
  head.add(visorDome);

  // Smooth matte-black rubber visor gasket ring sealing the exact aperture boundary (theta = 0.86 rad)
  const visorRim = makeMesh(new TorusGeometry(0.1135, 0.0115, 5, 18), mats.darkAnodized);
  visorRim.scale.set(0.98, 1.04, 1.0);
  visorRim.position.set(0, 0, 0.1055);
  head.add(visorRim);

  g.add(head);

  // Rotary side ear visor pivot hubs + slender cheek fairings
  for (const sx of [-1, 1] as const) {
    const hub = makeMesh(new CylinderGeometry(0.023, 0.023, 0.026, 14).rotateZ(Math.PI / 2), mats.darkAnodized);
    hub.position.set(sx * 0.146, 0.174, 0.004);
    g.add(hub);

    const cap = makeMesh(new CylinderGeometry(0.012, 0.012, 0.032, 12).rotateZ(Math.PI / 2), mats.titaniumFrame);
    cap.position.set(sx * 0.150, 0.174, 0.004);
    g.add(cap);

    const cheek = makeMesh(new BoxGeometry(0.015, 0.020, 0.068), mats.whiteShell);
    cheek.position.set(sx * 0.134, 0.128, 0.048);
    cheek.rotation.set(-0.32, sx * -0.42, 0);
    g.add(cheek);
  }

  // Slender curved steel visor bail / chin bar sweeping cleanly in front of the bubble visor
  const bailCurve = new CatmullRomCurve3([
    new Vector3(-0.145, 0.168, 0.004),
    new Vector3(-0.118, 0.092, 0.102),
    new Vector3(0, 0.068, 0.164),
    new Vector3(0.118, 0.092, 0.102),
    new Vector3(0.145, 0.168, 0.004),
  ]);
  g.add(makeMesh(new TubeGeometry(bailCurve, 10, 0.0055, 5, false), mats.titaniumFrame));

  return g;
}

/**
 * Authentic Anatomical NASA xEMU / Axiom AxEMU Martian EVA Pressure Suit on a Suitport Charging Cradle.
 * Features lofted bulky pressurized HUT torso, pleated waist/elbow/knee accordion bellows, high-shouldered
 * PLSS life-support backpack with SOP tanks & UHF whip, DCM chest pack with umbilical hoses, Phase VI
 * articulated gloves, heavy lugged Martian regolith boots & mirrored-visor EVVA helmet.
 */
export function buildAnatomicalEvaSuit(
  mats: CoreAerospaceMaterials,
  accent: SuitAccentTone = "white",
): Group {
  const g = new Group();
  g.name = `nasa_xemu_suit_${accent}`;

  const accentMat =
    accent === "crimson"
      ? mats.crimsonSafety
      : accent === "cyan"
        ? mats.ctbFabricBlue
        : accent === "gold"
          ? mats.goldAnodized
          : mats.darkAnodized;

  const suitZ = 0.04;

  // 1. Suitport Charging Plinth & Structural Rear Docking Spine
  const plinth = makeMesh(new CylinderGeometry(0.38, 0.42, 0.064, 28), mats.darkAnodized);
  plinth.position.set(0, 0.032, 0);
  g.add(plinth);

  const deckPad = makeMesh(new CylinderGeometry(0.34, 0.35, 0.016, 28), mats.whiteShell);
  deckPad.position.set(0, 0.070, 0);
  g.add(deckPad);

  const dockRing = makeMesh(new TorusGeometry(0.355, 0.010, 5, 24).rotateX(Math.PI / 2), mats.cyanAccentEmissive, false, false);
  dockRing.position.set(0, 0.074, 0);
  g.add(dockRing);

  const rearSpine = makeMesh(new BoxGeometry(0.14, 1.54, 0.065), mats.titaniumFrame);
  rearSpine.position.set(0, 0.84, -0.26);
  g.add(rearSpine);

  // 2. Bulky Lofted Pressurized HUT (Hard Upper Torso) & Lower Waist Brief (NO flat box!)
  const torso = buildLoftedGarment(
    [
      { c: [0, 0.78, suitZ], rx: 0.215, rz: 0.155 },
      { c: [0, 0.87, suitZ], rx: 0.228, rz: 0.168 },
      { c: [0, 0.94, suitZ], rx: 0.214, rz: 0.162 },
      { c: [0, 1.02, suitZ + 0.008], rx: 0.236, rz: 0.180 },
      { c: [0, 1.15, suitZ + 0.014], rx: 0.262, rz: 0.198 },
      { c: [0, 1.29, suitZ + 0.010], rx: 0.272, rz: 0.196 },
      { c: [0, 1.40, suitZ], rx: 0.238, rz: 0.172 },
      { c: [0, 1.46, suitZ - 0.008], rx: 0.156, rz: 0.144 },
    ],
    20,
    mats.whiteShell,
  );
  g.add(torso);

  // Soft accordion-pleated fabric waist mobility folds (3 sculpted ribs)
  for (let i = 0; i < 3; i++) {
    const wy = 0.89 + i * 0.036;
    const pleat = buildLoftedGarment(
      [
        { c: [0, wy, suitZ], rx: 0.224, rz: 0.166 },
        { c: [0, wy + 0.017, suitZ], rx: 0.238, rz: 0.178 },
        { c: [0, wy + 0.032, suitZ], rx: 0.222, rz: 0.164 },
      ],
      20,
      i === 1 ? mats.compositeWall : mats.titaniumFrame,
    );
    g.add(pleat);
  }

  // Sculpted Chest DCM (Display & Control Module) + Switches + Curved O2/Coolant Umbilical Hoses
  const dcmShell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.24, 0.19, 0.034), {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).translate(0, 0, -0.044),
    mats.whiteShell,
  );
  dcmShell.position.set(0, 1.22, suitZ + 0.198);
  dcmShell.rotation.x = -0.14;
  g.add(dcmShell);

  const dcmFace = makeMesh(new BoxGeometry(0.18, 0.082, 0.022), mats.darkAnodized);
  dcmFace.position.set(0, 1.245, suitZ + 0.252);
  dcmFace.rotation.x = -0.14;
  g.add(dcmFace);

  const dcmReadout = makeMesh(new BoxGeometry(0.125, 0.024, 0.008), mats.cyanAccentEmissive, false, false);
  dcmReadout.position.set(0, 1.252, suitZ + 0.266);
  dcmReadout.rotation.x = -0.14;
  g.add(dcmReadout);

  for (const [vx, mat] of [
    [-0.062, accentMat],
    [0.062, mats.crimsonSafety],
  ] as const) {
    const knob = makeMesh(new CylinderGeometry(0.018, 0.020, 0.026, 12).rotateX(Math.PI / 2), mat);
    knob.position.set(vx, 1.168, suitZ + 0.256);
    g.add(knob);
  }

  // Twin curved corrugated oxygen/LCVG umbilical hoses wrapping cleanly from DCM into PLSS backpack
  for (const sx of [-1, 1] as const) {
    const hoseCurve = new CatmullRomCurve3([
      new Vector3(sx * 0.088, 1.14, suitZ + 0.22),
      new Vector3(sx * 0.225, 1.07, suitZ + 0.15),
      new Vector3(sx * 0.245, 1.06, suitZ - 0.10),
    ]);
    g.add(makeMesh(new TubeGeometry(hoseCurve, 16, 0.017, 10, false), mats.titaniumFrame));
  }

  // 3. Bulky High-Shouldered Rear-Entry PLSS Life-Support Backpack + SOP O2 Tanks + UHF Whip
  const plss = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.44, 0.60, 0.075), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.020,
      bevelSegments: 3,
    }).translate(0, 0, -0.11),
    mats.whiteShell,
  );
  plss.position.set(0, 1.28, suitZ - 0.22);
  g.add(plss);

  const plssCrown = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.38, 0.14, 0.04), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
    }).translate(0, 0, -0.09),
    mats.compositeWall,
  );
  plssCrown.position.set(0, 1.62, suitZ - 0.21);
  g.add(plssCrown);

  for (const ox of [-0.125, 0.125]) {
    const sopCap = makeMesh(new CylinderGeometry(0.056, 0.062, 0.12, 16), mats.titaniumFrame);
    sopCap.position.set(ox, 1.70, suitZ - 0.21);
    g.add(sopCap);
  }
  const uhfWhip = makeMesh(new CylinderGeometry(0.006, 0.008, 0.34, 8), mats.darkAnodized);
  uhfWhip.position.set(-0.18, 1.82, suitZ - 0.25);
  g.add(uhfWhip);

  // 4. Bulky Lofted Pressurized Legs, Accordion Knee Bellows & Heavy Mars Regolith Boots
  for (const sx of [-1, 1] as const) {
    g.add(
      buildPressurizedLimb([sx * 0.125, 0.82, suitZ], [sx * 0.145, 0.54, suitZ + 0.014], 0.114, 0.096, 16, mats.whiteShell, 1.10),
      buildPressurizedLimb([sx * 0.144, 0.55, suitZ + 0.016], [sx * 0.146, 0.42, suitZ + 0.018], 0.096, 0.092, 16, mats.compositeWall, 1.04, 3),
      buildPressurizedLimb([sx * 0.146, 0.43, suitZ + 0.014], [sx * 0.152, 0.20, suitZ + 0.008], 0.094, 0.084, 16, mats.whiteShell, 1.10),
    );

    // Outer thigh mission stripe & utility pocket
    const thighPatch = makeMesh(new BoxGeometry(0.022, 0.16, 0.068), accentMat);
    thighPatch.position.set(sx * 0.242, 0.68, suitZ + 0.012);
    g.add(thighPatch);

    // Sculpted knee pad bumper
    const kneePad = makeMesh(new BoxGeometry(0.095, 0.095, 0.024), mats.darkAnodized);
    kneePad.position.set(sx * 0.146, 0.485, suitZ + 0.114);
    g.add(kneePad);

    // Heavy Martian Regolith EVA Boot: lugged dark sole + lofted padded boot + instep gaiter strap
    const sole = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.156, 0.285, 0.056), {
        depth: 0.044,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    sole.position.set(sx * 0.152, 0.122, suitZ + 0.048);
    g.add(sole);

    g.add(
      buildPressurizedLimb(
        [sx * 0.152, 0.174, suitZ - 0.032],
        [sx * 0.152, 0.156, suitZ + 0.146],
        0.082,
        0.066,
        14,
        mats.whiteShell,
        1.12,
      ),
    );

    const strap = makeMesh(new BoxGeometry(0.154, 0.028, 0.095), accentMat);
    strap.position.set(sx * 0.152, 0.200, suitZ + 0.048);
    g.add(strap);
  }

  // 5. Articulated Puffy Arms, Shoulder Scye Bearings, Elbow Bellows & Phase VI EVA Gloves
  for (const sx of [-1, 1] as const) {
    g.add(
      // Angled shoulder scye bearing & mission band
      buildPressurizedLimb([sx * 0.228, 1.33, suitZ], [sx * 0.298, 1.27, suitZ + 0.008], 0.104, 0.096, 16, mats.whiteShell, 1.08),
      buildPressurizedLimb([sx * 0.288, 1.278, suitZ + 0.008], [sx * 0.314, 1.224, suitZ + 0.012], 0.098, 0.092, 16, accentMat, 1.02),
      // Puffy upper arm sleeve
      buildPressurizedLimb([sx * 0.310, 1.23, suitZ + 0.012], [sx * 0.365, 1.075, suitZ + 0.024], 0.092, 0.082, 16, mats.whiteShell, 1.10),
      // Soft accordion-pleated elbow bellows
      buildPressurizedLimb([sx * 0.360, 1.088, suitZ + 0.022], [sx * 0.378, 0.992, suitZ + 0.048], 0.082, 0.078, 16, mats.compositeWall, 1.04, 3),
      // Slightly forward-angled forearm + metallic wrist disconnect cuff
      buildPressurizedLimb([sx * 0.376, 1.002, suitZ + 0.046], [sx * 0.402, 0.858, suitZ + 0.118], 0.079, 0.068, 16, mats.whiteShell, 1.08),
      buildPressurizedLimb([sx * 0.400, 0.866, suitZ + 0.114], [sx * 0.408, 0.832, suitZ + 0.130], 0.071, 0.069, 16, mats.titaniumFrame, 1.02),
      // Phase VI insulated EVA glove mitt + articulated opposing thumb
      buildPressurizedLimb([sx * 0.408, 0.836, suitZ + 0.128], [sx * 0.416, 0.728, suitZ + 0.164], 0.068, 0.052, 14, mats.darkAnodized, 1.10),
      buildPressurizedLimb([sx * 0.390, 0.812, suitZ + 0.142], [sx * 0.352, 0.758, suitZ + 0.184], 0.028, 0.021, 10, mats.titaniumFrame, 1.06),
    );
  }

  // 6. Authentic NASA EVVA Helmet seated directly on the HUT neck collar
  const helmet = buildRealEvaHelmet(mats, accentMat, true);
  helmet.position.set(0, 1.455, suitZ - 0.008);
  g.add(helmet);

  return g;
}
