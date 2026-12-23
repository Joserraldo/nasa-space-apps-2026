import { Group, Mesh, Shape, ShapeGeometry } from "three";
import { chamferRect, panelInset, polygonRing } from "../../primitives";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { extraScreenGeometry } from "../../../materials/screens";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  boxAt, extraScreenMesh, extrudedMesh, parseChoice, parseRecord, skyViewportMesh,
  type PaletteKey,
} from "./helpers";

const MODULE = 2;
const CLEAR_H = 3;
const WALL_D = 0.26;
const WIN_WALL_D = 0.28;

const w01Styles = ["standard", "split", "banded", "alcove", "padded", "bridgePanel"] as const;
interface Wall01Params { style: typeof w01Styles[number] }

function parseWall01(input: unknown): Wall01Params {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, w01Styles, "standard") };
}

/**
 * Wall-line shell straddling Z=0 symmetrically:
 * X in [0, 2], Y in [0, 3], Z in [-0.13, +0.13] (real thickness 0.26 m, zero rear filler ribs).
 */
function addBaseWallShell(group: Group, panelColor: PaletteKey = "white"): void {
  group.add(boxAt([MODULE, 0.14, WALL_D], "darkGray", [1, 0, 0], 0.015, ["bottom"]));
  group.add(boxAt([MODULE, 0.3, WALL_D], "gray", [1, CLEAR_H - 0.3, 0], 0.02, ["top"]));
  // Seated cleanly between base wall (y=2.66) and header (y=2.70) without coplanar top/bottom caps (eliminates dotted seam).
  group.add(boxAt([MODULE, 0.04, 0.22], "darkGray", [1, CLEAR_H - 0.34, 0], 0.008, ["top", "bottom"]));
  group.add(boxAt([MODULE, 2.52, 0.18], panelColor, [1, 0.14, 0], 0.02));
}

const w02Modes = ["vertical", "horizontal", "dual"] as const;
interface Wall02Params { mode: typeof w02Modes[number]; accent: "cyan" | "warning" }

function parseWall02(input: unknown): Wall02Params {
  const rec = parseRecord(input, ["mode", "accent"]);
  return {
    mode: parseChoice(rec.mode, w02Modes, "vertical"),
    accent: parseChoice(rec.accent, ["cyan", "warning"] as const, "cyan"),
  };
}

const w03Styles = ["standard", "reinforced", "marsSurface", "bridge"] as const;
interface Wall03Params { style: typeof w03Styles[number] }

function parseWall03(input: unknown): Wall03Params {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, w03Styles, "standard") };
}

const w07Patterns = ["chevron", "stepped"] as const;
interface Wall07Params { pattern: typeof w07Patterns[number] }

function parseWall07(input: unknown): Wall07Params {
  const rec = parseRecord(input, ["pattern"]);
  return { pattern: parseChoice(rec.pattern, w07Patterns, "chevron") };
}

function buildBrokenTrimRibbon(pattern: typeof w07Patterns[number]): Shape {
  const shape = new Shape();
  if (pattern === "chevron") {
    const pts: [number, number][] = [
      [-0.88, -0.14], [-0.42, -0.14], [-0.18, 0.08], [0.18, 0.08], [0.42, -0.14], [0.88, -0.14],
      [0.88, -0.03], [0.46, -0.03], [0.22, 0.19], [-0.22, 0.19], [-0.46, -0.03], [-0.88, -0.03],
    ];
    pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  } else {
    const pts: [number, number][] = [
      [-0.88, -0.16], [-0.3, -0.16], [-0.1, 0.04], [0.35, 0.04], [0.52, 0.18], [0.88, 0.18],
      [0.88, 0.28], [0.48, 0.28], [0.31, 0.14], [-0.14, 0.14], [-0.34, -0.06], [-0.88, -0.06],
    ];
    pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  }
  shape.closePath();
  return shape;
}

