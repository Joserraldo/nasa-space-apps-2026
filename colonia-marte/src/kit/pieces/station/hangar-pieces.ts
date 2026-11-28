import { CylinderGeometry, Group, Mesh } from "three";
import { chamferBox, pipeRun, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";
import {
  alignBaseCenter,
  boostVertexLuminance,
  boxAt,
  boxCenter,
  extraScreenMesh,
  parseChoice,
  parseRecord,
  weldedColoredGeometry,
  type PaletteKey,
} from "./helpers";

export interface GantryCraneParams {
  detail: VehicleDetail;
}

export function parseGantryCrane(input: unknown): GantryCraneParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

const hangarEquipModes = [
  "fuel", "forklift", "booth", "robotArm", "workPlatform", "toolCart", "cableRun", "vacuumBulkhead",
] as const;
export type HangarEquipMode = typeof hangarEquipModes[number];

export interface HangarEquipParams {
  mode: HangarEquipMode;
}

export function parseHangarEquip(input: unknown): HangarEquipParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, hangarEquipModes, "fuel") };
}

function cylMesh(radius: number, width: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["hangarCyl", radius, width, color], () =>
    coloredGeometry(finishGeometry(new CylinderGeometry(radius, radius, width, 8)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

/**
 * Real hangar-scale full-bay overhead gantry crane (`NW-04-A`, largeFurniture, 3 descending LODs).
 * Spans 13.4 m across the double-height hangar bay (`height = 5.12 m`) cleanly over the MV-12 lander.
 */
function buildGantryCrane(detail: VehicleDetail): Group {
  const group = new Group();
  const halfSpan = 6.70;

  // 1. Heavy floor end-truck rail bogies + tall tapered A-frame gantry columns (`y = 0 .. 4.68 m`)
  for (const sx of [-halfSpan, halfSpan]) {
    group.add(boxAt([0.52, 0.24, 2.36], "deepSlate", [sx, 0.16, 0], 0.022, ["bottom"]));
    group.add(boxAt([0.56, 0.10, 2.18], "blue", [sx, 0.36, 0], 0.014));
    for (const wz of [-0.84, 0.84]) {
      const wheel = cylMesh(0.18, 0.20, "steelSlate");
      wheel.position.set(sx, 0.18, wz);
      wheel.rotation.z = Math.PI / 2;
      group.add(wheel);
    }
    // Twin tall inclined cool-white A-frame structural legs (`y = 0.42 .. 4.68 m`)
    for (const lz of [-0.72, 0.72]) {
      const leg = boxCenter([0.28, 4.32, 0.26], "white", [sx, 2.54, lz * 0.62], 0.022);
      leg.rotation.x = lz < 0 ? 0.13 : -0.13;
      group.add(leg);
    }
    if (detail !== "far") {
      group.add(boxAt([0.28, 0.16, 1.38], "steelSlate", [sx, 2.24, 0], 0.016));
      group.add(boxAt([0.26, 0.14, 0.96], "steelSlate", [sx, 3.52, 0], 0.014));
      group.add(boxAt([0.065, 1.15, 0.065], "cyan", [sx, 2.40, 0.56], 0.008));
    }
    group.add(boxAt([0.52, 0.36, 0.96], "hull", [sx, 4.46, 0], 0.022));
  }

  // 2. Massive twin overhead cool-white & steelSlate box-girder bridge beams (`span = 13.9 m`, `y = 4.64 .. 5.12 m`)
  const fullSpan = halfSpan * 2 + 0.52;
  for (const gz of [-0.34, 0.34]) {
    group.add(boxAt([fullSpan, 0.34, 0.20], "white", [0, 4.68, gz], 0.02));
    group.add(boxAt([fullSpan - 0.12, 0.09, 0.24], "steelSlate", [0, 5.00, gz], 0.012));
    group.add(boxAt([fullSpan - 0.24, 0.08, 0.22], "blue", [0, 4.62, gz], 0.01));
  }

  // Structural bridge cross-diaphragms & glowing cyan overhead bay clearance strips
  const tieCount = detail === "near" ? 9 : detail === "middle" ? 5 : 3;
  for (let i = 0; i < tieCount; i++) {
    const tx = -5.4 + (i * 10.8) / (tieCount - 1);
    group.add(boxAt([0.16, 0.20, 0.82], "steelSlate", [tx, 4.72, 0], 0.014));
  }
  if (detail === "near") {
    for (const sx of [-3.8, 0, 3.8]) {
      group.add(boxAt([2.10, 0.055, 0.04], "cyan", [sx, 4.82, 0.45], 0.006));
      group.add(boxAt([2.10, 0.055, 0.04], "cyan", [sx, 4.82, -0.45], 0.006));
    }
    // Overhead bridge maintenance catwalk handrail along rear girder
    group.add(boxAt([fullSpan - 0.80, 0.05, 0.05], "steelSlate", [0, 5.32, -0.48], 0.008));
  }

  // 3. Heavy motorized hoist trolley & spreader hook parked cleanly off-center (`x = -2.90`) above bay
  const hx = -2.90;
  group.add(boxAt([1.32, 0.28, 0.94], "steelSlate", [hx, 4.38, 0], 0.02));
  group.add(boxAt([1.14, 0.16, 0.72], "blue", [hx, 4.24, 0], 0.016));
  if (detail === "near") {
    for (const bx of [hx - 0.44, hx + 0.44]) {
      group.add(boxAt([0.12, 0.06, 0.12], "cyan", [bx, 4.22, 0.42], 0.008));
    }
  }
  for (const cx of [hx - 0.34, hx + 0.34]) {
    const cable = cylMesh(0.024, 0.86, "steelSlate");
    cable.position.set(cx, 3.82, 0);
    group.add(cable);
  }
  group.add(boxAt([1.08, 0.16, 0.28], "white", [hx, 3.32, 0], 0.016));
  group.add(boxAt([0.64, 0.05, 0.30], "blue", [hx, 3.36, 0], 0.008));
  group.add(boxAt([0.18, 0.24, 0.18], "steelSlate", [hx, 3.08, 0], 0.014));

  return alignBaseCenter(group);
}

/** Wall-hugging cryogenic hangar fuel lines, manifold tanks & curved fueling hose reel (`NW-04-B`). */
function buildFuelLines(group: Group): void {
  group.add(boxAt([2.64, 0.14, 0.96], "deepSlate", [0, 0, 0], 0.018, ["bottom"]));
  group.add(boxAt([2.48, 0.08, 0.82], "hull", [0, 0.14, 0], 0.014, ["bottom"]));

  // Twin long horizontal cool-white cryogenic propellant tanks with cobalt blue retaining collars
  for (const ty of [0.58, 1.12]) {
    const tank = cylMesh(0.24, 1.72, "white");
    tank.position.set(-0.32, ty, -0.14);
    tank.rotation.z = Math.PI / 2;
    group.add(tank);
    for (const sx of [-0.92, -0.32, 0.28]) {
      const band = cylMesh(0.26, 0.07, "blue");
      band.position.set(sx, ty, -0.14);
      band.rotation.z = Math.PI / 2;
      group.add(band);
    }
  }
  for (const px of [-0.92, 0.28]) {
    group.add(boxAt([0.14, 1.24, 0.38], "steelSlate", [px, 0.22, -0.14], 0.014, ["bottom"]));
  }

  // Heavy cobalt-blue & slate fueling hose reel drum + curved umbilical hose & cyan nozzle coupler
  const reelHub = cylMesh(0.30, 0.28, "blue");
  reelHub.position.set(0.86, 0.78, 0.04);
  reelHub.rotation.x = Math.PI / 2;
  const reelCore = cylMesh(0.18, 0.32, "deepSlate");
  reelCore.position.set(0.86, 0.78, 0.04);
  reelCore.rotation.x = Math.PI / 2;
  group.add(reelHub, reelCore);

  const hose = new Mesh(
    weldedColoredGeometry(
      pipeRun(
        [
          [0.86, 0.54, 0.18],
          [0.64, 0.28, 0.42],
          [0.10, 0.26, 0.44],
          [-0.28, 0.58, 0.32],
        ],
        0.036,
        8,
      ),
      "deepSlate",
    ),
    materials.M_palette,
  );
  group.add(hose);
  group.add(boxCenter([0.18, 0.09, 0.10], "cyan", [-0.28, 0.62, 0.32], 0.012));

  // Long base transfer header pipe with twin glowing cyan cryogenic flow indicators
  const feedPipe = cylMesh(0.095, 2.52, "white");
  feedPipe.position.set(0, 0.28, 0.32);
  feedPipe.rotation.z = Math.PI / 2;
  group.add(feedPipe);
  for (const cx of [-0.72, 0.36]) {
    const feedGlow = cylMesh(0.11, 0.24, "cyan");
    feedGlow.position.set(cx, 0.28, 0.32);
    feedGlow.rotation.z = Math.PI / 2;
    group.add(feedGlow);
  }
}

/** Sleek aerospace electric cargo forklift carrying stacked mission crates on a pallet (`NW-04-B`). */
function buildForklift(group: Group): void {
  // Sculpted cool-white & cobalt-blue electric chassis
  group.add(boxAt([1.06, 0.38, 1.40], "white", [0, 0.22, -0.18], 0.024, ["bottom"]));
  group.add(boxAt([1.10, 0.12, 1.32], "blue", [0, 0.36, -0.18], 0.012));
  group.add(boxAt([0.94, 0.18, 0.68], "hull", [0, 0.60, -0.52], 0.02));
  group.add(boxAt([0.74, 0.045, 0.05], "cyan", [0, 0.60, -0.86], 0.006));

  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.62, 0.26]) {
      const tire = cylMesh(0.20, 0.15, "deepSlate");
      tire.position.set(wx, 0.20, wz);
      tire.rotation.z = Math.PI / 2;
      group.add(tire);
    }
  }

  // Operator seat & safety canopy roll-cage
  group.add(boxAt([0.44, 0.36, 0.40], "steelSlate", [0, 0.62, -0.22], 0.016));
  for (const cx of [-0.44, 0.44]) {
    for (const cz of [-0.66, 0.22]) {
      group.add(boxAt([0.06, 1.02, 0.06], "steelSlate", [cx, 0.62, cz], 0.01));
    }
  }
  group.add(boxAt([0.96, 0.075, 0.98], "white", [0, 1.64, -0.22], 0.014));

  // Twin vertical lift mast rails + steel forks
  for (const mx of [-0.34, 0.34]) {
    group.add(boxAt([0.09, 1.72, 0.13], "steelSlate", [mx, 0.16, 0.54], 0.012, ["bottom"]));
    group.add(boxAt([0.10, 0.048, 0.92], "deepSlate", [mx, 0.40, 1.02], 0.008));
  }
  group.add(boxAt([0.82, 0.20, 0.08], "deepSlate", [0, 0.40, 0.60], 0.01));

  // Slotted cargo pallet + stacked pair of aerospace supply crates (`z = +1.04`)
  group.add(boxAt([1.14, 0.08, 0.92], "steelSlate", [0, 0.445, 1.04], 0.012, ["bottom"]));
  group.add(boxAt([1.02, 0.52, 0.78], "white", [0, 0.525, 1.04], 0.02, ["bottom"]));
  group.add(boxAt([1.04, 0.08, 0.80], "blue", [0, 0.94, 1.04], 0.012));
  group.add(boxAt([0.32, 0.045, 0.036], "cyan", [0, 0.74, 1.435], 0.006));
  // Upper stacked smaller supply crate offset cleanly on top
  group.add(boxAt([0.66, 0.38, 0.56], "hull", [-0.10, 1.045, 1.02], 0.018, ["bottom"]));
  group.add(boxAt([0.68, 0.065, 0.58], "steelSlate", [-0.10, 1.34, 1.02], 0.01));
  group.add(boxAt([0.22, 0.04, 0.036], "cyan", [-0.10, 1.20, 1.305], 0.006));
}

