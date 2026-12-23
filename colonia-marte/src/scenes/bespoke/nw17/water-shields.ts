import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildPressurizedTank } from "../vista-kit";

/**
 * HERO 1 — Sculpted Pearl-White NASA Orion Pressurized Water-Wall Radiation Shield Rack.
 * Molded beveled surround housing 2x3 translucent sapphire HDPE water bladders with strictly stepped
 * strap, valve, and header-placard clearances (ZERO Z-fighting).
 */
export function buildWaterWallShieldRack(
  mats: CoreAerospaceMaterials,
  placardMat: MeshStandardMaterial,
  width = 1.66,
): Group {
  const g = new Group();
  g.name = "nw17_water_wall_shield";
  const innerW = width - 0.16;

  // Molded rounded pearl-white outer armored housing (front flat sits at 0.48 + 0.018 = 0.498)
  const frameOuter = createRoundedRectShape(width, 2.28, 0.14);
  frameOuter.holes.push(createRoundedRectShape(innerW, 1.88, 0.07));
  const housing = makeMesh(
    new ExtrudeGeometry(frameOuter, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    mats.whiteShell,
  );
  housing.position.set(0, 1.14, 0.0);
  g.add(housing);

  // Dark internal recess backwall + central structural mullion + horizontal tier shelves
  const back = makeMesh(new BoxGeometry(innerW + 0.02, 1.92, 0.024), mats.darkAnodized, false, true);
  back.position.set(0, 1.06, 0.024);
  g.add(back);

  const centerPost = makeMesh(new BoxGeometry(0.044, 1.88, 0.42), mats.darkAnodized);
  centerPost.position.set(0, 1.06, 0.24);
  g.add(centerPost);

  for (const sy of [0.74, 1.38]) {
    const shelf = makeMesh(new BoxGeometry(innerW, 0.036, 0.42), mats.darkAnodized);
    shelf.position.set(0, sy, 0.24);
    g.add(shelf);
  }

  // Header placard pod mounted cleanly proud of housing front (0.498 -> bezel at 0.506 -> plane at 0.522)
  const placardW = Math.min(1.22, innerW - 0.12);
  const placardBezel = makeMesh(new BoxGeometry(placardW + 0.06, 0.22, 0.018), mats.darkAnodized, false, true);
  placardBezel.position.set(0, 2.13, 0.506);
  g.add(placardBezel);

  const placard = makeMesh(new PlaneGeometry(placardW, 0.18), placardMat, false, false);
  placard.position.set(0, 2.13, 0.520);
  g.add(placard);

  // 2 columns x 3 tiers of plump beveled translucent pressurized HDPE water-shielding bladders
  const tankW = innerW * 0.43;
  const bladderGeo = new ExtrudeGeometry(createRoundedRectShape(tankW, 0.52, 0.09), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 3,
    curveSegments: 16,
  });
  bladderGeo.translate(0, 0, -0.17);

  const colOffsets = [-innerW * 0.255, innerW * 0.255];
  for (const cx of colOffsets) {
    for (const cy of [0.42, 1.06, 1.70]) {
      // Matte slate ballistic HDPE radiation-water bladder (never neon glowing blue!)
      const tank = makeMesh(bladderGeo, mats.alcantaraAccent);
      tank.position.set(cx, cy, 0.27);
      g.add(tank);

      // Retaining strap & subtle translucent dark-slate liquid sight window cleanly proud (+10 mm)
      const strap = makeMesh(new BoxGeometry(tankW + 0.03, 0.034, 0.016), mats.darkAnodized);
      strap.position.set(cx, cy, 0.474);
      g.add(strap);

      const sight = makeMesh(new BoxGeometry(0.056, 0.16, 0.012), mats.waterBladder);
      sight.position.set(cx - tankW * 0.22, cy + 0.06, 0.472);
      g.add(sight);

      const valve = makeMesh(
        new CylinderGeometry(0.022, 0.022, 0.036, 12).rotateX(Math.PI / 2),
        mats.titaniumFrame,
      );
      valve.position.set(cx + tankW * 0.30, cy + 0.15, 0.478);
      g.add(valve);
    }
  }

  // Bolted overhead pressure manifold U-pipe returning cleanly into the bulkhead wall at both ends
  const hwPipe = width * 0.44;
  const manifoldCurve = new CatmullRomCurve3([
    new Vector3(-hwPipe, 2.34, 0.02),
    new Vector3(-hwPipe, 2.34, 0.30),
    new Vector3(0, 2.34, 0.32),
    new Vector3(hwPipe, 2.34, 0.30),
    new Vector3(hwPipe, 2.34, 0.02),
  ]);
  g.add(makeMesh(new TubeGeometry(manifoldCurve, 22, 0.024, 10, false), mats.titaniumFrame));

  return g;
}

/**
 * HERO 2 — Aerospace COPV Pressurized Water-Shield Column flanking the North blast airlock.
 */
export function buildCornerWaterColumn(mats: CoreAerospaceMaterials): Group {
  const g = buildPressurizedTank(mats, { radius: 0.30, height: 1.94, pipeDirZ: 0.30 });
  g.name = "nw17_corner_water_column";
  return g;
}
