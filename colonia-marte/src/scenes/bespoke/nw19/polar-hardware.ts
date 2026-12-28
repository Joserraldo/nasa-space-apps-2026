import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  MeshPhysicalMaterial,
  PlaneGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

export interface PolarCryoMaterials {
  iceCore: MeshPhysicalMaterial;
  cryoGlass: MeshPhysicalMaterial;
  dispose: () => void;
}

/** Dedicated crystalline glacial ice & frosted cryo containment glass materials for `nw-19`. */
export function createPolarCryoMaterials(): PolarCryoMaterials {
  const iceCore = new MeshPhysicalMaterial({
    color: "#bcecff",
    emissive: new Color("#3caae8"),
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    flatShading: true,
    envMapIntensity: 0.90,
  });

  const cryoGlass = new MeshPhysicalMaterial({
    color: "#c8f0ff",
    emissive: new Color("#2c8ec4"),
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.24,
    roughness: 0.18,
    metalness: 0.0,
    depthWrite: false,
  });

  return {
    iceCore,
    cryoGlass,
    dispose: () => {
      iceCore.dispose();
      cryoGlass.dispose();
    },
  };
}

/**
 * HERO 1 — Sealed Pressurized Ice-Core Drill Chamber (HERO OF VIEW 2!).
 * Features octagonal borehole anchor plinth, translucent pressurized containment cylinder,
 * faceted crystalline ice core, helical titanium drill auger, overhead rotary drive head & control pod.
 */
export function buildPressurizedIceDrillChamber(
  mats: CoreAerospaceMaterials,
  cryo: PolarCryoMaterials,
  drillScreen: Material,
): Group {
  const g = new Group();
  g.name = "nw19_ice_drill_chamber";

  // Heavy octagonal borehole anchor base + glowing cryogenic status ring
  const plinth = makeMesh(new CylinderGeometry(0.84, 0.94, 0.16, 8), mats.darkAnodized);
  plinth.position.set(0, 0.08, 0);
  plinth.rotation.y = Math.PI / 8;
  g.add(plinth);

  const collar = makeMesh(new CylinderGeometry(0.70, 0.76, 0.14, 24), mats.whiteShell);
  collar.position.set(0, 0.23, 0);
  g.add(collar);

  const glowRing = makeMesh(
    new TorusGeometry(0.68, 0.016, 10, 32).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  glowRing.position.set(0, 0.305, 0);
  g.add(glowRing);

  // Central extracted crystalline Martian polar ice-core column (faceted glacial ice!)
  const iceColumn = makeMesh(new CylinderGeometry(0.17, 0.19, 1.38, 9), cryo.iceCore);
  iceColumn.position.set(0, 0.98, 0);
  g.add(iceColumn);

  // Helical brushed-titanium core drill auger & bit spiraling down around the upper ice core
  const drillShaft = makeMesh(new CylinderGeometry(0.055, 0.055, 1.88, 16), mats.titaniumFrame);
  drillShaft.position.set(0, 1.56, 0);
  g.add(drillShaft);

  const helixPts: Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const angle = t * Math.PI * 6;
    const y = 1.05 + t * 1.15;
    helixPts.push(new Vector3(Math.cos(angle) * 0.21, y, Math.sin(angle) * 0.21));
  }
  const helixCurve = new CatmullRomCurve3(helixPts);
  g.add(makeMesh(new TubeGeometry(helixCurve, 44, 0.018, 8, false), mats.titaniumFrame));

  // Translucent sealed pressurized glass containment cylinder
  const cylinder = makeMesh(new CylinderGeometry(0.56, 0.56, 1.86, 32, 1, true), cryo.cryoGlass, false, false);
  cylinder.position.set(0, 1.24, 0);
  g.add(cylinder);

  // 3 Sculpted structural titanium/white vertical rib columns supporting upper rotary drive head
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const px = Math.cos(a) * 0.64;
    const pz = Math.sin(a) * 0.64;
    const strut = makeMesh(new CylinderGeometry(0.044, 0.052, 2.02, 14), mats.whiteShell);
    strut.position.set(px, 1.28, pz);
    g.add(strut);

    const clamp = makeMesh(new CylinderGeometry(0.064, 0.064, 0.12, 14), mats.darkAnodized);
    clamp.position.set(px, 1.28, pz);
    g.add(clamp);
  }

  // Upper mechanical rotary drive head + ceiling seal manifold collar
  const headBase = makeMesh(new CylinderGeometry(0.72, 0.68, 0.22, 24), mats.whiteShell);
  headBase.position.set(0, 2.28, 0);
  g.add(headBase);

  const motorCore = makeMesh(new CylinderGeometry(0.36, 0.42, 0.42, 20), mats.darkAnodized);
  motorCore.position.set(0, 2.60, 0);
  g.add(motorCore);

  const ceilingCollar = makeMesh(new CylinderGeometry(0.46, 0.46, 0.22, 24), mats.titaniumFrame);
  ceilingCollar.position.set(0, 2.92, 0);
  g.add(ceilingCollar);

  // Integrated angled cryo-drill operator pod mounted on the South-East face (+X/+Z toward View 2!)
  const pod = new Group();
  pod.position.set(0.62, 1.08, 0.56);
  pod.rotation.y = Math.PI / 4;

  const arm = makeMesh(new BoxGeometry(0.10, 0.10, 0.34), mats.darkAnodized);
  arm.position.set(0, -0.10, -0.18);
  pod.add(arm);

  const podHead = new Group();
  podHead.rotation.x = -0.34;
  podHead.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.56, 0.42, 0.05), {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.010,
        bevelSegments: 2,
      }).translate(0, 0, -0.05),
      mats.whiteShell,
    ),
  );
  podHead.add(
    makeMesh(
      new ExtrudeGeometry(createRoundedRectShape(0.48, 0.34, 0.024), {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      }).translate(0, 0, 0.010),
      mats.darkAnodized,
    ),
  );
  const scr = makeMesh(new PlaneGeometry(0.43, 0.29), drillScreen, false, false);
  scr.position.set(0, 0, 0.032);
  podHead.add(scr);

  pod.add(podHead);
  g.add(pod);

  return g;
}

