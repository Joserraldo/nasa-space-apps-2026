import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 3 — Sculpted Pearl-White & Cyan-Halo Iris-04 Companion Charging Dock
 * hosting the real CH-09 Iris 3D character cleanly on a stepped inductive pad.
 */
export function buildIrisChargingDock(
  mats: CoreAerospaceMaterials,
  screenMat: MeshStandardMaterial,
): Group {
  const g = new Group();
  g.name = "nw16_iris_charging_dock";
  g.position.set(8.05, 0, 2.55);
  g.rotation.y = -0.68;

  // Stepped circular inductive charging plinth (strictly non-coplanar vertical layers)
  const base = makeMesh(new CylinderGeometry(0.70, 0.76, 0.096, 36), mats.darkAnodized);
  base.position.set(0, 0.048, 0);
  g.add(base);

  const pad = makeMesh(new CylinderGeometry(0.58, 0.62, 0.040, 36), mats.whiteShell);
  pad.position.set(0, 0.118, 0);
  g.add(pad);

  const glowRing = makeMesh(
    new TorusGeometry(0.49, 0.016, 10, 40).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  glowRing.position.set(0, 0.144, 0);
  g.add(glowRing);

  // Curved brushed-titanium overhead canopy arch framing Iris
  const archCurve = new CatmullRomCurve3([
    new Vector3(0, 0.12, -0.58),
    new Vector3(0, 1.12, -0.66),
    new Vector3(0, 1.98, -0.44),
    new Vector3(0, 2.14, 0.04),
  ]);
  g.add(makeMesh(new TubeGeometry(archCurve, 24, 0.058, 12, false), mats.titaniumFrame));

  // Molded rounded pearl-white vertical dock pylon (front flat sits at -0.66 + 0.12 + 0.018 = -0.522)
  const pylon = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.74, 1.78, 0.14), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    mats.whiteShell,
  );
  pylon.position.set(0, 1.00, -0.66);
  g.add(pylon);

  // Dark diagnostic screen bezel clearly proud of pylon (-0.514 -> front at -0.492)
  const scrBezel = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.54, 0.68, 0.036), {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
    mats.darkAnodized,
  );
  scrBezel.position.set(0, 1.44, -0.514);
  g.add(scrBezel);

  // Anti-glare diagnostic screen face (+6 mm clear of bezel front -> ZERO Z-fighting)
  const scrFace = makeMesh(new PlaneGeometry(0.48, 0.62), screenMat, false, false);
  scrFace.position.set(0, 1.44, -0.486);
  g.add(scrFace);

  // Overhead sculpted halo canopy ring
  const haloShell = makeMesh(
    new TorusGeometry(0.24, 0.026, 12, 28).rotateX(Math.PI / 2),
    mats.whiteShell,
    false,
    true,
  );
  haloShell.position.set(0, 2.12, 0.04);
  g.add(haloShell);

  const haloGlow = makeMesh(
    new TorusGeometry(0.21, 0.012, 10, 28).rotateX(Math.PI / 2),
    mats.coolStripEmissive,
    false,
    false,
  );
  haloGlow.position.set(0, 2.094, 0.04);
  g.add(haloGlow);

  return g;
}

/**
 * HERO 4 — Sculpted Pearl-White ISS Crew Sleep-Berth Pods (CREW-01 & CREW-02)
 * tucked cleanly inside East Bay 3 (z = 6.85 & 8.65, well clear of structural ribs at 5.65 & 9.65).
 */
export function buildEastCrewSleepBerths(
  mats: CoreAerospaceMaterials,
  labelMat: MeshStandardMaterial,
  roomWidth: number,
): Group {
  const g = new Group();
  g.name = "nw16_east_crew_berths";

  for (const bz of [6.85, 8.65]) {
    const pod = new Group();
    pod.position.set(roomWidth - 0.34, 0, bz);
    pod.rotation.y = -Math.PI / 2;

    // Rounded molded pearl-white outer berth shell (front flat sits at -0.28 + 0.56 + 0.022 = +0.302)
    const shell = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.56, 2.24, 0.14), {
        depth: 0.56,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.020,
        bevelSegments: 3,
        curveSegments: 16,
      }),
      mats.whiteShell,
    );
    shell.position.set(0, 1.12, -0.28);
    pod.add(shell);

    // Recessed rounded dark acoustic doorframe clearly proud (+8 mm clear -> front at 0.326)
    const frame = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(1.06, 1.78, 0.08), {
        depth: 0.020,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      }),
      mats.darkAnodized,
    );
    frame.position.set(0, 0.96, 0.302);
    pod.add(frame);

    // Smooth matte-slate acoustic sliding pocket door (front at 0.344, +18 mm proud)
    const door = makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.92, 1.64, 0.06), {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      }),
      mats.alcantaraAccent,
    );
    door.position.set(0, 0.96, 0.326);
    pod.add(door);

    // Subtle vertical acoustic trim stripe + brushed titanium pull handle
    const handleWell = makeMesh(new BoxGeometry(0.056, 0.30, 0.012), mats.darkAnodized, false, true);
    handleWell.position.set(0.32, 1.00, 0.350);
    pod.add(handleWell);

    const handle = makeMesh(new BoxGeometry(0.024, 0.24, 0.026), mats.titaniumFrame);
    handle.position.set(0.32, 1.00, 0.364);
    pod.add(handle);

    // Recessed header placard pod above door (placard plane at 0.324 -> +22 mm proud of shell 0.302)
    const placardBezel = makeMesh(new BoxGeometry(0.98, 0.24, 0.016), mats.darkAnodized, false, true);
    placardBezel.position.set(0, 2.02, 0.312);
    pod.add(placardBezel);

    const placard = makeMesh(new PlaneGeometry(0.92, 0.20), labelMat, false, false);
    placard.position.set(0, 2.02, 0.324);
    pod.add(placard);

    // Crisp green occupancy beacon recessed beside doorway
    const ledHousing = makeMesh(new BoxGeometry(0.055, 0.16, 0.016), mats.darkAnodized, false, true);
    ledHousing.position.set(0.62, 1.56, 0.312);
    pod.add(ledHousing);

    const led = makeMesh(new BoxGeometry(0.024, 0.11, 0.010), mats.greenBeaconEmissive, false, false);
    led.position.set(0.62, 1.56, 0.323);
    pod.add(led);

    g.add(pod);
  }

  return g;
}
