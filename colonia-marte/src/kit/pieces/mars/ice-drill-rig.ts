import { Group, LatheGeometry, Mesh, Vector2 } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { pipeRun, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { Point3 } from "../../primitives/details";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord, type PaletteKey } from "../station/helpers";
import { exteriorWhiteGeometry } from "./mars-helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface IceDrillRigParams {
  detail: VehicleDetail;
}

export function parseIceDrillRig(input: unknown): IceDrillRigParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

function latheRigY(pts: readonly [number, number][], segs: number, color: PaletteKey | "extWhite", tag: string): Mesh {
  const geo = cachedGeometry(["nx13Lathe", tag, segs, color], () => {
    const v2 = pts.map(([r, y]) => new Vector2(Math.max(0.06, r), y));
    const raw = finishGeometry(new LatheGeometry(v2, segs));
    if (color === "extWhite") return exteriorWhiteGeometry(raw, true);
    return coloredGeometry(raw, color, { weld: true });
  });
  return new Mesh(geo, materials.M_palette);
}

/**
 * `NX-13` — Polar Ice Drill Rig, Melter/Filter Skid & Heated Water Tanks (`C5` Polar Expedition):
 * 1. Left (`x = -2.55`): `7.3 m` steel lattice derrick tower + top-drive motor + fluted auger drill plunging into ice collar
 * 2. Center (`x = +0.45`): Thermal ice-melting chamber + 3-stage perchlorate filtration module
 * 3. Right (`x = +3.15`): Twin insulated heated water storage tanks with `cyan` level sight-gauges & rover fill port
 */
