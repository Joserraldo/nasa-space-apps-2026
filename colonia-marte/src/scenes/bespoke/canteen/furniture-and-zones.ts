import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createChamferedRectShape, makeMesh } from "../geometry";
import type { CanteenPalette } from "./canteen-materials";
import type { CanteenMountSpec } from "./props-loader";
import type { CanteenScreens } from "./screens";

function putBox(
  g: Group,
  w: number,
  h: number,
  d: number,
  mat: Material,
  x: number,
  y: number,
  z: number,
  cast = false,
  recv = true,
): void {
  const m = makeMesh(new BoxGeometry(w, h, d), mat, cast, recv);
  m.position.set(x, y, z);
  g.add(m);
}

/**
 * Zone 1 (North): Illuminated NW-02 Harvest Pantry Fridge, Hydration Counter, Serving Island,
 * & Suspended Translucent Holo Menu + Base Systems Interfaces (Zero adult jargon!).
 */
export function buildPantryAndHoloZone(
  pal: CanteenPalette,
  screens: CanteenScreens,
  mountSpecs: CanteenMountSpec[],
): Group {
  const g = new Group();
  g.name = "canteen_pantry_and_holo";

  // A) Illuminated Open-Front Fresh-Harvest Glass Pantry Fridge (x = 4.65..6.35, z = 0.44)
  // A cedar-lined harvest alcove with a continuous canopy and inset light.
  putBox(g, 5.35, 2.47, 0.07, pal.warmBirchMat, 7.17, 1.235, 0.065);
  putBox(g, 5.62, 0.15, 1.06, pal.alLiDarkMat, 7.17, 2.55, 0.58);
  putBox(g, 5.35, 0.04, 0.08, pal.ledCircadianMat, 7.17, 2.46, 1.00);
  for (const x of [4.48, 9.86]) {
    putBox(g, 0.17, 2.48, 0.82, pal.alLiDarkMat, x, 1.24, 0.51);
    putBox(g, 0.04, 1.75, 0.03, pal.ledAmberAccentMat, x, 1.35, 0.93);
  }
  const fx = 5.48;
  const fz = 0.44;
  // Open 5-sided outer structural cabinet (back, left/right sidewalls, top canopy & lower chiller base — NO solid front!)
  putBox(g, 1.66, 2.04, 0.08, pal.alLiDarkMat, fx, 1.02, fz - 0.30, true, true);
  putBox(g, 0.09, 2.04, 0.68, pal.alLiDarkMat, fx - 0.785, 1.02, fz, true, true);
  putBox(g, 0.09, 2.04, 0.68, pal.alLiDarkMat, fx + 0.785, 1.02, fz, true, true);
  putBox(g, 1.66, 0.10, 0.68, pal.alLiDarkMat, fx, 1.99, fz, true, true);
  // Lower sealed chiller base (y = 0..0.78)
  putBox(g, 1.50, 0.78, 0.64, pal.alLiDarkMat, fx, 0.39, fz, true, true);
  putBox(g, 1.42, 0.62, 0.04, pal.nomexWallMat, fx, 0.42, fz + 0.32, false, true);
  putBox(g, 0.44, 0.026, 0.036, pal.brushedSteelMat, fx, 0.64, fz + 0.35, false, true);
  // Bright white inner display backing & sidewalls + glowing green/white grow bars illuminating crates!
  putBox(g, 1.48, 1.16, 0.03, pal.alLiDarkMat, fx, 1.36, fz - 0.24, false, true);
  putBox(g, 1.44, 0.026, 0.045, pal.ledGreenGrowMat, fx, 1.92, fz + 0.26, false, false);
  putBox(g, 1.44, 0.022, 0.045, pal.ledCircadianMat, fx, 1.92, fz - 0.06, false, false);
  putBox(g, 1.44, 0.020, 0.040, pal.ledGreenGrowMat, fx, 1.36, fz + 0.26, false, false);
  // Two sturdy brushed-steel showcase shelves holding sculpted Blender NW-02 Harvest Crates!
  putBox(g, 1.48, 0.036, 0.56, pal.brushedSteelMat, fx, 0.82, fz + 0.02, false, true);
  putBox(g, 1.48, 0.036, 0.56, pal.brushedSteelMat, fx, 1.38, fz + 0.02, false, true);
  // Crystal clear showcase glass front with slim stainless door handles
  const fridgeGlass = makeMesh(new PlaneGeometry(1.48, 1.14), pal.glassClearMat, false, false);
  fridgeGlass.position.set(fx, 1.37, fz + 0.33);
  g.add(fridgeGlass);
  putBox(g, 0.020, 0.42, 0.032, pal.brushedSteelMat, fx - 0.05, 1.37, fz + 0.35, false, false);
  putBox(g, 0.020, 0.42, 0.032, pal.brushedSteelMat, fx + 0.05, 1.37, fz + 0.35, false, false);

  // Mount two sculpted Blender Harvest Crates (fresh lettuce + cherry tomatoes) visibly gleaming inside!
  mountSpecs.push(
    { asset: "harvest-crate", position: [fx - 0.35, 0.838, fz + 0.04], rotationY: 0.05, scale: 1.0 },
    { asset: "harvest-crate", position: [fx + 0.35, 0.838, fz + 0.04], rotationY: -0.05, scale: 1.0 },
  );

  // A painted panorama gives the kitchen a sense of place at the cost of two triangles.
  const fresco = makeMesh(new PlaneGeometry(2.56,1.44), screens.holoMenuBoardMat, false, false);
  fresco.position.set(2.88,1.65,0.14);
  g.add(fresco);
  // B) Center Hydration & Meal Counter (x = 6.65..9.55, z = 0.44, top y = 0.92)
  const hx = 8.12;
  putBox(g, 2.86, 0.86, 0.68, pal.alLiDarkMat, hx, 0.43, fz, true, true);
  putBox(g, 2.74, 0.68, 0.04, pal.nomexWallMat, hx, 0.46, fz + 0.34, false, true);
  putBox(g, 2.80, 0.022, 0.022, pal.ledCyanAccentMat, hx, 0.08, fz + 0.35, false, false);
  putBox(g, 2.92, 0.060, 0.74, pal.brushedSteelMat, hx, 0.89, fz + 0.02, true, true);

  // Mount sculpted Blender Space Hydration & Warm Meal Dispenser on the counter!
  mountSpecs.push({ asset: "dispenser", position: [7.42, 0.920, fz + 0.04], rotationY: 0.0, scale: 1.08 });
  // A row of edible herbs beside the water dispenser.
  putBox(g, 1.06, 0.19, 0.39, pal.alLiDarkMat, 8.82, 1.015, 0.49);
  putBox(g, 1.09, 0.025, 0.41, pal.warmBirchMat, 8.82, 1.11, 0.49);
  for (let i = 0; i < 12; i++) {
    const leaf = makeMesh(new SphereGeometry(0.072, 5, 3), pal.herbMat, false, true);
    leaf.scale.set(0.8, 1.6 + (i % 3) * 0.28, 0.48);
    leaf.rotation.z = Math.sin(i * 1.65) * 0.82;
    leaf.position.set(8.38 + i * 0.08, 1.20, 0.48 + (i%2) * 0.075);
    g.add(leaf);
  }
  // Floating Translucent Holo Systems Gauge mounted cleanly above the Hydration Station
  putBox(g, 0.032, 0.36, 0.032, pal.alLiMidMat, 8.06, 1.79, 0.14, false, true);
  putBox(g, 0.032, 0.36, 0.032, pal.alLiMidMat, 9.22, 1.79, 0.14, false, true);
  const sysHolo = makeMesh(new PlaneGeometry(1.49, 0.745), screens.holoSystemsGaugeMat, false, false);
  sysHolo.position.set(8.64, 1.79, 0.22);
  g.add(sysHolo);

  // C) Main Suspended Translucent Holo Menu Board (East-North bay, x = 12.15, y = 1.82)
  const mx = 12.15;
  putBox(g, 0.042, 1.38, 0.042, pal.alLiDarkMat, mx - 1.05, 2.52, 0.20, false, true);
  putBox(g, 0.042, 1.38, 0.042, pal.alLiDarkMat, mx + 1.05, 2.52, 0.20, false, true);
  putBox(g, 2.48, 0.048, 0.065, pal.alLiMidMat, mx, 2.54, 0.22, false, true);
  putBox(g, 2.26, 0.018, 0.022, pal.ledCyanAccentMat, mx, 2.505, 0.24, false, false);
  const menuHolo = makeMesh(new PlaneGeometry(2.44, 1.37), screens.holoMenuBoardMat, false, false);
  menuHolo.position.set(mx, 1.82, 0.24);
  g.add(menuHolo);

  // Clean low crew credenza beneath the Holo Menu Board
  putBox(g, 2.44, 0.78, 0.56, pal.alLiDarkMat, mx, 0.39, 0.38, true, true);
  putBox(g, 2.34, 0.62, 0.04, pal.nomexWallMat, mx, 0.42, 0.66, false, true);
  putBox(g, 2.50, 0.055, 0.62, pal.warmBirchMat, mx, 0.808, 0.39, true, true);

  // D) Clean Front Serving Island (x = 7.35, z = 2.50, top y = 0.92 — connects directly to C3 harvest!)
  const ix = 7.35;
  const iz = 2.50;
  const islandBaseGeo = new ExtrudeGeometry(createChamferedRectShape(2.74, 0.72, 0.10), {
    depth: 0.86,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const islandBase = makeMesh(islandBaseGeo, pal.alLiDarkMat, true, true);
  islandBase.position.set(ix, 0.86, iz);
  g.add(islandBase);
  // Warm biophilic birch front inlay + crisp cyan toe-kick LED
  putBox(g, 2.36, 0.56, 0.035, pal.warmBirchMat, ix, 0.48, iz + 0.365, false, true);
  putBox(g, 2.48, 0.022, 0.022, pal.ledCyanAccentMat, ix, 0.08, iz + 0.37, false, false);
  const islandTopGeo = new ExtrudeGeometry(createChamferedRectShape(2.86, 0.84, 0.12), {
    depth: 0.060,
    bevelEnabled: false,
  }).rotateX(Math.PI / 2);
  const islandTop = makeMesh(islandTopGeo, pal.plinthTopMat, true, true);
  islandTop.position.set(ix, 0.920, iz);
  g.add(islandTop);

  // Recessed intake, two guides, and the same leaf motif as the mural.
  putBox(g, 1.48, 0.018, 0.75, pal.alLiDarkMat, ix, 0.929, iz);
  for (const side of [-1,1]) {
    putBox(g, 0.042, 0.028, 0.74, pal.ledGreenGrowMat, ix + side*0.65, 0.95, iz);
    putBox(g, 0.25, 0.036, 0.04, pal.ledAmberAccentMat, ix+side*0.91, 0.50, iz+0.39);
  }
  const label = makeMesh(new PlaneGeometry(1.30,0.325), screens.harvestMat, false, false);
  label.position.set(ix,0.48,iz+0.39);
  g.add(label);
  return g;
}

/**
 * Zone 2 (Center-East): Two Chamfered Aerospace & Biophilic Birch Dining Tables seated on
 * Octagonal Plinths, paired with 8 sculpted Blender Chairs & 4 Blender Complete Space Meal Trays!
 */
export function buildDiningZone(pal: CanteenPalette, mountSpecs: CanteenMountSpec[]): Group {
  const g = new Group();
  g.name = "canteen_dining_zone";

  const plinthY = 0.026;
  const tableTopY = plinthY + 0.758; // 0.784 m

  for (const [idx, tx] of ([7.40, 12.20] as const).entries()) {
    const tz = 7.65;
    // Solid chamfered A-frame Al-Li pedestals resting cleanly on the octagonal plinth
    for (const lx of [-0.78, 0.78]) {
      putBox(g, 0.14, 0.71, 0.58, pal.alLiDarkMat, tx + lx, plinthY + 0.355, tz, true, true);
      putBox(g, 0.24, 0.036, 0.78, pal.alLiMidMat, tx + lx, plinthY + 0.018, tz, false, true);
    }
    putBox(g, 1.56, 0.09, 0.14, pal.alLiMidMat, tx, plinthY + 0.64, tz, false, true);

    // Chamfered satin composite tabletop + warm birch center runner
    const topGeo = new ExtrudeGeometry(createChamferedRectShape(2.38, 1.12, 0.14), {
      depth: 0.052,
      bevelEnabled: false,
    }).rotateX(Math.PI / 2);
    const topMesh = makeMesh(topGeo, pal.plinthTopMat, true, true);
    topMesh.position.set(tx, tableTopY, tz);
    g.add(topMesh);
    putBox(g, 2.02, 0.008, 0.30, pal.warmBirchMat, tx, tableTopY + 0.004, tz, false, true);

    // Sleek warm table centerpiece lantern (grounded cleanly at exact center)
    const lampBase = makeMesh(new CylinderGeometry(0.068, 0.078, 0.026, 16), pal.alLiDarkMat, false, true);
    lampBase.position.set(tx, tableTopY + 0.021, tz);
    g.add(lampBase);
    const lampCore = makeMesh(new CylinderGeometry(0.044, 0.048, 0.14, 16), pal.ledCircadianMat, false, false);
    lampCore.position.set(tx, tableTopY + 0.104, tz);
    g.add(lampCore);
    const lampCap = makeMesh(new CylinderGeometry(0.068, 0.064, 0.018, 16), pal.alLiMidMat, false, true);
    lampCap.position.set(tx, tableTopY + 0.180, tz);
    g.add(lampCap);

    // 4 sculpted Blender Ergonomic Aerospace Chairs per table (facing table cleanly!)
    for (const cx of [-0.58, 0.58]) {
      mountSpecs.push(
        { asset: "chair", position: [tx + cx, plinthY, tz - 0.80], rotationY: 0.0, scale: 1.0 },
        { asset: "chair", position: [tx + cx, plinthY, tz + 0.80], rotationY: Math.PI, scale: 1.0 },
      );
    }

    // One sculpted meal tray per table (exact y = tableTopY, ZERO clipping!)
    const sign = idx === 0 ? 1 : -1;
    mountSpecs.push(
      { asset: "food-tray", position: [tx - 0.58 * sign, tableTopY, tz - 0.30], rotationY: 0.04 * sign, scale: 1.0 },
    );
  }

  return g;
}

/**
 * Zone 3 (West): Panoramic Mars Gathering Bay with Smooth Curved Biophilic Bench,
 * Animated Holographic Mars Globe w/ Rotating Concentric Unity-Holo Rings, & Hydroponic Pods w/ Hoses!
 */
export function buildMarsGatheringZone(
  pal: CanteenPalette,
  screens: CanteenScreens,
): { staticGroup: Group; animatedGroup: Group; update: (dt: number) => void } {
  const g = new Group();
  g.name = "canteen_mars_gathering_static";
  const anim = new Group();
  anim.name = "canteen_mars_gathering_anim";

  const plinthY = 0.026;
  const cx = 2.00;
  const cz = 5.00;

  // 1) Smooth concentric curved gathering bench on East side of the West Lounge (faces Mars windows!)
  const makeArcBand = (rIn: number, rOut: number, startA: number, endA: number, height: number, mat: Material, yTop: number) => {
    const s = new Shape();
    s.absarc(0, 0, rOut, startA, endA, false);
    s.absarc(0, 0, rIn, endA, startA, true);
    s.closePath();
    const geo = new ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2);
    const m = makeMesh(geo, mat, true, true);
    m.position.set(cx, yTop, cz);
    g.add(m);
  };
  const a0 = -Math.PI * 0.36;
  const a1 = Math.PI * 0.36;
  // Clean tiered base, warm birch rear accent shell, navy upholstered seat & smooth curved backrest (zero crooked pads!)
  makeArcBand(1.18, 1.72, a0, a1, 0.34, pal.alLiDarkMat, plinthY + 0.34);
  makeArcBand(1.16, 1.62, a0 + 0.02, a1 - 0.02, 0.11, pal.navyFabricMat, plinthY + 0.45);
  makeArcBand(1.62, 1.78, a0, a1, 0.54, pal.warmBirchMat, plinthY + 0.88);
  makeArcBand(1.50, 1.63, a0 + 0.03, a1 - 0.03, 0.42, pal.navyFabricMat, plinthY + 0.86);

  // 2) Circular Brushed-Aluminum Holo-Table projecting the animated Mars Planet & Unity-Holo Rings!
  const hx = 1.90;
  const hz = 5.00;
  const ped = makeMesh(new CylinderGeometry(0.24, 0.34, 0.46, 20), pal.alLiDarkMat, true, true);
  ped.position.set(hx, plinthY + 0.23, hz);
  g.add(ped);
  const topDisc = makeMesh(new CylinderGeometry(0.68, 0.64, 0.06, 28), pal.brushedSteelMat, true, true);
  topDisc.position.set(hx, plinthY + 0.49, hz);
  g.add(topDisc);
  const emitter = makeMesh(new CylinderGeometry(0.28, 0.32, 0.025, 24), pal.ledCyanAccentMat, false, false);
  emitter.position.set(hx, plinthY + 0.53, hz);
  g.add(emitter);

  // Floating translucent Holo Plaque beside the globe
  const marsHud = makeMesh(new PlaneGeometry(0.92, 0.46), screens.holoMarsHudMat, false, false);
  marsHud.position.set(hx + 0.06, plinthY + 1.56, hz - 0.54);
  marsHud.rotation.y = Math.PI * 0.32;
  g.add(marsHud);

  // Animated Holographic Mars Globe + 3 counter-rotating concentric Holo interface rings!
  const holoAnchor = new Group();
  holoAnchor.position.set(hx, plinthY + 1.08, hz);
  const planet = makeMesh(new SphereGeometry(0.26, 16, 10), pal.holoRingAmberMat, false, false);
  const ringOuter = makeMesh(new RingGeometry(0.36, 0.39, 36), pal.holoRingCyanMat, false, false);
  ringOuter.rotation.x = Math.PI * 0.42;
  const ringMid = makeMesh(new TorusGeometry(0.32, 0.008, 5, 24), pal.holoRingAmberMat, false, false);
  ringMid.rotation.set(Math.PI * 0.35, 0.4, 0);
  const ringInner = makeMesh(new RingGeometry(0.43, 0.45, 36, 1, 0, Math.PI * 1.45), pal.holoRingCyanMat, false, false);
  ringInner.rotation.x = Math.PI * 0.5;
  holoAnchor.add(planet, ringOuter, ringMid, ringInner);
  anim.add(holoAnchor);

  // 3) Two Grounded Hydroponic Plant Bio-Pods with floor utility hoses (Sci-Fi Facility Foto 4 signature!)
  for (const [px, pz, hoseZ] of [[1.35, 1.45, 0.20], [1.35, 8.55, 9.80]] as const) {
    // Chamfered white/slate base with horizontal amber/dark stripes
    const podBase = makeMesh(new CylinderGeometry(0.34, 0.38, 0.48, 12), pal.nomexWallMat, true, true);
    podBase.position.set(px, 0.24, pz);
    g.add(podBase);
    const collar = makeMesh(new CylinderGeometry(0.36, 0.36, 0.06, 12), pal.alLiDarkMat, false, true);
    collar.position.set(px, 0.49, pz);
    g.add(collar);
    // Transparent plant growth dome + bright green LED crown ring
    const chamber = makeMesh(new CylinderGeometry(0.31, 0.31, 0.72, 16, 1, true), pal.glassClearMat, false, false);
    chamber.position.set(px, 0.88, pz);
    g.add(chamber);
    const cap = makeMesh(new CylinderGeometry(0.34, 0.34, 0.08, 12), pal.alLiDarkMat, true, true);
    cap.position.set(px, 1.28, pz);
    g.add(cap);
    const growRing = makeMesh(new CylinderGeometry(0.28, 0.28, 0.02, 16), pal.ledGreenGrowMat, false, false);
    growRing.position.set(px, 1.23, pz);
    g.add(growRing);
    // Lush hydroponic foliage mound inside pod
    const soil = makeMesh(new CylinderGeometry(0.27, 0.27, 0.04, 12), pal.alLiDarkMat, false, true);
    soil.position.set(px, 0.52, pz);
    g.add(soil);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const leaf = makeMesh(new SphereGeometry(0.10, 8, 6), pal.herbMat, false, true);
      leaf.scale.set(1.1, 0.55, 0.7);
      leaf.position.set(px + Math.cos(a) * 0.11, 0.64 + (k % 2) * 0.06, pz + Math.sin(a) * 0.11);
      g.add(leaf);
    }
    // Grounded flexible utility hose snaking cleanly from pod base to wall service grate!
    const hoseCurve = new CatmullRomCurve3([
      new Vector3(px, 0.14, pz + (hoseZ < pz ? -0.34 : 0.34)),
      new Vector3(px + 0.18, 0.025, (pz + hoseZ) * 0.5),
      new Vector3(px + 0.05, 0.025, hoseZ),
    ]);
    g.add(makeMesh(new TubeGeometry(hoseCurve, 8, 0.022, 6, false), pal.cableDarkMat, false, true));
  }

  let t = 0;
  const update = (dt: number) => {
    t += dt;
    planet.rotation.y = t * 0.32;
    ringOuter.rotation.z = t * 0.45;
    ringMid.rotation.z = -t * 0.62;
    ringInner.rotation.z = t * 0.28;
    holoAnchor.position.y = plinthY + 1.08 + Math.sin(t * 1.4) * 0.022;
  };

  return { staticGroup: g, animatedGroup: anim, update };
}
