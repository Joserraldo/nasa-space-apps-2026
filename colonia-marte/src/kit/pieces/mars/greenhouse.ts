import { BufferGeometry, Float32BufferAttribute, Group, Mesh, PlaneGeometry, Shape, ShapeGeometry } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, boxCenter, parseChoice, parseRecord } from "../station/helpers";
import { MISSION_DARK_NAVY_RGB, MISSION_NAVY_RGB, MISSION_STEEL_RGB, tintedBoxCenter } from "./mars-helpers";
import { beam, fusedParts, location, pipe, repeatMesh } from "./transit-details";

export const GREENHOUSE_LODS = ["near", "middle", "far"] as const;
type Detail = typeof GREENHOUSE_LODS[number];

const halfLength = 4.85;
const halfWidth = 2.24;
const springY = 1.24;
const archHeight = 2.26;
const ridge = springY + archHeight;

function glazing(width: number, height: number, x: number, y: number, z: number, roll = 0) {
  const pane = new Mesh(new PlaneGeometry(width, height), materials.M_glass);
  pane.position.set(x, y, z);
  pane.rotation.x = roll;
  return pane;
}

function buildPlinth(shell: Group, bays: number) {
  const length = 9.70, pitch = length / bays;
  for (const side of [-1, 1]) {
    shell.add(
      boxCenter([9.84, 0.096, 0.105], "darkGray", [0, 0.57, side * 2.31], 0.021),
      boxCenter([9.66, 0.024, 0.022], "cyan", [0, 0.572, side * 2.36], 0.005),
    );
    for (let i = 0; i < bays; i++) {
      const x = -length / 2 + (i + 0.5) * pitch;
      shell.add(boxCenter([pitch - 0.07, 0.35, 0.22], "hull", [x, 0.317, side * 2.25], 0.048));
    }
    for (const z of [-1.5, 1.5]) {
      shell.add(boxCenter([0.19, 0.35, 1.51], "hull", [side * 4.88, 0.317, z], 0.048));
    }
  }
}

function buildEnvelope(shell: Group, detail: Detail) {
  const bays = detail === "far" ? 3 : 5;
  const segs = detail === "near" ? 8 : detail === "middle" ? 6 : 4;
  const pitch = 2 * halfLength / bays;
  // Reinforced thermal foundation & lower pressure knee-wall (101 kPa Mars vault physics)
  shell.add(
    boxCenter([9.90, 0.66, 4.58], "darkGray", [0, 0.33, 0], 0.095),
    boxCenter([9.82, 0.10, 4.57], "gray", [0, 0.65, 0], 0.03),
    boxCenter([9.90, 0.12, 0.16], "white", [0, ridge + 0.02, 0], 0.038),
  );
  buildPlinth(shell, bays);
  // Lower insulated pressure bulkhead along both long sides + mission-navy longitudinal sill rails
  for (const side of [-1, 1]) {
    const z = side * halfWidth;
    shell.add(
      boxCenter([9.84, 0.56, 0.16], "offWhite", [0, 0.94, z], 0.04),
      tintedBoxCenter([9.88, 0.13, 0.19], MISSION_NAVY_RGB, "mb11Sill", [0, springY, z], 0.03),
    );
  }
  // Longitudinal structural purlin tension bars along the curved barrel vault
  for (const frac of [0.22, 0.78]) {
    const a = frac * Math.PI;
    const py = springY + Math.sin(a) * archHeight;
    const pz = Math.cos(a) * halfWidth;
    shell.add(boxCenter([9.80, 0.095, 0.095], "darkGray", [0, py, pz], 0.02));
  }
  // Overhead full-spectrum horticultural LED grow-light rails inside the pressurized vault
  if (detail !== "far") {
    for (const side of [-1, 1]) {
      shell.add(
        boxCenter([8.60, 0.06, 0.12], "darkGray", [0, 2.74, side * 1.18], 0.015),
        boxCenter([8.40, 0.03, 0.07], "cyan", [0, 2.70, side * 1.18], 0.008),
      );
    }
  }
  // Curved pressurized barrel-vault dark anodized structural hoop ribs (NASA/UArizona SSEL) + diagonal tie-down struts (NASA/JSC)
  for (let i = 0; i <= bays; i++) {
    const x = -halfLength + i * pitch;
    for (const side of [-1, 1]) {
      shell.add(boxCenter([0.16, 0.62, 0.22], "darkGray", [x, 0.92, side * (halfWidth + 0.02)], 0.03));
      if (detail === "near") {
        // Diagonal pressure-uplift tie-down strut anchoring the vault hoop to the plinth footing
        shell.add(
          beam([x, 1.38, side * (halfWidth - 0.02)], [x, 0.56, side * (halfWidth + 0.11)], 0.058, "offWhite"),
          boxCenter([0.22, 0.09, 0.18], "darkGray", [x, 0.56, side * (halfWidth + 0.06)], 0.015),
        );
      }
    }
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI;
      const a1 = ((s + 1) / segs) * Math.PI;
      const y0 = springY + Math.sin(a0) * archHeight, z0 = Math.cos(a0) * halfWidth;
      const y1 = springY + Math.sin(a1) * archHeight, z1 = Math.cos(a1) * halfWidth;
      shell.add(beam([x, y0, z0], [x, y1, z1], 0.135, "darkGray"));
      if (i === bays) continue;
      const midA = ((s + 0.5) / segs) * Math.PI;
      const chord = Math.hypot(y1 - y0, z1 - z0);
      const gy = springY + Math.sin(midA) * (archHeight - 0.045);
      const gz = Math.cos(midA) * (halfWidth - 0.045);
      // Tangent angle in YZ plane so every curved polycarbonate sheet seats flush inside the arch ribs
      const roll = Math.atan2(y1 - y0, z1 - z0) - Math.PI / 2;
      shell.add(glazing(pitch - 0.09, chord + 0.015, x + pitch / 2, gy, gz, roll));
    }
  }
}

