import { Group, Mesh, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials } from "../../../materials/shared";
import { polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord } from "../station/helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export const batteryChargeStates = ["full", "high", "medium", "low", "critical"] as const;
export type BatteryChargeState = typeof batteryChargeStates[number];

export interface BatteryBankParams {
  charge: BatteryChargeState;
  level?: number;
  detail: VehicleDetail;
}

const presetLevels: Record<BatteryChargeState, number> = {
  full: 1.0,
  high: 0.75,
  medium: 0.5,
  low: 0.25,
  critical: 0.125,
};

export function parseBatteryBank(input: unknown): BatteryBankParams {
  const rec = parseRecord(input, ["charge", "level", "detail"]);
  const charge = parseChoice(rec.charge, batteryChargeStates, "high");
  let level: number | undefined;
  if (rec.level !== undefined) {
    if (typeof rec.level !== "number" || !Number.isFinite(rec.level) || rec.level < 0 || rec.level > 1) {
      throw new Error("Battery level must be a finite number in 0..1");
    }
    level = rec.level;
  }
  return {
    charge,
    level,
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

function resolveLitBars(charge: BatteryChargeState, level: number | undefined, barCount: number): number {
  const effective = level !== undefined ? level : presetLevels[charge];
  if (effective <= 0) return 0;
  return Math.max(1, Math.min(barCount, Math.round(effective * barCount)));
}

/**
 * Bake AO once per `detail` on the static 3-bay battery cabinet so runtime C4 charge-meter
 * updates (`litBars = 0..8`) never re-run raycast AO on the main thread!
 */
function buildStaticCabinetGeometry(detail: VehicleDetail): BufferGeometry {
  return cachedGeometry(["nx08StaticCabinetAO", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // 1. Heavy Anchored Skid Plinth & Isolation Pads (`y = 0 .. 0.28 m`)
    for (const sx of [-1.42, 0.0, 1.42]) {
      opaque.add(vColorBox([0.44, 0.14, 1.82], "black", [sx, 0.07, 0], 0.025, ["bottom"]));
    }
    opaque.add(vColorBox([3.44, 0.16, 1.76], "darkGray", [0, 0.20, 0], 0.03, ["bottom"]));

    // 2. Three Modular Battery Cell Cabinets (`x = -1.10, 0, +1.10`, `y = 0.28 .. 2.08 m`)
    for (const cx of [-1.10, 0.0, 1.10]) {
      opaque.add(vWhiteBox([1.02, 1.78, 1.66], [cx, 1.17, 0], 0.045, ["bottom"]));
    }
    for (const jx of [-0.55, 0.55]) {
      opaque.add(vColorBox([0.14, 1.74, 1.56], "darkGray", [jx, 1.16, 0], 0.02, ["bottom"]));
    }

    // Outer cell service doors, latch hardware, intake louvers & central meter bezel (`+Z` and `-Z`)
    const louverRows = detail === "near" ? 3 : detail === "middle" ? 1 : 0;
    const barCount = detail === "far" ? 4 : 8;
    const meterBottom = 0.58;
    const meterSpan = 1.20;
    const stepY = meterSpan / barCount;

    for (const sz of [-1, 1] as const) {
      const faceZ = sz * 0.84;
      for (const bx of [-1.10, 1.10]) {
        opaque.add(vColorBox([0.76, 1.38, 0.05], "hull", [bx, 1.18, faceZ], 0.018));
        if (detail !== "far") {
          opaque.add(vColorBox([0.10, 0.22, 0.05], "darkGray", [bx - sz * 0.26, 1.18, faceZ + sz * 0.025], 0.012));
        }
        for (let r = 0; r < louverRows; r++) {
          const ly = 0.62 + r * 0.11;
          opaque.add(vColorBox([0.56, 0.045, 0.04], "black", [bx, ly, faceZ + sz * 0.024], 0.008));
        }
      }

      // Central charge-meter bezel + precision graduation tick marks
      opaque.add(vColorBox([0.74, 1.50, 0.06], "black", [0, 1.18, faceZ], 0.022));
      opaque.add(vColorBox([0.62, 1.38, 0.04], "darkGray", [0, 1.18, faceZ + sz * 0.018], 0.014));
      if (detail === "near") {
        for (let i = 1; i < barCount; i += 2) {
          const by = meterBottom + (i + 0.5) * stepY;
          opaque.add(vColorBox([0.05, 0.024, 0.03], "offWhite", [-0.275, by, faceZ + sz * 0.034], 0.005));
          opaque.add(vColorBox([0.05, 0.024, 0.03], "offWhite", [0.275, by, faceZ + sz * 0.034], 0.005));
        }
      }
    }

    // Side liquid-cooling radiator manifolds (`x = +-1.65 m`)
    const finCount = detail === "near" ? 5 : detail === "middle" ? 3 : 0;
    for (const sx of [-1, 1] as const) {
      opaque.add(vColorBox([0.12, 1.42, 1.24], "darkGray", [sx * 1.65, 1.18, 0], 0.025));
      if (finCount > 0) {
        for (let f = 0; f < finCount; f++) {
          const fy = 0.66 + f * (1.04 / Math.max(1, finCount - 1));
          opaque.add(vColorBox([0.08, 0.065, 1.08], "gray", [sx * 1.73, fy, 0], 0.015));
        }
        opaque.add(vStrut([sx * 1.68, 0.44, -0.66], [sx * 1.68, 1.92, -0.66], 0.05, "hull"));
      }
    }

    // Rooftop thermal chiller cowls & HV DC busbar insulators (`y = 2.06 .. 2.44 m`)
    opaque.add(vColorBox([3.36, 0.14, 1.58], "hull", [0, 2.12, 0], 0.035));
    for (const fx of [-0.96, 0.96]) {
      const cowl = extrudedMesh(polygonShape(0.38, 8), 0.14, 0.025, "darkGray", [fx, 2.18, 0.06]);
      cowl.rotation.x = -Math.PI / 2;
      opaque.add(cowl);
      if (detail !== "far") {
        const hub = extrudedMesh(polygonShape(0.24, 8), 0.05, 0.01, "black", [fx, 2.30, 0.06]);
        hub.rotation.x = -Math.PI / 2;
        opaque.add(hub);
      }
    }
    opaque.add(vColorBox([1.06, 0.18, 0.34], "black", [0, 2.24, -0.46], 0.025));
    for (const ix of [-0.34, 0.0, 0.34]) {
      opaque.add(vStrut([ix, 2.30, -0.46], [ix, 2.45, -0.46], 0.05, "offWhite"));
    }

    return fuseVehicleBody(`nx08-static-cabinet-${detail}`, opaque, emissive, null, detail === "near", 0.85).geometry;
  });
}

/**
 * `NX-08` — Colony Megapack Battery Bank Module:
 * - 3-bay pressurized battery enclosure (`3.48 x 1.86 x 2.44 m`) with AO baked once per LOD
 * - Parameterized 8-segment vertical `cyan` charge-level bar meter on front & rear faces (`charge` or `level`)
 */
export function buildBatteryBank(
  charge: BatteryChargeState = "high",
  detail: VehicleDetail = "near",
  level?: number,
): Group {
  const barCount = detail === "far" ? 4 : 8;
  const litBars = resolveLitBars(charge, level, barCount);
  const criticalAlert = litBars <= 1 && charge === "critical";
  const root = new Group();
  root.name = `NX-08_${charge}_${litBars}of${barCount}_${detail}`;

  const bodyGeo = cachedGeometry(["nx08BatteryBankV2", detail, barCount, litBars, criticalAlert ? 1 : 0], () => {
    const cabinetGeo = buildStaticCabinetGeometry(detail);
    const dynamicGroup = new Group();

    const meterBottom = 0.58;
    const meterSpan = 1.20;
    const stepY = meterSpan / barCount;
    const barH = stepY * 0.66;

    for (const sz of [-1, 1] as const) {
      const faceZ = sz * 0.84;
      for (let i = 0; i < barCount; i++) {
        const by = meterBottom + (i + 0.5) * stepY;
        if (i < litBars) {
          dynamicGroup.add(vStrip([0.48, barH, 0.036], "cyan", [0, by, faceZ + sz * 0.042]));
        } else {
          dynamicGroup.add(vColorBox([0.48, barH, 0.028], "skylight", [0, by, faceZ + sz * 0.034], 0.006));
        }
      }
    }
    dynamicGroup.add(vStrip([0.42, 0.06, 0.12], criticalAlert ? "warning" : "cyan", [0, 2.24, 0.48]));

    dynamicGroup.updateWorldMatrix(true, true);
    const parts: BufferGeometry[] = [cabinetGeo.clone()];
    dynamicGroup.traverse(node => {
      if (!(node instanceof Mesh)) return;
      parts.push(node.geometry.clone().applyMatrix4(node.matrixWorld));
    });
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!merged) throw new Error("Failed merging NX-08 dynamic charge meter");
    return merged;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "nx08-battery-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsBatteryBank(registry: PieceRegistry): void {
  registry.register<BatteryBankParams>("NX-08", {
    parse: parseBatteryBank,
    variants: {
      full: { charge: "full", detail: "near" },
      medium: { charge: "medium", detail: "near" },
      critical: { charge: "critical", detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ charge, detail, level }) => buildBatteryBank(charge, detail, level),
  });
}
