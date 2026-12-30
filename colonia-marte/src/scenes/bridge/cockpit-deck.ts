import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  PlaneGeometry,
  Shape,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

/** Sculpted Subnautica / Crew Dragon Clamshell Flight Deck Console (facing +Z toward flight couches). */
export function buildCrewDragonFlightDeck(mats: BridgeMaterialSet): Group {
  const root = new Group();
  root.name = "bridge_crew_dragon_flight_deck";

  const pylonShape = new Shape();
  pylonShape.moveTo(-0.26, 0.0);
  pylonShape.lineTo(0.24, 0.0);
  pylonShape.quadraticCurveTo(0.22, 0.28, 0.12, 0.72);
  pylonShape.lineTo(-0.16, 0.72);
  pylonShape.quadraticCurveTo(-0.24, 0.34, -0.26, 0.0);
  pylonShape.closePath();
  const pylonGeo = new ExtrudeGeometry(pylonShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 3,
  });
  pylonGeo.translate(0, 0, -0.08);
  pylonGeo.rotateY(Math.PI / 2);

  for (const sx of [-1.02, 1.02]) {
    const shoe = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.30, 0.62, 0.08), {
        curveSegments: 4, depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
      }).rotateX(Math.PI / 2),
      mats.darkAnodized,
    );
    shoe.position.set(sx, 0.040, -0.04);
    root.add(shoe);

    const pylon = makeMesh(pylonGeo, mats.whiteShell);
    pylon.position.set(sx, 0.04, -0.05);
    root.add(pylon);

    const web = makeMesh(new BoxGeometry(0.195, 0.44, 0.088), mats.darkAnodized);
    web.position.set(sx, 0.39, -0.06);
    root.add(web);
  }

  const spineShape = new Shape();
  spineShape.moveTo(-0.24, 0.0);
  spineShape.lineTo(0.24, 0.0);
  spineShape.quadraticCurveTo(0.20, 0.36, 0.16, 0.74);
  spineShape.lineTo(-0.16, 0.74);
  spineShape.quadraticCurveTo(-0.20, 0.36, -0.24, 0.0);
  spineShape.closePath();
  const spineGeo = new ExtrudeGeometry(spineShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 1,
    curveSegments: 3,
  });
  spineGeo.translate(0, 0, -0.19);
  const spine = makeMesh(spineGeo, mats.darkAnodized);
  spine.position.set(0, 0.04, -0.04);
  root.add(spine);

  const spineBase = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.58, 0.56, 0.12), {
      curveSegments: 4, depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
  );
  spineBase.position.set(0, 0.040, -0.04);
  root.add(spineBase);

  const beam = makeMesh(
    new CylinderGeometry(0.048, 0.048, 2.26, 20).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  beam.position.set(0, 0.64, -0.10);
  root.add(beam);

  const wingShape = new Shape();
  wingShape.moveTo(-1.66, 0.12);
  wingShape.quadraticCurveTo(-1.72, 0.36, -1.48, 0.46);
  wingShape.quadraticCurveTo(-0.74, 0.25, 0.0, 0.23);
  wingShape.quadraticCurveTo(0.74, 0.25, 1.48, 0.46);
  wingShape.quadraticCurveTo(1.72, 0.36, 1.66, 0.12);
  wingShape.lineTo(1.38, -0.35);
  wingShape.quadraticCurveTo(0.68, -0.46, 0.0, -0.46);
  wingShape.quadraticCurveTo(-0.68, -0.46, -1.38, -0.35);
  wingShape.closePath();

  const wingGeo = new ExtrudeGeometry(wingShape, {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.024,
    bevelSegments: 1,
    curveSegments: 18,
  });
  wingGeo.rotateX(Math.PI / 2);
  const wingTop = makeMesh(wingGeo, mats.whiteShell);
  wingTop.position.set(0, 0.805, 0.0);
  root.add(wingTop);

  const bellyGeo = new ExtrudeGeometry(wingShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 1,
    curveSegments: 3,
  });
  bellyGeo.scale(0.94, 0.88, 1.0);
  bellyGeo.rotateX(Math.PI / 2);
  const belly = makeMesh(bellyGeo, mats.darkAnodized);
  belly.position.set(0, 0.715, -0.02);
  root.add(belly);

  const underGlowCurve = new CatmullRomCurve3([
    new Vector3(-1.38, 0.70, 0.36),
    new Vector3(-0.68, 0.70, 0.23),
    new Vector3(0.0, 0.70, 0.20),
    new Vector3(0.68, 0.70, 0.23),
    new Vector3(1.38, 0.70, 0.36),
  ]);
  root.add(makeMesh(new TubeGeometry(underGlowCurve, 17, 0.008, 7, false), mats.cyanAccentEmissive, false, false));

  const stations: Array<{
    x: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    screen: Material;
    isCenter: boolean;
  }> = [
    { x: -1.04, z: 0.07, rotY: 0.27, w: 0.88, h: 0.47, screen: mats.screenNav, isCenter: false },
    { x: 0.0, z: -0.06, rotY: 0.0, w: 1.00, h: 0.50, screen: mats.screenOrbit, isCenter: true },
    { x: 1.04, z: 0.07, rotY: -0.27, w: 0.88, h: 0.47, screen: mats.screenEclss, isCenter: false },
  ];

  for (const st of stations) {
    const g = new Group();
    g.position.set(st.x, 0.81, st.z);
    g.rotation.y = st.rotY;

    const switchTray = makeMesh(new BoxGeometry(st.w + 0.04, 0.082, 0.16), mats.darkAnodized);
    switchTray.position.set(0, 0.055, 0.145);
    switchTray.rotation.x = -0.44;
    g.add(switchTray);

    const count = st.isCenter ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const bx = ((i / (count - 1)) - 0.5) * (st.w - 0.16);
      if (st.isCenter && Math.abs(bx) < 0.12) continue;
      const btn = makeMesh(new BoxGeometry(0.036, 0.024, 0.028), mats.titaniumFrame, false, true);
      btn.position.set(bx, 0.085, 0.162);
      btn.rotation.x = -0.44;
      g.add(btn);

      const ledMat = i % 3 === 1 ? mats.cyanAccentEmissive : mats.greenBeaconEmissive;
      const led = makeMesh(new BoxGeometry(0.022, 0.008, 0.008), ledMat, false, false);
      led.position.set(bx, 0.105, 0.145);
      led.rotation.x = -0.44;
      g.add(led);
    }

    const knob = makeMesh(
      new CylinderGeometry(0.020, 0.024, 0.028, 16).rotateX(Math.PI / 2 - 0.44),
      mats.titaniumFrame,
    );
    knob.position.set(-st.w * 0.43, 0.088, 0.165);
    g.add(knob);

    if (st.isCenter) {
      const well = makeMesh(new BoxGeometry(0.18, 0.03, 0.10), mats.hazardChevron, false, true);
      well.position.set(0, 0.086, 0.158);
      well.rotation.x = -0.44;
      g.add(well);
      for (const rx of [-0.042, 0.042]) {
        const stem = makeMesh(
          new CylinderGeometry(0.008, 0.008, 0.068, 10).rotateX(Math.PI / 2 - 0.44),
          mats.titaniumFrame,
        );
        stem.position.set(rx, 0.105, 0.185);
        g.add(stem);
      }
      const tGrip = makeMesh(
        new CylinderGeometry(0.015, 0.015, 0.135, 14).rotateZ(Math.PI / 2),
        mats.crimsonSafety,
      );
      tGrip.position.set(0, 0.118, 0.214);
      g.add(tGrip);
    }

    const screenHolder = new Group();
    screenHolder.position.set(0, 0.365, 0.01);
    screenHolder.rotation.x = -0.24;

    const backShellGeo = new ExtrudeGeometry(createRoundedRectShape(st.w + 0.11, st.h + 0.10, 0.068), {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 1,
      curveSegments: 4,
    });
    backShellGeo.translate(0, 0, -0.090);
    screenHolder.add(makeMesh(backShellGeo, mats.whiteShell));

    // Bezel front sits at -0.018 + 0.026 + 0.007 = 0.015; LCD sits at 0.022 (+7 mm clear)
    const bezelGeo = new ExtrudeGeometry(createRoundedRectShape(st.w + 0.052, st.h + 0.052, 0.032), {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 1,
      curveSegments: 3,
    });
    bezelGeo.translate(0, 0, -0.018);
    screenHolder.add(makeMesh(bezelGeo, mats.darkAnodized));

    const lcd = makeMesh(new PlaneGeometry(st.w, st.h), st.screen, false, false);
    lcd.position.set(0, 0, 0.022);
    screenHolder.add(lcd);

    const hoodTop = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(st.w + 0.10, 0.14, 0.034), {
        curveSegments: 3, depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
      }).rotateX(Math.PI / 2),
      mats.whiteShell,
    );
    hoodTop.position.set(0, st.h / 2 + 0.066, 0.014);
    screenHolder.add(hoodTop);

    g.add(screenHolder);

    const railCurve = new CatmullRomCurve3([
      new Vector3(-st.w * 0.42, 0.005, 0.255),
      new Vector3(-st.w * 0.42, 0.055, 0.285),
      new Vector3(0, 0.058, 0.305),
      new Vector3(st.w * 0.42, 0.055, 0.285),
      new Vector3(st.w * 0.42, 0.005, 0.255),
    ]);
    g.add(makeMesh(new TubeGeometry(railCurve, 15, 0.014, 7, false), mats.titaniumFrame));

    for (const rx of [-st.w * 0.42, st.w * 0.42]) {
      const mount = makeMesh(new CylinderGeometry(0.020, 0.024, 0.018, 14), mats.darkAnodized);
      mount.position.set(rx, 0.006, 0.255);
      g.add(mount);
    }

    root.add(g);
  }
  return root;
}


