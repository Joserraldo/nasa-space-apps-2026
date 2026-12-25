import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Shape, SphereGeometry } from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/** Sculpted Octagonal Pearl-White Habitat Planter with organic branching broadleaf ficus & herbs. */
export function buildHydroponicPlanter(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  const base = makeMesh(new CylinderGeometry(0.38, 0.42, 0.07, 8), mats.darkAnodized);
  base.position.set(0, 0.035, 0);
  g.add(base);

  const pot = makeMesh(new CylinderGeometry(0.42, 0.36, 0.40, 8), mats.whiteShell);
  pot.position.set(0, 0.27, 0);
  g.add(pot);

  const rim = makeMesh(new CylinderGeometry(0.45, 0.44, 0.042, 8), mats.warmWoodAccent);
  rim.position.set(0, 0.485, 0);
  g.add(rim);

  const bed = makeMesh(new CylinderGeometry(0.36, 0.36, 0.028, 8), mats.darkAnodized, false, true);
  bed.position.set(0, 0.478, 0);
  g.add(bed);

  // Branching central woody stems supporting layered oval broadleaf foliage (no stiff aloe spikes!)
  const stems: Array<[number, number, number, number, number]> = [
    [0.0, 0.0, 0.42, 0.06, 0.04],
    [-0.10, 0.08, 0.32, 0.28, -0.22],
    [0.11, -0.07, 0.34, -0.24, 0.26],
    [0.07, 0.11, 0.26, -0.32, -0.28],
    [-0.09, -0.10, 0.28, 0.30, 0.24],
  ];
  const broadLeaf = new SphereGeometry(0.088, 8, 6);
  broadLeaf.scale(0.86, 0.24, 1.38);

  stems.forEach(([sx, sz, h, rx, rz], idx) => {
    const stem = makeMesh(new CylinderGeometry(0.008, 0.014, h, 7), mats.warmWoodAccent);
    stem.position.set(sx * 0.5, 0.49 + h * 0.48, sz * 0.5);
    stem.rotation.set(rx, 0, rz);
    g.add(stem);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + idx * 0.9;
      const frac = 0.58 + (k % 2) * 0.34;
      const leaf = makeMesh(broadLeaf, mats.botanyLeaf, true, true);
      leaf.scale.setScalar(0.76 + (k % 3) * 0.14);
      leaf.position.set(
        sx + Math.cos(a) * 0.11,
        0.49 + h * frac,
        sz + Math.sin(a) * 0.11,
      );
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = 0.32 + (k % 2) * 0.18;
      g.add(leaf);
    }
  });
  return g;
}

/** Sculpted rounded pearl-white end cheek matching nw-15 ECLSS pod curves. */
function makeGalleyCheekGeo(): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.76, 0);
  s.quadraticCurveTo(0.84, 0.02, 0.84, 0.12);
  s.lineTo(0.84, 0.72);
  s.quadraticCurveTo(0.84, 0.80, 0.76, 0.80);
  s.lineTo(0, 0.80);
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.0325);
  return geo;
}

/**
 * HERO 2 — Sculpted Pearl-White ISS Galley + NASA Veggie Hydroponic Herb Chambers
 * tucked cleanly inside West viewport bays (zero rib overlap, strictly stepped drawer clearances).
 */
