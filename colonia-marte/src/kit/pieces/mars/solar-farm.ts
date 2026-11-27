import { Color, Group, Mesh } from "three";
import { paletteHex } from "../../../materials/palette";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { pipeRun } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { Point3 } from "../../primitives/details";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, parseChoice, parseRecord } from "../station/helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export const solarFarmStates = ["clean", "dusty"] as const;
export type SolarFarmState = typeof solarFarmStates[number];

export interface SolarFarmParams {
  state: SolarFarmState;
  detail: VehicleDetail;
}

export function parseSolarFarm(input: unknown): SolarFarmParams {
  const rec = parseRecord(input, ["state", "detail"]);
  return {
    state: parseChoice(rec.state, solarFarmStates, "clean"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

/**
 * Build one photovoltaic panel module (`18 mm` proud of the dark composite backing sheet so it never Z-fights):
 * - `clean`: deep photovoltaic `blue` glass with subtle cool sky-reflection gradient
 * - `dusty`: wind-swept reddish-garnet Martian `oxide` dust veil thickest toward the lower lip (C4 dust storm)
 */
function buildFarmCellModule(
  size: [number, number, number],
  center: Point3,
  tableSize: [number, number],
  dusty: boolean,
): Mesh {
  if (!dusty) {
    const m = vColorBox(size, "blue", center, 0.008, ["bottom"]);
    const g = m.geometry.clone();
    const pos = g.getAttribute("position");
    const col = g.getAttribute("color");
    const halfD = Math.max(0.01, size[2] / 2);
    for (let i = 0; i < pos.count; i++) {
      const zNorm = (pos.getZ(i) + halfD) / (2 * halfD);
      const sheen = 1.12 + 0.30 * zNorm;
      col.setXYZ(i, sheen * 0.98, sheen * 1.06, sheen * 1.16);
    }
    const out = new Mesh(g, materials.M_palette);
    out.position.copy(m.position);
    return out;
  }

  const baseMesh = vColorBox(size, "white", center, 0.008, ["bottom"]);
  const geo = baseMesh.geometry.clone();
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const col = geo.getAttribute("color");

  const whiteLin = new Color(paletteHex("white"));
  const blueLin = new Color(paletteHex("blue")).multiplyScalar(1.18);
  const hullLin = new Color(paletteHex("hull"));
  const oxideLin = new Color(paletteHex("oxide"));
  const coolMineralDust = hullLin.clone().lerp(oxideLin, 0.22);
  const coolDustEdge = hullLin.clone().lerp(oxideLin, 0.34);
  const darkLin = new Color(paletteHex("darkGray")).multiplyScalar(0.55);
  const mixed = new Color();
  const dustTone = new Color();

  const [tw, td] = tableSize;
  for (let i = 0; i < pos.count; i++) {
    if (norm.getY(i) < 0.45) {
      col.setXYZ(i, darkLin.r / whiteLin.r, darkLin.g / whiteLin.g, darkLin.b / whiteLin.b);
      continue;
    }
    const lx = center[0] + pos.getX(i);
    const lz = center[2] + pos.getZ(i);
    // u: 0 (-X) .. 1 (+X), v: 0 (upper rear edge) .. 1 (lower front edge where dust slides & settles)
    const u = Math.max(0, Math.min(1, (lx + tw / 2) / tw));
    const v = Math.max(0, Math.min(1, (lz + td / 2) / td));
    const ripple = 0.06 * Math.sin(lx * 2.4 + lz * 3.8);
    // Muted mineral dust veil over deep solar blue (never opaque chocolate-brown mud!)
    const cornerScour = Math.pow(Math.max(0, u * 0.62 + (1 - v) * 0.38 + ripple), 2.0);
    const dustWeight = Math.max(0.24, Math.min(0.66, 0.68 - cornerScour * 0.42));
    dustTone.copy(coolMineralDust).lerp(coolDustEdge, v);
    mixed.copy(blueLin).lerp(dustTone, dustWeight);
    col.setXYZ(i, mixed.r / whiteLin.r, mixed.g / whiteLin.g, mixed.b / whiteLin.b);
  }
  col.needsUpdate = true;
  const out = new Mesh(geo, materials.M_palette);
  out.position.copy(baseMesh.position);
  return out;
}

export function buildSolarFarmArray(state: SolarFarmState = "clean", detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-06_${state}_${detail}`;
  const dusty = state === "dusty";

  const bodyGeo = cachedGeometry(["nx06SolarFarmV2", state, detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    const tableW = 5.64;
    const tableD = 3.24;
    const tiltRad = 0.49; // ~28 deg tilt toward +Z sun!
    const pivotY = 1.48;

    // 1. Heavy Dark-Gray Ground-Mount Truss Frame & Ballast Footings (`y = 0 .. 1.56 m`)
    const bayXs = [-2.22, 0.0, 2.22] as const;
    for (const bx of bayXs) {
      // Front (+Z, shorter leg) and Rear (-Z, taller leg) anchored ballast footings
      opaque.add(vColorBox([0.52, 0.16, 0.64], "black", [bx, 0.08, 0.96], 0.025, ["bottom"]));
      opaque.add(vColorBox([0.52, 0.16, 0.64], "black", [bx, 0.08, -0.98], 0.025, ["bottom"]));
      opaque.add(vColorBox([0.36, 0.14, 2.38], "darkGray", [bx, 0.18, -0.01], 0.025, ["bottom"]));

      // Front short vertical stanchion + Rear tall vertical stanchion + A-frame diagonal strut (`darkGray`)
      opaque.add(vStrut([bx, 0.22, 0.94], [bx, 1.02, 0.88], 0.15, "darkGray"));
      opaque.add(vStrut([bx, 0.22, -0.96], [bx, 1.88, -0.84], 0.16, "darkGray"));
      opaque.add(vStrut([bx, 0.24, 0.88], [bx, 1.82, -0.80], 0.11, "darkGray"));
    }

    // Longitudinal horizontal torque tubes & cross X-bracing tying the 3 A-frames into a rigid rack
    opaque.add(vColorBox([4.88, 0.14, 0.14], "darkGray", [0, 1.00, 0.88], 0.02));
    opaque.add(vColorBox([4.88, 0.16, 0.16], "darkGray", [0, 1.86, -0.84], 0.025));
    if (detail !== "far") {
      for (const [x0, x1] of [[-2.14, -0.08], [0.08, 2.14]] as const) {
        opaque.add(vStrut([x0, 0.30, -0.92], [x1, 1.76, -0.85], 0.065, "darkGray"));
        opaque.add(vStrut([x0, 1.76, -0.85], [x1, 0.30, -0.92], 0.065, "darkGray"));
      }
    }

    // Central motorized pitch-tracking screw jack + rear DC string combiner/inverter box + ground junction box
    opaque.add(vStrut([0, 0.28, 0.18], [0, pivotY - 0.04, 0.02], 0.13, "hull"));
    opaque.add(vColorBox([0.86, 0.62, 0.42], "hull", [-1.12, 0.96, -1.12], 0.035));
    opaque.add(vColorBox([0.72, 0.46, 0.08], "darkGray", [-1.12, 0.96, -1.34], 0.015));
    // Status LED on string inverter (`cyan` nominal when clean, `warning` amber low-output alert when dusty!)
    emissive.add(vStrip([0.36, 0.055, 0.04], dusty ? "warning" : "cyan", [-1.12, 1.16, -1.36]));

    // Armored DC output junction box at rear base + curved conduit (`wired to power station`)
    opaque.add(vColorBox([0.56, 0.34, 0.46], "darkGray", [0, 0.17, -1.42], 0.03, ["bottom"]));
    emissive.add(vStrip([0.26, 0.045, 0.04], dusty ? "warning" : "cyan", [0, 0.26, -1.65]));
    if (detail !== "far") {
      const conduitPts: Point3[] = [
        [-1.12, 0.66, -1.14],
        [-1.12, 0.32, -1.28],
        [-0.24, 0.22, -1.42],
      ];
      const pipeGeo = coloredGeometry(pipeRun(conduitPts, 0.038, detail === "near" ? 8 : 6), "black", { weld: true });
      opaque.add(new Mesh(pipeGeo, materials.M_palette));
    }

    // In `dusty` storm state, add muted mineral dust fillets against front footings (no brown blocks!)
    if (dusty) {
      for (const bx of bayXs) {
        const drift = vColorBox([0.74, 0.11, 0.52], "hull", [bx + 0.06, 0.055, 1.16], 0.04, ["bottom"]);
        drift.rotation.y = 0.14;
        opaque.add(drift);
      }
    }

    // 2. Tilted Photovoltaic Table Assembly (`5.64 x 3.24 m`, rotated `+28 deg` around X)
    const table = new Group();
    table.position.set(0, pivotY, 0.02);
    table.rotation.x = tiltRad;

    // Beveled `darkGray` structural sub-frame + `black` recessed composite backing plate (`18 mm` below cells -> zero Z-fight!)
    table.add(vColorBox([tableW, 0.10, tableD], "darkGray", [0, -0.03, 0], 0.03));
    table.add(vColorBox([tableW - 0.24, 0.04, tableD - 0.24], "black", [0, 0.012, 0], 0.01));

    // Perimeter beveled `offWhite` / `hull` frame rails + 2 intermediate T-dividers (`3` sub-wings)
    for (const sz of [-1, 1] as const) {
      table.add(vWhiteBox([tableW + 0.04, 0.12, 0.13], [0, 0.02, sz * (tableD / 2 - 0.055)], 0.025));
    }
    for (const fx of [-tableW / 2 + 0.055, -0.92, 0.92, tableW / 2 - 0.055]) {
      table.add(vColorBox([0.11, 0.11, tableD - 0.16], "hull", [fx, 0.02, 0], 0.02));
    }

    // `6 x 3` (`18` on `near`/`middle`, `3 x 2` = `6` on `far`) photovoltaic cell modules
    const cols = detail === "far" ? 3 : 6;
    const rows = detail === "far" ? 2 : 3;
    const innerW = tableW - 0.30;
    const innerD = tableD - 0.30;
    const cw = innerW / cols;
    const cd = innerD / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -innerW / 2 + (c + 0.5) * cw;
        const cz = -innerD / 2 + (r + 0.5) * cd;
        table.add(
          buildFarmCellModule(
            [cw - 0.065, 0.032, cd - 0.065],
            [cx, 0.048, cz],
            [innerW, innerD],
            dusty,
          ),
        );
        // Crisp silver solar cell busbar rib on `near` LOD when clean
        if (detail === "near" && !dusty) {
          table.add(vColorBox([0.018, 0.010, cd - 0.12], "offWhite", [cx, 0.066, cz], 0.004, ["bottom"]));
        }
      }
    }

    // In `dusty` state, add subtle mineral dust lip along the bottom edge of the tilted frame
    if (dusty && detail !== "far") {
      table.add(vColorBox([tableW - 0.28, 0.038, 0.22], "hull", [0, 0.062, tableD / 2 - 0.22], 0.014, ["bottom"]));
    }

    opaque.add(table);

    return fuseVehicleBody(`nx06-solar-farm-${state}`, opaque, emissive, null, detail === "near", 0.95).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "nx06-solar-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsSolarFarm(registry: PieceRegistry): void {
  registry.register<SolarFarmParams>("NX-06", {
    parse: parseSolarFarm,
    variants: {
      clean: { state: "clean", detail: "near" },
      dusty: { state: "dusty", detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ state, detail }) => buildSolarFarmArray(state, detail),
  });
}