/**
 * Raised mezzanine glazed hangar control booth (`NW-04-B` `booth`, <= 1500 tris).
 * Elevated deck (`y = 1.56 m`) with access steps, wraparound M_glass bay windows, backlit interior,
 * MI-07 pad monitor (`landing-pad`), and prominent glowing emerald LANDING LIGHT SWITCH for C-Final.
 */
function buildControlBooth(group: Group): void {
  const deckY = 1.54;

  // 1. Structural steelSlate & white mezzanine stilts + cantilevered observation platform (`3.10 x 2.04 m`)
  for (const sx of [-1.36, 1.36]) {
    for (const sz of [-0.82, 0.82]) {
      group.add(boxAt([0.20, deckY, 0.20], "steelSlate", [sx, 0, sz], 0.018, ["bottom"]));
    }
  }
  group.add(boxAt([3.16, 0.18, 2.08], "deepSlate", [0, deckY, 0], 0.02));
  group.add(boxAt([3.24, 0.10, 2.16], "white", [0, deckY + 0.14, 0], 0.018));
  group.add(boxAt([2.86, 0.04, 0.045], "cyan", [0, deckY + 0.16, 1.09], 0.006));

  // Side access staircase (`5` clean steel steps climbing from ground up to mezzanine on `+X` side)
  for (let i = 0; i < 5; i++) {
    group.add(boxAt([0.58, 0.08, 0.26], "steelSlate", [1.86, 0.24 + i * 0.29, 0.86 - i * 0.34], 0.012));
  }
  group.add(boxAt([0.08, 1.54, 0.08], "white", [2.14, 0, -0.52], 0.012, ["bottom"]));

  // 2. Elevated Glazed Control Room (`y = 1.78 .. 3.74 m`)
  const floorY = deckY + 0.24;
  group.add(boxAt([2.86, 0.78, 1.84], "white", [0, floorY, -0.04], 0.022, ["bottom"]));
  group.add(boxAt([2.90, 0.09, 1.88], "blue", [0, floorY + 0.66, -0.04], 0.012));

  // Bright backlit white interior wall so landing-light switch & pad telemetry pop crisply through glass
  const rearWall = boxAt([2.76, 1.24, 0.10], "white", [0, floorY + 0.78, -0.88], 0.014);
  rearWall.geometry = boostVertexLuminance(rearWall.geometry, [1.60, 1.64, 1.68]);
  group.add(rearWall);

  for (const bx of [-1.36, 1.36]) {
    for (const bz of [-0.88, 0.82]) {
      group.add(boxAt([0.12, 1.24, 0.12], "steelSlate", [bx, floorY + 0.78, bz], 0.014));
    }
  }
  // Overhanging control tower canopy roof + glowing emerald runway-active bar (`doorOpen`)
  group.add(boxAt([3.12, 0.18, 2.08], "white", [0, floorY + 2.00, 0], 0.022));
  group.add(boxAt([2.40, 0.055, 0.06], "doorOpen", [0, floorY + 2.08, 1.04], 0.008));

  // Large wraparound front + left observation glass windows (`M_glass`)
  const frontWin = new Mesh(chamferBox(2.58, 1.16, 0.024, 0.005), materials.M_glass);
  frontWin.position.set(0, floorY + 1.38, 0.84);
  const sideWin = new Mesh(chamferBox(0.024, 1.16, 1.56, 0.005), materials.M_glass);
  sideWin.position.set(-1.38, floorY + 1.38, -0.02);
  group.add(frontWin, sideWin);

  // 3. Interior Control Desk + MI-07 Pad Display + Prominent Glowing Emerald LANDING LIGHT SWITCH (C-Final!)
  group.add(boxAt([2.48, 0.10, 0.58], "white", [0, floorY + 0.78, 0.28], 0.014));
  group.add(boxCenter([1.14, 0.62, 0.05], "deepSlate", [-0.52, floorY + 1.24, -0.18], 0.012));
  const padScreen = extraScreenMesh(1.04, 0.54, "landing-pad");
  padScreen.position.set(-0.52, floorY + 1.24, -0.15);
  group.add(padScreen);

  // Large, unmistakable glowing emerald-green LANDING LIGHT SWITCH console & throw lever right at front window
  group.add(boxAt([0.64, 0.28, 0.42], "steelSlate", [0.68, floorY + 0.88, 0.34], 0.016));
  group.add(boxAt([0.52, 0.08, 0.28], "doorOpen", [0.68, floorY + 1.16, 0.34], 0.01));
  const leverArm = boxCenter([0.07, 0.34, 0.07], "white", [0.68, floorY + 1.34, 0.36], 0.01);
  leverArm.rotation.x = 0.28;
  const leverHandle = boxCenter([0.36, 0.10, 0.10], "doorOpen", [0.68, floorY + 1.50, 0.42], 0.014);
  group.add(leverArm, leverHandle);
}

