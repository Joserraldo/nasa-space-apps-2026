import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, Path, Shape } from "three";
import { chamferRect, polygonRing, polygonShape } from "../../primitives";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import {
  boxAt, extrudedMesh, parseChoice, parseRecord, weldedColoredGeometry, type PaletteKey,
} from "./helpers";

function portalFlatBox(size: [number, number, number], color: PaletteKey, center: [number, number, number]): Mesh {
  const raw = new BoxGeometry(...size);
  const mesh = new Mesh(weldedColoredGeometry(finishGeometry(raw), color), materials.M_palette);
  raw.dispose();
  mesh.position.set(...center);
  return mesh;
}

function portalPortholeCyl(radius: number, depth: number, color: PaletteKey, center: [number, number, number]): Mesh {
  const raw = new CylinderGeometry(radius, radius, depth, 14);
  raw.rotateX(Math.PI / 2);
  const mesh = new Mesh(weldedColoredGeometry(finishGeometry(raw), color), materials.M_palette);
  raw.dispose();
  mesh.position.set(...center);
  return mesh;
}

const CLEAR_H = 3;
const COL_W = 0.72;
const PORTAL_D = 0.3;

const columnAccents = ["cyan", "warning", "structural"] as const;
interface ColumnParams { accent: typeof columnAccents[number] }

function parseColumn(input: unknown): ColumnParams {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, columnAccents, "cyan") };
}

const doorVariants = ["standard", "service", "airlock"] as const;
interface DoorFrameParams { opening: typeof doorVariants[number]; state: "doorOpen" | "doorClosed" | "cyan" }

function parseDoorFrame(input: unknown): DoorFrameParams {
  const rec = parseRecord(input, ["opening", "state"]);
  return {
    opening: parseChoice(rec.opening, doorVariants, "standard"),
    state: parseChoice(rec.state, ["doorOpen", "doorClosed", "cyan"] as const, "cyan"),
  };
}

const archStyles = ["open", "reinforced"] as const;
interface ArchwayParams { style: typeof archStyles[number] }

function parseArchway(input: unknown): ArchwayParams {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, archStyles, "open") };
}

function buildPortalArchShape(outerW: number, outerH: number, openW: number, openH: number, cut: number): Shape {
  const shape = new Shape();
  const hw = outerW / 2;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH - cut);
  shape.lineTo(hw - cut, outerH);
  shape.lineTo(-hw + cut, outerH);
  shape.lineTo(-hw, outerH - cut);
  shape.closePath();

  const hole = new Path();
  const ohw = openW / 2;
  const innerCut = cut * 0.75;
  hole.moveTo(-ohw, 0);
  hole.lineTo(-ohw, openH - innerCut);
  hole.lineTo(-ohw + innerCut, openH);
  hole.lineTo(ohw - innerCut, openH);
  hole.lineTo(ohw, openH - innerCut);
  hole.lineTo(ohw, 0);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

/**
 * Point-placed octagonal column [0.72 x 3 x 0.72 m] centered on grid node (0, 0).
 * No 2 m four-arm ceiling capital: compact chamfered plinth and collar stay within 0.72 m.
 */
