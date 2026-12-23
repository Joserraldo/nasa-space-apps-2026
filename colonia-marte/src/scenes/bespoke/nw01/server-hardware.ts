import {
  BoxGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Group,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 1 — Sculpted Pearl-White Aerospace Rad-Hard Supercomputer Server Rack Cabinet.
 * Crisp recessed dark blade bay with staggered cyan/green/amber telemetry LEDs & overhead cryo manifold.
 */
export function buildServerBladeCabinet(mats: CoreAerospaceMaterials, seed = 0): Group {
  const g = new Group();
  g.name = "nw01_server_blade_cabinet";

  const plinth = makeMesh(new BoxGeometry(0.94, 0.08, 0.62), mats.darkAnodized);
  plinth.position.set(0, 0.04, 0);
  g.add(plinth);

  // Molded rounded pearl-white server shell (front flat sits at -0.27 + 0.54 + 0.018 = +0.288)
  const shell = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.94, 1.98, 0.09), {
      depth: 0.54,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    mats.whiteShell,
  );
  shell.position.set(0, 1.07, -0.27);
  g.add(shell);

  // Recessed dark anodized server rack backplane clearly proud at z = 0.298
  const bay = makeMesh(new BoxGeometry(0.76, 1.72, 0.020), mats.darkAnodized, false, true);
  bay.position.set(0, 1.07, 0.298);
  g.add(bay);

  // 7 stacked high-density compute blades strictly proud at z = 0.314 (ZERO Z-fighting)
  for (let i = 0; i < 7; i++) {
    const by = 0.36 + i * 0.232;
    const blade = makeMesh(new BoxGeometry(0.68, 0.165, 0.016), mats.alcantaraSeat, false, true);
    blade.position.set(0, by, 0.314);
    g.add(blade);

    const rail = makeMesh(new BoxGeometry(0.32, 0.018, 0.010), mats.titaniumFrame, false, true);
    rail.position.set(-0.14, by, 0.326);
    g.add(rail);

    const mode = (i + seed) % 4;
    const ledMat =
      mode === 0
        ? mats.cyanAccentEmissive
        : mode === 2
          ? mats.amberLedEmissive
          : mats.greenBeaconEmissive;
    const led = makeMesh(new BoxGeometry(0.14, 0.016, 0.010), ledMat, false, false);
    led.position.set(0.20, by, 0.326);
    g.add(led);
  }

  // Sweeping overhead brushed-titanium liquid-cooling supply elbow
  const pipe = new CatmullRomCurve3([
    new Vector3(0, 2.08, 0),
    new Vector3(0, 2.48, 0),
    new Vector3(0, 2.58, -0.34),
  ]);
  g.add(makeMesh(new TubeGeometry(pipe, 12, 0.032, 10, false), mats.titaniumFrame));

  return g;
}