/**
 * Floor-Bolted NASA ISS Crew Foot Restraint Platform (strictly layered Y clearances — ZERO Z-fighting!).
 * plate top = 0.018 | plateCore top = 0.022 | tread pads top = 0.026 | bolts top = 0.028
 */
export function buildDeckFootRestraintBar(mats: BridgeMaterialSet): Group {
  const root = new Group();
  root.name = "bridge_iss_foot_restraint";

  // Beveled pearl-white outer deck plinth (y = 0.014, bevelThickness = 0.004 -> top at 0.018)
  const plate = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.36, 1.44, 0.08), {
      curveSegments: 4, depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.005,
      bevelSegments: 1,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
    false,
    true,
  );
  plate.position.set(0, 0.014, 0);
  root.add(plate);

  // Recessed dark-graphite center pad (y = 0.019 ± 0.003 -> bottom 0.016, top 0.022: +4 mm proud of plate!)
  const plateCore = makeMesh(new BoxGeometry(0.24, 0.006, 1.24), mats.darkAnodized, false, true);
  plateCore.position.set(0, 0.019, 0);
  root.add(plateCore);

  // Flush titanium deck bolts (y = 0.024 ± 0.004 -> top 0.028 cleanly proud of plateCore)
  for (const bx of [-0.115, 0.115]) {
    for (const bz of [-0.58, 0.0, 0.58]) {
      const bolt = makeMesh(new CylinderGeometry(0.014, 0.016, 0.008, 12), mats.titaniumFrame, false, true);
      bolt.position.set(bx, 0.024, bz);
      root.add(bolt);
    }
  }

  // Twin curved brushed-steel zero-G boot-restraint rails
  for (const rz of [-0.32, 0.32]) {
    const railCurve = new CatmullRomCurve3([
      new Vector3(0.025, 0.022, rz - 0.24),
      new Vector3(0.025, 0.078, rz - 0.20),
      new Vector3(0.025, 0.084, rz),
      new Vector3(0.025, 0.078, rz + 0.20),
      new Vector3(0.025, 0.022, rz + 0.24),
    ]);
    root.add(makeMesh(new TubeGeometry(railCurve, 11, 0.013, 7, false), mats.titaniumFrame, true, true));

    for (const endZ of [rz - 0.24, rz + 0.24]) {
      const collar = makeMesh(new CylinderGeometry(0.022, 0.026, 0.014, 12), mats.darkAnodized, false, true);
      collar.position.set(0.025, 0.026, endZ);
      root.add(collar);
    }
  }

  // Non-slip grip tread strips strictly proud of plateCore (y = 0.024 ± 0.002 -> bottom 0.022, top 0.026!)
  for (const tz of [-0.32, 0.32]) {
    const pad = makeMesh(new BoxGeometry(0.092, 0.004, 0.44), mats.titaniumFrame, false, true);
    pad.position.set(-0.072, 0.024, tz);
    root.add(pad);
  }
  return root;
}