/** Articulated orbital servicing robotic arm on floor rail (`NW-04-B` `robotArm`, used in NW-18 Satellite Bay). */
function buildRobotArm(group: Group): void {
  group.add(boxAt([0.92, 0.14, 0.92], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
  const turret = cylMesh(0.32, 0.34, "white");
  turret.position.set(0, 0.31, 0);
  const shoulder = cylMesh(0.16, 0.36, "blue");
  shoulder.position.set(0, 0.58, 0);
  shoulder.rotation.x = Math.PI / 2;
  group.add(turret, shoulder);

  const lowerArm = boxCenter([0.16, 1.05, 0.18], "white", [0.22, 1.04, 0], 0.018);
  lowerArm.rotation.z = -0.38;
  const elbow = cylMesh(0.14, 0.30, "steelSlate");
  elbow.position.set(0.44, 1.50, 0);
  elbow.rotation.x = Math.PI / 2;
  const upperArm = boxCenter([0.96, 0.14, 0.15], "white", [0.88, 1.66, 0], 0.016);
  upperArm.rotation.z = 0.24;
  const wrist = cylMesh(0.10, 0.24, "cyan");
  wrist.position.set(1.36, 1.76, 0);
  wrist.rotation.z = Math.PI / 2;
  group.add(lowerArm, elbow, upperArm, wrist);

  for (const cz of [-0.10, 0.10]) {
    group.add(boxCenter([0.24, 0.055, 0.045], "deepSlate", [1.54, 1.76, cz], 0.008));
  }
}

/** Elevated cleanroom aerospace service work platform with steps & safety railings (`NW-04-B` `workPlatform`). */
function buildWorkPlatform(group: Group): void {
  const deckY = 0.68;
  // 4 steelSlate tubular legs + cross-braces
  for (const sx of [-1.04, 1.04]) {
    for (const sz of [-0.46, 0.46]) {
      group.add(boxAt([0.09, deckY, 0.09], "steelSlate", [sx, 0, sz], 0.012, ["bottom"]));
    }
    group.add(boxAt([0.06, 0.07, 0.88], "hull", [sx, 0.30, 0], 0.01));
  }
  // Grated anti-static elevated deck + cool-white trim + cyan edge clearance LED
  group.add(boxAt([2.24, 0.10, 1.06], "white", [0, deckY, 0], 0.016));
  group.add(boxAt([2.06, 0.04, 0.88], "steelSlate", [0, deckY + 0.08, 0], 0.008));
  group.add(boxAt([1.98, 0.032, 0.036], "cyan", [0, deckY + 0.05, 0.535], 0.006));

  // 3 clean steel access steps climbing onto the platform from the +X end
  for (let i = 0; i < 3; i++) {
    group.add(boxAt([0.28, 0.065, 0.86], "steelSlate", [1.24 + i * 0.24, 0.50 - i * 0.18, 0], 0.01));
  }

  // Rear & side cool-white cleanroom safety handrails (`y = deckY + 0.10 .. deckY + 1.02`)
  for (const rx of [-1.06, 0, 1.06]) {
    group.add(boxAt([0.055, 0.92, 0.055], "white", [rx, deckY + 0.08, -0.48], 0.008, ["bottom"]));
  }
  group.add(boxAt([2.18, 0.055, 0.055], "white", [0, deckY + 0.98, -0.48], 0.008));
  group.add(boxAt([2.14, 0.04, 0.04], "blue", [0, deckY + 0.56, -0.48], 0.006));
  // Left end return safety rail
  group.add(boxAt([0.055, 0.92, 0.055], "white", [-1.06, deckY + 0.08, 0.46], 0.008, ["bottom"]));
  group.add(boxAt([0.055, 0.055, 0.98], "white", [-1.06, deckY + 0.98, 0], 0.008));
}

/** Rolling cleanroom aerospace calibration tool cart with instruments & diagnostic tray (`NW-04-B` `toolCart`). */
function buildToolCart(group: Group): void {
  // 4 swiveling caster wheels
  for (const wx of [-0.44, 0.44]) {
    for (const wz of [-0.24, 0.24]) {
      const wheel = cylMesh(0.065, 0.055, "deepSlate");
      wheel.position.set(wx, 0.065, wz);
      wheel.rotation.x = Math.PI / 2;
      group.add(wheel);
    }
  }
  // Cool-white & cobalt-blue rolling drawer cabinet
  group.add(boxAt([1.06, 0.08, 0.62], "steelSlate", [0, 0.12, 0], 0.012, ["bottom"]));
  group.add(boxAt([1.02, 0.68, 0.58], "white", [0, 0.20, 0], 0.018, ["bottom"]));
  for (let d = 0; d < 3; d++) {
    group.add(boxAt([0.84, 0.14, 0.04], "hull", [0, 0.28 + d * 0.19, 0.285], 0.01));
    group.add(boxAt([0.36, 0.03, 0.03], "blue", [0, 0.35 + d * 0.19, 0.31], 0.006));
  }
  // Top anti-static tray, push handle & precision aerospace calibration instruments
  group.add(boxAt([1.08, 0.06, 0.64], "steelSlate", [0, 0.88, 0], 0.012));
  group.add(boxAt([0.06, 0.14, 0.56], "white", [0.56, 0.90, 0], 0.01));
  // Calibration oscilloscope unit + cyan screen + precision parts case + handheld driver
  group.add(boxAt([0.34, 0.22, 0.24], "deepSlate", [-0.26, 0.94, -0.08], 0.014, ["bottom"]));
  group.add(boxAt([0.24, 0.12, 0.03], "cyan", [-0.26, 1.01, 0.045], 0.005));
  group.add(boxAt([0.30, 0.12, 0.24], "blue", [0.22, 0.94, -0.06], 0.012, ["bottom"]));
  group.add(boxAt([0.24, 0.05, 0.10], "offWhite", [0.06, 0.94, 0.16], 0.008, ["bottom"]));
}

/** Heavy floor umbilical test-cable harness & protective floor bridge running to satellite (`NW-04-B` `cableRun`). */
function buildCableRun(group: Group): void {
  // Protective low-profile beveled floor cable bridge pad + telemetry junction coupler
  group.add(boxAt([0.52, 0.065, 0.44], "steelSlate", [0, 0, -0.78], 0.012, ["bottom"]));
  group.add(boxAt([0.38, 0.10, 0.30], "white", [0, 0.065, -0.78], 0.014, ["bottom"]));
  group.add(boxAt([0.24, 0.032, 0.04], "cyan", [0, 0.14, -0.62], 0.006));

  group.add(boxAt([0.48, 0.055, 0.34], "steelSlate", [0.06, 0, 0.96], 0.012, ["bottom"]));
  group.add(boxAt([0.34, 0.04, 0.22], "blue", [0.06, 0.055, 0.96], 0.008, ["bottom"]));

  // Twin thick curved umbilical power & telemetry data cables snaking cleanly across the bay deck
  const cableA = new Mesh(
    weldedColoredGeometry(
      pipeRun(
        [
          [-0.08, 0.05, -0.76],
          [-0.18, 0.045, -0.18],
          [-0.04, 0.045, 0.36],
          [-0.02, 0.05, 0.96],
        ],
        0.036,
        8,
      ),
      "deepSlate",
    ),
    materials.M_palette,
  );
  const cableB = new Mesh(
    weldedColoredGeometry(
      pipeRun(
        [
          [0.08, 0.05, -0.76],
          [0.14, 0.042, -0.22],
          [0.20, 0.042, 0.34],
          [0.12, 0.05, 0.96],
        ],
        0.028,
        8,
      ),
      "blue",
    ),
    materials.M_palette,
  );
  const cableClamp = boxAt([0.56, 0.055, 0.24], "hull", [0.02, 0, 0.08], 0.012, ["bottom"]);
  const clampLed = boxAt([0.38, 0.024, 0.04], "cyan", [0.02, 0.048, 0.08], 0.005);
  group.add(cableA, cableB, cableClamp, clampLed);
}

/**
 * Full-width pressurized observation bulkhead separating crew telemetry deck (`+Z`) from an unpressurized
 * vacuum orbital payload deployment bay (`-Z`), inspired by NASA ISS / Shuttle aft flight deck windows.
 */
function buildVacuumBulkhead(group: Group): void {
  const span = 11.40;
  // 1. Heavy pressure-rated lower bulkhead wainscot (`y = 0..0.94 m`) + warning vacuum-side kick strip
  group.add(boxAt([span, 0.14, 0.34], "deepSlate", [0, 0, 0], 0.014, ["bottom"]));
  group.add(boxAt([span, 0.80, 0.28], "white", [0, 0.14, 0], 0.02, ["bottom"]));
  group.add(boxAt([span - 0.12, 0.09, 0.32], "steelSlate", [0, 0.90, 0], 0.014));
  // Subtle amber VACUUM BAY hazard indicator stripe along upper bay lintel (`y = 2.54..2.98 m`)
  group.add(boxAt([span, 0.44, 0.32], "white", [0, 2.54, 0], 0.02));
  group.add(boxAt([span - 0.40, 0.065, 0.04], "warning", [0, 2.56, 0.165], 0.008));
  group.add(boxAt([span - 0.40, 0.065, 0.04], "warning", [0, 2.56, -0.165], 0.008));

  // Structural bulkhead end piers & two sleek intermediate mullions creating a huge 6.4 m central viewport
  for (const px of [-5.52, -3.28, 3.28, 5.52]) {
    const pw = Math.abs(px) > 4 ? 0.36 : 0.22;
    group.add(boxAt([pw, 1.66, 0.30], "steelSlate", [px, 0.92, 0], 0.014));
    group.add(boxAt([0.05, 1.38, 0.036], "cyan", [px, 1.06, 0.155], 0.006));
  }

  // Triple armored M_glass observation window panes sealing pressurized cabin from vacuum bay
  const centerGlass = new Mesh(chamferBox(6.34, 1.56, 0.032, 0.006), materials.M_glass);
  centerGlass.position.set(0, 1.74, 0);
  const leftGlass = new Mesh(chamferBox(1.94, 1.56, 0.032, 0.006), materials.M_glass);
  leftGlass.position.set(-4.40, 1.74, 0);
  const rightGlass = new Mesh(chamferBox(1.94, 1.56, 0.032, 0.006), materials.M_glass);
  rightGlass.position.set(4.40, 1.74, 0);
  group.add(centerGlass, leftGlass, rightGlass);

  // 2. Built-in Zero-G Pressurized Telemetry Console Ledge & Crew Restraint Rail on observer side (`+Z`)
  group.add(boxAt([5.80, 0.12, 0.56], "steelSlate", [0, 0.86, 0.40], 0.016));
  group.add(boxAt([5.64, 0.04, 0.04], "cyan", [0, 0.91, 0.685], 0.006));
  // Zero-G crew handhold bar along outer console lip (real spacecraft aft-deck restraint, zero office chairs!)
  const grabBar = cylMesh(0.022, 5.20, "white");
  grabBar.rotation.z = Math.PI / 2;
  grabBar.position.set(0, 0.94, 0.78);
  group.add(grabBar);
  for (const bx of [-2.40, 0, 2.40]) {
    group.add(boxAt([0.12, 0.78, 0.36], "hull", [bx, 0.08, 0.34], 0.014, ["bottom"]));
    group.add(boxCenter([0.045, 0.045, 0.16], "steelSlate", [bx, 0.94, 0.70], 0.006));
  }

  // Twin recessed tilted orbital deployment control displays + amber arm-release interlock switch on sill
  for (const sx of [-1.45, 1.45]) {
    const panel = new Group();
    panel.add(boxCenter([1.06, 0.40, 0.045], "deepSlate", [0, 0, 0], 0.01));
    panel.add(boxCenter([1.00, 0.36, 0.05], "cyan", [0, 0, 0.004], 0.006));
    const ui = extraScreenMesh(0.94, 0.31, "satellite-telemetry");
    ui.position.set(0, 0, 0.032);
    panel.add(ui);
    panel.position.set(sx, 1.04, 0.42);
    panel.rotation.x = -0.82;
    group.add(panel);
  }
  // Central guarded robotic-arm / hatch deployment interlock module (emerald SEALED + amber VACUUM)
  group.add(boxAt([0.92, 0.14, 0.36], "deepSlate", [0, 0.96, 0.40], 0.012));
  group.add(boxAt([0.30, 0.055, 0.16], "doorOpen", [-0.22, 1.10, 0.42], 0.008));
  group.add(boxAt([0.30, 0.055, 0.16], "warning", [0.22, 1.10, 0.42], 0.008));
}

export function registerHangarPieces(registry: PieceRegistry): void {
  registry.register<GantryCraneParams>("NW-04-A", {
    parse: parseGantryCrane,
    variants: {
      standard: { detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail }) => buildGantryCrane(detail),
  });

  registry.register<HangarEquipParams>("NW-04-B", {
    parse: parseHangarEquip,
    variants: {
      fuel: { mode: "fuel" },
      forklift: { mode: "forklift" },
      booth: { mode: "booth" },
      robotArm: { mode: "robotArm" },
      workPlatform: { mode: "workPlatform" },
      toolCart: { mode: "toolCart" },
      cableRun: { mode: "cableRun" },
      vacuumBulkhead: { mode: "vacuumBulkhead" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      if (mode === "fuel") buildFuelLines(group);
      else if (mode === "forklift") buildForklift(group);
      else if (mode === "robotArm") buildRobotArm(group);
      else if (mode === "workPlatform") buildWorkPlatform(group);
      else if (mode === "toolCart") buildToolCart(group);
      else if (mode === "cableRun") buildCableRun(group);
      else if (mode === "vacuumBulkhead") buildVacuumBulkhead(group);
      else buildControlBooth(group);
      return alignBaseCenter(group);
    },
  });
}

export { polygonRing, polygonShape };