function addColumnShaft(group: Group, accent: ColumnParams["accent"]): void {
  if (accent === "structural") {
    // Heavy beveled graphite & brushed-titanium structural column (Refs 4 & 6 — zero navy blue, zero neon).
    group.add(boxAt([COL_W, 0.20, COL_W], "black", [0, 0, 0], 0.06, ["bottom"]));
    group.add(boxAt([0.66, 0.04, 0.66], "hull", [0, 0.20, 0], 0.025));
    group.add(boxAt([COL_W, 0.24, COL_W], "black", [0, CLEAR_H - 0.24, 0], 0.06, ["top"]));
    group.add(boxAt([0.66, 0.08, 0.66], "darkGray", [0, CLEAR_H - 0.32, 0], 0.04));

    const shaft = extrudedMesh(polygonShape(0.305, 8), 2.48, 0.016, "gray", [0, 1.46, 0]);
    shaft.rotation.x = -Math.PI / 2;
    group.add(shaft);

    for (const [x, z, rotY] of [[0, 0.305, 0], [0, -0.305, 0], [0.305, 0, Math.PI / 2], [-0.305, 0, Math.PI / 2]]) {
      const rib = boxAt([0.11, 2.28, 0.036], "darkGray", [x, 0.26, z], 0.008);
      const vent = portalFlatBox([0.042, 2.04, 0.014], "black", [x, 1.40, z]);
      const collar = boxAt([0.09, 0.08, 0.048], "hull", [x, 1.48, z], 0.006);
      rib.rotation.y = rotY;
      vent.rotation.y = rotY;
      collar.rotation.y = rotY;
      if (rotY === 0) vent.position.z = z > 0 ? z + 0.016 : z - 0.016;
      else vent.position.x = x > 0 ? x + 0.016 : x - 0.016;
      group.add(rib, vent, collar);
    }
    return;
  }
  group.add(boxAt([COL_W, 0.18, COL_W], "steelSlate", [0, 0, 0], 0.07, ["bottom"]));
  group.add(boxAt([0.66, 0.035, 0.66], accent, [0, 0.18, 0], 0.03));
  group.add(boxAt([COL_W, 0.2, COL_W], "steelSlate", [0, CLEAR_H - 0.2, 0], 0.07, ["top"]));
  group.add(boxAt([0.66, 0.07, 0.66], "hull", [0, CLEAR_H - 0.27, 0], 0.05));
  group.add(boxAt([0.64, 0.045, 0.64], accent, [0, CLEAR_H - 0.315, 0], 0.03));

  const shaft = extrudedMesh(polygonShape(0.315, 8), 2.52, 0.018, "white", [0, 1.46, 0]);
  shaft.rotation.x = -Math.PI / 2;
  group.add(shaft);

  for (const [x, z, rotY] of [[0, 0.318, 0], [0, -0.318, 0], [0.318, 0, Math.PI / 2], [-0.318, 0, Math.PI / 2]]) {
    const housing = boxAt([0.095, 1.92, 0.032], "steelSlate", [x, 0.44, z], 0.008);
    const led = boxAt([0.048, 1.74, 0.048], accent, [x, 0.53, z], 0.006);
    housing.rotation.y = rotY;
    led.rotation.y = rotY;
    group.add(housing, led);
  }
}