function buildEndWalls(shell: Group, detail: Detail) {
  const archSteps = detail === "far" ? 6 : 10;
  for (const side of [-1, 1]) {
    const x = side * halfLength;
    // Lower insulated composite pressure bulkhead + bolted circular pressurized airlock hatch with navy/amber livery
    shell.add(
      boxCenter([0.22, 0.62, halfWidth * 2 - 0.06], "offWhite", [x, 0.94, 0], 0.04),
      tintedBoxCenter([0.24, 0.14, halfWidth * 2 + 0.04], MISSION_NAVY_RGB, "mb11EndBeam", [x, springY, 0], 0.035),
      boxCenter([0.28, 1.84, 1.38], "offWhite", [x, 1.56, 0], 0.06),
      tintedBoxCenter([0.30, 0.12, 1.42], MISSION_STEEL_RGB, "mb11HatchSteel", [x, 2.50, 0], 0.025),
      tintedBoxCenter([0.32, 1.54, 1.08], MISSION_DARK_NAVY_RGB, "mb11HatchFrame", [x + side * 0.02, 1.54, 0], 0.055),
      tintedBoxCenter([0.36, 0.92, 0.92], MISSION_NAVY_RGB, "mb11HatchLeaf", [x + side * 0.04, 1.54, 0], 0.08),
      boxCenter([0.38, 0.30, 0.30], "darkGray", [x + side * 0.06, 1.58, 0], 0.04),
    );
    // External ECLSS CO2-scrubber & condensation heat-exchanger pack tucked cleanly inside end-wall footprint
    if (detail !== "far") {
      shell.add(
        boxCenter([0.28, 0.86, 0.72], "hull", [x + side * 0.10, 1.10, side * 1.48], 0.04),
        boxCenter([0.08, 0.64, 0.52], "darkGray", [x + side * 0.22, 1.12, side * 1.48], 0.015),
      );
    }
    // Arched upper pressurized glazing lunette matching the elliptical barrel vault
    const lunette = new Shape();
    for (let s = 0; s <= archSteps; s++) {
      const a = (s / archSteps) * Math.PI;
      const lz = Math.cos(a) * (halfWidth - 0.08);
      const ly = Math.sin(a) * (archHeight - 0.08);
      if (s === 0) lunette.moveTo(lz, ly); else lunette.lineTo(lz, ly);
    }
    lunette.closePath();
    const pane = new Mesh(new ShapeGeometry(lunette), materials.M_glass);
    pane.position.set(x - side * 0.04, springY, 0);
    pane.rotation.y = Math.PI / 2;
    shell.add(pane);
    if (detail !== "far") {
      shell.add(boxCenter([0.04, 0.06, 0.72], "cyan", [x + side * 0.16, 2.38, 0], 0.012));
    }
  }
  // Airlock boarding steps (+X and -X)
  for (const side of [-1, 1]) {
    shell.add(
      boxCenter([0.43, 0.26, 1.37], "gray", [side * 5.00, 0.13, 0], 0.038),
      boxCenter([0.34, 0.24, 1.35], "hull", [side * 4.99, 0.37, 0], 0.042),
      boxCenter([0.21, 0.23, 1.32], "offWhite", [side * 4.96, 0.59, 0], 0.038),
    );
  }
}

