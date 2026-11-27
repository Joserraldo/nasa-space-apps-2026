import { Group, LatheGeometry, Mesh, Vector2 } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { pipeRun } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { Point3 } from "../../primitives/details";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, parseChoice, parseRecord, type PaletteKey } from "../station/helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export const powerConduitKinds = ["station", "pylon", "tray"] as const;
export type PowerConduitKind = typeof powerConduitKinds[number];

export interface PowerConduitParams {
  kind: PowerConduitKind;
  detail: VehicleDetail;
}

export function parsePowerConduit(input: unknown): PowerConduitParams {
  const rec = parseRecord(input, ["kind", "detail"]);
  return {
    kind: parseChoice(rec.kind, powerConduitKinds, "station"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

function buildRibbedInsulator(height: number, radius: number, sheds: number, segs: number, color: PaletteKey = "offWhite"): Mesh {
  const geo = cachedGeometry(["nx09Insulator", height.toFixed(3), radius.toFixed(3), sheds, segs, color], () => {
    const pts: Vector2[] = [new Vector2(radius * 0.48, 0)];
    for (let s = 0; s < sheds; s++) {
      const y0 = (s / sheds) * height;
      const ym = ((s + 0.5) / sheds) * height;
      const y1 = ((s + 0.85) / sheds) * height;
      pts.push(new Vector2(radius * 0.52, y0));
      pts.push(new Vector2(radius, ym));
      pts.push(new Vector2(radius * 0.52, y1));
    }
    pts.push(new Vector2(radius * 0.46, height));
    return coloredGeometry(finishGeometry(new LatheGeometry(pts, segs)), color, { weld: true });
  });
  return new Mesh(geo, materials.M_palette);
}

function buildStationGeometry(detail: VehicleDetail) {
  const opaque = new Group();
  const emissive = new Group();

  // 1. Heavy Foundation Pad & Perimeter Curbing (`4.84 x 3.36 m`, `y = 0 .. 0.34 m`)
  opaque.add(vColorBox([4.84, 0.16, 3.36], "black", [0, 0.08, 0], 0.03, ["bottom"]));
  opaque.add(vColorBox([4.56, 0.18, 3.08], "darkGray", [0, 0.25, 0], 0.03, ["bottom"]));

  // 2. Pressurized Switchgear & Inverter Transformer Housing (`3.56 x 2.12 x 2.42 m`)
  opaque.add(vWhiteBox([3.56, 2.04, 2.42], [0, 1.36, 0], 0.06, ["bottom"]));
  opaque.add(vColorBox([3.70, 0.18, 2.56], "hull", [0, 2.44, 0], 0.04));

  // Front (`+Z`) double switchgear doors, armored load-dispatch display bezel & 3-phase `cyan` bus indicators
  for (const dx of [-0.96, 0.96]) {
    opaque.add(vColorBox([0.86, 1.56, 0.06], "hull", [dx, 1.28, 1.22], 0.02));
    if (detail !== "far") {
      opaque.add(vColorBox([0.10, 0.26, 0.05], "darkGray", [dx - Math.sign(dx) * 0.28, 1.28, 1.26], 0.012));
    }
  }
  opaque.add(vColorBox([0.84, 1.26, 0.07], "black", [0, 1.38, 1.22], 0.022));
  for (const ly of [0.98, 1.22, 1.46, 1.70]) {
    emissive.add(vStrip([0.58, 0.085, 0.04], "cyan", [0, ly, 1.26]));
  }
  emissive.add(vStrip([2.80, 0.055, 0.04], "cyan", [0, 2.24, 1.23]));

  // Rear (`-Z`) Solar-Farm & Battery DC Trunk Junction Box (`4` armored feeder glands)
  opaque.add(vColorBox([2.68, 0.92, 0.44], "darkGray", [0, 0.84, -1.36], 0.035, ["bottom"]));
  for (const gx of [-0.96, -0.32, 0.32, 0.96]) {
    opaque.add(vColorBox([0.28, 0.36, 0.26], "black", [gx, 0.56, -1.62], 0.025, ["bottom"]));
    if (detail !== "far") {
      emissive.add(vStrip([0.16, 0.045, 0.04], "cyan", [gx, 0.78, -1.59]));
    }
  }

  // 3. Left & Right Transformer Cooling Radiator Banks (`x = +-2.06 m`)
  const finCount = detail === "near" ? 6 : detail === "middle" ? 4 : 2;
  for (const sx of [-1, 1] as const) {
    opaque.add(vColorBox([0.44, 0.16, 1.84], "hull", [sx * 1.98, 1.96, 0], 0.025));
    opaque.add(vColorBox([0.44, 0.16, 1.84], "hull", [sx * 1.98, 0.66, 0], 0.025));
    for (let f = 0; f < finCount; f++) {
      const fz = -0.76 + (f / Math.max(1, finCount - 1)) * 1.52;
      opaque.add(vColorBox([0.36, 1.18, 0.075], "darkGray", [sx * 2.02, 1.31, fz], 0.016));
    }
  }

  // 4. Rooftop High-Voltage Switchyard Gantry & 3 Ribbed Ceramic Bushings (`y = 2.52 .. 3.24 m`)
  opaque.add(vColorBox([2.88, 0.16, 0.64], "darkGray", [0, 2.60, 0.18], 0.03));
  const sheds = detail === "near" ? 3 : detail === "middle" ? 2 : 1;
  const segs = detail === "near" ? 12 : detail === "middle" ? 8 : 6;
  for (const bx of [-0.92, 0.0, 0.92]) {
    const ins = buildRibbedInsulator(0.54, 0.16, sheds, segs, "offWhite");
    ins.position.set(bx, 2.66, 0.18);
    opaque.add(ins);
    emissive.add(vColorBox([0.12, 0.08, 0.12], "warning", [bx, 3.23, 0.18], 0.02));
  }
  // Overhead take-off gantry portal for outgoing `pylon` / `tray` colony feeders
  for (const px of [-1.36, 1.36]) {
    opaque.add(vStrut([px, 2.52, -0.68], [px, 3.28, -0.68], 0.11, "darkGray"));
  }
  opaque.add(vColorBox([3.04, 0.13, 0.16], "hull", [0, 3.26, -0.68], 0.025));
  if (detail !== "far") {
    for (const bx of [-0.92, 0.0, 0.92]) {
      const jumper = coloredGeometry(
        pipeRun([[bx, 3.20, 0.18], [bx, 3.36, -0.24], [bx, 3.26, -0.68]], 0.032, detail === "near" ? 8 : 6),
        "black",
        { weld: true },
      );
      opaque.add(new Mesh(jumper, materials.M_palette));
    }
  }

  return fuseVehicleBody("nx09-station", opaque, emissive, null, detail === "near", 1.0).geometry;
}

function buildPylonGeometry(detail: VehicleDetail) {
  const opaque = new Group();
  const emissive = new Group();

  // Modular `5.40 m` span along Z (`z = -2.70 .. +2.70`) with twin H-frame stanchions at `z = -2.10` & `+2.10`
  const postZs = [-2.10, 2.10] as const;
  const sheds = detail === "near" ? 3 : detail === "middle" ? 2 : 1;
  const segs = detail === "near" ? 10 : detail === "middle" ? 8 : 6;

  for (const pz of postZs) {
    // Footings & ground tie sill
    for (const sx of [-0.58, 0.58]) {
      opaque.add(vColorBox([0.42, 0.16, 0.48], "black", [sx, 0.08, pz], 0.025, ["bottom"]));
      opaque.add(vStrut([sx, 0.16, pz], [sx, 2.48, pz], 0.12, "darkGray"));
      // Diagonal knee brace up to cross-arm
      if (detail !== "far") {
        opaque.add(vStrut([sx, 1.88, pz], [sx * 1.46, 2.42, pz], 0.065, "darkGray"));
      }
    }
    opaque.add(vColorBox([1.48, 0.12, 0.24], "darkGray", [0, 0.20, pz], 0.02, ["bottom"]));
    if (detail !== "far") {
      opaque.add(vStrut([-0.54, 0.34, pz], [0.54, 1.72, pz], 0.06, "gray"));
      opaque.add(vStrut([0.54, 0.34, pz], [-0.54, 1.72, pz], 0.06, "gray"));
    }

    // Upper cross-arm (`y = 2.46 m`) + 3 ribbed ceramic pin insulators + live-grid `cyan` & `warning` markers
    opaque.add(vColorBox([1.96, 0.14, 0.22], "hull", [0, 2.46, pz], 0.025));
    emissive.add(vStrip([0.38, 0.05, 0.24], "cyan", [0, 2.46, pz]));
    for (const ix of [-0.74, 0.0, 0.74]) {
      const ins = buildRibbedInsulator(0.28, 0.095, sheds, segs, "offWhite");
      ins.position.set(ix, 2.53, pz);
      opaque.add(ins);
      opaque.add(vColorBox([0.11, 0.07, 0.14], "darkGray", [ix, 2.83, pz], 0.015));
    }
    emissive.add(vColorBox([0.10, 0.08, 0.10], "warning", [0, 2.94, pz], 0.018));
  }

  // 3 continuous catenary-sagging HV transmission cables spanning `z = -2.70 .. +2.70` so adjacent pylons meet cleanly!
  const cableRadial = detail === "near" ? 8 : 6;
  for (const cx of [-0.74, 0.0, 0.74]) {
    const pts: Point3[] = detail === "near"
      ? [
          [cx, 2.81, -2.70],
          [cx, 2.84, -2.10],
          [cx, 2.66, -1.05],
          [cx, 2.60, 0.0],
          [cx, 2.66, 1.05],
          [cx, 2.84, 2.10],
          [cx, 2.81, 2.70],
        ]
      : [
          [cx, 2.82, -2.70],
          [cx, 2.84, -2.10],
          [cx, 2.61, 0.0],
          [cx, 2.84, 2.10],
          [cx, 2.82, 2.70],
        ];
    const geo = coloredGeometry(pipeRun(pts, 0.044, cableRadial), "black", { weld: true });
    opaque.add(new Mesh(geo, materials.M_palette));
  }

  // Mid-span 3-phase anti-gallop spacer bar on `near` LOD
  if (detail === "near") {
    opaque.add(vColorBox([1.62, 0.055, 0.065], "gray", [0, 2.60, 0], 0.012));
    for (const cx of [-0.74, 0.0, 0.74]) {
      opaque.add(vColorBox([0.12, 0.12, 0.10], "darkGray", [cx, 2.60, 0], 0.018));
    }
  }

  return fuseVehicleBody("nx09-pylon", opaque, emissive, null, detail === "near", 0.75).geometry;
}

function buildTrayGeometry(detail: VehicleDetail) {
  const opaque = new Group();
  const emissive = new Group();

  // Modular `5.20 m` raised armored cable tray (`z = -2.60 .. +2.60`, `y = 0 .. 0.68 m`)
  const postZs = detail === "far" ? [-1.95, 1.95] : [-2.05, 0.0, 2.05];
  for (const pz of postZs) {
    opaque.add(vColorBox([1.36, 0.10, 0.34], "black", [0, 0.05, pz], 0.02, ["bottom"]));
    for (const sx of [-0.48, 0.48]) {
      opaque.add(vColorBox([0.16, 0.36, 0.22], "darkGray", [sx, 0.28, pz], 0.02, ["bottom"]));
    }
    opaque.add(vColorBox([1.26, 0.08, 0.24], "hull", [0, 0.44, pz], 0.015));
  }

  // Twin side C-channel tray stringers (`x = +-0.54 m`, full `5.20 m` length)
  for (const sx of [-0.54, 0.54]) {
    opaque.add(vColorBox([0.09, 0.18, 5.20], "darkGray", [sx, 0.54, 0], 0.018));
  }

  // Cross ladder rungs supporting the feeder cables
  const rungCount = detail === "near" ? 9 : detail === "middle" ? 5 : 3;
  for (let r = 0; r < rungCount; r++) {
    const rz = -2.32 + (r / Math.max(1, rungCount - 1)) * 4.64;
    opaque.add(vColorBox([1.02, 0.045, 0.09], "gray", [0, 0.48, rz], 0.01));
  }

  // 4 parallel insulated HV feeder cables (`black` & `teal`) spanning `z = -2.60 .. +2.60`
  const cableSpecs: readonly [number, PaletteKey][] = [
    [-0.33, "black"],
    [-0.11, "black"],
    [0.11, "black"],
    [0.33, "teal"],
  ];
  const segs = detail === "near" ? 8 : 6;
  for (const [cx, color] of cableSpecs) {
    const geo = coloredGeometry(
      pipeRun([[cx, 0.555, -2.60], [cx, 0.555, 0.0], [cx, 0.555, 2.60]], 0.048, segs),
      color,
      { weld: true },
    );
    opaque.add(new Mesh(geo, materials.M_palette));
  }

  // Bolted cable-saddle clamp bars & protective coupler hoods with `cyan` live-bus strips
  const clampZs = detail === "near" ? [-2.20, -1.10, 1.10, 2.20] : detail === "middle" ? [-1.65, 1.65] : [];
  for (const cz of clampZs) {
    for (const [cx] of cableSpecs) {
      opaque.add(vColorBox([0.13, 0.12, 0.11], "offWhite", [cx, 0.56, cz], 0.015));
    }
  }

  // Central armored splice/monitoring hood (`z = 0`) + end alignment collars (`z = +-2.52`)
  opaque.add(vWhiteBox([1.20, 0.16, 0.68], [0, 0.64, 0], 0.025));
  emissive.add(vStrip([0.76, 0.042, 0.12], "cyan", [0, 0.73, 0]));
  for (const ez of [-2.52, 2.52]) {
    opaque.add(vColorBox([1.18, 0.08, 0.16], "hull", [0, 0.64, ez], 0.016));
    if (detail === "near") {
      emissive.add(vStrip([0.46, 0.032, 0.06], "cyan", [0, 0.69, ez]));
    }
  }

  return fuseVehicleBody("nx09-tray", opaque, emissive, null, detail === "near", 0.75).geometry;
}

/**
 * `NX-09` — Power Conditioning Substation & Modular Colony Cable Conduits (`station`, `pylon`, `tray`):
 * - `station`: 3-phase power conditioning & step-up substation wiring the solar farm, Kilopower units & batteries
 * - `pylon`: `5.4 m` H-frame post span with ceramic insulators & 3 catenary HV cables running toward the colony
 * - `tray`: `5.2 m` raised ladder cable tray carrying 4 parallel HV feeders between arrays, batteries & colony
 */
export function buildPowerConduit(kind: PowerConduitKind = "station", detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-09_${kind}_${detail}`;

  const bodyGeo = cachedGeometry(["nx09PowerConduitV1", kind, detail], () => {
    if (kind === "station") return buildStationGeometry(detail);
    if (kind === "pylon") return buildPylonGeometry(detail);
    return buildTrayGeometry(detail);
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = `nx09-${kind}-body`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsPowerConduit(registry: PieceRegistry): void {
  registry.register<PowerConduitParams>("NX-09", {
    parse: parsePowerConduit,
    variants: {
      station: { kind: "station", detail: "near" },
      pylon: { kind: "pylon", detail: "near" },
      tray: { kind: "tray", detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ kind, detail }) => buildPowerConduit(kind, detail),
  });
}
