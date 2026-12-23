import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Path,
  PointLight,
  Shape,
  SpotLight,
  TorusGeometry,
  type Material,
} from "three";
import { BRIDGE_DIMS } from "./hull-floor";
import { createRoundedRectShape, makeMesh } from "./primitives";
import type { BridgeMaterialSet } from "./textures";

const { W, D, H } = BRIDGE_DIMS;

/** Sculpted architectural recessed ceiling luminaire capsule with dark glare baffle & metallic louver ribs. */
function buildRecessedCofferLuminaire(
  mats: BridgeMaterialSet,
  length: number,
  width: number,
  diffuserMat: Material,
): Group {
  const g = new Group();

  // Beveled pearl-white capsule shroud (bottom flat sits at -0.044)
  const shroud = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length + 0.14, width + 0.10, (width + 0.10) * 0.45), {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.whiteShell,
    false,
    true,
  );
  g.add(shroud);

  // Recessed dark glare-shield baffle rim cleanly proud below shroud (-0.044 -> -0.056)
  const baffle = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length + 0.04, width + 0.02, (width + 0.02) * 0.42), {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 3,
    }).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  baffle.position.set(0, -0.044, 0);
  g.add(baffle);

  // Soft frosted recessed diffuser lens cleanly below baffle (-0.056 -> -0.064 -> ZERO Z-fighting)
  const lens = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(length - 0.02, width - 0.026, (width - 0.026) * 0.40), {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 3,
    }).rotateX(Math.PI / 2),
    diffuserMat,
    false,
    false,
  );
  lens.position.set(0, -0.056, 0);
  g.add(lens);

  // Three brushed-titanium transverse architectural louver dividers across the diffuser
  for (const frac of [-0.28, 0.0, 0.28]) {
    const rib = makeMesh(new BoxGeometry(0.022, 0.012, width + 0.006), mats.titaniumFrame, false, true);
    rib.position.set(frac * length, -0.062, 0);
    g.add(rib);
  }
  return g;
}

