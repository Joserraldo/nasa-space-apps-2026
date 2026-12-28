import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, type Material } from "three";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Curved Pearl-White Molded Aerospace Cargo Bay Housing (East-Aft Bay). */
export function buildCtbCargoRack(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_nasa_ctb_rack";

  const outerShape = createRoundedRectShape(1.36, 2.08, 0.14);
  outerShape.holes.push(createRoundedRectShape(1.18, 1.90, 0.08));
  const housingGeo = new ExtrudeGeometry(outerShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 3,
  });
  housingGeo.translate(0, 0, -0.22);
  const housing = makeMesh(housingGeo, mats.whiteShell);
  housing.position.set(0, 1.04, 0);
  g.add(housing);

  const back = makeMesh(new BoxGeometry(1.20, 1.92, 0.030), mats.darkAnodized, false, true);
  back.position.set(0, 1.04, -0.205);
  g.add(back);

  for (const sy of [0.74, 1.38]) {
    const shelf = makeMesh(new BoxGeometry(1.20, 0.038, 0.40), mats.darkAnodized);
    shelf.position.set(0, sy, 0);
    g.add(shelf);
  }

  const bagGeo = new ExtrudeGeometry(createRoundedRectShape(0.50, 0.48, 0.10), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 1,
    curveSegments: 4,
  });
  bagGeo.translate(0, 0, -0.17);

  const slots: Array<[number, number, Material, Material]> = [
    [-0.29, 0.41, mats.whiteShell, mats.crimsonSafety],
    [0.29, 0.41, mats.alcantaraAccent, mats.cyanAccentEmissive],
    [-0.29, 1.06, mats.whiteShell, mats.darkAnodized],
    [0.29, 1.06, mats.whiteShell, mats.crimsonSafety],
    [-0.29, 1.70, mats.alcantaraAccent, mats.cyanAccentEmissive],
    [0.29, 1.70, mats.whiteShell, mats.titaniumFrame],
  ];

  for (const [bx, by, bagMat, tagMat] of slots) {
    const bag = makeMesh(bagGeo, bagMat);
    bag.position.set(bx, by, 0.01);
    g.add(bag);

    for (const dx of [-0.14, 0.14]) {
      const strap = makeMesh(new BoxGeometry(0.024, 0.50, 0.014), mats.darkAnodized);
      strap.position.set(bx + dx, by, 0.206);
      g.add(strap);
    }
    const buckle = makeMesh(new BoxGeometry(0.052, 0.032, 0.020), mats.titaniumFrame);
    buckle.position.set(bx, by, 0.210);
    g.add(buckle);
    const tag = makeMesh(new BoxGeometry(0.13, 0.028, 0.010), tagMat, false, false);
    tag.position.set(bx, by + 0.14, 0.208);
    g.add(tag);
  }

  for (const ry of [0.42, 1.06, 1.70]) {
    const bar = makeMesh(new CylinderGeometry(0.011, 0.011, 1.20, 10).rotateZ(Math.PI / 2), mats.titaniumFrame);
    bar.position.set(0, ry, 0.232);
    g.add(bar);
  }
  return g;
}

