import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { makeMesh } from "../geometry";
import { makeCanvas, makeScreenTex, type CoreAerospaceMaterials } from "../materials";

let cachedSolarMat: MeshStandardMaterial | null = null;
let cachedSilverMliMat: MeshStandardMaterial | null = null;
let cachedGoldMliMat: MeshStandardMaterial | null = null;
let cachedCarbonBusMat: MeshStandardMaterial | null = null;

/** Procedural photovoltaic solar wafer grid material (deep sapphire silicon cells + silver busbars). */
function getSolarArrayMaterial(): MeshStandardMaterial {
  if (cachedSolarMat) return cachedSolarMat;
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#0e1c32";
  ctx.fillRect(0, 0, 512, 512);
  const cols = 8;
  const rows = 12;
  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      ctx.fillStyle = (r + k) % 2 === 0 ? "#122646" : "#152d52";
      ctx.fillRect(k * cw + 3, r * ch + 3, cw - 6, ch - 6);
      ctx.strokeStyle = "rgba(182, 208, 236, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(k * cw + cw * 0.5, r * ch + 3);
      ctx.lineTo(k * cw + cw * 0.5, (r + 1) * ch - 3);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#8aa4c0";
  ctx.lineWidth = 3;
  for (let k = 1; k < cols; k++) {
    ctx.beginPath();
    ctx.moveTo(k * cw, 0);
    ctx.lineTo(k * cw, 512);
    ctx.stroke();
  }
  const tex = makeScreenTex(c, []);
  cachedSolarMat = new MeshStandardMaterial({
    map: tex,
    roughness: 0.22,
    metalness: 0.52,
    envMapIntensity: 0.96,
  });
  return cachedSolarMat;
}

/** Procedural crinkled silver-aluminized MLI foil (NASA Psyche High Bay reference). */
function getCrinkledMliMaterial(tone: "silver" | "gold"): MeshStandardMaterial {
  if (tone === "silver" && cachedSilverMliMat) return cachedSilverMliMat;
  if (tone === "gold" && cachedGoldMliMat) return cachedGoldMliMat;

  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = tone === "silver" ? "#b6bec8" : "#b88424";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 14) {
    for (let x = 0; x < 512; x += 14) {
      const n = Math.sin(x * 0.27 + y * 0.43) * 0.5 + 0.5;
      const m = Math.cos(x * 0.39 - y * 0.21) * 0.5 + 0.5;
      if (tone === "silver") {
        ctx.fillStyle = n > 0.5 ? `rgba(238, 244, 250, ${0.18 + n * 0.16})` : `rgba(128, 138, 150, ${0.16 + m * 0.14})`;
      } else {
        ctx.fillStyle = n > 0.5 ? `rgba(236, 188, 78, ${0.22 + n * 0.20})` : `rgba(116, 74, 20, ${0.20 + m * 0.18})`;
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14, y + (m > 0.5 ? 5 : 11));
      ctx.lineTo(x + (n > 0.5 ? 5 : 12), y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = makeScreenTex(c, []);
  const mat = new MeshStandardMaterial({
    map: tex,
    roughness: tone === "silver" ? 0.28 : 0.30,
    metalness: tone === "silver" ? 0.84 : 0.78,
    flatShading: true,
    envMapIntensity: 1.02,
  });
  if (tone === "silver") cachedSilverMliMat = mat;
  else cachedGoldMliMat = mat;
  return mat;
}

/** Matte dark carbon-composite spacecraft bus with subtle structural fastener grid. */
function getCarbonBusMaterial(): MeshStandardMaterial {
  if (cachedCarbonBusMat) return cachedCarbonBusMat;
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#22262e";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  ctx.fillStyle = "rgba(180, 192, 206, 0.35)";
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = makeScreenTex(c, []);
  cachedCarbonBusMat = new MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.28,
    envMapIntensity: 0.65,
  });
  return cachedCarbonBusMat;
}

/**
 * HERO 1 — Authentic NASA JPL Psyche / Europa Clipper-Class Orbital Spacecraft in Cleanroom Cradle.
 * Faceted matte dark carbon-composite bus, crinkled silver & gold MLI thermal blankets, machined
 * billet aluminum frame, stacked stainless vacuum bellows + copper Kapton wire harnesses, angled
 * tubular carbon-fiber tripod holding a parabolic HGA dish & overhead cleanroom spreader crane.
 */
