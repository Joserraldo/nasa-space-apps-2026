import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./geometry";
import type { CoreAerospaceMaterials } from "./materials";

export { buildWallBoard } from "./hardware-kit";

/** Sleek rounded aerodynamic pearl-white overhead cabin stowage locker (strictly non-coplanar doors). */
export function buildOverheadLocker(mats: CoreAerospaceMaterials, width = 1.18, doors = 2): Group {
  const g = new Group();
  const h = 0.34;
  const depth = 0.28;

  // Shell front flat face sits at (depth - 0.02) + 0.018 = 0.278
  const shellGeo = new ExtrudeGeometry(createRoundedRectShape(width, h, 0.075), {
    depth: depth - 0.02,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 10,
  });
  g.add(makeMesh(shellGeo, mats.whiteShell));

  const underRail = makeMesh(new BoxGeometry(width - 0.14, 0.018, 0.024), mats.darkAnodized, false, true);
  underRail.position.set(0, -h / 2 - 0.008, depth - 0.06);
  g.add(underRail);

  const doorW = (width - 0.14 - (doors - 1) * 0.036) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = -((doors - 1) / 2) * (doorW + 0.036) + i * (doorW + 0.036);
    const recess = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(doorW + 0.012, h - 0.095, 0.032), {
        depth: 0.012,
        bevelEnabled: false,
        curveSegments: 8,
      }),
      mats.darkAnodized,
      false,
      true,
    );
    recess.position.set(dx, 0, 0.275);
    g.add(recess);

    const door = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(doorW - 0.012, h - 0.115, 0.026), {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 1,
        curveSegments: 8,
      }),
      mats.whiteShell,
      false,
      true,
    );
    door.position.set(dx, 0, 0.286);
    g.add(door);

    const latchWell = makeMesh(new BoxGeometry(0.11, 0.026, 0.010), mats.darkAnodized, false, true);
    latchWell.position.set(dx, -0.044, 0.306);
    g.add(latchWell);
  }
  return g;
}

/** Clean 3D sculpted horizontal acoustic baffle panel (pearl-white slats over satin silver backing). */
export function buildSculptedAcousticPanel(
  mats: CoreAerospaceMaterials,
  width: number,
  height: number,
): Group {
  const g = new Group();
  const rimT = 0.026;
  const frameShape = createRoundedRectShape(width, height, 0.045);
  frameShape.holes.push(
    createRoundedRectShape(Math.max(0.12, width - rimT * 2), Math.max(0.12, height - rimT * 2), 0.024),
  );
  g.add(
    makeMesh(
      new ExtrudeGeometry(frameShape, {
        depth: 0.030,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      }),
      mats.whiteShell,
      false,
      true,
    ),
  );

  const iw = Math.max(0.12, width - rimT * 2);
  const ih = Math.max(0.12, height - rimT * 2);
  const back = makeMesh(new BoxGeometry(iw, ih, 0.012), mats.titaniumFrame, false, true);
  back.position.set(0, 0, 0.006);
  g.add(back);

  const ribCount = Math.max(3, Math.round(ih / 0.11));
  const step = ih / (ribCount + 0.25);
  for (let i = 0; i < ribCount; i++) {
    const ry = -((ribCount - 1) / 2) * step + i * step;
    const rib = makeMesh(new BoxGeometry(iw - 0.024, step * 0.72, 0.014), mats.whiteShell, false, true);
    rib.position.set(0, ry, 0.019);
    g.add(rib);
  }
  return g;
}