/**
 * HERO 2 — Crystalline Glass Cryo Ice-Storage Tank (`r = 0.44 m, h = 2.12 m`).
 * Displays stacked glacial ice blocks inside a ribbed translucent cryo vessel.
 */
export function buildCryoIceStorageTank(
  mats: CoreAerospaceMaterials,
  cryo: PolarCryoMaterials,
): Group {
  const g = new Group();
  g.name = "nw19_cryo_ice_tank";

  const base = makeMesh(new CylinderGeometry(0.48, 0.54, 0.14, 24), mats.darkAnodized);
  base.position.set(0, 0.07, 0);
  g.add(base);

  const lowerRim = makeMesh(new CylinderGeometry(0.46, 0.48, 0.10, 24), mats.whiteShell);
  lowerRim.position.set(0, 0.19, 0);
  g.add(lowerRim);

  // Stacked glowing crystalline polar ice chunks inside the vessel
  for (const [iy, r, h, ry] of [
    [0.54, 0.30, 0.48, 0.2],
    [1.04, 0.28, 0.46, 0.8],
    [1.52, 0.26, 0.42, 1.5],
  ] as const) {
    const ice = makeMesh(new CylinderGeometry(r * 0.92, r, h, 8), cryo.iceCore);
    ice.position.set(0, iy, 0);
    ice.rotation.y = ry;
    g.add(ice);
  }

  // Translucent armored cryo glass vessel + clamping titanium ribs
  const glass = makeMesh(new CylinderGeometry(0.42, 0.42, 1.66, 28, 1, true), cryo.cryoGlass, false, false);
  glass.position.set(0, 1.07, 0);
  g.add(glass);

  for (const ry of [0.68, 1.46]) {
    const band = makeMesh(new TorusGeometry(0.435, 0.018, 10, 28).rotateX(Math.PI / 2), mats.titaniumFrame);
    band.position.set(0, ry, 0);
    g.add(band);
  }

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rib = makeMesh(new BoxGeometry(0.04, 1.72, 0.05), mats.whiteShell);
    rib.position.set(Math.cos(a) * 0.44, 1.08, Math.sin(a) * 0.44);
    rib.rotation.y = -a;
    g.add(rib);
  }

  const topCap = makeMesh(new CylinderGeometry(0.44, 0.46, 0.18, 24), mats.whiteShell);
  topCap.position.set(0, 1.98, 0);
  g.add(topCap);

  const glow = makeMesh(
    new TorusGeometry(0.44, 0.014, 8, 28).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  glow.position.set(0, 1.88, 0);
  g.add(glow);

  return g;
}

