import { Group, Mesh, Vector3 } from "three";
import { chamferBox, geodesicHalf, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  type PaletteKey,
} from "./helpers";

function railStrut(a: [number, number, number], b: [number, number, number], width: number, color: PaletteKey): Mesh {
  const delta = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const mesh = boxCenter(
    [width, delta.length(), width],
    color,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    width * 0.2,
  );
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  return mesh;
}

/* ── ST-F05 Staircase with LED Step Edges (2 x 3.8 x 4 m grid envelope) ── */
const stairAccents = ["cyan", "warm"] as const;
interface StairParams { accent: typeof stairAccents[number] }
function parseStair(input: unknown): StairParams {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, stairAccents, "cyan") };
}

/* ── ST-B01 Two-Level Atrium Balcony with Railing (4 x 3 x 2 m grid envelope) ── */
const balconyStyles = ["straight", "corner"] as const;
interface BalconyParams { style: typeof balconyStyles[number] }
function parseBalcony(input: unknown): BalconyParams {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, balconyStyles, "straight") };
}

/* ── ST-X01 Exterior Station Hull Module (4 x 3 x 4 m grid envelope) ── */
const hullModes = ["standard", "docking"] as const;
interface ExteriorHullParams { mode: typeof hullModes[number] }
function parseExteriorHull(input: unknown): ExteriorHullParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, hullModes, "standard") };
}

/* ── ST-X02 Exterior Observatory Dome (4 x 3 x 4 m grid envelope) ── */
const domeTones = ["cyan", "warm"] as const;
interface ObservatoryDomeParams { tone: typeof domeTones[number] }
function parseObservatoryDome(input: unknown): ObservatoryDomeParams {
  const rec = parseRecord(input, ["tone"]);
  return { tone: parseChoice(rec.tone, domeTones, "cyan") };
}

