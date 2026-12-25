import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import {
  addButterheadLettuce,
  addDwarfPepperBush,
  addFloweringZinnia,
  addRedSwissChard,
  addTrellisedTomatoVine,
  type BotanicalPalette,
  type CropSpecies,
} from "./botany-flora";

export { createBotanicalPalette, type BotanicalPalette, type CropSpecies } from "./botany-flora";

/** Build a dense DLR EDEN ISS polypropylene pull-out crop tray sitting strictly atop y = 0. */
function buildCropTrayCluster(
  mats: CoreAerospaceMaterials,
  flora: BotanicalPalette,
  species: CropSpecies,
): Group {
  const g = new Group();

  // Molded slate-gray industrial polypropylene grow tray (matches EDEN ISS reference!)
  const trayOuter = makeMesh(new BoxGeometry(0.62, 0.064, 0.56), flora.trayPoly);
  trayOuter.position.set(0, 0.032, 0);
  g.add(trayOuter);

  const rim = makeMesh(new BoxGeometry(0.64, 0.012, 0.58), mats.titaniumFrame, false, true);
  rim.position.set(0, 0.062, 0);
  g.add(rim);

  const bed = makeMesh(new BoxGeometry(0.56, 0.014, 0.50), flora.soil, false, true);
  bed.position.set(0, 0.065, 0);
  g.add(bed);

  // Subtle metallic label plate on front tray rim
  const labelTag = makeMesh(new BoxGeometry(0.14, 0.024, 0.008), mats.whiteShell, false, true);
  labelTag.position.set(-0.18, 0.036, 0.284);
  g.add(labelTag);

  if (species === "wheat") {
    for (let ix = -2; ix <= 2; ix++) {
      for (let iz = -2; iz <= 2; iz++) {
        const h = 0.21 + ((Math.abs(ix * 7 + iz * 5) % 4) * 0.030);
        const tilt = ((ix + iz) % 3 - 1) * 0.12;
        const px = ix * 0.098;
        const pz = iz * 0.088;
        const stalk = makeMesh(new CylinderGeometry(0.005, 0.008, h, 5), flora.wheat);
        stalk.position.set(px, 0.068 + h / 2, pz);
        stalk.rotation.z = tilt;
        g.add(stalk);

        const ear = makeMesh(new CylinderGeometry(0.010, 0.007, 0.062, 5), flora.wheatEar);
        ear.position.set(px - Math.sin(tilt) * (h * 0.54), 0.068 + h + 0.024, pz);
        ear.rotation.z = tilt * 1.4;
        g.add(ear);
      }
    }
    return g;
  }

  // Dense 8-plant staggered matrix so foliage overflows tray edges naturally
  const positions: Array<[number, number, number]> = [
    [-0.20, -0.13, 1],
    [-0.06, -0.14, 2],
    [0.08, -0.12, 3],
    [0.21, -0.13, 4],
    [-0.19, 0.11, 5],
    [-0.05, 0.13, 6],
    [0.09, 0.12, 7],
    [0.21, 0.10, 8],
  ];

  for (const [px, pz, seed] of positions) {
    if (species === "lettuce") addButterheadLettuce(g, flora, px, 0.068, pz, 1.04, seed);
    else if (species === "kale") addRedSwissChard(g, flora, px, 0.068, pz, 1.02, seed);
    else if (species === "tomato") addTrellisedTomatoVine(g, flora, px, 0.068, pz, 0.96, seed);
    else if (species === "pepper") addDwarfPepperBush(g, flora, px, 0.068, pz, 1.04, seed);
    else addFloweringZinnia(g, flora, px, 0.068, pz, 0.98, seed);
  }

  return g;
}

/**
 * HERO 1 — Authentic DLR EDEN ISS Antarctica Open 80/20 Extruded Aluminum Hydroponic Rack.
 * Replaces solid white coffin slabs with airy aluminum T-slot skeletal framing, rear slotted
 * ventilation plenums, vertical irrigation manifolds with crimson valves & timelapse dome camera.
 * Shelf surfaces stay strictly at y = 0.31, 0.95, 1.59 m to preserve Chapter 3 dynamic trays.
 */