/** Multi-tiered sculpted Subnautica ceiling ring dome with continuous louvered skylight ring & recessed luminaires. */
export function buildSculptedCeiling(mats: BridgeMaterialSet): Group {
  const g = new Group();
  g.name = "bridge_sculpted_ceiling";

  const ceilShape = new Shape();
  ceilShape.moveTo(0, 0);
  ceilShape.lineTo(W, 0);
  ceilShape.lineTo(W, D);
  ceilShape.lineTo(0, D);
  ceilShape.closePath();

  const x0 = 1.98;
  const x1 = 10.02;
  const z0 = 1.50;
  const z1 = 6.50;
  const ch = 1.05;
  const hole = new Path();
  hole.moveTo(x0 + ch, z0);
  hole.lineTo(x1 - ch, z0);
  hole.lineTo(x1, z0 + ch);
  hole.lineTo(x1, z1 - ch);
  hole.lineTo(x1 - ch, z1);
  hole.lineTo(x0 + ch, z1);
  hole.lineTo(x0, z1 - ch);
  hole.lineTo(x0, z0 + ch);
  hole.closePath();
  ceilShape.holes.push(hole);

  const ceilGeo = new ExtrudeGeometry(ceilShape, { curveSegments: 3, depth: 0.48, bevelEnabled: false });
  ceilGeo.rotateX(Math.PI / 2);
  const ceilPerimeter = makeMesh(ceilGeo, mats.whiteShell, true, true);
  ceilPerimeter.position.set(0, H + 0.48, 0);
  g.add(ceilPerimeter);

  // Matte acoustic dark-slate ceiling baffle (zero muddy brown specular glare smudges!)
  const cofferRoof = makeMesh(new BoxGeometry(8.6, 0.10, 5.6), mats.alcantaraSeat, false, true);
  cofferRoof.position.set(6.0, H + 0.52, 4.0);
  g.add(cofferRoof);

  const pad = 0.20;
  const trimOuter = new Shape();
  trimOuter.moveTo(x0 + ch - pad * 0.4, z0 - pad);
  trimOuter.lineTo(x1 - ch + pad * 0.4, z0 - pad);
  trimOuter.lineTo(x1 + pad, z0 + ch - pad * 0.4);
  trimOuter.lineTo(x1 + pad, z1 - ch + pad * 0.4);
  trimOuter.lineTo(x1 - ch + pad * 0.4, z1 + pad);
  trimOuter.lineTo(x0 + ch - pad * 0.4, z1 + pad);
  trimOuter.lineTo(x0 - pad, z1 - ch + pad * 0.4);
  trimOuter.lineTo(x0 - pad, z0 + ch - pad * 0.4);
  trimOuter.closePath();
  trimOuter.holes.push(hole);

  const trimGeo = new ExtrudeGeometry(trimOuter, {
    curveSegments: 3, depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.020,
    bevelSegments: 1,
  });
  trimGeo.rotateX(Math.PI / 2);
  const cofferTrim = makeMesh(trimGeo, mats.whiteShell, false, true);
  cofferTrim.position.set(0, H + 0.12, 0);
  g.add(cofferTrim);

  const makeAnnulus = (rOut: number, rIn: number, depth: number, bevel = 0.016): BufferGeometry => {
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
      curveSegments: 35,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  };

  const domeCenter = new Group();
  domeCenter.position.set(6.0, H, 4.0);

  // Outer sculpted pearl-white ring (bottom flat sits at 0.34 - 0.16 - 0.024 = 0.156)
  const outerRing = makeMesh(makeAnnulus(2.22, 1.62, 0.16, 0.024), mats.whiteShell, true, true);
  outerRing.position.set(0, 0.34, 0);
  domeCenter.add(outerRing);

  const silverRim = makeMesh(
    new TorusGeometry(1.92, 0.020, 12, 56).rotateX(Math.PI / 2),
    mats.titaniumFrame,
    false,
    true,
  );
  silverRim.position.set(0, 0.152, 0);
  domeCenter.add(silverRim);

  // Four tapered radial tie beams terminating cleanly inside the octagonal coffer wall (zero stubs!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bridge = makeMesh(new BoxGeometry(1.38, 0.10, 0.17), mats.whiteShell, false, true);
    bridge.position.set(Math.cos(a) * 2.68, 0.30, Math.sin(a) * 2.68);
    bridge.rotation.y = -a;
    domeCenter.add(bridge);
  }

  // Mid architectural cove housing continuous frosted skylight ring divided by 12 titanium louver fins
  const midDrum = makeMesh(makeAnnulus(1.66, 1.22, 0.24, 0.008), mats.alcantaraSeat, false, true);
  midDrum.position.set(0, 0.42, 0);
  domeCenter.add(midDrum);

  const skylightDiffuser = makeMesh(
    new TorusGeometry(1.44, 0.064, 14, 64).rotateX(Math.PI / 2),
    mats.coolStripEmissive,
    false,
    false,
  );
  skylightDiffuser.scale.set(1.0, 0.28, 1.0);
  skylightDiffuser.position.set(0, 0.164, 0);
  domeCenter.add(skylightDiffuser);

  // Slim inner & outer metallic retaining bezels framing the continuous skylight groove
  for (const rr of [1.34, 1.54]) {
    const rim = makeMesh(new TorusGeometry(rr, 0.011, 8, 56).rotateX(Math.PI / 2), mats.titaniumFrame, false, true);
    rim.position.set(0, 0.154, 0);
    domeCenter.add(rim);
  }

  // Twelve radial brushed-titanium louver ribs creating clean recessed architectural skylight bays
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = makeMesh(new BoxGeometry(0.42, 0.036, 0.026), mats.titaniumFrame, false, true);
    fin.position.set(Math.cos(a) * 1.44, 0.156, Math.sin(a) * 1.44);
    fin.rotation.y = -a;
    domeCenter.add(fin);
  }

  // Suspended pearl-white lower halo ring (bottom flat sits at -0.01 - 0.085 - 0.018 = -0.113)
  const lowerHalo = makeMesh(makeAnnulus(1.38, 1.04, 0.085, 0.018), mats.whiteShell, true, true);
  lowerHalo.position.set(0, -0.01, 0);
  domeCenter.add(lowerHalo);

  // Machined dark shadow-gap reveal groove housing a crisp slim recessed cyan accent ring (zero bare tube!)
  const haloGroove = makeMesh(
    new TorusGeometry(1.21, 0.034, 10, 56).rotateX(Math.PI / 2),
    mats.darkAnodized,
    false,
    true,
  );
  haloGroove.scale.set(1.0, 0.36, 1.0);
  haloGroove.position.set(0, -0.113, 0);
  domeCenter.add(haloGroove);

  const haloGlow = makeMesh(
    new TorusGeometry(1.21, 0.013, 10, 56).rotateX(Math.PI / 2),
    mats.cyanAccentEmissive,
    false,
    false,
  );
  haloGlow.position.set(0, -0.123, 0);
  domeCenter.add(haloGlow);

  // Four sculpted suspension pylons with flanged collars seated cleanly along the inner structural rim
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.cos(a) * 1.14;
    const sz = Math.sin(a) * 1.14;
    const strut = makeMesh(new CylinderGeometry(0.026, 0.036, 0.22, 14), mats.darkAnodized, false, true);
    strut.position.set(sx, 0.09, sz);
    domeCenter.add(strut);

    const collar = makeMesh(new CylinderGeometry(0.044, 0.048, 0.024, 14), mats.titaniumFrame, false, true);
    collar.position.set(sx, 0.008, sz);
    domeCenter.add(collar);
  }

  // Sculpted observatory center hub with concentric brushed-titanium ring & recessed soft circular glow
  const centerHub = makeMesh(new CylinderGeometry(0.56, 0.64, 0.10, 32), mats.whiteShell, false, true);
  centerHub.position.set(0, 0.44, 0);
  domeCenter.add(centerHub);

  const centerHubCore = makeMesh(new CylinderGeometry(0.36, 0.38, 0.12, 28), mats.alcantaraSeat, false, true);
  centerHubCore.position.set(0, 0.41, 0);
  domeCenter.add(centerHubCore);

  const hubLight = makeMesh(
    new TorusGeometry(0.45, 0.014, 10, 40).rotateX(Math.PI / 2),
    mats.coolStripEmissive,
    false,
    false,
  );
  hubLight.position.set(0, 0.382, 0);
  domeCenter.add(hubLight);

  // Four sculpted architectural recessed linear coffer luminaires (replacing raw floating sticks!)
  for (const [ax, az, rotY] of [
    [-2.82, -1.25, 0.28],
    [2.82, -1.25, -0.28],
    [-2.82, 1.25, -0.28],
    [2.82, 1.25, 0.28],
  ] as const) {
    const luminaire = buildRecessedCofferLuminaire(mats, 1.52, 0.16, mats.coolStripEmissive);
    luminaire.position.set(ax, 0.46, az);
    luminaire.rotation.y = rotY;
    domeCenter.add(luminaire);
  }

  g.add(domeCenter);

  // Recessed perimeter circular downlights with dark internal anti-glare baffles
  for (const [fx, fz] of [
    [1.35, 1.35],
    [10.65, 1.35],
    [1.35, 6.75],
    [10.65, 6.75],
  ] as const) {
    const bezel = makeMesh(new CylinderGeometry(0.13, 0.15, 0.024, 20), mats.titaniumFrame, false, true);
    bezel.position.set(fx, H - 0.004, fz);
    g.add(bezel);
    const baffle = makeMesh(new CylinderGeometry(0.105, 0.105, 0.016, 20), mats.darkAnodized, false, true);
    baffle.position.set(fx, H - 0.014, fz);
    g.add(baffle);
    const diffuser = makeMesh(new CylinderGeometry(0.086, 0.086, 0.010, 20), mats.coolStripEmissive, false, false);
    diffuser.position.set(fx, H - 0.020, fz);
    g.add(diffuser);
  }
  return g;
}