export function buildStowedMarsOrbiter(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw18_stowed_mars_orbiter";

  const carbonMat = getCarbonBusMaterial();
  const silverMli = getCrinkledMliMaterial("silver");
  const goldMli = getCrinkledMliMaterial("gold");
  const solarMat = getSolarArrayMaterial();

  // 1. Machined Ground Support Equipment (MGSE) Bolted Rotation Cradle
  const cradleBase = makeMesh(new BoxGeometry(1.88, 0.12, 1.48), mats.darkAnodized);
  cradleBase.position.set(0, 0.06, 0);
  g.add(cradleBase);

  const clampRing = makeMesh(new TorusGeometry(0.68, 0.030, 12, 32).rotateX(Math.PI / 2), mats.titaniumFrame);
  clampRing.position.set(0, 0.15, 0);
  g.add(clampRing);

  for (const sx of [-0.74, 0.74]) {
    const legA = makeMesh(new BoxGeometry(0.11, 0.56, 0.22), mats.whiteShell);
    legA.position.set(sx, 0.38, 0);
    g.add(legA);
    const collar = makeMesh(new CylinderGeometry(0.11, 0.11, 0.14, 18).rotateZ(Math.PI / 2), mats.titaniumFrame);
    collar.position.set(sx, 0.66, 0);
    g.add(collar);
  }

  // 2. Faceted Matte Carbon-Composite Spacecraft Bus (NASA Psyche proportion!)
  const busW = 1.24;
  const busH = 1.08;
  const busD = 0.94;
  const busY = 1.12;

  const busCore = makeMesh(new BoxGeometry(busW, busH, busD), carbonMat);
  busCore.position.set(0, busY, 0);
  g.add(busCore);

  // Machined aluminum structural corner rails & top/bottom flange frames
  for (const cx of [-busW / 2, busW / 2]) {
    for (const cz of [-busD / 2, busD / 2]) {
      const rail = makeMesh(new BoxGeometry(0.056, busH + 0.04, 0.056), mats.titaniumFrame);
      rail.position.set(cx, busY, cz);
      g.add(rail);
    }
  }
  for (const fy of [busY - busH / 2, busY + busH / 2]) {
    const flange = makeMesh(new BoxGeometry(busW + 0.08, 0.052, busD + 0.08), mats.darkAnodized);
    flange.position.set(0, fy, 0);
    g.add(flange);
  }

  // Crinkled Silver & Gold MLI Thermal Blankets tucked into side/lower structural bays
  const lowerMli = makeMesh(new BoxGeometry(busW - 0.16, 0.34, busD + 0.028), goldMli);
  lowerMli.position.set(0, busY - 0.30, 0);
  g.add(lowerMli);

  const sideMli = makeMesh(new BoxGeometry(busW + 0.028, 0.58, busD - 0.22), silverMli);
  sideMli.position.set(0, busY + 0.12, 0);
  g.add(sideMli);

  // 3. Europa Clipper MASPEX-Style Asymmetric Instrument Bay on Front (+Z) — ZERO googly eye!
  const instPlate = makeMesh(new BoxGeometry(0.96, 0.56, 0.045), mats.titaniumFrame);
  instPlate.position.set(0, busY + 0.16, busD / 2 + 0.024);
  g.add(instPlate);

  // Stacked stainless vacuum bellows spectrometer cylinder (right side)
  const specBase = makeMesh(new CylinderGeometry(0.11, 0.12, 0.44, 18), mats.titaniumFrame);
  specBase.position.set(0.26, busY + 0.16, busD / 2 + 0.14);
  g.add(specBase);
  for (let b = 0; b < 6; b++) {
    const ring = makeMesh(new TorusGeometry(0.118, 0.012, 8, 20).rotateX(Math.PI / 2), mats.darkAnodized);
    ring.position.set(0.26, busY + 0.01 + b * 0.056, busD / 2 + 0.14);
    g.add(ring);
  }

  // Dual baffled star-tracker & narrow-angle optical housing (left side, asymmetric!)
  const opticBox = makeMesh(new BoxGeometry(0.28, 0.24, 0.22), mats.darkAnodized);
  opticBox.position.set(-0.24, busY + 0.20, busD / 2 + 0.12);
  g.add(opticBox);
  const hood = makeMesh(new CylinderGeometry(0.068, 0.088, 0.18, 16).rotateX(Math.PI / 2), mats.titaniumFrame);
  hood.position.set(-0.24, busY + 0.20, busD / 2 + 0.26);
  g.add(hood);

  // Bundled copper/amber Kapton wire harness looms snaking cleanly across the instrument deck
  for (const hz of [0.06, -0.06]) {
    const loom = new CatmullRomCurve3([
      new Vector3(-0.36, busY + 0.02 + hz, busD / 2 + 0.06),
      new Vector3(-0.08, busY + 0.18 + hz, busD / 2 + 0.11),
      new Vector3(0.12, busY + 0.06 + hz, busD / 2 + 0.14),
      new Vector3(0.26, busY + 0.26 + hz, busD / 2 + 0.12),
    ]);
    g.add(makeMesh(new TubeGeometry(loom, 16, 0.012, 8, false), mats.goldAnodized));
  }

  // 4. Angled Tubular Carbon-Fiber Tripod Truss Holding Parabolic High-Gain Dish (NASA Psyche style!)
  const dishAnchor = new Vector3(-0.34, busY + 0.56, 0.08);
  const dishCenter = new Vector3(-0.54, busY + 1.04, 0.34);

  const tripodFeet: Vector3[] = [
    new Vector3(-0.56, busY + 0.54, -0.26),
    new Vector3(-0.56, busY + 0.54, 0.36),
    new Vector3(0.08, busY + 0.54, 0.12),
  ];
  for (const foot of tripodFeet) {
    const strut = new CatmullRomCurve3([foot, dishCenter.clone().lerp(foot, 0.18)]);
    g.add(makeMesh(new TubeGeometry(strut, 8, 0.022, 8, false), mats.darkAnodized));
  }

  const dishGroup = new Group();
  dishGroup.position.copy(dishCenter);
  dishGroup.rotation.set(0.56, 0.42, 0.18);

  const dishProfile = [
    new Vector2(0.0, 0.0),
    new Vector2(0.18, 0.020),
    new Vector2(0.42, 0.088),
    new Vector2(0.64, 0.195),
    new Vector2(0.62, 0.214),
    new Vector2(0.40, 0.106),
    new Vector2(0.16, 0.036),
    new Vector2(0.0, 0.028),
  ];
  const dish = makeMesh(new LatheGeometry(dishProfile, 40), mats.whiteShell);
  dish.rotation.x = Math.PI / 2;
  dishGroup.add(dish);
  const feedHub = makeMesh(new CylinderGeometry(0.068, 0.088, 0.08, 20).rotateX(Math.PI / 2), mats.goldAnodized);
  feedHub.position.set(0, 0, 0.06);
  dishGroup.add(feedHub);

  const dishRim = makeMesh(new TorusGeometry(0.63, 0.014, 10, 32), mats.titaniumFrame);
  dishRim.position.set(0, 0, 0.205);
  dishGroup.add(dishRim);

  const subRef = makeMesh(new CylinderGeometry(0.068, 0.044, 0.032, 16).rotateX(Math.PI / 2), mats.darkAnodized);
  subRef.position.set(0, 0, 0.38);
  dishGroup.add(subRef);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const sc = new CatmullRomCurve3([
      new Vector3(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.14),
      new Vector3(0, 0, 0.37),
    ]);
    dishGroup.add(makeMesh(new TubeGeometry(sc, 6, 0.010, 6, false), mats.darkAnodized));
  }
  g.add(dishGroup);

  // Secondary UHF / Ka magnetometer boom & RCS thruster pods on upper-right deck
  const magMast = makeMesh(new CylinderGeometry(0.020, 0.026, 0.72, 10), mats.titaniumFrame);
  magMast.position.set(0.38, busY + 0.88, -0.18);
  magMast.rotation.z = -0.18;
  g.add(magMast);
  const magHead = makeMesh(new BoxGeometry(0.12, 0.10, 0.12), goldMli);
  magHead.position.set(0.45, busY + 1.24, -0.18);
  g.add(magHead);

  // 5. Folded Dark-Sapphire Photovoltaic Solar Wing Assemblies on Left & Right Sides
  for (const sx of [-1, 1] as const) {
    const yoke = makeMesh(new CylinderGeometry(0.048, 0.058, 0.26, 12).rotateZ(Math.PI / 2), mats.titaniumFrame);
    yoke.position.set(sx * (busW / 2 + 0.13), busY, 0);
    g.add(yoke);

    const wing = new Group();
    wing.position.set(sx * (busW / 2 + 0.28), busY + 0.04, 0);
    wing.rotation.z = sx * 0.06;

    wing.add(makeMesh(new BoxGeometry(0.056, 1.28, 0.86), mats.darkAnodized));
    for (const fx of [-0.032, 0.032]) {
      const cells = makeMesh(new PlaneGeometry(0.78, 1.20), solarMat, false, true);
      cells.position.set(fx, 0, 0);
      cells.rotation.y = fx > 0 ? Math.PI / 2 : -Math.PI / 2;
      wing.add(cells);
    }
    g.add(wing);
  }

  // 6. Overhead Cleanroom Crane Spreader Beam & Rigging Cables (JPL High Bay reference!)
  const spreader = makeMesh(new BoxGeometry(2.24, 0.095, 0.14), mats.whiteShell);
  spreader.position.set(0, 2.74, 0);
  g.add(spreader);
  for (const ex of [-0.94, 0.94]) {
    const tip = makeMesh(new BoxGeometry(0.18, 0.105, 0.155), mats.goldAnodized);
    tip.position.set(ex, 2.74, 0);
    g.add(tip);
    const cable = makeMesh(new CylinderGeometry(0.008, 0.008, 1.06, 6), mats.titaniumFrame);
    cable.position.set(ex * 0.68, 2.20, 0);
    cable.rotation.z = ex > 0 ? 0.14 : -0.14;
    g.add(cable);
  }
  const hook = makeMesh(new CylinderGeometry(0.055, 0.055, 0.26, 12), mats.darkAnodized);
  hook.position.set(0, 2.88, 0);
  g.add(hook);

  void dishAnchor;
  return g;
}