export function buildIceDrillRig(detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-13_${detail}`;

  const bodyGeo = cachedGeometry(["nx13IceDrillRigV1", detail], () => {
    const opaque = new Group();
    const emissive = new Group();
    const segs = detail === "near" ? 16 : detail === "middle" ? 12 : 8;

    // -------------------------------------------------------------------------
    // 1. LEFT BAY (`x = -2.55`): Derrick Tower, Ice Borehole & Auger Drill Stem
    // -------------------------------------------------------------------------
    const dx = -2.55;
    opaque.add(vColorBox([3.36, 0.22, 3.36], "black", [dx, 0.11, 0], 0.03, ["bottom"]));
    opaque.add(vColorBox([3.12, 0.18, 3.12], "darkGray", [dx, 0.29, 0], 0.025, ["bottom"]));

    // Borehole casing collar + excavated polar `ice` cuttings mound around drill entry
    const iceMound = latheRigY(
      [
        [0.42, 0.36],
        [1.18, 0.36],
        [1.06, 0.54],
        [0.64, 0.72],
        [0.42, 0.72],
        [0.42, 0.36],
      ],
      segs,
      "ice",
      "iceCuttings",
    );
    iceMound.position.set(dx, 0, 0);
    opaque.add(iceMound);

    const casing = latheRigY(
      [
        [0.24, 0.36],
        [0.52, 0.36],
        [0.52, 0.92],
        [0.24, 0.92],
        [0.24, 0.36],
      ],
      segs,
      "darkGray",
      "boreCasing",
    );
    casing.position.set(dx, 0, 0);
    opaque.add(casing);

    // 4 tapered corner derrick legs (`r_base = 1.24 -> r_top = 0.64`, `y = 0.36 .. 6.96 m`)
    const legB = 1.24;
    const legT = 0.64;
    const towerTopY = 6.96;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        opaque.add(vStrut([dx + sx * legB, 0.36, sz * legB], [dx + sx * legT, towerTopY, sz * legT], 0.13, "darkGray"));
      }
    }

    // Horizontal girt rings & diagonal X-bracing tiers up the derrick tower
    const tiers = detail === "far" ? [2.4, 4.8, 6.90] : [1.85, 3.55, 5.25, 6.90];
    let prevY = 0.42;
    for (const ty of tiers) {
      const frac = (ty - 0.36) / (towerTopY - 0.36);
      const hw = legB + (legT - legB) * frac;
      const pFrac = (prevY - 0.36) / (towerTopY - 0.36);
      const pHw = legB + (legT - legB) * pFrac;

      for (const sz of [-1, 1] as const) {
        opaque.add(vColorBox([hw * 2, 0.09, 0.09], "hull", [dx, ty, sz * hw], 0.015));
        if (detail !== "far") {
          opaque.add(vStrut([dx - pHw, prevY, sz * pHw], [dx + hw, ty, sz * hw], 0.055, "gray"));
          opaque.add(vStrut([dx + pHw, prevY, sz * pHw], [dx - hw, ty, sz * hw], 0.055, "gray"));
        }
      }
      for (const sx of [-1, 1] as const) {
        opaque.add(vColorBox([0.09, 0.09, hw * 2], "hull", [dx + sx * hw, ty, 0], 0.015));
        if (detail === "near") {
          opaque.add(vStrut([dx + sx * pHw, prevY, -pHw], [dx + sx * hw, ty, hw], 0.05, "gray"));
        }
      }
      prevY = ty;
    }

    // Crown sheave headblock (`y = 6.96 .. 7.42 m`) + amber aviation/rig beacon
    opaque.add(vWhiteBox([1.52, 0.34, 1.52], [dx, 7.08, 0], 0.035));
    opaque.add(vColorBox([0.92, 0.28, 0.92], "darkGray", [dx, 7.36, 0], 0.025));
    emissive.add(vColorBox([0.22, 0.18, 0.22], "warning", [dx, 7.58, 0], 0.025));

    // Travelling Rotary Top-Drive Motor (`y = 4.60 .. 5.45 m`) + Fluted Auger Drill String (`y = 0.85 .. 4.65 m`)
    opaque.add(vColorBox([1.12, 0.78, 1.04], "yellow", [dx, 4.96, 0], 0.035));
    opaque.add(vColorBox([0.84, 0.36, 0.84], "darkGray", [dx, 4.46, 0], 0.025));
    emissive.add(vStrip([0.64, 0.075, 0.05], "cyan", [dx, 4.96, 0.54]));
    // Hoist cables from crown block to top-drive
    for (const cx of [-0.28, 0.28]) {
      opaque.add(vStrut([dx + cx, 5.34, 0], [dx + cx, 6.94, 0], 0.032, "black"));
    }

    // Fluted auger drill string (`LatheGeometry` with sharp auger flights!)
    const flights = detail === "near" ? 9 : detail === "middle" ? 6 : 3;
    const augerPts: [number, number][] = [[0.11, 0.85]];
    for (let f = 0; f < flights; f++) {
      const y0 = 0.92 + (f / flights) * 3.42;
      const ym = 0.92 + ((f + 0.45) / flights) * 3.42;
      const y1 = 0.92 + ((f + 0.82) / flights) * 3.42;
      augerPts.push([0.12, y0], [0.27, ym], [0.12, y1]);
    }
    augerPts.push([0.12, 4.42]);
    const auger = latheRigY(augerPts, segs, "offWhite", `auger-${flights}`);
    auger.position.set(dx, 0, 0);
    opaque.add(auger);

    // -------------------------------------------------------------------------
    // 2. CENTER BAY (`x = +0.45`): Thermal Ice-Melting & 3-Stage Filter Module
    // -------------------------------------------------------------------------
    const mx = 0.45;
    opaque.add(vColorBox([2.64, 0.22, 2.76], "black", [mx, 0.11, 0], 0.03, ["bottom"]));
    opaque.add(vColorBox([2.46, 0.18, 2.58], "darkGray", [mx, 0.29, 0], 0.025, ["bottom"]));
    opaque.add(vWhiteBox([2.32, 2.18, 2.36], [mx, 1.46, 0], 0.06, ["bottom"]));
    opaque.add(vColorBox([2.46, 0.20, 2.50], "hull", [mx, 2.62, 0], 0.035));

    // Rooftop heated thermal melt-kettle dome (`x = mx - 0.35, y = 2.70 .. 3.68 m`)
    const kettle = latheRigY(
      [
        [0.18, 2.70],
        [0.72, 2.70],
        [0.72, 3.38],
        [0.52, 3.62],
        [0.18, 3.66],
        [0.18, 2.70],
      ],
      segs,
      "hull",
      "meltKettle",
    );
    kettle.position.set(mx - 0.32, 0, -0.22);
    opaque.add(kettle);
    emissive.add(vStrip([0.56, 0.07, 0.06], "warning", [mx - 0.32, 3.08, 0.50])); // Thermal heater indicator

    // Front (`+Z`) 3-stage perchlorate & sediment filter cartridges (`teal` / `blue`) + telemetry bezel
    opaque.add(vColorBox([1.96, 1.38, 0.12], "darkGray", [mx, 1.46, 1.20], 0.02));
    for (const [idx, fx] of [-0.62, 0.0, 0.62].entries()) {
      const cart = extrudedMesh(
        polygonShape(0.22, detail === "far" ? 6 : 8),
        1.06,
        0.02,
        idx === 1 ? "blue" : "teal",
        [mx + fx, 0.92, 1.34],
      );
      cart.rotation.x = -Math.PI / 2;
      opaque.add(cart);
      emissive.add(vStrip([0.16, 0.06, 0.04], "cyan", [mx + fx, 2.06, 1.28]));
    }

    // Insulated heated slurry transfer pipe from borehole collar into melter kettle!
    const slurryPts: Point3[] = [
      [dx + 0.46, 0.76, 0],
      [dx + 1.18, 0.76, 0],
      [mx - 1.18, 1.65, 0],
    ];
    opaque.add(new Mesh(coloredGeometry(pipeRun(slurryPts, 0.095, detail === "near" ? 10 : 6), "hull", { weld: true }), materials.M_palette));

    // -------------------------------------------------------------------------
    // 3. RIGHT BAY (`x = +3.18`): Twin Insulated Heated Water Storage Tanks
    // -------------------------------------------------------------------------
    const tx = 3.18;
    opaque.add(vColorBox([2.38, 0.22, 3.56], "black", [tx, 0.11, 0], 0.03, ["bottom"]));
    opaque.add(vColorBox([2.18, 0.24, 3.36], "darkGray", [tx, 0.32, 0], 0.025, ["bottom"]));

    for (const tz of [-0.92, 0.92]) {
      const tank = latheRigY(
        [
          [0.18, 0.42],
          [0.82, 0.42],
          [0.86, 0.62],
          [0.86, 3.48],
          [0.64, 3.82],
          [0.24, 3.92],
          [0.18, 0.42],
        ],
        segs,
        "extWhite",
        "waterTank",
      );
      tank.position.set(tx, 0, tz);
      opaque.add(tank);

      // Identification `teal` water band + `darkGray` lower heater collar
      const band = latheRigY(
        [
          [0.84, 2.52],
          [0.885, 2.54],
          [0.885, 2.86],
          [0.84, 2.88],
          [0.84, 2.52],
        ],
        segs,
        "teal",
        "waterBand",
      );
      band.position.set(tx, 0, tz);
      opaque.add(band);

      // Vertical `cyan` water-level sight gauge on `+Z` / `+X` side!
      const faceZ = tz > 0 ? tz + 0.87 : tz - 0.87;
      opaque.add(vColorBox([0.20, 1.64, 0.06], "black", [tx, 1.72, faceZ], 0.012));
      emissive.add(vStrip([0.10, 1.38, 0.04], "cyan", [tx, 1.66, faceZ + Math.sign(tz) * 0.025]));
      opaque.add(vColorBox([0.12, 1.64, 0.20], "black", [tx + 0.87, 1.72, tz], 0.012));
      emissive.add(vStrip([0.04, 1.38, 0.10], "cyan", [tx + 0.895, 1.66, tz]));
    }

    // Overhead purified-water manifold pipe from Melter/Filter module to both Water Tanks + Rover Fill Station (`+Z`)
    const waterPts: Point3[] = [
      [mx + 1.14, 2.38, 0],
      [tx, 3.96, 0],
      [tx, 3.96, 0.92],
    ];
    opaque.add(new Mesh(coloredGeometry(pipeRun(waterPts, 0.08, detail === "near" ? 10 : 6), "teal", { weld: true }), materials.M_palette));
    const branchPts: Point3[] = [
      [tx, 3.96, 0],
      [tx, 3.96, -0.92],
    ];
    opaque.add(new Mesh(coloredGeometry(pipeRun(branchPts, 0.08, detail === "near" ? 8 : 6), "teal", { weld: true }), materials.M_palette));

    // Front (`+Z`) heated rover-tanker transfer coupling box
    opaque.add(vColorBox([0.92, 0.78, 0.44], "hull", [tx, 0.82, 1.88], 0.03, ["bottom"]));
    emissive.add(vStrip([0.56, 0.075, 0.05], "cyan", [tx, 1.06, 2.11]));

    return fuseVehicleBody(`nx13-ice-rig-${detail}`, opaque, emissive, null, detail === "near", 1.15).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = "nx13-ice-drill-rig-body";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsIceDrillRig(registry: PieceRegistry): void {
  registry.register<IceDrillRigParams>("NX-13", {
    parse: parseIceDrillRig,
    variants: {
      near: { detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ detail }) => buildIceDrillRig(detail),
  });
}
