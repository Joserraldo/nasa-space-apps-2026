import { Group, Mesh } from "three";
import { chamferBox, polygonRing, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import {
  alignBaseCenter,
  boostVertexLuminance,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  type PaletteKey,
} from "./helpers";

const labBenchModes = ["rock", "ice", "microscope"] as const;
export type LabBenchMode = typeof labBenchModes[number];

export interface LabChamberParams {
  mode: LabBenchMode;
}

export function parseLabChamber(input: unknown): LabChamberParams {
  const rec = parseRecord(input, ["mode"]);
  return {
    mode: parseChoice(rec.mode, labBenchModes, "rock"),
  };
}

/** Shared bright cool-white laboratory workbench (`1.62 x 0.86 x 0.84 m`) so top instruments contrast cleanly. */
function addLabCounterBase(group: Group, accent: PaletteKey): void {
  for (const sx of [-0.68, 0.68]) {
    group.add(boxAt([0.16, 0.78, 0.78], "white", [sx, 0, 0], 0.02, ["bottom"]));
  }
  // Under-counter clean laboratory storage module
  group.add(boxAt([1.16, 0.56, 0.68], "hull", [0, 0.16, -0.02], 0.016));
  for (const dx of [-0.36, 0.36]) {
    group.add(boxAt([0.46, 0.44, 0.035], "white", [dx, 0.22, 0.33], 0.008));
  }
  // Bright cool-white lab worktop + subtle accent strip
  group.add(boxAt([1.62, 0.072, 0.86], "white", [0, 0.768, 0], 0.018));
  group.add(boxAt([1.08, 0.024, 0.028], accent, [0, 0.742, 0.422], 0.005));
}

/** Bright illuminated glass glovebox (`NW-10-A`) for clearly legible Martian rock or polar ice samples. */
function addGloveboxChamber(group: Group, kind: "rock" | "ice"): void {
  const isIce = kind === "ice";
  const accent: PaletteKey = isIce ? "cyan" : "warning";
  const cuffColor: PaletteKey = isIce ? "blue" : "warning";
  addLabCounterBase(group, accent);

  // Bright backlit white specimen floor & rear reflector wall so samples pop crisply through M_glass
  const floorPan = boxAt([1.32, 0.055, 0.68], "white", [0, 0.84, -0.01], 0.012, ["bottom"]);
  floorPan.geometry = boostVertexLuminance(floorPan.geometry, [1.45, 1.48, 1.52]);
  const backWall = boxAt([1.22, 0.54, 0.045], "white", [0, 0.895, -0.32], 0.01);
  backWall.geometry = boostVertexLuminance(backWall.geometry, [1.65, 1.68, 1.72]);
  group.add(floorPan, backWall);
  for (const cx of [-0.61, 0.61]) {
    for (const cz of [-0.31, 0.29]) {
      group.add(boxAt([0.048, 0.54, 0.048], "steelSlate", [cx, 0.895, cz], 0.009));
    }
  }

  // Upper HEPA / cryo hood canopy + bright glowing internal specimen light bar
  group.add(boxAt([1.34, 0.125, 0.70], "white", [0, 1.435, -0.01], 0.02));
  group.add(boxAt([1.02, 0.026, 0.10], isIce ? "cyan" : "offWhite", [0, 1.408, -0.04], 0.006));
  group.add(boxAt([0.52, 0.028, 0.028], accent, [0, 1.495, 0.338], 0.005));

  // Single clean front viewing glass pane (`M_glass`) so interior rocks/ice stay crystal vivid
  const frontGlass = new Mesh(chamferBox(1.18, 0.52, 0.016, 0.005), materials.M_glass);
  frontGlass.position.set(0, 1.165, 0.295);
  group.add(frontGlass);

  // Twin circular glove ports + high-contrast offWhite sleeves with colored wrist cuffs
  for (const gx of [-0.30, 0.30]) {
    const port = extrudedMesh(polygonRing(0.095, 0.066, 8), 0.032, 0.006, "steelSlate", [gx, 1.14, 0.302]);
    group.add(port);

    const sleeve = extrudedMesh(
      polygonShape(0.054, 8),
      0.22,
      0.01,
      "offWhite",
      [gx * 0.82, 1.11, 0.18],
    );
    sleeve.rotation.y = gx < 0 ? 0.34 : -0.34;
    sleeve.rotation.x = 0.22;
    group.add(sleeve);

    const cuff = boxCenter([0.085, 0.055, 0.08], cuffColor, [gx * 0.56, 1.07, 0.08], 0.012);
    cuff.rotation.y = gx < 0 ? 0.24 : -0.24;
    group.add(cuff);
  }

  // Elevated central sample pedestal
  const platter = extrudedMesh(polygonShape(0.30, 8), 0.055, 0.009, "steelSlate", [0, 0.922, -0.02]);
  platter.rotation.x = -Math.PI / 2;
  group.add(platter);

  if (isIce) {
    // Polar ice core cylinder + tall glowing ice spires over bright cyan cryo cradle
    group.add(boxAt([0.48, 0.042, 0.18], "cyan", [0, 0.95, -0.02], 0.008));
    const core = extrudedMesh(polygonShape(0.092, 8), 0.48, 0.014, "ice", [-0.02, 1.11, -0.02]);
    core.rotation.y = Math.PI / 2;
    core.rotation.z = 0.15;
    group.add(core);
    for (const [ix, iy, iz, ir, ih, tilt] of [
      [0.20, 1.10, -0.06, 0.082, 0.26, -0.18],
      [-0.22, 1.08, 0.02, 0.068, 0.22, 0.22],
    ] as const) {
      const spire = extrudedMesh(polygonShape(ir, 8), ih, 0.01, "ice", [ix, iy, iz]);
      spire.rotation.x = -Math.PI / 2 + tilt;
      spire.rotation.z = tilt;
      group.add(spire);
    }
  } else {
    // Bold rust-red Martian regolith rock cluster contrasting sharply against white reflector wall
    for (const [rx, ry, rz, sx, sy, sz, rotY, color] of [
      [0.0, 1.06, -0.02, 0.28, 0.21, 0.22, 0.32, "oxide"],
      [-0.21, 1.02, 0.02, 0.19, 0.15, 0.16, -0.45, "regolithShade"],
      [0.22, 1.01, 0.01, 0.17, 0.14, 0.15, 0.68, "oxide"],
    ] as const) {
      const rock = boxCenter([sx, sy, sz], color, [rx, ry, rz], 0.03);
      rock.rotation.set(0.12, rotY, -0.08);
      group.add(rock);
    }
  }
}

/** Laboratory bench with bold side-profile white optical microscope, glowing stage, vials & tablet. */
function addMicroscopeBench(group: Group): void {
  addLabCounterBase(group, "cyan");

  // Side-profile hero optical microscope (`x = -0.22, y = 0.84..1.52 m`) facing +X so its C-arm silhouette pops!
  const mx = -0.22;
  const mz = 0.02;
  group.add(boxAt([0.44, 0.062, 0.30], "steelSlate", [mx, 0.84, mz], 0.014, ["bottom"]));
  group.add(boxAt([0.34, 0.035, 0.22], "white", [mx + 0.02, 0.902, mz], 0.008));

  // Sweeping white C-arm column on -X side curving overhead toward +X optical head
  const cArm = boxCenter([0.11, 0.44, 0.11], "white", [mx - 0.14, 1.13, mz], 0.022);
  cArm.rotation.z = -0.16;
  group.add(cArm);
  group.add(boxCenter([0.28, 0.11, 0.12], "white", [mx - 0.01, 1.36, mz], 0.022));

  // Glowing cyan backlit slide stage + red/ice specimen slide
  group.add(boxAt([0.24, 0.032, 0.22], "deepSlate", [mx + 0.08, 1.04, mz], 0.008));
  group.add(boxAt([0.11, 0.024, 0.07], "cyan", [mx + 0.08, 1.072, mz], 0.005));

  // Rotary objective nosepiece turret + dual downward objective barrels
  const turret = extrudedMesh(polygonShape(0.064, 8), 0.055, 0.008, "steelSlate", [mx + 0.08, 1.27, mz]);
  turret.rotation.x = -Math.PI / 2;
  group.add(turret);
  for (const ox of [-0.022, 0.026]) {
    const lens = extrudedMesh(polygonShape(0.024, 8), 0.10, 0.006, "deepSlate", [mx + 0.08 + ox, 1.19, mz]);
    lens.rotation.x = -Math.PI / 2;
    group.add(lens);
  }

  // Prominent inclined binocular eyepieces angling upward toward +X
  for (const ez of [-0.042, 0.042]) {
    const eye = extrudedMesh(polygonShape(0.028, 8), 0.20, 0.006, "deepSlate", [mx + 0.13, 1.46, mz + ez]);
    eye.rotation.y = Math.PI / 2;
    eye.rotation.z = 0.62;
    group.add(eye);
  }

  // Crisp white/slate specimen vial rack (`x = +0.34`) with cyan, ice & oxide glass tubes + reagent jars
  group.add(boxAt([0.28, 0.036, 0.12], "steelSlate", [0.34, 0.84, 0.04], 0.008, ["bottom"]));
  group.add(boxAt([0.26, 0.024, 0.10], "white", [0.34, 0.99, 0.04], 0.006));
  for (const [vx, vCol] of [[0.26, "cyan"], [0.34, "ice"], [0.42, "oxide"]] as const) {
    const vial = extrudedMesh(polygonShape(0.022, 8), 0.18, 0.006, vCol, [vx, 0.96, 0.04]);
    vial.rotation.x = -Math.PI / 2;
    group.add(vial);
  }

  // Tilted dark diagnostic tablet with cyan display (`x = +0.58`)
  const pad = boxCenter([0.20, 0.022, 0.16], "deepSlate", [0.59, 0.865, 0.10], 0.005);
  pad.rotation.x = -0.22;
  group.add(pad);
  const padUi = boxCenter([0.16, 0.018, 0.11], "cyan", [0.59, 0.872, 0.10], 0.005);
  padUi.rotation.x = -0.22;
  group.add(padUi);
}

export function registerLabPieces(registry: PieceRegistry): void {
  registry.register<LabChamberParams>("NW-10-A", {
    parse: parseLabChamber,
    variants: {
      rock: { mode: "rock" },
      ice: { mode: "ice" },
      microscope: { mode: "microscope" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      if (mode === "microscope") {
        addMicroscopeBench(group);
      } else {
        addGloveboxChamber(group, mode);
      }
      return alignBaseCenter(group);
    },
  });
}