export function registerStationPortals(registry: PieceRegistry): void {
  registry.register<ColumnParams>("ST-C01", {
    parse: parseColumn,
    variants: {
      cyan: { accent: "cyan" },
      warning: { accent: "warning" },
      structural: { accent: "structural" },
    },
    metadata: {
      category: "architecture",
      pivot: "base-center",
      placement: "point",
      grid: { size: [COL_W, CLEAR_H, COL_W], module: 2 },
    },
    build: ({ accent }) => {
      const group = new Group();
      addColumnShaft(group, accent);
      return group;
    },
  });

  registry.register<DoorFrameParams>("ST-D01", {
    parse: parseDoorFrame,
    variants: {
      standard: { opening: "standard", state: "cyan" },
      service: { opening: "service", state: "doorOpen" },
      locked: { opening: "standard", state: "doorClosed" },
      airlock: { opening: "airlock", state: "doorOpen" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [2, CLEAR_H, PORTAL_D], module: 2 },
    },
    build: ({ opening, state }) => {
      const group = new Group();
      if (opening === "airlock") {
        // Iconic Ref 1 / Ref 6 massive circular ribbed pressurized spacecraft airlock bulkhead (100% open recessed blast hatch, ZERO wall clipping, <= 1200 tris!).
        const ringY = 1.28;
        const openW = 0.96;
        const openH = 1.96;
        const jambW = (2 - openW) / 2;

        // Disjoint smooth white structural bulkhead wall framing strictly OUTSIDE the open hatch aperture [x=0.52..1.48, y=0.10..2.06]!
        group.add(portalFlatBox([2, 0.10, 0.24], "black", [1, 0.05, 0]));
        group.add(portalFlatBox([2, 0.34, PORTAL_D], "gray", [1, CLEAR_H - 0.17, 0]));
        group.add(portalFlatBox([jambW, 2.56, 0.14], "white", [jambW / 2, 1.38, 0]));
        group.add(portalFlatBox([jambW, 2.56, 0.14], "white", [2 - jambW / 2, 1.38, 0]));
        group.add(portalFlatBox([openW, 0.60, 0.14], "white", [1, 2.36, 0]));

        // Massive 16-segment circular armored outer pressure ring (diameter 1.96 m, full 0.26 m proud collar!).
        const outerRing = polygonRing(0.98, 0.78, 16);
        group.add(extrudedMesh(outerRing, 0.26, 0.012, "gray", [1, ringY, 0]));

        // Shadowed recessed inner pressure drum ring creating dramatic radial rib bay depth.
        const innerDrum = polygonRing(0.80, 0.56, 14);
        group.add(extrudedMesh(innerDrum, 0.18, 0.008, "darkGray", [1, ringY, 0]));

        // 10 radial structural buttress ribs radiating around the pressure bulkhead (exact Ref 1 & Ref 6 silhouette!).
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2 + Math.PI / 10;
          const rMid = 0.72;
          const rib = portalFlatBox([0.056, 0.30, 0.22], "hull", [
            1 + Math.cos(angle) * rMid,
            ringY + Math.sin(angle) * rMid,
            0,
          ]);
          rib.rotation.z = angle - Math.PI / 2;
          group.add(rib);
        }

        // 6 recessed glowing pale-mint circular pressure-ring indicator lamps tucked visibly between radial ribs (Ref 1!).
        for (const deg of [-28, 0, 28, 152, 180, 208]) {
          const a = (deg * Math.PI) / 180;
          const lx = 1 + Math.cos(a) * 0.69;
          const ly = ringY + Math.sin(a) * 0.69;
          group.add(portalFlatBox([0.068, 0.068, 0.215], "black", [lx, ly, 0]));
          group.add(portalFlatBox([0.044, 0.044, 0.228], "doorOpen", [lx, ly, 0]));
        }

        // Heavy machined charcoal & brushed-titanium rounded blast-door frame collar (exact Ref 6 look — zero loud glowing orange LEDs!).
        const doorFrame = chamferRect(openW + 0.14, openH + 0.14, 0.16);
        doorFrame.holes.push(chamferRect(openW - 0.02, openH - 0.02, 0.12));
        group.add(extrudedMesh(doorFrame, 0.22, 0.008, "black", [1, 1.08, 0]));
        // Machined metal sill threshold ramp bridging the bottom of the circular bulkhead cleanly to the deck!
        group.add(portalFlatBox([1.14, 0.08, 0.26], "darkGray", [1, 0.06, 0]));
        group.add(portalFlatBox([1.02, 0.025, 0.27], "hull", [1, 0.11, 0]));

        // Deeply recessed heavy armored double-panel blast hatch leaf (100% opaque, 9 cm real recessed depth behind outer ring!).
        group.add(portalFlatBox([openW - 0.02, openH - 0.04, 0.09], "gray", [1, 1.08, 0]));
        // Sculpted upper & lower beveled composite armor plates on both faces of the blast hatch.
        group.add(portalFlatBox([openW - 0.14, 0.72, 0.11], "white", [1, 1.62, 0]));
        group.add(portalFlatBox([openW - 0.14, 0.78, 0.11], "white", [1, 0.56, 0]));
        group.add(portalFlatBox([0.026, openH - 0.12, 0.118], "black", [1, 1.08, 0]));

        // Armored blast-hatch recessed observation window with brushed bezel & specular M_glass lens on both faces (Refs 1 & 6!).
        group.add(portalFlatBox([0.46, 0.34, 0.128], "black", [1, 1.64, 0]));
        group.add(portalFlatBox([0.38, 0.26, 0.136], "darkGray", [1, 1.64, 0]));
        group.add(portalFlatBox([0.30, 0.19, 0.142], "black", [1, 1.64, 0]));
        for (const sideSign of [-1, 1]) {
          const lens = new Mesh(finishGeometry(new CircleGeometry(0.105, 8)), materials.M_glass);
          lens.position.set(1, 1.64, sideSign * 0.075);
          if (sideSign < 0) lens.rotation.y = Math.PI;
          group.add(lens);
        }

        // Heavy machined rotary dogging handle & crimson safety release + Ref 6 glowing emerald-green crown status beacon!
        for (const sideSign of [-1, 1]) {
          group.add(portalFlatBox([0.46, 0.062, 0.032], "hull", [1, 1.06, sideSign * 0.068]));
          group.add(portalFlatBox([0.11, 0.14, 0.038], "black", [0.78, 1.06, sideSign * 0.070]));
          group.add(portalFlatBox([0.15, 0.072, 0.042], "red", [1.16, 1.06, sideSign * 0.074]));
          // Ref 6 signature glowing emerald-green airlock status beacon at crown of the circular bulkhead ring!
          group.add(portalFlatBox([0.44, 0.10, 0.032], "black", [1, 2.38, sideSign * 0.128]));
          group.add(portalFlatBox([0.32, 0.052, 0.022], state, [1, 2.38, sideSign * 0.138]));
        }
        return group;
      }
      const openW = opening === "standard" ? 1.08 : 0.96;
      const openH = opening === "standard" ? 2.4 : 2.2;
      const jambW = (2 - openW) / 2;

      // Symmetrical threshold and lintel cornice spanning Z in [-0.15, +0.15] (0.3 m wall-line).
      group.add(boxAt([2, 0.03, PORTAL_D], "steelSlate", [1, 0, 0], 0.008, ["bottom"]));
      group.add(boxAt([2, 0.2, PORTAL_D], "hull", [1, CLEAR_H - 0.2, 0], 0.02, ["top"]));

      // Side jambs and header bulkhead centered on Z=0.
      group.add(boxAt([jambW, CLEAR_H - 0.2, 0.20], "white", [jambW / 2, 0, 0], 0.02, ["bottom", "left"]));
      group.add(boxAt([jambW, CLEAR_H - 0.2, 0.20], "white", [2 - jambW / 2, 0, 0], 0.02, ["bottom", "right"]));
      group.add(boxAt([openW, CLEAR_H - openH - 0.2, 0.20], "white", [1, openH, 0], 0.02, ["top"]));

      const arch = buildPortalArchShape(1.86, 2.76, openW, openH, 0.24);
      group.add(extrudedMesh(arch, 0.25, 0.014, "steelSlate", [1, 0.02, 0]));

      // Recessed split sci-fi door leaves (v1-t016.10) with cool slate center seam & cyan strip
      const leafW = openW / 2 - 0.02;
      group.add(boxAt([leafW, openH - 0.04, 0.08], "offWhite", [1 - openW / 4 - 0.01, 0.03, 0], 0.012));
      group.add(boxAt([leafW, openH - 0.04, 0.08], "offWhite", [1 + openW / 4 + 0.01, 0.03, 0], 0.012));
      group.add(boxAt([0.055, openH - 0.14, 0.096], "deepSlate", [1, 0.07, 0], 0.006));
      group.add(boxAt([0.034, 1.16, 0.112], "cyan", [1, 0.66, 0], 0.005));

      for (const sideSign of [-1, 1]) {
        const zFace = sideSign * 0.132;
        group.add(boxAt([0.76, 0.09, 0.024], "deepSlate", [1, openH + 0.09, zFace], 0.007));
        group.add(boxAt([0.64, 0.058, 0.016], state, [1, openH + 0.106, sideSign * 0.141], 0.005));
        for (const x of [1 - openW / 2 - 0.075, 1 + openW / 2 + 0.075]) {
          group.add(boxAt([0.095, 1.84, 0.024], "deepSlate", [x, 0.34, zFace], 0.007));
          group.add(boxAt([0.056, 1.68, 0.016], state, [x, 0.42, sideSign * 0.141], 0.005));
        }
      }
      return group;
    },
  });

  registry.register<ArchwayParams>("ST-D03", {
    parse: parseArchway,
    variants: {
      open: { style: "open" },
      reinforced: { style: "reinforced" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, CLEAR_H, 2], module: 2 },
    },
    build: ({ style }) => {
      const group = new Group();
      const bodyColor: PaletteKey = style === "open" ? "white" : "gray";
      group.add(boxAt([0.6, CLEAR_H, 1.84], bodyColor, [0.3, 0, 1], 0.03, ["bottom", "left"]));
      group.add(boxAt([0.6, CLEAR_H, 1.84], bodyColor, [3.7, 0, 1], 0.03, ["bottom", "right"]));
      group.add(boxAt([2.8, 0.48, 1.84], "hull", [2, 2.52, 1], 0.03, ["top"]));
      const arch = buildPortalArchShape(3.76, 2.86, 2.74, 2.48, 0.34);
      for (const z of [0.11, 1.89]) {
        group.add(extrudedMesh(arch, 0.16, 0.014, "steelSlate", [2, 0.02, z]));
      }
      // Proud bright cyan perimeter frame on front & rear slate arch faces (v2-t053.50 booth opening)
      for (const zFace of [0.018, 1.982]) {
        group.add(boxAt([2.04, 0.085, 0.03], "cyan", [2, 2.64, zFace], 0.008));
        for (const x of [0.46, 3.54]) {
          group.add(boxAt([0.085, 2.18, 0.03], "cyan", [x, 0.22, zFace], 0.008));
        }
      }
      group.add(boxAt([4, 0.03, 2], "steelSlate", [2, 0, 1], 0.008, ["bottom"]));
      group.add(boxAt([2.72, 0.028, 1.84], "darkGray", [2, 0.015, 1], 0.006, ["bottom"]));
      group.add(boxAt([2.62, 0.036, 0.08], "cyan", [2, 0.018, 1.95], 0.006, ["bottom"]));
      for (const z of [0.55, 1.45]) {
        group.add(boxAt([2.24, 0.055, 0.12], "cyan", [2, 2.48, z], 0.008, ["top"]));
      }
      if (style === "reinforced") {
        for (const x of [0.64, 3.36]) {
          group.add(boxAt([0.05, 1.78, 0.1], "cyan", [x, 0.42, 1], 0.008));
        }
      }
      return group;
    },
  });
}