/**
 * HERO 3 — Thermal Ice Melter & Purified Water Filtration Assembly.
 */
export function buildThermalIceMelter(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw19_thermal_melter";

  const plinth = makeMesh(new BoxGeometry(1.36, 0.12, 0.96), mats.darkAnodized);
  plinth.position.set(0, 0.06, 0);
  g.add(plinth);

  // Left thermal melting drum (warm amber heating coil indicator behind titanium ribs)
  const drumL = makeMesh(new CylinderGeometry(0.32, 0.34, 1.54, 24), mats.whiteShell);
  drumL.position.set(-0.34, 0.89, 0);
  g.add(drumL);

  const heatBand = makeMesh(new CylinderGeometry(0.335, 0.335, 0.16, 24), mats.amberLedEmissive, false, false);
  heatBand.position.set(-0.34, 0.96, 0);
  g.add(heatBand);

  // Right purified water filtration tank (brushed-titanium vessel with vertical dark-petrol sight glass)
  const drumR = makeMesh(new CylinderGeometry(0.28, 0.28, 1.44, 24), mats.titaniumFrame);
  drumR.position.set(0.34, 0.84, 0);
  g.add(drumR);

  const sightChannel = makeMesh(new BoxGeometry(0.08, 1.02, 0.04), mats.darkAnodized);
  sightChannel.position.set(0.34, 0.86, 0.282);
  g.add(sightChannel);

  const sightWater = makeMesh(new CylinderGeometry(0.020, 0.020, 0.86, 12), mats.waterBladder);
  sightWater.position.set(0.34, 0.84, 0.302);
  g.add(sightWater);

  for (const ry of [0.46, 0.88, 1.30]) {
    const band = makeMesh(new TorusGeometry(0.295, 0.014, 8, 24).rotateX(Math.PI / 2), mats.titaniumFrame);
    band.position.set(0.34, ry, 0);
    g.add(band);
  }

  // Overhead insulated manifold header joining both drums
  const header = makeMesh(
    new CylinderGeometry(0.044, 0.044, 0.92, 12).rotateZ(Math.PI / 2),
    mats.titaniumFrame,
  );
  header.position.set(0, 1.78, 0);
  g.add(header);

  for (const cx of [-0.34, 0.34]) {
    const cap = makeMesh(new CylinderGeometry(0.34, 0.34, 0.12, 22), mats.darkAnodized);
    cap.position.set(cx, 1.66, 0);
    g.add(cap);
  }

  return g;
}

/** Clean overhead brushed-titanium insulated melt-water transfer pipe arch between units. */
export function buildCryoPipeArch(
  mats: CoreAerospaceMaterials,
  p0: [number, number, number],
  p1: [number, number, number],
  peakY = 2.58,
): Group {
  const g = new Group();
  const curve = new CatmullRomCurve3([
    new Vector3(p0[0], p0[1], p0[2]),
    new Vector3(p0[0], peakY, p0[2]),
    new Vector3((p0[0] + p1[0]) / 2, peakY, (p0[2] + p1[2]) / 2),
    new Vector3(p1[0], peakY, p1[2]),
    new Vector3(p1[0], p1[1], p1[2]),
  ]);
  g.add(makeMesh(new TubeGeometry(curve, 24, 0.036, 10, false), mats.titaniumFrame));
  return g;
}