export function registerStationWalls(registry: PieceRegistry): void {
  registry.register<Wall01Params>("ST-W01", {
    parse: parseWall01,
    variants: {
      standard: { style: "standard" },
      split: { style: "split" },
      banded: { style: "banded" },
      alcove: { style: "alcove" },
      padded: { style: "padded" },
      bridgePanel: { style: "bridgePanel" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [2, 3, WALL_D], module: 2 },
    },
    build: ({ style }) => {
      const group = new Group();
      if (style === "padded") {
        // Authentic Refs 1, 2 & 5 NASA Hab quilted white thermal wall alcove with 45-deg canted upper bulkhead & ribbed vertical vent pilasters (ZERO navy blue!).
        group.add(boxAt([MODULE, 0.14, WALL_D], "black", [1, 0, 0], 0.010, ["bottom"]));
        // Upper canted hull bulkhead overhang (y = 2.48..3.00) strictly inside z in [-0.13, +0.13].
        group.add(boxAt([MODULE, 0.34, WALL_D], "gray", [1, CLEAR_H - 0.34, 0], 0.012, ["top"]));
        const cant = boxAt([MODULE, 0.22, 0.12], "white", [1, 2.46, 0.0], 0.008);
        cant.rotation.x = 0.42;
        group.add(cant);
        group.add(boxAt([MODULE, 0.04, 0.24], "darkGray", [1, 2.45, 0], 0.006, ["top", "bottom"]));
        // Vertical brushed titanium & dark-louvered ventilation pilasters strictly outside inner bay [0..0.18] & [1.82..2.00].
        for (const px of [0.09, 1.91]) {
          group.add(boxAt([0.18, 2.31, 0.24], "gray", [px, 0.14, 0], 0.008));
          for (const vy of [0.52, 0.92, 1.32, 1.72, 2.12]) {
            group.add(boxAt([0.08, 0.24, 0.018], "black", [px, vy, 0.118], 0.004));
          }
        }
        // Full recessed 20cm NASA stitched quilted white thermal blanket wall (`offWhite` triggers GLSL pillowed quilting!).
        group.add(boxAt([1.64, 1.84, 0.14], "offWhite", [1, 0.61, -0.04], 0.008));
        // Lower machined composite dado with recessed equipment access vent (Refs 1 & 4!).
        group.add(boxAt([1.64, 0.47, 0.20], "gray", [1, 0.14, -0.01], 0.008));
        group.add(boxAt([1.64, 0.04, 0.22], "darkGray", [1, 0.59, 0.0], 0.006));
        group.add(boxAt([0.56, 0.24, 0.022], "black", [0.68, 0.24, 0.098], 0.005));
        // Clean recessed warm indirect strip light tucked neatly under canted overhead soffit.
        group.add(boxAt([1.48, 0.022, 0.024], "yellow", [1, 2.42, 0.035], 0.005));
        return group;
      }
      if (style === "bridgePanel") {
        // Unified Crew Dragon + Ref-4 structural aerospace bulkhead wall (clean smooth composite white over brushed titanium dado + equipment rail).
        group.add(boxAt([MODULE, 0.14, WALL_D], "black", [1, 0, 0], 0.010, ["bottom"]));
        group.add(boxAt([MODULE, 0.34, WALL_D], "gray", [1, CLEAR_H - 0.34, 0], 0.012, ["top"]));
        group.add(boxAt([MODULE, 0.06, 0.24], "darkGray", [1, CLEAR_H - 0.40, 0], 0.008, ["top", "bottom"]));
        // Slim vertical titanium structural seam ribs at module edges.
        for (const px of [0.05, 1.95]) {
          group.add(boxAt([0.10, 2.46, 0.24], "hull", [px, 0.14, 0], 0.008));
        }
        // Clean smooth composite white bulkhead (`white`) above brushed titanium lower kick dado (`gray`) + horizontal NASA equipment track (`hull`).
        group.add(boxAt([1.80, 1.88, 0.20], "white", [1, 0.72, 0], 0.008));
        group.add(boxAt([1.80, 0.54, 0.21], "gray", [1, 0.14, 0], 0.008));
        group.add(boxAt([1.80, 0.05, 0.23], "hull", [1, 0.68, 0], 0.006));
        return group;
      }
      if (style === "alcove") {
        // Recessed cool-slate cavity [y = 0.14..2.18] + slate surround + cyan cove LED + white header
        group.add(boxAt([MODULE, 0.14, WALL_D], "steelSlate", [1, 0, 0], 0.015, ["bottom"]));
        group.add(boxAt([MODULE, 2.06, 0.14], "steelSlate", [1, 0.13, -0.06], 0.015));
        group.add(boxAt([1.78, 0.045, 0.05], "cyan", [1, 2.12, 0.06], 0.006));
        group.add(boxAt([MODULE, 0.82, WALL_D], "white", [1, 2.18, 0], 0.022, ["top"]));
        group.add(boxAt([1.96, 0.52, 0.036], "hull", [1, 2.32, 0.105], 0.01, ["back"]));
        group.add(boxAt([1.86, 0.38, 0.038], "white", [1, 2.39, 0.108], 0.01, ["back"]));
        return group;
      }
      addBaseWallShell(group, "white");
      if (style === "standard") {
        const rim = new Mesh(coloredGeometry(panelInset(1.64, 1.92, 0.05, 0.1), "gray"), materials.M_palette);
        rim.position.set(1, 1.38, 0.1);
        group.add(rim);
        group.add(boxAt([1.42, 1.7, 0.035], "white", [1, 0.53, 0.095], 0.01, ["back"]));
        group.add(boxAt([1.1, 0.08, 0.025], "hull", [1, 2.04, 0.112], 0.006, ["back"]));
      } else if (style === "split") {
        for (const cx of [0.54, 1.46]) {
          const rim = new Mesh(coloredGeometry(panelInset(0.82, 1.92, 0.05, 0.08), "gray"), materials.M_palette);
          rim.position.set(cx, 1.38, 0.1);
          group.add(rim);
          group.add(boxAt([0.64, 1.72, 0.035], "white", [cx, 0.52, 0.095], 0.01, ["back"]));
        }
        group.add(boxAt([0.08, 2.1, 0.04], "steelSlate", [1, 0.32, 0.1], 0.01, ["back"]));
      } else {
        // Raised architectural panels seated flush ON z = +0.090 (no back-chamfer slicing through base wall plane).
        group.add(boxAt([1.76, 1.16, 0.032], "white", [1, 1.18, 0.106], 0.008, ["back"]));
        group.add(boxAt([1.76, 0.68, 0.032], "offWhite", [1, 0.34, 0.106], 0.008, ["back"]));
        group.add(boxAt([1.84, 0.1, 0.038], "hull", [1, 1.05, 0.109], 0.008, ["back"]));
      }
      return group;
    },
  });

  registry.register<Wall02Params>("ST-W02", {
    parse: parseWall02,
    variants: {
      vertical: { mode: "vertical", accent: "cyan" },
      horizontal: { mode: "horizontal", accent: "cyan" },
      dual: { mode: "dual", accent: "warning" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [2, 3, WALL_D], module: 2 },
    },
    build: ({ mode, accent }) => {
      const group = new Group();
      addBaseWallShell(group, "white");
      group.add(boxAt([1.48, 1.88, 0.032], "white", [1, 0.44, 0.106], 0.008, ["back"]));
      group.add(boxAt([1.68, 0.025, 0.02], accent, [1, 0.05, 0.118], 0.005, ["back"]));
      if (mode === "vertical" || mode === "dual") {
        for (const x of [0.16, 1.84]) {
          group.add(boxAt([0.1, 1.88, 0.036], "steelSlate", [x, 0.44, 0.108], 0.008, ["back"]));
          group.add(boxAt([0.045, 1.68, 0.022], accent, [x, 0.54, 0.119], 0.005, ["back"]));
        }
      }
      if (mode === "horizontal" || mode === "dual") {
        for (const y of [0.28, 2.38]) {
          group.add(boxAt([1.76, 0.09, 0.036], "steelSlate", [1, y, 0.108], 0.008, ["back"]));
          group.add(boxAt([1.56, 0.04, 0.022], accent, [1, y + 0.025, 0.119], 0.005, ["back"]));
        }
      }
      return group;
    },
  });

  registry.register<Wall03Params>("ST-W03", {
    parse: parseWall03,
    variants: {
      standard: { style: "standard" },
      reinforced: { style: "reinforced" },
      marsSurface: { style: "marsSurface" },
      bridge: { style: "bridge" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [2, 3, WIN_WALL_D], module: 2 },
    },
    build: ({ style }) => {
      const group = new Group();
      if (style === "bridge") {
        // Strictly disjoint multi-stepped deep-recessed ISS Cupola / Orion spacecraft observation window (ZERO Z-fighting!).
        // Baseboard [y=0..0.14, z=-0.14..+0.14] and header [y=2.66..3.00, z=-0.14..+0.14] NEVER overlap the middle bulkhead [y=0.14..2.66]!
        group.add(boxAt([MODULE, 0.14, WIN_WALL_D], "black", [1, 0, 0], 0.010, ["bottom"]));
        group.add(boxAt([MODULE, 0.34, WIN_WALL_D], "gray", [1, CLEAR_H - 0.34, 0], 0.012, ["top"]));

        // Middle white riveted bulkhead strictly [x=0..2.00, y=0.14..2.66] (extrude bevel adds 2*0.006=0.012) and depth 0.22 (z=-0.11..+0.11).
        const shell = chamferRect(1.986, 2.504, 0.004);
        shell.holes.push(chamferRect(1.44, 1.44, 0.275));
        group.add(extrudedMesh(shell, 0.22, 0.006, "white", [1, 1.40, 0]));

        // Step 1: Brushed-titanium armored outer pressure flange (Refs 3 & 4 — neutral graphite/titanium, ZERO navy!).
        const outerFlange = chamferRect(1.56, 1.56, 0.305);
        outerFlange.holes.push(chamferRect(1.36, 1.36, 0.26));
        group.add(extrudedMesh(outerFlange, 0.032, 0.008, "gray", [1, 1.44, 0.106]));

        // Step 2: Deep 21 cm recessed matte graphite window tunnel reveal (real armored hull depth!).
        const tunnel = chamferRect(1.40, 1.40, 0.268);
        tunnel.holes.push(chamferRect(1.18, 1.18, 0.22));
        group.add(extrudedMesh(tunnel, 0.21, 0.010, "darkGray", [1, 1.44, 0.012]));

        // Step 3: Recessed inner matte charcoal pressure seal gasket ring right around the glass pane.
        const sealRim = chamferRect(1.22, 1.22, 0.228);
        sealRim.holes.push(chamferRect(1.14, 1.14, 0.212));
        group.add(extrudedMesh(sealRim, 0.045, 0.006, "black", [1, 1.44, -0.028]));
        // Ref 3 horizontal louvered ventilation slot integrated cleanly into the upper bulkhead header above viewport (strictly <= 0.140).
        group.add(boxAt([1.28, 0.045, 0.018], "black", [1, 2.78, 0.129], 0.004));

        // Step 4: Specular Fresnel multi-pane M_glass pressure lens catching real interior reflections!
        const glassShape = finishGeometry(new ShapeGeometry(chamferRect(1.20, 1.20, 0.22)));
        const glassPane = new Mesh(glassShape, materials.M_glass);
        glassPane.position.set(1, 1.44, 0.015);
        group.add(glassPane);

        // Step 5: Deep-recessed orbital space backdrop (z = -0.088 -> 20 cm real parallax depth behind wall face!).
        const aperture = new ShapeGeometry(chamferRect(1.26, 1.26, 0.235));
        const uv = aperture.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) / 1.26 + 0.5, uv.getY(i) / 1.26 + 0.5);
        }
        const pane = new Mesh(extraScreenGeometry(aperture, "space-viewport"), materials.M_screen);
        aperture.dispose();
        pane.position.set(1, 1.44, -0.088);
        group.add(pane);
        return group;
      }
      group.add(boxAt([MODULE, 0.18, WIN_WALL_D], "steelSlate", [1, 0, 0], 0.015, ["bottom"]));
      group.add(boxAt([MODULE, 0.34, WIN_WALL_D], "hull", [1, CLEAR_H - 0.34, 0], 0.02, ["top"]));
      group.add(boxAt([MODULE, 0.62, 0.2], "white", [1, 0.16, 0], 0.02));
      group.add(boxAt([MODULE, 0.36, 0.2], "white", [1, 2.32, 0], 0.02));
      for (const x of [0.22, 1.78]) {
        group.add(boxAt([0.44, 1.54, 0.2], "white", [x, 0.78, 0], 0.02));
      }
      const octRing = polygonRing(0.78, 0.54, 8);
      group.add(extrudedMesh(octRing, 0.12, 0.02, "deepSlate", [1, 1.55, 0.06]));
      const innerRim = chamferRect(1.16, 1.16, 0.28);
      innerRim.holes.push(chamferRect(0.96, 0.96, 0.22));
      group.add(extrudedMesh(innerRim, 0.08, 0.012, "hull", [1, 1.55, 0.04]));
      const sky = style === "marsSurface"
        ? extraScreenMesh(1.06, 1.06, "mars-surface")
        : skyViewportMesh(1.06, 1.06);
      sky.position.set(1, 1.55, 0);
      group.add(sky);
      for (const x of [0.22, 1.78]) {
        group.add(boxAt([0.055, 0.92, 0.03], "cyan", [x, 1.09, 0.118], 0.006, ["back"]));
      }
      group.add(boxAt([0.84, 0.05, 0.03], "cyan", [1, 2.34, 0.118], 0.006, ["back"]));
      if (style === "reinforced") {
        for (const y of [1.28, 1.82]) {
          group.add(boxAt([1.04, 0.045, 0.035], "steelSlate", [1, y, 0.09], 0.008));
        }
      }
      return group;
    },
  });

  registry.register<Wall07Params>("ST-W07", {
    parse: parseWall07,
    variants: {
      chevron: { pattern: "chevron" },
      stepped: { pattern: "stepped" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [2, 3, WALL_D], module: 2 },
    },
    build: ({ pattern }) => {
      const group = new Group();
      addBaseWallShell(group, "white");
      group.add(boxAt([1.76, 0.72, 0.035], "hull", [1, 0.22, 0.098], 0.012, ["back"]));
      group.add(extrudedMesh(buildBrokenTrimRibbon(pattern), 0.05, 0.01, "steelSlate", [1, 1.48, 0.1]));
      group.add(boxAt([0.52, 0.04, 0.025], "cyan", [1, 1.66, 0.115], 0.006, ["back"]));
      for (const x of [0.38, 1.62]) {
        group.add(boxAt([0.28, 0.12, 0.035], "blue", [x, 1.12, 0.1], 0.008, ["back"]));
      }
      return group;
    },
  });
}
