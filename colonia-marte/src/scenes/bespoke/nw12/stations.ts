import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";
import { buildHabitationChair } from "../props-kit";

/**
 * HERO 2 — Sculpted 3-Operator Curved Crew Dragon / Subnautica Command Arc Console.
 * Operators sit on the +Z (South) side facing -Z (North) toward the main Jezero Colony wall display.
 * Strictly stepped monitor/screen clearances (+6 mm) ensure zero Z-fighting from every angle.
 */
export function buildCommandArcConsole(
  mats: CoreAerospaceMaterials,
  leftScreen: Material,
  centerScreen: Material,
  rightScreen: Material,
): Group {
  const g = new Group();
  g.name = "nw12_command_arc_console";

  const bays: Array<[number, number, number, Material]> = [
    [-1.16, 0.24, 0.26, leftScreen],
    [0.0, 0.0, 0.0, centerScreen],
    [1.16, 0.24, -0.26, rightScreen],
  ];

  for (const [bx, bz, ry, screenMat] of bays) {
    const bay = new Group();
    bay.position.set(bx, 0, bz);
    bay.rotation.y = ry;

    // Dark floor shoe + sculpted pearl-white tapered pedestal
    const shoe = makeMesh(new BoxGeometry(1.06, 0.045, 0.64), mats.darkAnodized);
    shoe.position.set(0, 0.0225, 0);
    bay.add(shoe);

    const base = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.08, 0.64, 0.08), {
        depth: 0.68,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    base.position.set(0, 0.72, 0);
    bay.add(base);

    // Beveled pearl-white desk lip (top flat sits at 0.785 + 0.014 = 0.799)
    const deck = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.18, 0.78, 0.09), {
        depth: 0.052,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 3,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    deck.position.set(0, 0.785, 0.04);
    bay.add(deck);

    // Dark recessed tactile keyboard pad strictly proud (+6 mm)
    const pad = makeMesh(new BoxGeometry(0.62, 0.010, 0.24), mats.darkAnodized, false, true);
    pad.position.set(0, 0.806, 0.20);
    bay.add(pad);

    // Subtle recessed cyan accent light bar along desk front fascia
    const glowBar = makeMesh(new BoxGeometry(0.76, 0.014, 0.014), mats.cyanAccentEmissive, false, false);
    glowBar.position.set(0, 0.708, 0.345);
    bay.add(glowBar);

    // Angled non-coplanar OLED monitor facing +Z (operators)
    const stand = makeMesh(new BoxGeometry(0.08, 0.24, 0.08), mats.darkAnodized);
    stand.position.set(0, 0.90, -0.14);
    bay.add(stand);

    const mon = new Group();
    mon.position.set(0, 1.14, -0.10);
    mon.rotation.x = -0.16;

    const shell = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.04, 0.54, 0.05), {
        depth: 0.040,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.010,
        bevelSegments: 2,
      }).translate(0, 0, -0.044),
      mats.whiteShell,
    );
    mon.add(shell);

    const bezel = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.98, 0.48, 0.024), {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      }).translate(0, 0, -0.004),
      mats.darkAnodized,
    );
    mon.add(bezel);

    const face = makeMesh(new PlaneGeometry(0.93, 0.43), screenMat, false, false);
    face.position.set(0, 0, 0.020);
    mon.add(face);
    bay.add(mon);

    // Contoured crew command swivel chair facing -Z (toward the monitor & wall map)
    const chair = buildHabitationChair(mats);
    chair.position.set(0, 0, 0.84);
    bay.add(chair);

    g.add(bay);
  }

  return g;
}

/** Sculpted slanted pearl-white holo-briefing podium beside the tactical table. */
export function buildTacticalPodium(mats: CoreAerospaceMaterials, screenMat: Material): Group {
  const g = new Group();

  const shoe = makeMesh(new BoxGeometry(0.56, 0.045, 0.48), mats.darkAnodized);
  shoe.position.set(0, 0.0225, 0);
  g.add(shoe);

  const col = makeMesh(new BoxGeometry(0.32, 0.94, 0.26), mats.whiteShell);
  col.position.set(0, 0.51, -0.04);
  g.add(col);

  const head = new Group();
  head.position.set(0, 1.04, 0.02);
  head.rotation.x = -0.56;

  const shell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.68, 0.46, 0.05), {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }).translate(0, 0, -0.048),
    mats.whiteShell,
  );
  head.add(shell);

  const bezel = makeMesh(new BoxGeometry(0.60, 0.38, 0.016), mats.darkAnodized);
  bezel.position.set(0, 0, 0.006);
  head.add(bezel);

  const face = makeMesh(new PlaneGeometry(0.56, 0.34), screenMat, false, false);
  face.position.set(0, 0, 0.020);
  head.add(face);
  g.add(head);

  return g;
}

/** Sculpted pearl-white East wall briefing prep counter with warm birch bullnose lip. */
export function buildEastBriefingCounter(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  const len = 2.16;

  const plinth = makeMesh(new BoxGeometry(0.62, 0.08, len - 0.08), mats.darkAnodized);
  plinth.position.set(-0.34, 0.04, 0);
  g.add(plinth);

  const body = makeMesh(new BoxGeometry(0.66, 0.68, len - 0.12), mats.darkAnodized);
  body.position.set(-0.36, 0.42, 0);
  g.add(body);

  const top = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.74, len + 0.02, 0.06), {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  top.position.set(-0.38, 0.805, 0);
  g.add(top);

  const woodLip = makeMesh(new BoxGeometry(0.022, 0.040, len - 0.04), mats.warmWoodAccent, false, true);
  woodLip.position.set(-0.768, 0.785, 0);
  g.add(woodLip);

  const step = (len - 0.18) / 3;
  for (let i = 0; i < 3; i++) {
    const dz = -(len - 0.18) / 2 + (i + 0.5) * step;
    const door = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(step - 0.08, 0.54, 0.04), {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
      }).rotateY(-Math.PI / 2),
      mats.whiteShell,
    );
    door.position.set(-0.70, 0.42, dz);
    g.add(door);

    const pull = makeMesh(new BoxGeometry(0.012, 0.032, 0.18), mats.darkAnodized, false, true);
    pull.position.set(-0.730, 0.56, dz);
    g.add(pull);
  }

  for (const [mz, mat] of [
    [-0.52, mats.titaniumFrame],
    [-0.32, mats.goldAnodized],
  ] as const) {
    const mug = makeMesh(new CylinderGeometry(0.040, 0.036, 0.11, 14), mat);
    mug.position.set(-0.54, 0.870, mz);
    g.add(mug);
  }

  return g;
}
