import { Group, Mesh, Shape } from "three";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { extrudeProfile, pipeRun, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { Point3 } from "../../primitives/details";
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

export const shelterModes = ["closed", "cutaway"] as const;
export type ShelterMode = (typeof shelterModes)[number];

export interface RegolithShelterParams {
  mode: ShelterMode;
  detail: VehicleDetail;
}

export function parseRegolithShelter(input: unknown): RegolithShelterParams {
  const rec = parseRecord(input, ["mode", "detail"]);
  return {
    mode: parseChoice(rec.mode, shelterModes, "closed"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

/** Extrude a 2D XY polygon symmetrically along Z with beveled edges and palette/exterior-white coloring. */
function extrudeXYProfileZ(
  cacheTag: string,
  pts: readonly [number, number][],
  depthZ: number,
  bevel: number,
  color: PaletteKey | "extWhite",
  centerZ: number,
): Mesh {
  const geo = cachedGeometry(["nx10ProfZ", cacheTag, depthZ.toFixed(3), bevel.toFixed(3), color], () => {
    const shape = new Shape();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const raw = extrudeProfile(shape, depthZ, Math.max(0.006, Math.min(bevel, depthZ * 0.25)));
    if (color === "extWhite") return exteriorWhiteGeometry(raw, true);
    return coloredGeometry(raw, color, { weld: true });
  });
  const m = new Mesh(geo, materials.M_palette);
  m.position.z = centerZ;
  return m;
}

/** Build a hollow 2D XY chamfered trapezoidal vault shell band (`outer` minus `inner`) for architectural bunker walls & cutaway layers. */
function buildVaultBandPoints(
  outerW: number,
  outerShoulderW: number,
  outerKneeY: number,
  outerTopW: number,
  outerTopY: number,
  innerW: number,
  innerShoulderW: number,
  innerKneeY: number,
  innerTopW: number,
  innerTopY: number,
  sideMode: "full" | "right" | "left",
): [number, number][] {
  if (sideMode === "full") {
    return [
      [-outerW, 0],
      [-outerShoulderW, outerKneeY],
      [-outerTopW, outerTopY],
      [outerTopW, outerTopY],
      [outerShoulderW, outerKneeY],
      [outerW, 0],
      [innerW, 0],
      [innerShoulderW, innerKneeY],
      [innerTopW, innerTopY],
      [-innerTopW, innerTopY],
      [-innerShoulderW, innerKneeY],
      [-innerW, 0],
    ];
  }
  if (sideMode === "right") {
    return [
      [-0.42, outerTopY],
      [outerTopW, outerTopY],
      [outerShoulderW, outerKneeY],
      [outerW, 0],
      [innerW, 0],
      [innerShoulderW, innerKneeY],
      [innerTopW, innerTopY],
      [-0.42, innerTopY],
    ];
  }
  // `sideMode === "left"`: `-X` transverse cutaway profile showing full wall thickness from apex down to base
  return [
    [-outerW, 0],
    [-outerShoulderW, outerKneeY],
    [-outerTopW, outerTopY],
    [-0.36, outerTopY],
    [-0.36, innerTopY],
    [-innerTopW, innerTopY],
    [-innerShoulderW, innerKneeY],
    [-innerW, 0],
  ];
}

/** Add signature `v3-t040.00.jpg` sloped armored buttresses, striped horizontal side wings, portal canopy & NBC rooftop unit. */
function buildArmoredFacadeAndDetails(opaque: Group, emissive: Group, detail: VehicleDetail, cutaway: boolean): void {
  // 1. Overhanging cantilevered armored roof canopy & cornice (`z = +3.35 .. +4.72`) matching `v3-t040.00.jpg`
  const canopyX0 = cutaway ? -0.42 : -4.45;
  const canopyX1 = 4.45;
  const canopyW = canopyX1 - canopyX0;
  const canopyCX = (canopyX0 + canopyX1) * 0.5;
  opaque.add(vColorBox([canopyW, 0.34, 1.38], "steelSlate", [canopyCX, 4.38, 4.02], 0.04));
  opaque.add(vWhiteBox([canopyW + 0.16, 0.24, 1.48], [canopyCX, 4.64, 4.06], 0.045, ["bottom"]));
  opaque.add(vColorBox([canopyW - 0.18, 0.12, 1.18], "hull", [canopyCX, 4.18, 4.00], 0.025));

  // 2. Massive 45-deg sloped structural buttress beams flanking the entrance portal (signature `v3-t040.00` silhouette!)
  const buttressSides = cutaway ? ([1] as const) : ([-1, 1] as const);
  for (const sx of buttressSides) {
    // Primary monolithic angled buttress sweeping from roof cornice down to deck
    const beamPts: [number, number][] = [
      [sx * 3.12, 4.56],
      [sx * 3.74, 4.56],
      [sx * 5.26, 0.0],
      [sx * 4.54, 0.0],
    ];
    opaque.add(extrudeXYProfileZ(`buttressMain-${sx}`, beamPts, 0.72, 0.035, "hull", 4.18));

    // Crisp outer white chamfered armor spine riding along the sloped buttress edge
    const capPts: [number, number][] = [
      [sx * 3.58, 4.68],
      [sx * 3.92, 4.68],
      [sx * 5.44, 0.0],
      [sx * 5.14, 0.0],
    ];
    opaque.add(extrudeXYProfileZ(`buttressCap-${sx}`, capPts, 0.56, 0.028, "extWhite", 4.24));

    // Grounded armored footing block anchoring the buttress toe to the paved apron
    opaque.add(vColorBox([1.06, 0.34, 1.08], "steelSlate", [sx * 4.92, 0.17, 4.18], 0.035, ["bottom"]));

    // Protruding horizontal-striped side wing pier (`v3-t040.00` left foreground white-and-gray striped bunker wing!)
    const wingX = sx * 3.56;
    opaque.add(vColorBox([1.56, 0.24, 2.38], "steelSlate", [wingX, 0.12, 4.46], 0.03, ["bottom"]));
    opaque.add(vWhiteBox([1.48, 2.84, 2.18], [wingX, 1.66, 4.44], 0.055, ["bottom"]));
    opaque.add(vColorBox([1.60, 0.24, 2.32], "hull", [wingX, 3.16, 4.44], 0.045));
    opaque.add(vWhiteBox([1.54, 0.14, 2.24], [wingX, 3.34, 4.44], 0.035, ["bottom"]));

    // Crisp alternating cool-gray horizontal bands wrapping front & outer faces of the striped wing pier
    const bandCount = detail === "far" ? 2 : 4;
    for (let b = 0; b < bandCount; b++) {
      const by = 0.64 + b * (2.10 / Math.max(1, bandCount - 1));
      opaque.add(vColorBox([1.54, 0.21, 2.24], "hull", [wingX, by, 4.44], 0.018));
    }

    // Twin vertical cyan entrance beacon strips tucked along inner portal reveal
    emissive.add(vStrip([0.07, 1.88, 0.08], "cyan", [sx * 2.52, 1.84, 5.12]));
    opaque.add(vColorBox([0.16, 2.08, 0.14], "steelSlate", [sx * 2.52, 1.84, 5.04], 0.02));

    // Perimeter amber storm warning bollards framing the portal apron
    opaque.add(vColorBox([0.24, 0.70, 0.24], "steelSlate", [sx * 2.94, 0.35, 5.82], 0.025, ["bottom"]));
    emissive.add(vColorBox([0.18, 0.16, 0.18], "warning", [sx * 2.94, 0.77, 5.82], 0.02));
  }

  // Shortened low wing plinth on `-X` in cutaway mode so the interior cutaway view stays completely unobstructed
  if (cutaway) {
    opaque.add(vColorBox([1.18, 0.44, 1.68], "steelSlate", [-3.28, 0.22, 4.42], 0.035, ["bottom"]));
    opaque.add(vWhiteBox([1.06, 0.56, 1.54], [-3.28, 0.70, 4.42], 0.04, ["bottom"]));
    opaque.add(vColorBox([0.24, 0.70, 0.24], "steelSlate", [-2.94, 0.35, 5.82], 0.025, ["bottom"]));
    emissive.add(vColorBox([0.18, 0.16, 0.18], "warning", [-2.94, 0.77, 5.82], 0.02));
  }

  // 3. Recessed Armored Airlock Vestibule & Heavy Blast Door (`z = +3.35 .. +5.55`)
  opaque.add(vColorBox([5.40, 0.18, 2.36], "steelSlate", [0, 0.09, 4.56], 0.028, ["bottom"]));
  opaque.add(vColorBox([4.88, 0.12, 2.18], "gray", [0, 0.22, 4.56], 0.022, ["bottom"]));
  // Inner portal bulkhead wall recessed behind the overhanging canopy
  opaque.add(vWhiteBox([4.64, 3.62, 0.96], [0, 2.04, 3.92], 0.06, ["bottom"]));
  opaque.add(vColorBox([3.06, 2.74, 0.48], "steelSlate", [0, 1.60, 4.46], 0.04, ["bottom"]));
  // Sloped upper blast lintel hood
  opaque.add(vColorBox([3.34, 0.32, 0.68], "hull", [0, 3.10, 4.58], 0.04));

  // Recessed heavy armored blast door (`+Z` at `z = 4.72`)
  opaque.add(vColorBox([2.18, 2.32, 0.16], "hull", [0, 1.44, 4.68], 0.028, ["bottom"]));
  opaque.add(vWhiteBox([1.74, 1.94, 0.09], [0, 1.44, 4.76], 0.02, ["bottom"]));
  const wheel = extrudedMesh(polygonShape(0.28, detail === "far" ? 6 : 8), 0.07, 0.015, "steelSlate", [0, 1.46, 4.84]);
  opaque.add(wheel);
  if (detail !== "far") {
    opaque.add(vColorBox([1.56, 0.10, 0.06], "hull", [0, 1.88, 4.82], 0.012));
    opaque.add(vColorBox([1.56, 0.10, 0.06], "hull", [0, 1.04, 4.82], 0.012));
    opaque.add(vColorBox([0.38, 0.62, 0.09], "steelSlate", [1.34, 1.50, 4.68], 0.016));
    emissive.add(vStrip([0.22, 0.08, 0.04], "warning", [1.34, 1.66, 4.74]));
    emissive.add(vStrip([0.22, 0.06, 0.04], "cyan", [1.34, 1.46, 4.74]));
  }

  // Shelter Amber Storm Warning Header & Flank Strobe Lamps (`warning` amber)
  emissive.add(vStrip([2.64, 0.12, 0.08], "warning", [0, 3.38, 4.82]));
  for (const sx of [-1.58, 1.58]) {
    opaque.add(vColorBox([0.32, 0.30, 0.24], "steelSlate", [sx, 3.38, 4.74], 0.025));
    emissive.add(vColorBox([0.20, 0.18, 0.16], "warning", [sx, 3.38, 4.84], 0.025));
  }

  // 4. Stepped Architectural Armor Ribs & Side Horizontal Banding along the Bunker Vault (`z = -5.2 .. +3.2`)
  const ribZs = detail === "near" ? [-4.6, -2.6, -0.6, 1.4, 3.2] : detail === "middle" ? [-4.4, -1.6, 1.2, 3.2] : [-4.2, 0.0, 3.2];
  for (const rz of ribZs) {
    if (cutaway && rz > -0.8) {
      // Right-half exterior structural armor rib only along the sliced cutaway bay
      const halfRib = buildVaultBandPoints(5.48, 4.82, 2.38, 3.66, 4.74, 5.18, 4.54, 2.30, 3.44, 4.50, "right");
      opaque.add(extrudeXYProfileZ(`ribHalf-${rz.toFixed(1)}`, halfRib, 0.44, 0.025, "hull", rz));
    } else {
      const fullRib = buildVaultBandPoints(5.48, 4.82, 2.38, 3.66, 4.74, 5.18, 4.54, 2.30, 3.44, 4.50, "full");
      opaque.add(extrudeXYProfileZ(`ribFull-${rz.toFixed(1)}`, fullRib, 0.44, 0.025, "hull", rz));
    }
  }

  // Twin horizontal cool-gray accent stripes & armored utility pods on the intact side flanks
  for (const sx of [-1, 1] as const) {
    const zMin = cutaway && sx < 0 ? -5.05 : -5.05;
    const zMax = cutaway && sx < 0 ? -1.15 : 3.25;
    const bandLen = zMax - zMin;
    const bandMidZ = (zMin + zMax) * 0.5;
    if (bandLen > 0.6) {
      opaque.add(vColorBox([0.16, 0.34, bandLen], "steelSlate", [sx * 5.26, 0.92, bandMidZ], 0.02));
      opaque.add(vColorBox([0.16, 0.28, bandLen], "hull", [sx * 4.96, 1.92, bandMidZ], 0.02));
      if (detail !== "far") {
        // Side environmental radiator / pressure relief manifold bays
        for (const pz of cutaway && sx < 0 ? [-3.5] : [-3.5, 0.4]) {
          opaque.add(vColorBox([0.42, 1.24, 1.28], "hull", [sx * 5.22, 1.06, pz], 0.035));
          opaque.add(vColorBox([0.12, 0.86, 0.96], "steelSlate", [sx * 5.42, 1.06, pz], 0.018));
        }
      }
    }
  }

  // 5. Sleek Armored Rooftop NBC Ventilation & Filter Unit (`y = 4.62 .. 5.95`)
  const ventX = cutaway ? 1.15 : 0.0;
  const ventZ = -2.25;
  opaque.add(vColorBox([2.16, 0.38, 2.04], "steelSlate", [ventX, 4.78, ventZ], 0.035));
  opaque.add(vWhiteBox([1.72, 0.82, 1.56], [ventX, 5.34, ventZ], 0.05, ["bottom"]));
  opaque.add(vColorBox([1.88, 0.18, 1.72], "hull", [ventX, 5.82, ventZ], 0.035));
  const slats = detail === "near" ? 3 : detail === "middle" ? 2 : 1;
  for (let s = 0; s < slats; s++) {
    const sy = 5.12 + s * (0.44 / Math.max(1, slats - 1));
    opaque.add(vColorBox([1.22, 0.06, 1.62], "steelSlate", [ventX, sy, ventZ], 0.01));
    opaque.add(vColorBox([1.78, 0.06, 1.04], "steelSlate", [ventX, sy, ventZ], 0.01));
  }
  emissive.add(vColorBox([0.22, 0.14, 0.22], "warning", [ventX, 5.98, ventZ], 0.02));
  if (detail !== "far") {
    const pipePts: Point3[] = [
      [ventX + 0.88, 5.32, ventZ],
      [ventX + 1.38, 5.54, ventZ],
      [ventX + 1.38, 4.68, ventZ],
    ];
    const pGeo = coloredGeometry(pipeRun(pipePts, 0.09, detail === "near" ? 10 : 6), "hull", { weld: true });
    opaque.add(new Mesh(pGeo, materials.M_palette));
  }
}

/**
 * `NX-10` — Exterior Armored Radiation Shelter (Option B — `v3-t040.00.jpg` architectural white/gray sci-fi bunker):
 * - `closed`: Sleek sloped trapezoidal armored bunker in crisp neutral white (`extWhite`) and cool gray (`hull` / `steelSlate`),
 *   with signature `v3-t040.00` diagonal front buttresses, horizontal striped side wings, recessed heavy blast airlock,
 *   amber storm warning lights, cyan entry beacons, and rooftop NBC filtration housing.
 * - `cutaway`: Clean sunlit architectural cross-section slicing the `-X` side to reveal three crisp radiation-shielding layers:
 *   (1) thick outer white/gray composite radiation armor (`~0.95 m`),
 *   (2) structural steel shell & pressurized `blue` water-wall radiation jacket, and
 *   (3) luminous `extWhite` interior storm sanctuary with structural white ribs, double storm bunks, `teal` water tanks & `cyan` lighting.
 */
export function buildRegolithShelter(mode: ShelterMode = "closed", detail: VehicleDetail = "near"): Group {
  const root = new Group();
  root.name = `NX-10_${mode}_${detail}`;

  const bodyGeo = cachedGeometry(["nx10ArmoredShelterV7", mode, detail], () => {
    const opaque = new Group();
    const emissive = new Group();
    const zBack = -5.65;
    const zFront = 3.65;
    const zMid = (zBack + zFront) * 0.5;
    const totalLen = zFront - zBack;

    // Grounded beveled architectural foundation plinth
    opaque.add(vColorBox([11.08, 0.22, totalLen + 0.44], "steelSlate", [0, 0.11, zMid], 0.035, ["bottom"]));

    // Outer solid trapezoidal armor shell profile (`v3-t040.00.jpg` clean sloped sci-fi bunker)
    const solidOuterProfile: [number, number][] = [
      [-5.32, 0.16],
      [-4.68, 2.38],
      [-3.54, 4.58],
      [3.54, 4.58],
      [4.68, 2.38],
      [5.32, 0.16],
    ];

    if (mode === "closed") {
      opaque.add(extrudeXYProfileZ("vaultClosed", solidOuterProfile, totalLen, 0.06, "extWhite", zMid));
      // Clean stepped cool-gray armored roof cap slab & rear sloped armored bulkhead
      opaque.add(vColorBox([6.48, 0.24, totalLen - 0.52], "hull", [0, 4.66, zMid], 0.04, ["bottom"]));
      opaque.add(vWhiteBox([5.64, 0.16, totalLen - 1.10], [0, 4.82, zMid], 0.03, ["bottom"]));
      // Rear recessed technical bay & twin horizontal armor grooves
      opaque.add(vColorBox([5.24, 2.48, 0.28], "hull", [0, 1.88, zBack - 0.08], 0.04));
      opaque.add(vColorBox([4.42, 0.22, 0.34], "steelSlate", [0, 2.52, zBack - 0.12], 0.02));
      opaque.add(vColorBox([4.42, 0.22, 0.34], "steelSlate", [0, 1.32, zBack - 0.12], 0.02));
    } else {
      // `mode === "cutaway"`:
      const zCut = -0.85;
      const rearLen = zCut - zBack;
      const rearMidZ = (zBack + zCut) * 0.5;
      const cutLen = zFront - zCut;
      const cutMidZ = (zCut + zFront) * 0.5;

      // 1. Intact rear half of the armored bunker (`zBack .. zCut`)
      opaque.add(extrudeXYProfileZ("vaultCutRear", solidOuterProfile, rearLen, 0.055, "extWhite", rearMidZ));
      opaque.add(vColorBox([6.48, 0.24, rearLen - 0.20], "hull", [0, 4.66, rearMidZ], 0.035, ["bottom"]));
      opaque.add(vWhiteBox([5.64, 0.16, rearLen - 0.50], [0, 4.82, rearMidZ], 0.025, ["bottom"]));

      // 2. THREE CRISP CONTRASTING ARCHITECTURAL SHIELDING LAYERS (`extWhite` outer armor -> `hull`/`steelSlate` frame -> `blue` water-wall -> `extWhite` inner vault!)
      // Longitudinal sliced right+crown half (`zCut .. zFront`)
      const outerArmorR = buildVaultBandPoints(5.32, 4.68, 2.38, 3.54, 4.58, 4.58, 4.02, 2.26, 3.04, 3.92, "right");
      const midShieldR = buildVaultBandPoints(4.58, 4.02, 2.26, 3.04, 3.92, 4.18, 3.68, 2.18, 2.76, 3.56, "right");
      const waterWallR = buildVaultBandPoints(4.18, 3.68, 2.18, 2.76, 3.56, 3.84, 3.38, 2.08, 2.52, 3.28, "right");
      const innerLinerR = buildVaultBandPoints(3.84, 3.38, 2.08, 2.52, 3.28, 3.56, 3.12, 1.98, 2.30, 3.02, "right");

      opaque.add(extrudeXYProfileZ("cutOuterR", outerArmorR, cutLen, 0.03, "extWhite", cutMidZ));
      opaque.add(extrudeXYProfileZ("cutMidR", midShieldR, cutLen + 0.02, 0.02, "hull", cutMidZ));
      opaque.add(extrudeXYProfileZ("cutWaterR", waterWallR, cutLen + 0.04, 0.016, "blue", cutMidZ));
      opaque.add(extrudeXYProfileZ("cutInnerR", innerLinerR, cutLen + 0.05, 0.014, "extWhite", cutMidZ));

      // Transverse cross-section slice on `-X` at `z = zCut`, showing the full layered wall thickness cleanly!
      const outerArmorL = buildVaultBandPoints(5.32, 4.68, 2.38, 3.54, 4.58, 4.58, 4.02, 2.26, 3.04, 3.92, "left");
      const midShieldL = buildVaultBandPoints(4.58, 4.02, 2.26, 3.04, 3.92, 4.18, 3.68, 2.18, 2.76, 3.56, "left");
      const waterWallL = buildVaultBandPoints(4.18, 3.68, 2.18, 2.76, 3.56, 3.84, 3.38, 2.08, 2.52, 3.28, "left");
      const innerLinerL = buildVaultBandPoints(3.84, 3.38, 2.08, 2.52, 3.28, 3.56, 3.12, 1.98, 2.30, 3.02, "left");

      opaque.add(extrudeXYProfileZ("cutOuterL", outerArmorL, 0.24, 0.022, "extWhite", zCut + 0.04));
      opaque.add(extrudeXYProfileZ("cutMidL", midShieldL, 0.27, 0.018, "hull", zCut + 0.05));
      opaque.add(extrudeXYProfileZ("cutWaterL", waterWallL, 0.30, 0.015, "blue", zCut + 0.06));
      opaque.add(extrudeXYProfileZ("cutInnerL", innerLinerL, 0.32, 0.014, "extWhite", zCut + 0.07));

      // Stepped roof armor cap over the intact right half of the cutaway bay
      opaque.add(vColorBox([3.56, 0.22, cutLen - 0.14], "hull", [1.46, 4.66, cutMidZ], 0.03, ["bottom"]));
      opaque.add(vWhiteBox([3.12, 0.14, cutLen - 0.34], [1.42, 4.80, cutMidZ], 0.025, ["bottom"]));

      // Luminous bright pressurized interior rear bulkhead wall & raised light floor deck
      const innerBulkheadPts: [number, number][] = [
        [-3.62, 0.22],
        [-3.18, 2.02],
        [-2.34, 3.06],
        [2.34, 3.06],
        [3.18, 2.02],
        [3.62, 0.22],
      ];
      opaque.add(extrudeXYProfileZ("cutRearBulkhead", innerBulkheadPts, 0.18, 0.018, "extWhite", zCut - 0.02));
      opaque.add(vColorBox([7.44, 0.20, cutLen], "hull", [0, 0.28, cutMidZ], 0.024, ["bottom"]));
      opaque.add(vWhiteBox([6.86, 0.12, cutLen - 0.14], [0, 0.42, cutMidZ], 0.016, ["bottom"]));
      // Exposed left cutaway wall foundation curb (`hull` + `blue` water-pipe conduit along base)
      opaque.add(vColorBox([1.44, 0.30, cutLen], "hull", [-4.48, 0.31, cutMidZ], 0.025, ["bottom"]));
      opaque.add(vColorBox([0.36, 0.18, cutLen], "blue", [-3.86, 0.44, cutMidZ], 0.02));

      // Clean white interior structural ribs framing the open sanctuary
      for (const rz of [0.20, 1.48, 2.76]) {
        const ribPts = buildVaultBandPoints(3.64, 3.18, 2.02, 2.36, 3.06, 3.38, 2.94, 1.92, 2.16, 2.84, "full");
        opaque.add(extrudeXYProfileZ(`cutIntRib-${rz.toFixed(2)}`, ribPts, 0.15, 0.015, "extWhite", rz));
      }

      // Interior Storm Sanctuary Furnishings: double storm bunks, water reserve tanks, crew bench & glowing cyan lighting!
      for (const bz of [0.58, 2.26]) {
        opaque.add(vColorBox([0.96, 0.09, 1.38], "hull", [2.16, 0.80, bz], 0.016));
        opaque.add(vColorBox([0.84, 0.12, 1.26], "blue", [2.14, 0.90, bz], 0.02));
        opaque.add(vWhiteBox([0.60, 0.09, 0.32], [2.14, 0.99, bz - 0.42], 0.02));
        if (detail !== "far") {
          opaque.add(vColorBox([0.90, 0.09, 1.38], "hull", [2.00, 1.62, bz], 0.016));
          opaque.add(vColorBox([0.78, 0.11, 1.26], "blue", [1.98, 1.71, bz], 0.02));
          opaque.add(vStrut([1.70, 0.46, bz - 0.62], [1.58, 1.70, bz - 0.62], 0.045, "steelSlate"));
          opaque.add(vStrut([1.70, 0.46, bz + 0.62], [1.58, 1.70, bz + 0.62], 0.045, "steelSlate"));
        }
      }

      // Three upright teal potable-water & radiation-buffer tanks against the sunlit rear bulkhead
      for (const tx of [-0.95, -0.05, 0.85]) {
        const tank = extrudedMesh(polygonShape(0.32, detail === "far" ? 6 : 8), 1.48, 0.025, "teal", [tx, 0.46, -0.34]);
        tank.rotation.x = -Math.PI / 2;
        opaque.add(tank);
        opaque.add(vColorBox([0.72, 0.10, 0.72], "hull", [tx, 1.24, -0.34], 0.018));
        emissive.add(vStrip([0.11, 0.84, 0.04], "cyan", [tx, 1.22, -0.01]));
      }

      // Central clean crew bench & emergency supplies locker
      opaque.add(vWhiteBox([0.82, 0.52, 2.26], [-1.32, 0.72, 1.44], 0.032, ["bottom"]));
      opaque.add(vColorBox([0.72, 0.09, 2.14], "hull", [-1.32, 1.00, 1.44], 0.018));

      // Interior cyan overhead & lateral LED strips + inner airlock amber beacon
      opaque.add(vColorBox([1.68, 2.02, 0.18], "steelSlate", [0, 1.44, 3.44], 0.025, ["bottom"]));
      emissive.add(vStrip([1.02, 0.08, 0.05], "warning", [0, 2.34, 3.34]));
      emissive.add(vStrip([0.14, 0.08, 3.85], "cyan", [0.10, 2.86, cutMidZ]));
      emissive.add(vStrip([0.09, 0.07, 3.55], "cyan", [2.62, 2.14, cutMidZ]));
      emissive.add(vStrip([2.10, 0.07, 0.05], "cyan", [0.0, 2.64, zCut + 0.12]));
    }

    buildArmoredFacadeAndDetails(opaque, emissive, detail, mode === "cutaway");

    return fuseVehicleBody(`nx10-shelter-${mode}`, opaque, emissive, null, detail === "near", 1.05).geometry;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = `nx10-shelter-${mode}-body`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsRegolithShelter(registry: PieceRegistry): void {
  registry.register<RegolithShelterParams>("NX-10", {
    parse: parseRegolithShelter,
    variants: {
      closed: { mode: "closed", detail: "near" },
      cutaway: { mode: "cutaway", detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ mode, detail }) => buildRegolithShelter(mode, detail),
  });
}