/** Smooth curved brushed-titanium zero-G mobility handrail bolted cleanly to bulkheads. */
export function buildWallHandrail(mats: CoreAerospaceMaterials, length = 1.14, gold = false): Group {
  const g = new Group();
  const hl = length / 2;
  const curve = new CatmullRomCurve3([
    new Vector3(-hl, 0, 0),
    new Vector3(-hl + 0.04, 0, 0.088),
    new Vector3(0, 0, 0.098),
    new Vector3(hl - 0.04, 0, 0.088),
    new Vector3(hl, 0, 0),
  ]);
  g.add(makeMesh(new TubeGeometry(curve, 18, 0.015, 10, false), gold ? mats.goldAnodized : mats.titaniumFrame));
  for (const fx of [-hl, hl]) {
    const flange = makeMesh(
      new CylinderGeometry(0.030, 0.034, 0.020, 14).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    flange.position.set(fx, 0, 0.010);
    g.add(flange);
  }
  return g;
}

/** Sculpted Curved Pearl-White Molded Aerospace 6-Cubby CTB Soft-Stowage Bay (matching nw-15). */
export function buildCtbCargoRack(mats: CoreAerospaceMaterials, width = 1.36): Group {
  const g = new Group();
  const innerW = width - 0.18;

  const outerShape = createRoundedRectShape(width, 2.08, 0.14);
  outerShape.holes.push(createRoundedRectShape(innerW, 1.90, 0.08));
  const housingGeo = new ExtrudeGeometry(outerShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 16,
  });
  housingGeo.translate(0, 0, -0.22);
  const housing = makeMesh(housingGeo, mats.whiteShell);
  housing.position.set(0, 1.04, 0);
  g.add(housing);

  const back = makeMesh(new BoxGeometry(innerW + 0.02, 1.92, 0.030), mats.darkAnodized, false, true);
  back.position.set(0, 1.04, -0.205);
  g.add(back);

  for (const sy of [0.74, 1.38]) {
    const shelf = makeMesh(new BoxGeometry(innerW + 0.02, 0.038, 0.40), mats.darkAnodized);
    shelf.position.set(0, sy, 0);
    g.add(shelf);
  }

  const bagW = innerW * 0.42;
  const bagGeo = new ExtrudeGeometry(createRoundedRectShape(bagW, 0.48, 0.09), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 1,
    curveSegments: 9,
  });
  bagGeo.translate(0, 0, -0.17);

  const dxCol = innerW * 0.245;
  const slots: Array<[number, number, Material, Material]> = [
    [-dxCol, 0.41, mats.whiteShell, mats.crimsonSafety],
    [dxCol, 0.41, mats.ctbFabricBlue, mats.cyanAccentEmissive],
    [-dxCol, 1.06, mats.whiteShell, mats.darkAnodized],
    [dxCol, 1.06, mats.whiteShell, mats.crimsonSafety],
    [-dxCol, 1.70, mats.alcantaraAccent, mats.cyanAccentEmissive],
    [dxCol, 1.70, mats.whiteShell, mats.titaniumFrame],
  ];

  for (const [bx, by, bagMat, tagMat] of slots) {
    const bag = makeMesh(bagGeo, bagMat);
    bag.position.set(bx, by, 0.01);
    g.add(bag);

    // Bag front flat face sits at 0.01 + 0.17 + 0.024 = 0.204; straps/tags sit cleanly proud at 0.212..0.218
    for (const dx of [-bagW * 0.28, bagW * 0.28]) {
      const strap = makeMesh(new BoxGeometry(0.024, 0.50, 0.012), mats.darkAnodized);
      strap.position.set(bx + dx, by, 0.212);
      g.add(strap);
    }
    const buckle = makeMesh(new BoxGeometry(0.052, 0.032, 0.018), mats.titaniumFrame);
    buckle.position.set(bx, by, 0.217);
    g.add(buckle);
    const tag = makeMesh(new BoxGeometry(0.13, 0.028, 0.010), tagMat, false, false);
    tag.position.set(bx, by + 0.14, 0.214);
    g.add(tag);
  }

  for (const ry of [0.42, 1.06, 1.70]) {
    const bar = makeMesh(
      new CylinderGeometry(0.011, 0.011, innerW + 0.02, 10).rotateZ(Math.PI / 2),
      mats.titaniumFrame,
    );
    bar.position.set(0, ry, 0.238);
    g.add(bar);
  }
  return g;
}

/** Sculpted Pearl-White Recessed Aerospace Safety Alcove: CO2 Extinguisher + Medical Trauma Kit. */
export function buildSafetyStation(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  const w = 0.92;
  const h = 0.80;

  const outer = createRoundedRectShape(w, h, 0.072);
  outer.holes.push(createRoundedRectShape(w - 0.10, h - 0.10, 0.038));
  const frame = makeMesh(
    new ExtrudeGeometry(outer, {
      depth: 0.090,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 10,
    }),
    mats.whiteShell,
  );
  g.add(frame);

  const back = makeMesh(new BoxGeometry(w - 0.08, h - 0.08, 0.018), mats.darkAnodized, false, true);
  back.position.set(0, 0, 0.009);
  g.add(back);

  const ext = new Group();
  ext.position.set(-0.21, -0.25, 0.125);
  const tankProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.068, 0.0),
    new Vector2(0.072, 0.02),
    new Vector2(0.072, 0.34),
    new Vector2(0.064, 0.39),
    new Vector2(0.042, 0.43),
    new Vector2(0.022, 0.445),
    new Vector2(0.022, 0.475),
    new Vector2(0.0, 0.475),
  ];
  ext.add(makeMesh(new LatheGeometry(tankProfile, 20), mats.crimsonSafety));
  const valve = makeMesh(new CylinderGeometry(0.022, 0.022, 0.052, 12), mats.titaniumFrame);
  valve.position.set(0, 0.495, 0);
  ext.add(valve);
  for (const sy of [0.12, 0.28]) {
    const clamp = makeMesh(new TorusGeometry(0.076, 0.010, 8, 20).rotateX(Math.PI / 2), mats.titaniumFrame);
    clamp.position.set(0, sy, 0);
    ext.add(clamp);
  }
  g.add(ext);

  const med = new Group();
  med.position.set(0.18, 0.01, 0.105);
  // Med box front flat face sits at 0.055 + 0.014 = 0.069
  med.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.32, 0.36, 0.052), {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }).translate(0, 0, -0.055),
      mats.whiteShell,
    ),
  );
  // Red cross clearly proud at z = 0.076 (back at 0.070, front at 0.082 -> ZERO Z-fighting)
  const crossV = makeMesh(new BoxGeometry(0.044, 0.145, 0.012), mats.crimsonSafety, false, false);
  crossV.position.set(0, 0, 0.076);
  med.add(crossV);
  const crossH = makeMesh(new BoxGeometry(0.145, 0.044, 0.012), mats.crimsonSafety, false, false);
  crossH.position.set(0, 0, 0.076);
  med.add(crossH);
  g.add(med);

  return g;
}