export function buildWestGalleyAndVeggie(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw16_west_galley_veggie";
  const cheekGeo = makeGalleyCheekGeo();

  for (const [zStart, zEnd, doors] of [
    [2.42, 5.38, 3],
    [5.92, 9.38, 4],
  ] as const) {
    const len = zEnd - zStart;
    const zc = (zStart + zEnd) / 2;

    const plinth = makeMesh(new BoxGeometry(0.68, 0.08, len - 0.08), mats.darkAnodized);
    plinth.position.set(0.38, 0.04, zc);
    g.add(plinth);

    // Dark recessed cabinet chassis
    const body = makeMesh(new BoxGeometry(0.70, 0.66, len - 0.14), mats.darkAnodized);
    body.position.set(0.39, 0.41, zc);
    g.add(body);

    // Sculpted rounded pearl-white end cheeks framing each galley bay cleanly
    for (const cz of [zStart + 0.04, zEnd - 0.04]) {
      const cheek = makeMesh(cheekGeo, mats.whiteShell);
      cheek.position.set(0.02, 0.0, cz);
      g.add(cheek);
    }

    // Smooth pearl-white counter deck + Nordic birch bullnose edge
    const counter = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.80, len + 0.02, 0.06), {
        depth: 0.042,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    counter.position.set(0.44, 0.805, zc);
    g.add(counter);

    const woodLip = makeMesh(new BoxGeometry(0.022, 0.040, len - 0.04), mats.warmWoodAccent, false, true);
    woodLip.position.set(0.858, 0.785, zc);
    g.add(woodLip);

    // Rounded pearl-white cabinet doors clearly proud of dark chassis (+16 mm clear, zero Z-fighting)
    const innerLen = len - 0.22;
    const step = innerLen / doors;
    for (let i = 0; i < doors; i++) {
      const cz = zStart + 0.11 + (i + 0.5) * step;
      const door = makeMesh(
        new ExtrudeGeometry(createRoundedRectShape(step - 0.09, 0.54, 0.045), {
          depth: 0.018,
          bevelEnabled: true,
          bevelThickness: 0.006,
          bevelSize: 0.006,
          bevelSegments: 2,
        }).rotateY(Math.PI / 2),
        mats.whiteShell,
      );
      door.position.set(0.752, 0.41, cz);
      g.add(door);

      // Door front sits at 0.752 + 0.018 + 0.006 = 0.776 -> dark recessed handle pocket clearly proud at 0.783
      const pocket = makeMesh(new BoxGeometry(0.012, 0.036, 0.22), mats.darkAnodized, false, true);
      pocket.position.set(0.782, 0.57, cz);
      g.add(pocket);
    }
  }

  // Sculpted ISS Potable Water Rehydration Dispenser Pod (Bay 2 north end)
  const dispPod = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.56, 0.48, 0.07), {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    }).rotateY(Math.PI / 2),
    mats.whiteShell,
  );
  dispPod.position.set(0.18, 1.06, 2.82);
  g.add(dispPod);

  // Pod front flat sits at 0.18 + 0.36 + 0.016 = 0.556 -> dark dispenser alcove proud at 0.568
  const dispFace = makeMesh(new BoxGeometry(0.020, 0.34, 0.40), mats.darkAnodized, false, true);
  dispFace.position.set(0.568, 1.05, 2.82);
  g.add(dispFace);

  for (const [dz, col] of [
    [-0.10, mats.crimsonSafety],
    [0.10, mats.cyanAccentEmissive],
  ] as const) {
    const valve = makeMesh(new CylinderGeometry(0.018, 0.018, 0.036, 12).rotateZ(Math.PI / 2), col);
    valve.position.set(0.594, 1.11, 2.82 + dz);
    g.add(valve);
  }

  // Two sleek rounded NASA Veggie Plant-Growth Mini-Chambers sitting cleanly above counter (y = 0.816)
  for (const vz of [4.25, 7.65]) {
    const frame = new Group();
    frame.position.set(0.46, 0.816, vz);

    const tray = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.48, 0.74, 0.06), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    tray.position.set(0, 0.044, 0);
    frame.add(tray);

    for (const dx of [-0.18, 0.18]) {
      for (const dz of [-0.31, 0.31]) {
        const post = makeMesh(new CylinderGeometry(0.011, 0.011, 0.32, 10), mats.titaniumFrame);
        post.position.set(dx, 0.19, dz);
        frame.add(post);
      }
    }

    const hood = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.48, 0.74, 0.06), {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    hood.position.set(0, 0.368, 0);
    frame.add(hood);

    const growLed = makeMesh(new BoxGeometry(0.32, 0.012, 0.56), mats.horticultureEmissive, false, false);
    growLed.position.set(0, 0.326, 0);
    frame.add(growLed);

    for (const pz of [-0.21, -0.07, 0.07, 0.21]) {
      const tuft = makeMesh(new SphereGeometry(0.080, 10, 8), mats.botanyLeaf);
      tuft.scale.set(1.0, 0.76, 1.0);
      tuft.position.set(0.02, 0.095, pz);
      frame.add(tuft);
    }
    g.add(frame);
  }

  // Magnetic insulated space mugs resting cleanly on counter (top 0.813 -> bottom at 0.815)
  for (const [mz, mat] of [
    [3.48, mats.titaniumFrame],
    [3.68, mats.crimsonSafety],
    [6.45, mats.goldAnodized],
  ] as const) {
    const mug = makeMesh(new CylinderGeometry(0.040, 0.036, 0.11, 14), mat);
    mug.position.set(0.60, 0.870, mz);
    g.add(mug);
  }

  return g;
}