function buildPlanters(shell: Group, detail: Detail) {
  for (const side of [-1, 1]) {
    const z = side * 1.24;
    shell.add(
      boxCenter([7.96, 0.18, 1.12], "hull", [0, 1.10, z], 0.045),
      boxCenter([7.82, 0.07, 0.98], "darkGray", [0, 1.22, z], 0.016),
    );
    if (detail === "far") continue;
    for (const x of [-3.55, -1.76, 0, 1.76, 3.55]) {
      shell.add(
        boxCenter([0.11, 0.40, 0.97], "gray", [x, 0.89, z], 0.026),
        boxCenter([0.035, 0.065, 1.09], "offWhite", [x, 1.24, z], 0.012),
      );
    }
    if (detail === "near") {
      shell.add(pipe([[-4.11, 0.78, z], [-4.11, 1.40, z], [3.96, 1.40, z]], 0.028, 6, "gray"));
    }
  }
  if (detail === "near") {
    shell.add(
      boxCenter([0.79, 0.82, 0.58], "hull", [4.14, 1.10, 1.28], 0.049),
      boxCenter([0.50, 0.24, 0.037], "darkGray", [4.14, 1.36, 0.977], 0.012),
      boxCenter([0.18, 0.05, 0.025], "cyan", [4.19, 1.39, 0.954], 0.008),
    );
  }
}

function hydroponicLeaves(detail: Detail) {
  const rosette = new BufferGeometry();
  const positions: number[] = [], indices: number[] = [];
  const leaves = detail === "near" ? 6 : detail === "middle" ? 4 : 3;
  for (let i = 0; i < leaves; i++) {
    const angle = i * 2 * Math.PI / leaves;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const span = i % 2 === 0 ? 0.17 : 0.145;
    const base = positions.length / 3;
    positions.push(
      0, 0, 0,
      dx * span * 0.48 - dz * 0.068, 0.094, dz * span * 0.48 + dx * 0.068,
      dx * span * 0.58, 0.132, dz * span * 0.58,
      dx * span * 0.48 + dz * 0.068, 0.094, dz * span * 0.48 - dx * 0.068,
      dx * span, 0.18, dz * span,
    );
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3,
      base + 1, base + 4, base + 2, base + 2, base + 4, base + 3);
  }
  rosette.setAttribute("position", new Float32BufferAttribute(positions, 3));
  rosette.setIndex(indices);
  rosette.computeVertexNormals();
  const leavesMesh = new Mesh(coloredGeometry(rosette, "leaf", { weld: true }), materials.M_palette);
  const columns = detail === "near" ? 22 : detail === "middle" ? 14 : 8;
  const plants = [];
  for (const side of [-1, 1]) for (let i = 0; i < columns; i++) {
    for (const row of [-1, 1]) {
      const plant = location(-3.68 + i * 7.36 / (columns - 1), 1.255, side * 1.24 + row * 0.234);
      plant.rotation.y = (i * 1.33 + row) % Math.PI;
      plant.scale.setScalar(0.86 + (i * 7 % 9) * 0.037);
      plants.push(plant);
    }
  }
  return repeatMesh(leavesMesh, "Hydroponic leaves", plants);
}

export function registerGreenhouse(registry: PieceRegistry) {
  registry.register<{ detail: Detail }>("MB-11", {
    parse: input => ({ detail: parseChoice(parseRecord(input, ["detail"]).detail, GREENHOUSE_LODS, "near") }),
    variants: { standard: { detail: "near" } },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ detail }) => {
      const shell = new Group();
      buildEnvelope(shell, detail);
      buildEndWalls(shell, detail);
      buildPlanters(shell, detail);
      return alignBaseCenter(fusedParts("MB-11 Hydroponic greenhouse", shell, detail === "near", [hydroponicLeaves(detail)]));
    },
  });
}