export function buildHydroponicGrowTower(
  mats: CoreAerospaceMaterials,
  flora: BotanicalPalette,
  crops: [CropSpecies, CropSpecies, CropSpecies, CropSpecies, CropSpecies, CropSpecies],
  skipRightMiddleForMission = false,
): Group {
  const g = new Group();
  g.name = "nw02_hydroponic_grow_tower";

  // Low-profile dark-anodized drainage plinth frame
  const plinth = makeMesh(new BoxGeometry(1.56, 0.048, 0.68), mats.darkAnodized);
  plinth.position.set(0, 0.024, 0);
  g.add(plinth);

  // 4 open extruded 80/20 aluminum vertical posts (airy sightlines, NO solid side walls!)
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [-0.30, 0.30]) {
      const post = makeMesh(new BoxGeometry(0.044, 2.20, 0.044), mats.titaniumFrame);
      post.position.set(sx, 1.12, sz);
      g.add(post);

      const foot = makeMesh(new BoxGeometry(0.084, 0.024, 0.084), mats.darkAnodized);
      foot.position.set(sx, 0.056, sz);
      g.add(foot);
    }

    // Open side cross-rails tying front/back posts at each tier + top header
    for (const ry of [0.29, 0.93, 1.57, 2.18]) {
      const sideRail = makeMesh(new BoxGeometry(0.036, 0.036, 0.60), mats.titaniumFrame);
      sideRail.position.set(sx, ry, 0);
      g.add(sideRail);
    }

    // Vertical white/aluminum irrigation manifold pipe + crimson shutoff valves on outer sides
    const pipeX = sx + (sx < 0 ? -0.046 : 0.046);
    const pipe = makeMesh(new CylinderGeometry(0.014, 0.014, 2.04, 10), mats.whiteShell);
    pipe.position.set(pipeX, 1.10, -0.14);
    g.add(pipe);

    for (const vy of [0.46, 1.10, 1.74]) {
      const valveBody = makeMesh(new CylinderGeometry(0.020, 0.020, 0.038, 10), mats.darkAnodized);
      valveBody.position.set(pipeX, vy, -0.14);
      g.add(valveBody);
      const handle = makeMesh(new BoxGeometry(0.056, 0.012, 0.014), mats.crimsonSafety);
      handle.position.set(pipeX + (sx < 0 ? -0.024 : 0.024), vy, -0.11);
      g.add(handle);
    }
  }

  // Open top 80/20 aluminum truss header bars
  for (const tz of [-0.30, 0.30]) {
    const topBar = makeMesh(new BoxGeometry(1.52, 0.044, 0.044), mats.titaniumFrame);
    topBar.position.set(0, 2.20, tz);
    g.add(topBar);
  }
  const topCrown = makeMesh(new BoxGeometry(1.44, 0.028, 0.22), mats.whiteShell);
  topCrown.position.set(0, 2.21, 0);
  g.add(topCrown);

  // Small EDEN ISS timelapse dome camera clipped to front-left upright
  const camBase = makeMesh(new CylinderGeometry(0.034, 0.038, 0.026, 14).rotateZ(Math.PI / 2), mats.whiteShell);
  camBase.position.set(-0.70, 1.78, 0.30);
  g.add(camBase);
  const camDome = makeMesh(new SphereGeometry(0.026, 8, 5), mats.darkAnodized);
  camDome.position.set(-0.68, 1.78, 0.30);
  g.add(camDome);

  const shelfTops = [0.31, 0.95, 1.59] as const;
  const lightBaseYs = [0.875, 1.515, 2.135] as const;

  shelfTops.forEach((sy, tierIdx) => {
    // Slim aluminum cantilevered tray deck & rear slotted white ventilation plenum
    const deck = makeMesh(new BoxGeometry(1.44, 0.032, 0.60), mats.titaniumFrame);
    deck.position.set(0, sy - 0.016, 0);
    g.add(deck);

    const plenum = makeMesh(new BoxGeometry(1.42, 0.13, 0.026), mats.whiteShell, false, true);
    plenum.position.set(0, sy + 0.18, -0.295);
    g.add(plenum);
    plenum.material = mats.gratingMetal;

    // Extruded horticultural LED fixture bar with anodized heatsink + warm-magenta lens
    const ly = lightBaseYs[tierIdx]!;
    const heatsink = makeMesh(new BoxGeometry(1.36, 0.024, 0.14), mats.darkAnodized, false, true);
    heatsink.position.set(0, ly, 0);
    g.add(heatsink);
    const lens = makeMesh(new BoxGeometry(1.32, 0.025, 0.15), mats.horticultureEmissive, false, false);
    lens.position.set(0, ly - 0.025, 0);
    g.add(lens);

    const leftCrop = buildCropTrayCluster(mats, flora, crops[tierIdx * 2]!);
    leftCrop.position.set(-0.35, sy, 0);
    g.add(leftCrop);

    const skipRight = skipRightMiddleForMission && tierIdx === 1;
    if (!skipRight) {
      const rightCrop = buildCropTrayCluster(mats, flora, crops[tierIdx * 2 + 1]!);
      rightCrop.position.set(0.35, sy, 0);
      g.add(rightCrop);
    }
  });

  return g;
}

/**
 * HERO 2 — Subnautica: Below Zero Architectural Framed Polyculture Growbed with lush foliage.
 */
