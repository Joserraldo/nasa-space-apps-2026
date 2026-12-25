import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Path,
  Shape,
  TorusGeometry,
  type Material,
} from "three";
import { createRoundedRectShape, makeMesh } from "./geometry";
import type { CoreAerospaceMaterials } from "./materials";

/** Shared extruded circular annulus ring helper for sculpted ceiling domes. */
export function makeCeilingAnnulus(rOut: number, rIn: number, depth: number, bevel = 0.016): BufferGeometry {
  const sh = new Shape();
  sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const hl = new Path();
  hl.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  sh.holes.push(hl);
  const geo = new ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 26,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** Sculpted architectural recessed ceiling luminaire capsule with glare baffle & metallic louver ribs. */
export function buildRecessedLinearLuminaire(
  mats: CoreAerospaceMaterials,
  length: number,
  width: number,
  diffuserMat?: Material,
): Group {
  const g = new Group();
  const lensMat = diffuserMat ?? mats.warmStripEmissive;

  const shroud = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length + 0.14, width + 0.10, (width + 0.10) * 0.45), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
    false,
    true,
  );
  g.add(shroud);

  const baffle = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length + 0.04, width + 0.02, (width + 0.02) * 0.42), {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 8,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  baffle.position.set(0, -0.041, 0);
  g.add(baffle);

  const lens = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length - 0.02, width - 0.026, (width - 0.026) * 0.40), {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 8,
    }).rotateX(Math.PI / 2),
    lensMat,
    false,
    false,
  );
  lens.position.set(0, -0.053, 0);
  g.add(lens);

  for (const frac of [-0.28, 0.0, 0.28]) {
    const rib = makeMesh(new BoxGeometry(0.022, 0.012, width + 0.006), mats.titaniumFrame, false, true);
    rib.position.set(frac * length, -0.059, 0);
    g.add(rib);
  }
  return g;
}

/** Multi-tiered Subnautica circular ceiling skylight ring assembly with continuous louvered diffuser. */
export function buildCeilingDomeRing(
  mats: CoreAerospaceMaterials,
  scale = 1.0,
  accentMat?: Material,
): Group {
  const dome = new Group();
  const accent = accentMat ?? mats.cyanAccentEmissive;

  const outerRing = makeMesh(makeCeilingAnnulus(1.92 * scale, 1.38 * scale, 0.14, 0.020), mats.whiteShell, true, true);
  outerRing.position.set(0, 0.30, 0);
  dome.add(outerRing);

  const silverRim = makeMesh(
    new TorusGeometry(1.65 * scale, 0.018 * scale, 8, 30).rotateX(Math.PI / 2),
    mats.titaniumFrame,
    false,
    true,
  );
  silverRim.position.set(0, 0.138, 0);
  dome.add(silverRim);

  // Matte dark-slate cove housing a continuous frosted skylight ring divided by titanium louvers
  const midDrum = makeMesh(makeCeilingAnnulus(1.42 * scale, 1.02 * scale, 0.22, 0.008), mats.alcantaraSeat, false, true);
  midDrum.position.set(0, 0.38, 0);
  dome.add(midDrum);

  const skylightDiffuser = makeMesh(
    new TorusGeometry(1.22 * scale, 0.056 * scale, 8, 32).rotateX(Math.PI / 2),
    mats.coolStripEmissive,
    false,
    false,
  );
  skylightDiffuser.scale.set(1.0, 0.28, 1.0);
  skylightDiffuser.position.set(0, 0.148, 0);
  dome.add(skylightDiffuser);

  for (const rr of [1.13 * scale, 1.31 * scale]) {
    const rim = makeMesh(new TorusGeometry(rr, 0.010 * scale, 6, 28).rotateX(Math.PI / 2), mats.titaniumFrame, false, true);
    rim.position.set(0, 0.138, 0);
    dome.add(rim);
  }

  const finCount = scale < 0.75 ? 8 : 12;
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    const fin = makeMesh(new BoxGeometry(0.38 * scale, 0.032, 0.024 * scale), mats.titaniumFrame, false, true);
    fin.position.set(Math.cos(a) * 1.22 * scale, 0.140, Math.sin(a) * 1.22 * scale);
    fin.rotation.y = -a;
    dome.add(fin);
  }

  // Suspended lower pearl-white halo with machined dark underside shadow-gap groove & recessed accent ring
  const lowerHalo = makeMesh(makeCeilingAnnulus(1.18 * scale, 0.88 * scale, 0.075, 0.015), mats.whiteShell, true, true);
  lowerHalo.position.set(0, -0.01, 0);
  dome.add(lowerHalo);

  const haloGroove = makeMesh(
    new TorusGeometry(1.03 * scale, 0.030 * scale, 8, 28).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  haloGroove.scale.set(1.0, 0.36, 1.0);
  haloGroove.position.set(0, -0.100, 0);
  dome.add(haloGroove);

  const haloGlow = makeMesh(
    new TorusGeometry(1.03 * scale, 0.012 * scale, 6, 28).rotateX(Math.PI / 2),
    accent,
    false,
    false,
  );
  haloGlow.position.set(0, -0.109, 0);
  dome.add(haloGlow);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.cos(a) * 0.96 * scale;
    const sz = Math.sin(a) * 0.96 * scale;
    const strut = makeMesh(new CylinderGeometry(0.024 * scale, 0.032 * scale, 0.21, 8), mats.darkAnodized, false, true);
    strut.position.set(sx, 0.08, sz);
    dome.add(strut);
    const collar = makeMesh(new CylinderGeometry(0.038 * scale, 0.042 * scale, 0.022, 8), mats.titaniumFrame, false, true);
    collar.position.set(sx, 0.004, sz);
    dome.add(collar);
  }

  const centerHub = makeMesh(new CylinderGeometry(0.46 * scale, 0.52 * scale, 0.09, 18), mats.whiteShell, false, true);
  centerHub.position.set(0, 0.40, 0);
  dome.add(centerHub);

  const centerCore = makeMesh(new CylinderGeometry(0.30 * scale, 0.32 * scale, 0.11, 16), mats.alcantaraSeat, false, true);
  centerCore.position.set(0, 0.37, 0);
  dome.add(centerCore);

  const hubLight = makeMesh(
    new TorusGeometry(0.38 * scale, 0.012 * scale, 6, 22).rotateX(Math.PI / 2),
    mats.coolStripEmissive,
    false,
    false,
  );
  hubLight.position.set(0, 0.346, 0);
  dome.add(hubLight);

  return dome;
}

/** Flush recessed circular ceiling downlight fixture with anti-glare dark inner baffle. */
export function addCeilingDownlight(
  parent: Group,
  mats: CoreAerospaceMaterials,
  x: number,
  y: number,
  z: number,
  diffuserMat?: Material,
): void {
  const bezel = makeMesh(new CylinderGeometry(0.125, 0.145, 0.024, 14), mats.titaniumFrame, false, true);
  bezel.position.set(x, y - 0.004, z);
  parent.add(bezel);
  const baffle = makeMesh(new CylinderGeometry(0.100, 0.100, 0.016, 14), mats.darkAnodized, false, true);
  baffle.position.set(x, y - 0.014, z);
  parent.add(baffle);
  const diff = makeMesh(
    new CylinderGeometry(0.082, 0.082, 0.010, 14),
    diffuserMat ?? mats.coolStripEmissive,
    false,
    false,
  );
  diff.position.set(x, y - 0.020, z);
  parent.add(diff);
}