/** Sculpted Pearl-White Shrouded Overhead Flight-Deck Switch & Caution-Warning Annunciator Console. */
export function buildOverheadSwitchPanel(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_overhead_switch_console";

  const w = 3.44;
  const h = 0.27;

  // Outer shroud front flat face sits at 0.050 + 0.014 = 0.064
  const outerShroud = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w + 0.08, h + 0.06, 0.056), {
      curveSegments: 3, depth: 0.050,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
    mats.whiteShell,
  );
  g.add(outerShroud);

  for (let p = 0; p < 3; p++) {
    const px = (p - 1) * 1.10;
    // Inset placed at z = 0.058, depth = 0.014 -> front at 0.072 (+8 mm proud of shroud!)
    const inset = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.00, h - 0.065, 0.024), { curveSegments: 3, depth: 0.014, bevelEnabled: false }),
      mats.darkAnodized,
      false,
      true,
    );
    inset.position.set(px, 0, 0.058);
    g.add(inset);

    if (p === 1) {
      for (let i = 0; i < 8; i++) {
        const ax = px - 0.35 + i * 0.10;
        const mat = i === 3 || i === 4 ? mats.amberLedEmissive : mats.cyanAccentEmissive;
        const tile = makeMesh(new BoxGeometry(0.072, 0.024, 0.010), mat, false, false);
        tile.position.set(ax, 0.036, 0.076);
        g.add(tile);
      }
      for (let i = 0; i < 6; i++) {
        const tx = px - 0.30 + i * 0.12;
        for (const gx of [-0.018, 0.018]) {
          const guard = makeMesh(new BoxGeometry(0.005, 0.044, 0.026), mats.titaniumFrame, false, true);
          guard.position.set(tx + gx, -0.036, 0.080);
          g.add(guard);
        }
        const lever = makeMesh(new CylinderGeometry(0.004, 0.006, 0.026, 8).rotateX(Math.PI / 2 - 0.3), mats.whiteShell, false, true);
        lever.position.set(tx, -0.036, 0.082);
        g.add(lever);
      }
    } else {
      for (let row = 0; row < 2; row++) {
        const ry = row === 0 ? 0.042 : -0.042;
        for (let i = 0; i < 7; i++) {
          const tx = px - 0.36 + i * 0.12;
          if (row === 0 && (i === 0 || i === 6)) {
            const rotary = makeMesh(new CylinderGeometry(0.016, 0.020, 0.022, 12).rotateX(Math.PI / 2), mats.titaniumFrame, false, true);
            rotary.position.set(tx, ry, 0.080);
            g.add(rotary);
            continue;
          }
          for (const gx of [-0.016, 0.016]) {
            const guard = makeMesh(new BoxGeometry(0.004, 0.038, 0.022), mats.titaniumFrame, false, true);
            guard.position.set(tx + gx, ry, 0.078);
            g.add(guard);
          }
          const lever = makeMesh(
            new CylinderGeometry(0.004, 0.005, 0.024, 8).rotateX(Math.PI / 2 + (i % 2 === 0 ? -0.3 : 0.3)),
            mats.titaniumFrame,
            false,
            true,
          );
          lever.position.set(tx, ry, 0.080);
          g.add(lever);
        }
      }
    }
  }
  return g;
}