export function buildRaisedBotanicalIsland(
  mats: CoreAerospaceMaterials,
  flora: BotanicalPalette,
  width = 1.48,
  depth = 0.84,
): Group {
  const g = new Group();

  // Stepped dark-anodized aerospace plinth with beveled titanium corner bumpers
  const shoe = makeMesh(new BoxGeometry(width + 0.04, 0.075, depth + 0.04), mats.darkAnodized);
  shoe.position.set(0, 0.0375, 0);
  g.add(shoe);

  const tub = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(width, depth, 0.10), {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  tub.position.set(0, 0.64, 0);
  g.add(tub);

  // Machined dark-anodized & satin-titanium perimeter growbed collar (replaces thick beige lip)
  const rimOuter = createRoundedRectShape(width + 0.05, depth + 0.05, 0.11);
  rimOuter.holes.push(createRoundedRectShape(width - 0.14, depth - 0.14, 0.06));
  const rim = makeMesh(
    new ExtrudeGeometry(rimOuter, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  rim.position.set(0, 0.70, 0);
  g.add(rim);

  for (const sx of [-width / 2 + 0.05, width / 2 - 0.05]) {
    for (const sz of [-depth / 2 + 0.05, depth / 2 - 0.05]) {
      const bumper = makeMesh(new CylinderGeometry(0.030, 0.034, 0.62, 12), mats.titaniumFrame);
      bumper.position.set(sx, 0.36, sz);
      g.add(bumper);
    }
  }

  const soil = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(width - 0.12, depth - 0.12, 0.06), {
      depth: 0.024,
      bevelEnabled: false,
    }).rotateX(Math.PI / 2),
    flora.soil,
    false,
    true,
  );
  soil.position.set(0, 0.672, 0);
  g.add(soil);

  // Subtle stainless micro-drip manifold & crimson valve at right end
  const dripCurve = new CatmullRomCurve3([
    new Vector3(-(width * 0.38), 0.692, 0),
    new Vector3(0, 0.694, 0.01),
    new Vector3(width * 0.38, 0.692, 0),
  ]);
  g.add(makeMesh(new TubeGeometry(dripCurve, 12, 0.008, 6, false), mats.titaniumFrame));
  const dripValve = makeMesh(new TorusGeometry(0.022, 0.005, 6, 12), mats.crimsonSafety);
  dripValve.position.set(width * 0.42, 0.715, 0);
  g.add(dripValve);

  // Dense multi-height overlapping botanical meadow (zero sparse plastic sticks!)
  const cols = Math.max(4, Math.round(width / 0.28));
  for (let i = 0; i < cols; i++) {
    const px = -((cols - 1) / 2) * 0.25 + i * 0.25;
    if (i % 2 === 0) addTrellisedTomatoVine(g, flora, px, 0.672, -0.17, 1.10, i * 3 + 1);
    else addRedSwissChard(g, flora, px, 0.672, -0.17, 1.24, i * 3 + 2);

    if (i % 3 === 0) addButterheadLettuce(g, flora, px, 0.672, 0.16, 1.28, i * 5 + 1);
    else if (i % 3 === 1) addDwarfPepperBush(g, flora, px, 0.672, 0.16, 1.18, i * 5 + 2);
    else addFloweringZinnia(g, flora, px, 0.672, 0.16, 1.15, i * 5 + 3);
  }

  return g;
}

/** HERO 3 — Greenhouse Botany Counter Props: seedling propagation dome, reagent bottles & carafe. */
export function buildGreenhouseCounterProps(
  mats: CoreAerospaceMaterials,
  flora: BotanicalPalette,
): Group {
  const g = new Group();
  g.name = "nw02_botany_lab_props";

  const tray = makeMesh(new BoxGeometry(0.46, 0.045, 0.30), flora.trayPoly);
  tray.position.set(0, 0.0225, -0.42);
  g.add(tray);

  const traySoil = makeMesh(new BoxGeometry(0.42, 0.012, 0.26), flora.soil, false, true);
  traySoil.position.set(0, 0.048, -0.42);
  g.add(traySoil);

  for (const sx of [-0.12, 0.0, 0.12]) {
    for (const sz of [-0.47, -0.37]) {
      addButterheadLettuce(g, flora, sx, 0.052, sz, 0.44, Math.round((sx + sz) * 10));
    }
  }
  const dome = makeMesh(new BoxGeometry(0.44, 0.16, 0.28), mats.cupolaGlass, false, false);
  dome.position.set(0, 0.125, -0.42);
  g.add(dome);

  const bottles: Array<[number, number, number, Material]> = [
    [-0.14, 0.10, 0.18, mats.goldAnodized],
    [-0.04, 0.16, 0.15, mats.waterBladder],
    [0.06, 0.08, 0.20, mats.whiteShell],
  ];
  for (const [bx, bz, bh, bmat] of bottles) {
    const body = makeMesh(new CylinderGeometry(0.032, 0.034, bh, 14), bmat);
    body.position.set(bx, bh / 2, bz);
    g.add(body);
    const cap = makeMesh(new CylinderGeometry(0.018, 0.020, 0.026, 12), mats.darkAnodized);
    cap.position.set(bx, bh + 0.013, bz);
    g.add(cap);
  }

  const carafe = makeMesh(new CylinderGeometry(0.062, 0.078, 0.20, 18), mats.titaniumFrame);
  carafe.position.set(0.04, 0.10, 0.44);
  g.add(carafe);
  const spout = makeMesh(new CylinderGeometry(0.010, 0.016, 0.22, 10), mats.titaniumFrame);
  spout.position.set(-0.04, 0.14, 0.56);
  spout.rotation.x = 0.72;
  g.add(spout);

  return g;
}
