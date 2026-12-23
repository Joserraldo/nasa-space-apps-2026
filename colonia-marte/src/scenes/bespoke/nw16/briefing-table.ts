import { BoxGeometry, ExtrudeGeometry, Group, MeshStandardMaterial, PlaneGeometry, Shape } from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildHabitationChair } from "../props-kit";

/**
 * HERO 1 — Sculpted Subnautica-grade Cantilevered Crew Briefing & Dining Table
 * with inset warm birch trim, non-coplanar backlit deck blueprint, and 6 contoured swivel chairs.
 */
export function buildBriefingTableAndChairs(
  mats: CoreAerospaceMaterials,
  tableScreen: MeshStandardMaterial,
): Group {
  const root = new Group();
  root.name = "nw16_briefing_table";
  root.position.set(4.35, 0, 5.65);

  // Twin sculpted tapered pedestals with glowing cyan base collars
  const pedShape = new Shape();
  pedShape.moveTo(-0.36, 0);
  pedShape.lineTo(0.36, 0);
  pedShape.lineTo(0.24, 0.68);
  pedShape.lineTo(-0.24, 0.68);
  pedShape.closePath();
  const pedGeo = new ExtrudeGeometry(pedShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  pedGeo.translate(0, 0, -0.11);

  for (const pz of [-1.02, 1.02]) {
    const foot = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.88, 0.42, 0.14), {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    foot.position.set(0, 0.038, pz);
    root.add(foot);

    const glow = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.76, 0.30, 0.10), {
        depth: 0.008,
        bevelEnabled: false,
      }).rotateX(Math.PI / 2),
      mats.cyanAccentEmissive,
      false,
      false,
    );
    glow.position.set(0, 0.052, pz);
    root.add(glow);

    const ped = makeMesh(pedGeo, mats.whiteShell);
    ped.position.set(0, 0.045, pz);
    root.add(ped);
  }

  const spine = makeMesh(new BoxGeometry(0.32, 0.12, 2.24), mats.darkAnodized);
  spine.position.set(0, 0.69, 0);
  root.add(spine);

  // Sculpted white beveled monocoque tabletop (top flat face sits strictly at 0.80 + 0.016 = 0.816)
  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.56, 3.34, 0.28), {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 22,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  top.position.set(0, 0.80, 0);
  root.add(top);

  // Dark underside shadow skirt
  const skirt = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.42, 3.16, 0.22), {
      depth: 0.022,
      bevelEnabled: false,
      curveSegments: 18,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  skirt.position.set(0, 0.722, 0);
  root.add(skirt);

  // Warm Nordic birch subtle inlay border (top sits at 0.824, +8 mm proud of white top 0.816)
  const inlay = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.18, 2.48, 0.14), {
      depth: 0.010,
      bevelEnabled: false,
      curveSegments: 16,
    }).rotateX(Math.PI / 2),
    mats.warmWoodAccent,
    false,
    true,
  );
  inlay.position.set(0, 0.824, 0);
  root.add(inlay);

  // Dark beveled display housing (top sits at 0.836, +12 mm proud of wood inlay)
  const bezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(1.00, 2.20, 0.08), {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
  );
  bezel.position.set(0, 0.832, 0);
  root.add(bezel);

  // Backlit Ship Cross-Section Planning Table Screen (at y = 0.842 -> +6 mm clear of bezel 0.836)
  const mapPlane = makeMesh(new PlaneGeometry(2.06, 0.90), tableScreen, false, false);
  mapPlane.rotation.x = -Math.PI / 2;
  mapPlane.rotation.z = -Math.PI / 2;
  mapPlane.position.set(0, 0.842, 0);
  root.add(mapPlane);

  // Two sleek crew mission tablets cleanly resting above white top (bottom 0.818 > 0.816)
  for (const [tx, tz, rot] of [
    [-0.48, -1.30, 0.22],
    [0.46, 1.28, -0.30],
  ] as const) {
    const tab = makeMesh(new BoxGeometry(0.24, 0.012, 0.17), mats.darkAnodized);
    tab.position.set(tx, 0.824, tz);
    tab.rotation.y = rot;
    root.add(tab);

    const screen = makeMesh(new BoxGeometry(0.20, 0.004, 0.13), mats.cyanAccentEmissive, false, false);
    screen.position.set(tx, 0.832, tz);
    screen.rotation.y = rot;
    root.add(screen);
  }

  // Six contoured pearl-white Crew Dragon / Subnautica swivel chairs tucked along both sides
  const chairSpecs: Array<[number, number, number]> = [
    [-1.12, -1.04, -Math.PI / 2 + 0.14],
    [-1.12, 0.0, -Math.PI / 2 - 0.05],
    [-1.12, 1.04, -Math.PI / 2 - 0.16],
    [1.12, -1.04, Math.PI / 2 - 0.12],
    [1.12, 0.0, Math.PI / 2 + 0.06],
    [1.12, 1.04, Math.PI / 2 + 0.16],
  ];
  for (const [cx, cz, ry] of chairSpecs) {
    const ch = buildHabitationChair(mats);
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    root.add(ch);
  }

  return root;
}
