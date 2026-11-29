import { CylinderGeometry, Group, Mesh, TorusGeometry } from "three";
import { chamferBox, pipeRun, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { boostVertexLuminance, boxAt, boxCenter, extrudedMesh, weldedColoredGeometry, type PaletteKey } from "./helpers";

export type PolarModuleMode = "drillBase" | "melter" | "iceTank" | "pipeArch";

const GLACIAL_ICE_TINT: [number, number, number] = [1.88, 2.28, 2.68];
const GLACIAL_CORE_TINT: [number, number, number] = [2.10, 2.48, 2.85];

function cylMesh(radius: number, length: number, color: PaletteKey, openEnded = false): Mesh {
  const geo = cachedGeometry(["polarPipeCyl", radius, length, color, openEnded ? 1 : 0], () =>
    coloredGeometry(finishGeometry(new CylinderGeometry(radius, radius, length, 8, 1, openEnded)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

function elbowMesh(bendR: number, tubeR: number, arc: number, segs: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["polarPipeElbow", bendR, tubeR, arc, segs, color], () =>
    coloredGeometry(finishGeometry(new TorusGeometry(bendR, tubeR, 8, segs, arc)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

function iceBlock(size: [number, number, number], center: [number, number, number], rot: [number, number, number]): Mesh {
  const [w, h, d] = size;
  const geo = cachedGeometry(["polarIceBlock", w, h, d], () =>
    boostVertexLuminance(coloredGeometry(chamferBox(w, h, d, Math.min(w, h, d) * 0.16), "ice", { weld: true }), GLACIAL_ICE_TINT),
  );
  const mesh = new Mesh(geo, materials.M_palette);
  mesh.position.set(...center);
  mesh.rotation.set(...rot);
  return mesh;
}

/** 90-degree XY rounded elbow with ribbed glowing cyan sleeve matching docs/referencias/v3/v3-t054.60.jpg. */
function addLitElbowXY(
  group: Group,
  cx: number,
  cy: number,
  startAngle: number,
  bendR: number,
  tubeR: number,
): void {
  const body = elbowMesh(bendR, tubeR, Math.PI / 2, 6, "white");
  body.position.set(cx, cy, 0);
  body.rotation.z = startAngle;
  group.add(body);

  const pad = 0.08;
  const glow = elbowMesh(bendR, tubeR + 0.014, Math.PI / 2 - pad * 2, 4, "cyan");
  glow.position.set(cx, cy, 0);
  glow.rotation.z = startAngle + pad;
  group.add(glow);

  for (const [ang, rAdd, thickness] of [
    [startAngle + 0.04, 0.032, 0.065],
    [startAngle + Math.PI / 4, 0.024, 0.035],
    [startAngle + Math.PI / 2 - 0.04, 0.032, 0.065],
  ] as const) {
    const collar = cylMesh(tubeR + rAdd, thickness, "steelSlate", false);
    collar.position.set(cx + Math.cos(ang) * bendR, cy + Math.sin(ang) * bendR, 0);
    collar.rotation.z = ang;
    group.add(collar);
  }
}

/**
 * Pressurized sealed polar ice-core extraction rig (`NW-08-A` `drillBase`, <= 1,500 tris):
 * cool-white twin-rail gantry housing with cyan accents, motorized rotary gearbox carriage,
 * bolted deck pressure flange, crystal-clear M_glass vacuum containment sleeve sealing the borehole
 * from the 101 kPa habitat cabin, and metallic spiral auger boring into glowing glacial ice inside.
 */
function buildDrillBase(group: Group): void {
  // 1. Heavy bolted floor pressure flange + airtight cyan gasket + glowing glacial ice core inside seal
  const outerRim = cylMesh(0.74, 0.12, "steelSlate", false);
  outerRim.position.set(0, 0.06, 0);
  const cyanRim = cylMesh(0.49, 0.048, "cyan", true);
  cyanRim.position.set(0, 0.13, 0);
  // Frozen translucent glacial ice borehole bed + core stub sealed inside pressure sleeve
  const holeIceGeo = cachedGeometry(["polarHoleIce"], () =>
    boostVertexLuminance(coloredGeometry(finishGeometry(new CylinderGeometry(0.41, 0.41, 0.09, 8)), "ice", { weld: true }), GLACIAL_CORE_TINT),
  );
  const holeIce = new Mesh(holeIceGeo, materials.M_palette);
  holeIce.position.set(0, 0.075, 0);
  group.add(outerRim, cyanRim, holeIce);

  // Crystalline glacial ice-core fragments contained STRICTLY INSIDE the sealed glass pressure sleeve
  group.add(
    iceBlock([0.22, 0.24, 0.20], [-0.14, 0.24, 0.12], [0.10, 0.38, -0.08]),
    iceBlock([0.20, 0.22, 0.19], [0.15, 0.22, 0.11], [-0.12, -0.42, 0.10]),
  );

  // Cylindrical pressurized M_glass containment airlock sleeve sealing the drill borehole (`y = 0.12..1.34`)
  const sealTubeGeo = cachedGeometry(["polarDrillSealTube"], () =>
    finishGeometry(new CylinderGeometry(0.44, 0.44, 1.20, 12, 1, true)),
  );
  const sealTube = new Mesh(sealTubeGeo, materials.M_glass);
  sealTube.position.set(0, 0.72, 0);
  // Upper rotary vacuum-gland bulkhead ring sealing sleeve cleanly beneath drive gearbox
  const topFlange = cylMesh(0.51, 0.10, "steelSlate", false);
  topFlange.position.set(0, 1.33, 0);
  const topSealGlow = cylMesh(0.47, 0.042, "cyan", true);
  topSealGlow.position.set(0, 1.26, 0);
  group.add(sealTube, topFlange, topSealGlow);

  // 2. Precision Cool-White Twin-Column Industrial Drill Gantry Frame (`y = 0.08..2.84 m`)
  for (const sx of [-0.62, 0.62]) {
    group.add(boxAt([0.22, 2.66, 0.26], "white", [sx, 0.08, 0], 0.02, ["bottom"]));
    group.add(boxAt([0.09, 2.52, 0.08], "steelSlate", [sx * 0.80, 0.16, 0], 0.01, ["bottom"]));
    group.add(boxAt([0.045, 1.88, 0.036], "cyan", [sx, 0.48, 0.132], 0.006));
  }
  // External cabin-to-borehole pressure seal monitor gauge on right column (emerald SEAL OK bar)
  group.add(boxAt([0.18, 0.34, 0.16], "deepSlate", [0.62, 1.18, 0.18], 0.012));
  group.add(boxAt([0.11, 0.07, 0.03], "doorOpen", [0.62, 1.40, 0.26], 0.005));
  group.add(boxAt([0.11, 0.10, 0.03], "cyan", [0.62, 1.24, 0.26], 0.005));

  // Overhead white gantry crosshead & drive actuator
  group.add(boxAt([1.54, 0.24, 0.38], "white", [0, 2.64, 0], 0.022));
  group.add(boxAt([1.14, 0.048, 0.04], "cyan", [0, 2.74, 0.195], 0.006));

  // 3. Sculpted White Motorized Rotary Gearbox Carriage (`y = 1.38..1.98 m`)
  group.add(boxAt([0.98, 0.56, 0.52], "white", [0, 1.38, 0], 0.024, ["bottom"]));
  group.add(boxAt([1.02, 0.10, 0.54], "blue", [0, 1.62, 0], 0.012));
  group.add(boxAt([0.78, 0.055, 0.04], "cyan", [0, 1.78, 0.265], 0.006));
  // Hydraulic feed piston descending from top crosshead into rotary carriage
  const piston = cylMesh(0.085, 0.72, "hull", false);
  piston.position.set(0, 2.30, 0);
  // Rotary drill chuck sealed inside upper gland (`y = 1.22..1.38`)
  const chuck = cylMesh(0.16, 0.16, "steelSlate", false);
  chuck.position.set(0, 1.30, 0);
  group.add(piston, chuck);

  // 4. Visible Metallic Spiral Auger Drill Bit boring into the glacial ice core INSIDE the sealed chamber
  const bitShaft = cylMesh(0.062, 1.22, "hull", false);
  bitShaft.position.set(0, 0.67, 0);
  group.add(bitShaft);
  for (let i = 0; i < 4; i++) {
    const flight = extrudedMesh(polygonRing(0.19, 0.072, 6), 0.046, 0.007, "white", [0, 0.30 + i * 0.24, 0]);
    flight.rotation.x = -Math.PI / 2 + 0.24;
    flight.rotation.y = i * 0.85;
    group.add(flight);
  }

  // Sealed slurry extraction transfer pipe connecting drill carriage to adjacent glass ice tank
  const sidePipe = cylMesh(0.09, 0.96, "white", true);
  sidePipe.position.set(-0.92, 1.66, 0);
  sidePipe.rotation.z = Math.PI / 2;
  const sideGlow = cylMesh(0.102, 0.22, "cyan", true);
  sideGlow.position.set(-1.02, 1.66, 0);
  sideGlow.rotation.z = Math.PI / 2;
  group.add(sidePipe, sideGlow);
}

/**
 * Thermal ice melter chamber (`NW-08-A` `melter`, <= 1,500 tris):
 * cool-white & steelSlate industrial housing with a LARGE front M_glass melting window revealing
 * bright white-blue glacial ice blocks sitting over a glowing cyan meltwater tray.
 */
function buildMelter(group: Group): void {
  // Heavy slate & white base platform
  group.add(boxAt([1.38, 0.14, 1.08], "deepSlate", [0, 0, 0], 0.018, ["bottom"]));
  group.add(boxAt([1.26, 0.12, 0.96], "white", [0, 0.14, 0], 0.018, ["bottom"]));

  // Back & side cool-white insulated chamber walls leaving a HUGE recessed front glass window (`z > 0`)
  const backPanel = boxAt([1.12, 1.24, 0.24], "white", [-0.08, 0.26, -0.32], 0.02, ["bottom"]);
  backPanel.geometry = boostVertexLuminance(backPanel.geometry, [1.55, 1.66, 1.82]);
  group.add(backPanel);
  for (const sx of [-0.56, 0.40]) {
    group.add(boxAt([0.16, 1.24, 0.84], "white", [sx, 0.26, 0.02], 0.018, ["bottom"]));
    group.add(boxAt([0.04, 0.88, 0.04], "cyan", [sx, 0.44, 0.445], 0.006));
  }
  // Upper white hopper hood + blue structural trim
  group.add(boxAt([1.16, 0.24, 0.90], "white", [-0.08, 1.48, 0.02], 0.022));
  group.add(boxAt([1.18, 0.08, 0.92], "blue", [-0.08, 1.42, 0.02], 0.012));
  // Open hopper mouth on top with visible white-blue ice blocks queued to melt
  group.add(iceBlock([0.34, 0.18, 0.28], [-0.14, 1.72, 0.02], [0.12, 0.35, -0.08]));

  // Glowing cyan meltwater basin at bottom of glass chamber + 4 BRIGHT WHITE-BLUE ICE BLOCKS INSIDE!
  group.add(boxAt([0.82, 0.10, 0.56], "cyan", [-0.08, 0.28, 0.10], 0.01, ["bottom"]));
  group.add(
    iceBlock([0.36, 0.28, 0.30], [-0.24, 0.56, 0.14], [0.10, 0.26, -0.14]),
    iceBlock([0.34, 0.26, 0.28], [0.10, 0.54, 0.16], [-0.12, -0.32, 0.10]),
    iceBlock([0.32, 0.26, 0.28], [-0.08, 0.84, 0.14], [0.14, 0.44, 0.18]),
    iceBlock([0.28, 0.22, 0.24], [0.08, 1.06, 0.12], [-0.16, 0.18, -0.12]),
  );

  // Large clear front M_glass melting chamber observation window
  const frontGlass = new Mesh(chamferBox(0.84, 1.12, 0.032, 0.006), materials.M_glass);
  frontGlass.position.set(-0.08, 0.88, 0.43);
  group.add(frontGlass);

  // Side pump manifold + cyan water transfer outflow pipe
  group.add(boxAt([0.34, 0.72, 0.50], "steelSlate", [0.58, 0.26, 0], 0.014, ["bottom"]));
  group.add(boxAt([0.16, 0.26, 0.04], "cyan", [0.58, 0.64, 0.255], 0.006));
  const outPipe = cylMesh(0.095, 0.84, "white", true);
  outPipe.position.set(0.82, 0.78, 0);
  outPipe.rotation.z = Math.PI / 2;
  const outGlow = cylMesh(0.108, 0.20, "cyan", true);
  outGlow.position.set(0.92, 0.78, 0);
  outGlow.rotation.z = Math.PI / 2;
  group.add(outPipe, outGlow);
}

/**
 * Cryogenic glass ice storage tank (`NW-08-A` `iceTank`, <= 1,500 tris):
 * open 360-degree M_glass pressure vessel between cool-white end-caps packed with stacked,
 * unmistakable white-blue glacial ice blocks inside.
 */
function buildIceTank(group: Group): void {
  // Base plinth & lower white pressure cap
  group.add(boxAt([1.16, 0.14, 1.16], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
  const botCap = extrudedMesh(polygonShape(0.48, 8), 0.24, 0.018, "white", [0, 0.26, 0]);
  botCap.rotation.x = -Math.PI / 2;
  const botGlow = extrudedMesh(polygonRing(0.50, 0.44, 8), 0.055, 0.008, "cyan", [0, 0.38, 0]);
  botGlow.rotation.x = -Math.PI / 2;

  // Upper white pressure cap & cryo manifold top
  const topCap = extrudedMesh(polygonShape(0.48, 8), 0.26, 0.018, "white", [0, 1.84, 0]);
  topCap.rotation.x = -Math.PI / 2;
  const topGlow = extrudedMesh(polygonRing(0.50, 0.44, 8), 0.055, 0.008, "cyan", [0, 1.70, 0]);
  topGlow.rotation.x = -Math.PI / 2;
  group.add(botCap, botGlow, topCap, topGlow);

  // 4 sleek exterior steelSlate pressure tie-rods framing the full-height glass cylinder
  for (const [rx, rz] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]] as const) {
    const rod = cylMesh(0.036, 1.62, "steelSlate", false);
    rod.position.set(rx, 1.04, rz);
    group.add(rod);
  }

  // Open full-height 360-degree M_glass containment vessel (`y = 0.38..1.72`)
  const glassGeo = cachedGeometry(["polarGlassTankCyl"], () =>
    finishGeometry(new CylinderGeometry(0.42, 0.42, 1.32, 12)),
  );
  const glassCyl = new Mesh(glassGeo, materials.M_glass);
  glassCyl.position.set(0, 1.05, 0);
  group.add(glassCyl);

  // Stacked white-blue glacial ice blocks clearly visible right through the glass tank!
  group.add(
    iceBlock([0.44, 0.28, 0.42], [-0.04, 0.56, 0.02], [0.06, 0.22, -0.05]),
    iceBlock([0.40, 0.28, 0.38], [0.05, 0.84, -0.03], [-0.08, 0.65, 0.08]),
    iceBlock([0.42, 0.28, 0.40], [-0.03, 1.12, 0.04], [0.09, -0.35, -0.07]),
    iceBlock([0.38, 0.26, 0.36], [0.04, 1.38, -0.02], [-0.07, 0.48, 0.10]),
    iceBlock([0.32, 0.20, 0.30], [-0.02, 1.58, 0.02], [0.10, 0.18, -0.06]),
  );

  // Top riser pipe stub
  const riser = cylMesh(0.10, 0.36, "white", false);
  riser.position.set(0, 2.16, 0);
  const riserGlow = cylMesh(0.115, 0.12, "cyan", false);
  riserGlow.position.set(0, 2.22, 0);
  group.add(riser, riserGlow);
}

/** Authentic v3-t054.60 rounded white-gray pipe arch with glowing ribbed cyan 90-degree elbows. */
function buildPipeArch(group: Group): void {
  const halfSpan = 1.10;
  const bendR = 0.28;
  const tubeR = 0.115;
  const elbowY = 2.18;

  for (const sx of [-halfSpan, halfSpan]) {
    group.add(boxAt([0.44, 0.20, 0.44], "deepSlate", [sx, 0, 0], 0.018, ["bottom"]));
    group.add(boxAt([0.34, 0.12, 0.34], "hull", [sx, 0.20, 0], 0.014, ["bottom"]));

    const leg = cylMesh(tubeR, elbowY - 0.30, "white", true);
    leg.position.set(sx, 0.30 + (elbowY - 0.30) / 2, 0);
    group.add(leg);

    const midBand = cylMesh(tubeR + 0.022, 0.10, "steelSlate", false);
    midBand.position.set(sx, 1.18, 0);
    group.add(midBand);
  }

  addLitElbowXY(group, -(halfSpan - bendR), elbowY, Math.PI / 2, bendR, tubeR);
  addLitElbowXY(group, halfSpan - bendR, elbowY, 0, bendR, tubeR);

  const topY = elbowY + bendR;
  const horizLen = (halfSpan - bendR) * 2;
  const horiz = cylMesh(tubeR, horizLen, "white", true);
  horiz.position.set(0, topY, 0);
  horiz.rotation.z = Math.PI / 2;
  const centerGlow = cylMesh(tubeR + 0.014, 0.32, "cyan", true);
  centerGlow.position.set(0, topY, 0);
  centerGlow.rotation.z = Math.PI / 2;
  group.add(horiz, centerGlow);
  for (const fx of [-0.18, 0, 0.18]) {
    const rib = cylMesh(tubeR + 0.03, fx === 0 ? 0.04 : 0.065, "steelSlate", false);
    rib.position.set(fx, topY, 0);
    rib.rotation.z = Math.PI / 2;
    group.add(rib);
  }
}

/**
 * Slim upright charging tower (left) connected by curved umbilical cable to a separate
 * portable polar work battery pack (right) on `NW-03-A` `polarWork`.
 */
export function buildPolarWorkBattery(group: Group, screenMatMesh: Mesh): void {
  group.add(boxAt([1.68, 0.04, 0.88], "steelSlate", [0, 0, 0], 0.01, ["bottom"]));
  group.add(boxAt([1.54, 0.018, 0.74], "cyan", [0, 0.035, 0], 0.006));
  group.add(boxAt([1.44, 0.024, 0.64], "deepSlate", [0, 0.04, 0], 0.006));

  group.add(boxAt([0.48, 1.32, 0.30], "white", [-0.48, 0.05, -0.06], 0.02, ["bottom"]));
  group.add(boxAt([0.52, 0.14, 0.34], "hull", [-0.48, 0.05, -0.06], 0.014, ["bottom"]));
  group.add(boxAt([0.32, 0.035, 0.04], "cyan", [-0.48, 1.30, 0.095], 0.005));
  screenMatMesh.position.set(-0.48, 0.98, 0.096);
  group.add(screenMatMesh);

  const cable = new Mesh(
    weldedColoredGeometry(
      pipeRun(
        [
          [-0.24, 0.62, -0.04],
          [-0.08, 0.34, 0.08],
          [0.08, 0.38, 0.08],
          [0.18, 0.42, 0.02],
        ],
        0.028,
        8,
      ),
      "deepSlate",
    ),
    materials.M_palette,
  );
  group.add(cable);
  group.add(boxCenter([0.07, 0.08, 0.08], "cyan", [0.16, 0.42, 0.02], 0.008));

  group.add(boxAt([0.66, 0.42, 0.46], "deepSlate", [0.46, 0.06, 0.02], 0.018, ["bottom"]));
  group.add(boxAt([0.60, 0.10, 0.42], "white", [0.46, 0.47, 0.02], 0.014));
  for (const bx of [0.13, 0.79]) {
    group.add(boxAt([0.075, 0.40, 0.48], "warning", [bx, 0.09, 0.02], 0.014, ["bottom"]));
    group.add(boxAt([0.05, 0.10, 0.24], "steelSlate", [bx === 0.13 ? 0.26 : 0.66, 0.56, 0.02], 0.009, ["bottom"]));
  }
  for (const lx of [0.30, 0.46, 0.62]) {
    group.add(boxAt([0.09, 0.24, 0.03], "cyan", [lx, 0.18, 0.255], 0.006));
  }
}

/** Dispatch helper for polar extraction pieces registered under canonical NW-08-A. */
export function buildPolarIceModule(group: Group, mode: PolarModuleMode): void {
  if (mode === "drillBase") buildDrillBase(group);
  else if (mode === "melter") buildMelter(group);
  else if (mode === "iceTank") buildIceTank(group);
  else buildPipeArch(group);
}