export function registerExtraStationArchitecture(registry: PieceRegistry): void {
  registry.register<StairParams>("ST-F05", {
    parse: parseStair,
    variants: {
      cyan: { accent: "cyan" },
      warm: { accent: "warm" },
    },
    metadata: {
      category: "architecture",
      pivot: "base-center",
      placement: "cell",
      grid: { size: [2, 3.8, 4], module: 2 },
    },
    build: ({ accent }) => {
      const group = new Group();
      const ledColor: PaletteKey = accent === "cyan" ? "cyan" : "yellow";
      const steps = 8;
      const stepRise = 0.375; // 8 * 0.375 = 3.00 m exact floor-to-floor height
      const stepRun = 0.50;   // 8 * 0.50 = 4.00 m exact depth

      // Stepped dark slate treads + glowing LED nosing strips (`v1-t039.90`)
      for (let i = 0; i < steps; i++) {
        const y = i * stepRise;
        const z = 2.0 - (i + 0.5) * stepRun;
        group.add(boxAt([1.76, stepRise, stepRun], "steelSlate", [0, y, z], 0.012, ["bottom"]));
        group.add(boxAt([1.62, 0.032, 0.032], ledColor, [0, y + stepRise - 0.032, z + stepRun / 2 - 0.018], 0.005));
      }
      // Twin side structural white stringers & handrails capped cleanly at y = 3.80 m and x = ±1.0 m
      for (const sx of [-0.94, 0.94]) {
        group.add(boxAt([0.12, 0.24, 4.0], "deepSlate", [sx, 0, 0], 0.014, ["bottom"]));
        group.add(railStrut([sx, 0.22, 1.88], [sx, 2.94, -1.88], 0.11, "white"));
        group.add(railStrut([sx, 0.96, 1.88], [sx, 3.74, -1.88], 0.06, "white"));
        group.add(boxAt([0.07, 0.80, 0.07], "deepSlate", [sx, 3.00, -1.94], 0.01));
      }
      return alignBaseCenter(group);
    },
  });

  registry.register<BalconyParams>("ST-B01", {
    parse: parseBalcony,
    variants: {
      straight: { style: "straight" },
      corner: { style: "corner" },
    },
    metadata: {
      category: "architecture",
      pivot: "base-center",
      placement: "cell",
      grid: { size: [4, 3, 2], module: 2 },
    },
    build: ({ style }) => {
      const group = new Group();
      // Ground-to-balcony structural piers (`y = 0..1.72`) supporting the 2nd-level deck (`y = 1.72..2.06`) + railing (`y = 2.06..3.00`)
      for (const px of [-1.86, 1.86]) {
        group.add(boxAt([0.28, 1.72, 0.28], "steelSlate", [px, 0, -0.86], 0.02, ["bottom"]));
        group.add(boxAt([0.05, 1.44, 0.05], "cyan", [px, 0.14, -0.70], 0.006));
      }
      group.add(boxAt([4.0, 0.34, 2.0], "white", [0, 1.72, 0], 0.026));
      group.add(boxAt([3.84, 0.06, 1.88], "steelSlate", [0, 2.04, 0], 0.01));
      group.add(boxAt([3.78, 0.036, 0.036], "cyan", [0, 1.78, 0.98], 0.006));

      // Balustrade stanchions, top dark handrail, glowing cyan accent rail & transparent M_glass panels (`top = 3.00 m`)
      const posts = style === "straight" ? [-1.88, -0.62, 0.62, 1.88] : [-1.88, 0, 1.88];
      for (const px of posts) {
        group.add(boxAt([0.11, 0.90, 0.11], "deepSlate", [px, 2.06, 0.90], 0.014, ["bottom"]));
      }
      group.add(boxAt([3.92, 0.06, 0.11], "steelSlate", [0, 2.94, 0.90], 0.012));
      group.add(boxAt([3.76, 0.032, 0.032], "cyan", [0, 2.86, 0.94], 0.005));
      const glassPane = new Mesh(
        cachedGeometry(["stb01GlassV2"], () => finishGeometry(chamferBox(3.66, 0.68, 0.024, 0.005))),
        materials.M_glass,
      );
      glassPane.position.set(0, 2.48, 0.90);
      group.add(glassPane);

      if (style === "corner") {
        // Side return rail on right end for gallery corner turns (fits cleanly inside 4 x 3 x 2 envelope)
        group.add(boxAt([0.11, 0.90, 0.11], "deepSlate", [1.88, 2.06, -0.90], 0.014, ["bottom"]));
        group.add(boxAt([0.11, 0.06, 1.90], "steelSlate", [1.88, 2.94, 0], 0.012));
      }
      return alignBaseCenter(group);
    },
  });

  registry.register<ExteriorHullParams>("ST-X01", {
    parse: parseExteriorHull,
    variants: {
      standard: { mode: "standard" },
      docking: { mode: "docking" },
    },
    metadata: {
      category: "architecture",
      pivot: "base-center",
      placement: "cell",
      grid: { size: [4, 3, 4], module: 4 },
    },
    build: ({ mode }) => {
      const group = new Group();
      // Deep space-navy beveled exterior station hull module (`4 x 3 x 4 m`, `v2-t076.30`)
      group.add(boxAt([3.92, 2.66, 4.0], "deepSlate", [0, 0, 0], 0.12));
      group.add(boxAt([3.68, 0.24, 3.68], "blue", [0, 2.62, 0], 0.05, ["bottom"]));
      for (const sx of [-1.25, 0, 1.25]) {
        group.add(boxAt([0.62, 0.16, 4.0], "steelSlate", [sx, 2.84, 0], 0.028));
        group.add(boxAt([0.44, 0.036, 0.68], "cyan", [sx, 2.964, 1.12], 0.006));
        group.add(boxAt([0.44, 0.036, 0.68], "cyan", [sx, 2.964, -1.12], 0.006));
      }
      // Side armored rib plates & twin horizontal glowing cyan viewport slots (flush at x = ±2.00)
      for (const side of [-1, 1] as const) {
        for (const sz of [-1.05, 1.05]) {
          group.add(boxAt([0.08, 0.24, 0.92], "steelSlate", [side * 1.96, 1.62, sz], 0.016));
          group.add(boxAt([0.04, 0.08, 0.72], "cyan", [side * 1.98, 1.70, sz], 0.006));
          group.add(boxAt([0.04, 0.08, 0.72], "cyan", [side * 1.98, 0.88, sz], 0.006));
        }
      }
      if (mode === "docking") {
        // Recessed forward docking collar ring flush with z = +2.00
        const collar = extrudedMesh(polygonRing(0.88, 0.62, 8), 0.16, 0.025, "steelSlate", [0, 1.38, 1.92]);
        group.add(collar);
        group.add(boxAt([0.52, 0.05, 0.04], "cyan", [0, 2.12, 1.98], 0.006));
      }
      return alignBaseCenter(group);
    },
  });

  registry.register<ObservatoryDomeParams>("ST-X02", {
    parse: parseObservatoryDome,
    variants: {
      standard: { tone: "cyan" },
      warm: { tone: "warm" },
    },
    metadata: {
      category: "architecture",
      pivot: "base-center",
      placement: "cell",
      grid: { size: [4, 3, 4], module: 4 },
    },
    build: ({ tone }) => {
      const group = new Group();
      const lightColor: PaletteKey = tone === "cyan" ? "cyan" : "yellow";
      // Octagonal/square-circumscribed dark hull base drum (`4.00 x 3.00 x 4.00 m`, `v2-t076.30`)
      group.add(boxAt([4.0, 0.22, 4.0], "deepSlate", [0, 0, 0], 0.04, ["bottom"]));
      const baseDrum = extrudedMesh(polygonShape(1.96, 8), 1.02, 0.05, "deepSlate", [0, 0.72, 0]);
      baseDrum.rotation.x = -Math.PI / 2;
      group.add(baseDrum);
      const collar = extrudedMesh(polygonRing(1.90, 1.56, 8), 0.18, 0.025, "steelSlate", [0, 1.32, 0]);
      collar.rotation.x = -Math.PI / 2;
      group.add(collar);

      // Translucent geodesic observatory cupola glass + 8 dark structural meridian ribs (`top = 3.00 m`)
      const glassGeo = cachedGeometry(["stx02GlassDomeV2"], () => finishGeometry(geodesicHalf(1.54, 1)));
      const glassDome = new Mesh(glassGeo, materials.M_glass);
      glassDome.position.set(0, 1.38, 0);
      glassDome.scale.set(1, 0.96, 1);
      group.add(glassDome);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        group.add(
          railStrut(
            [Math.cos(a) * 1.60, 1.38, Math.sin(a) * 1.60],
            [Math.cos(a) * 0.44, 2.90, Math.sin(a) * 0.44],
            0.09,
            "steelSlate",
          ),
        );
        if (i % 2 === 0) {
          const slot = boxCenter([0.07, 0.56, 0.07], lightColor, [Math.cos(a) * 1.92, 0.72, Math.sin(a) * 1.92], 0.01);
          slot.rotation.y = -a;
          group.add(slot);
        }
      }
      // Crown apex ring at exact y = 2.90..3.00 m + interior observatory lantern
      const crown = extrudedMesh(polygonRing(0.54, 0.30, 8), 0.10, 0.018, "white", [0, 2.95, 0]);
      crown.rotation.x = -Math.PI / 2;
      const coreGlow = extrudedMesh(polygonShape(0.30, 8), 0.16, 0.015, lightColor, [0, 2.02, 0]);
      coreGlow.rotation.x = -Math.PI / 2;
      group.add(crown, coreGlow);
      return alignBaseCenter(group);
    },
  });
}