/**
 * Physically motivated, balanced bridge lighting rig (zero blown-out hotspots or ring glare streaks!).
 */
export function buildBridgeLighting(): Group {
  const g = new Group();
  g.name = "bridge_lighting_rig";

  const hemi = new HemisphereLight("#dceaf8", "#344050", 0.50);
  g.add(hemi);

  const marsSun = new SpotLight("#ffba7c", 74, 17, Math.PI * 0.36, 0.68, 1.6);
  marsSun.position.set(7.40, 2.34, 0.46);
  marsSun.target.position.set(5.40, 0.36, 4.45);
  marsSun.castShadow = true;
  marsSun.shadow.mapSize.set(1024, 1024);
  marsSun.shadow.camera.near = 0.4;
  marsSun.shadow.camera.far = 16;
  marsSun.shadow.bias = -0.00045;
  marsSun.shadow.normalBias = 0.024;
  marsSun.shadow.radius = 2.8;
  g.add(marsSun, marsSun.target);

  // Lowered well below lowerHalo (2.48 vs 2.93) so it softly lights the cabin without scorching the ceiling rings!
  const overheadFill = new PointLight("#e4f1fc", 3.1, 13.5, 1.7);
  overheadFill.position.set(6.0, 2.48, 4.00);
  g.add(overheadFill);

  const westTask = new PointLight("#d2ebff", 1.7, 5.4, 1.9);
  westTask.position.set(1.62, 2.18, 4.96);
  g.add(westTask);

  const eastFill = new PointLight("#edf4fb", 1.7, 5.8, 1.9);
  eastFill.position.set(9.45, 2.50, 4.96);
  g.add(eastFill);

  const aftFill = new PointLight("#e4eef8", 1.15, 5.6, 1.95);
  aftFill.position.set(5.00, 2.50, 6.45);
  g.add(aftFill);

  const vestibuleTask = new PointLight("#d8ecff", 0.55, 2.4, 2.1);
  vestibuleTask.position.set(5.00, 1.92, 8.20);
  g.add(vestibuleTask);

  return g;
}