/** Contoured Pearl-White Crew Dragon / Subnautica Habitation Swivel Chair. */
export function buildHabitationChair(mats: CoreAerospaceMaterials): Group {
  const root = new Group();

  const pedProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.24, 0.0),
    new Vector2(0.24, 0.024),
    new Vector2(0.17, 0.046),
    new Vector2(0.044, 0.088),
    new Vector2(0.038, 0.41),
    new Vector2(0.095, 0.43),
    new Vector2(0.0, 0.43),
  ];
  root.add(makeMesh(new LatheGeometry(pedProfile, 14), mats.darkAnodized));

  const ring = makeMesh(new TorusGeometry(0.21, 0.010, 6, 16).rotateX(Math.PI / 2), mats.titaniumFrame);
  ring.position.set(0, 0.026, 0);
  root.add(ring);

  const profile = new Shape();
  profile.moveTo(-0.22, 0.44);
  profile.quadraticCurveTo(-0.22, 0.41, 0.12, 0.41);
  profile.quadraticCurveTo(0.21, 0.42, 0.23, 0.52);
  profile.quadraticCurveTo(0.27, 0.78, 0.28, 0.98);
  profile.lineTo(0.23, 0.99);
  profile.quadraticCurveTo(0.20, 0.78, 0.16, 0.50);
  profile.quadraticCurveTo(0.14, 0.46, 0.05, 0.46);
  profile.lineTo(-0.19, 0.47);
  profile.closePath();

  const shellGeo = new ExtrudeGeometry(profile, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: 9,
  });
  shellGeo.translate(0, 0, -0.22);
  shellGeo.rotateY(-Math.PI / 2);
  root.add(makeMesh(shellGeo, mats.whiteShell));

  const seatPad = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.38, 0.36, 0.06), {
      depth: 0.040,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 1,
      curveSegments: 8,
    }).rotateX(Math.PI / 2),
    mats.alcantaraSeat,
  );
  seatPad.position.set(0, 0.502, -0.02);
  root.add(seatPad);

  const backPad = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.36, 0.40, 0.06), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.010,
      bevelSegments: 1,
      curveSegments: 8,
    }).translate(0, 0, -0.018),
    mats.alcantaraAccent,
  );
  backPad.position.set(0, 0.74, 0.150);
  backPad.rotation.x = -0.11;
  root.add(backPad);

  // Clean dark rear spine pack matching nw-15 flight couch silhouette
  const rearPack = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.16, 0.22, 0.040), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8,
    }),
    mats.darkAnodized,
  );
  rearPack.position.set(0, 0.72, 0.268);
  rearPack.rotation.x = -0.08;
  root.add(rearPack);

  return root;
}

/** Flush ceiling optical smoke / CO2 / cabin pressure sensor dome. */
export function buildCeilingSensorDome(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  const base = makeMesh(new CylinderGeometry(0.095, 0.105, 0.028, 18), mats.whiteShell, false, true);
  base.position.set(0, -0.014, 0);
  g.add(base);
  const grille = makeMesh(new CylinderGeometry(0.068, 0.072, 0.024, 16), mats.darkAnodized, false, true);
  grille.position.set(0, -0.036, 0);
  g.add(grille);
  const led = makeMesh(new CylinderGeometry(0.009, 0.009, 0.008, 10), mats.cyanAccentEmissive, false, false);
  led.position.set(0.048, -0.048, 0);
  g.add(led);
  return g;
}
