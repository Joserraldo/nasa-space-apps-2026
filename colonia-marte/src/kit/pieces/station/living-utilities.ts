import { CylinderGeometry, Group, Mesh } from "three";
import { chamferBox, polygonRing } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter,
  boxAt,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  type PaletteKey,
} from "./helpers";

function cyl(rTop: number, rBot: number, len: number, segs: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["luCyl", rTop, rBot, len, segs, color], () =>
    coloredGeometry(finishGeometry(new CylinderGeometry(rTop, rBot, len, segs)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

const deskAccents = ["cyan", "blue"] as const;
const showerTones = ["cyan", "warm"] as const;
const vanityModes = ["single", "double"] as const;
const toiletStyles = ["standard", "compact"] as const;
const dispenserStyles = ["standard", "cyan"] as const;
const washerModes = ["stacked", "single"] as const;
const foldModes = ["standard", "loaded"] as const;
const basketModes = ["empty", "full"] as const;
const shelfModes = ["standard", "tall"] as const;
const sconceTones = ["warm", "cyan"] as const;
const tabletViews = ["telemetry", "map"] as const;
const holoModes = ["cyan", "alert"] as const;

export function registerLivingUtilitiesPieces(registry: PieceRegistry): void {
  /* ── AP-03 Apartment Study Desk with Overhead Shelf, Monitor & Chair (v2-t048.10) ── */
  registry.register<{ accent: typeof deskAccents[number] }>("AP-03", {
    parse: input => ({ accent: parseChoice(parseRecord(input, ["accent"]).accent, deskAccents, "cyan") }),
    variants: { cyan: { accent: "cyan" }, blue: { accent: "blue" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ accent }) => {
      const group = new Group();
      const led: PaletteKey = accent === "cyan" ? "cyan" : "blue";
      // Cantilevered cool-white desk + overhead bridge shelf (`v2-t048.10`)
      for (const sx of [-0.74, 0.74]) {
        group.add(boxAt([0.14, 0.76, 0.72], "white", [sx, 0, -0.14], 0.02, ["bottom"]));
        group.add(boxAt([0.04, 0.56, 0.04], led, [sx, 0.10, 0.22], 0.006));
        group.add(boxAt([0.12, 0.74, 0.36], "steelSlate", [sx, 0.80, -0.32], 0.016));
      }
      group.add(boxAt([1.66, 0.08, 0.78], "white", [0, 0.74, -0.12], 0.02));
      group.add(boxAt([1.62, 0.09, 0.40], "white", [0, 1.52, -0.30], 0.018));
      group.add(boxAt([1.38, 0.03, 0.04], "cyan", [0, 1.48, -0.12], 0.005));
      // Widescreen desktop monitor & keyboard
      group.add(boxAt([0.92, 0.52, 0.06], "deepSlate", [0, 0.90, -0.26], 0.016));
      const ui = screenMesh(0.84, 0.44, "colony-map");
      ui.position.set(0, 1.16, -0.22);
      group.add(ui);
      group.add(boxAt([0.48, 0.025, 0.18], "steelSlate", [0, 0.82, 0.04], 0.006));
      // Overhead canopy personal items: books, storage cube & small potted plant (`v2-t048.10`)
      group.add(boxAt([0.07, 0.24, 0.19], "blue", [-0.56, 1.61, -0.28], 0.008, ["bottom"]));
      group.add(boxAt([0.065, 0.21, 0.18], "oxide", [-0.48, 1.61, -0.28], 0.008, ["bottom"]));
      group.add(boxAt([0.07, 0.25, 0.19], "white", [-0.40, 1.61, -0.28], 0.008, ["bottom"]));
      group.add(boxAt([0.28, 0.19, 0.22], "hull", [0.02, 1.61, -0.28], 0.012, ["bottom"]));
      group.add(boxAt([0.16, 0.13, 0.16], "white", [0.48, 1.61, -0.28], 0.012, ["bottom"]));
      group.add(boxAt([0.18, 0.12, 0.16], "leaf", [0.48, 1.74, -0.28], 0.018, ["bottom"]));
      // Side under-desk cabin wastebasket & green tumbler on desktop (`v2-t048.10`)
      group.add(boxAt([0.24, 0.34, 0.24], "white", [-0.98, 0, 0.02], 0.016, ["bottom"]));
      group.add(boxAt([0.18, 0.04, 0.18], "deepSlate", [-0.98, 0.33, 0.02], 0.008));
      const mug = cyl(0.042, 0.04, 0.11, 8, "leaf");
      mug.position.set(-0.56, 0.875, 0.06);
      group.add(mug);
      // Compact tucked cabin chair (`z = +0.58`)
      group.add(boxAt([0.44, 0.06, 0.44], "deepSlate", [0, 0, 0.56], 0.014, ["bottom"]));
      group.add(boxAt([0.10, 0.36, 0.10], "steelSlate", [0, 0.06, 0.56], 0.012));
      group.add(boxAt([0.48, 0.08, 0.46], "white", [0, 0.42, 0.56], 0.018));
      group.add(boxAt([0.44, 0.04, 0.42], "blue", [0, 0.49, 0.56], 0.012));
      group.add(boxAt([0.46, 0.52, 0.08], "white", [0, 0.48, 0.76], 0.018));
      return alignBaseCenter(group);
    },
  });

  /* ── BT-01 Shower Cabin with LED Frame (v2-t053.50) ── */
  registry.register<{ tone: typeof showerTones[number] }>("BT-01", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, showerTones, "cyan") }),
    variants: { cyan: { tone: "cyan" }, warm: { tone: "warm" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      const led: PaletteKey = tone === "cyan" ? "cyan" : "yellow";
      group.add(boxAt([1.34, 0.12, 1.24], "steelSlate", [0, 0, 0], 0.018, ["bottom"]));
      group.add(boxAt([1.34, 2.18, 0.10], "white", [0, 0.12, -0.58], 0.02, ["bottom"]));
      for (const sx of [-0.62, 0.62]) {
        group.add(boxAt([0.10, 2.18, 1.20], "white", [sx, 0.12, 0], 0.02, ["bottom"]));
        group.add(boxAt([0.12, 2.14, 0.12], "deepSlate", [sx, 0.12, 0.58], 0.016, ["bottom"]));
        group.add(boxAt([0.04, 1.72, 0.04], led, [sx * 0.94, 0.28, 0.62], 0.006));
      }
      group.add(boxAt([1.34, 0.14, 1.24], "white", [0, 2.26, 0], 0.02));
      group.add(boxAt([0.52, 0.04, 0.52], led, [0, 2.22, -0.04], 0.008));
      // Built-in side bench + translucent shower glass door panel
      group.add(boxAt([0.36, 0.42, 0.88], "offWhite", [0.38, 0.12, -0.06], 0.018, ["bottom"]));
      const glass = new Mesh(
        cachedGeometry(["bt01Glass"], () => finishGeometry(chamferBox(0.56, 2.02, 0.024, 0.005))),
        materials.M_glass,
      );
      glass.position.set(-0.28, 1.16, 0.58);
      group.add(glass);
      return alignBaseCenter(group);
    },
  });

  /* ── BT-02 Vanity Sink with LED Mirror (v2-t053.50) ── */
  registry.register<{ mode: typeof vanityModes[number] }>("BT-02", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, vanityModes, "single") }),
    variants: { single: { mode: "single" }, double: { mode: "double" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const w = mode === "double" ? 2.10 : 1.56;
      group.add(boxAt([w, 0.12, 0.54], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([w - 0.16, 0.036, 0.04], "cyan", [0, 0.04, 0.27], 0.006));
      group.add(boxAt([w - 0.08, 0.62, 0.52], "steelSlate", [0, 0.12, -0.02], 0.018, ["bottom"]));
      group.add(boxAt([w + 0.08, 0.14, 0.64], "white", [0, 0.74, 0.02], 0.024));
      const basins = mode === "double" ? [-0.52, 0.52] : [0];
      for (const bx of basins) {
        group.add(boxAt([0.52, 0.04, 0.36], "deepSlate", [bx, 0.86, 0.04], 0.01));
        group.add(boxAt([0.07, 0.20, 0.16], "deepSlate", [bx, 0.88, -0.14], 0.012));
        group.add(boxAt([0.035, 0.12, 0.035], "cyan", [bx, 0.96, -0.06], 0.005));
      }
      // Signature wide beveled cyan-ringed vanity mirror (`v2-t053.50`)
      group.add(boxAt([w - 0.04, 1.02, 0.07], "deepSlate", [0, 1.12, -0.26], 0.024));
      group.add(boxAt([w - 0.14, 0.92, 0.08], "cyan", [0, 1.17, -0.25], 0.018));
      const mirror = new Mesh(
        cachedGeometry(["bt02Mirror", w], () => finishGeometry(chamferBox(w - 0.22, 0.84, 0.026, 0.006))),
        materials.M_glass,
      );
      mirror.position.set(0, 1.63, -0.20);
      group.add(mirror);
      return alignBaseCenter(group);
    },
  });

  /* ── BT-03 Sci-Fi Toilet (v2-t053.50) ── */
  registry.register<{ style: typeof toiletStyles[number] }>("BT-03", {
    parse: input => ({ style: parseChoice(parseRecord(input, ["style"]).style, toiletStyles, "standard") }),
    variants: { standard: { style: "standard" }, compact: { style: "compact" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      const d = style === "compact" ? 0.56 : 0.66;
      group.add(boxAt([0.44, 0.38, d], "white", [0, 0, 0.08], 0.032, ["bottom"]));
      group.add(boxAt([0.42, 0.06, d - 0.06], "offWhite", [0, 0.38, 0.08], 0.018));
      group.add(boxAt([0.30, 0.03, d - 0.20], "steelSlate", [0, 0.425, 0.10], 0.008));
      // Angled dark cistern backrest with twin vertical cyan flush LEDs (`v2-t053.50`)
      group.add(boxAt([0.46, 0.54, 0.18], "steelSlate", [0, 0.36, -0.24], 0.024));
      for (const sx of [-0.14, 0.14]) {
        group.add(boxAt([0.03, 0.32, 0.03], "cyan", [sx, 0.48, -0.14], 0.005));
      }
      group.add(boxAt([0.14, 0.06, 0.03], "white", [0, 0.72, -0.14], 0.006));
      return alignBaseCenter(group);
    },
  });

  /* ── BT-04 Soap Dispenser & Toothbrush Cup (prop, v2-t053.50) ── */
  registry.register<{ style: typeof dispenserStyles[number] }>("BT-04", {
    parse: input => ({ style: parseChoice(parseRecord(input, ["style"]).style, dispenserStyles, "standard") }),
    variants: { standard: { style: "standard" }, cyan: { style: "cyan" } },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      // Soap dispenser pump
      group.add(boxAt([0.10, 0.16, 0.10], "white", [-0.12, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.04, 0.05, 0.08], "deepSlate", [-0.12, 0.16, 0.02], 0.008));
      // Toothbrush cup + 2 angled toothbrushes
      group.add(boxAt([0.11, 0.13, 0.11], "white", [0.12, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.115, 0.035, 0.115], style === "cyan" ? "cyan" : "steelSlate", [0.12, 0.08, 0], 0.008));
      for (const [bx, rot, col] of [[0.09, 0.16, "blue"], [0.15, -0.14, "teal"]] as const) {
        const brush = cyl(0.01, 0.01, 0.19, 6, col);
        brush.position.set(bx, 0.14, 0);
        brush.rotation.z = rot;
        group.add(brush);
      }
      return alignBaseCenter(group);
    },
  });

  /* ── LD-01 Stacked Washer/Dryer Column (v1-t043.50) ── */
  registry.register<{ mode: typeof washerModes[number] }>("LD-01", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, washerModes, "stacked") }),
    variants: { stacked: { mode: "stacked" }, single: { mode: "single" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const tiers = mode === "stacked" ? [0, 0.94] : [0];
      for (const ty of tiers) {
        group.add(boxAt([0.78, 0.90, 0.76], "white", [0, ty, 0], 0.024, ["bottom"]));
        group.add(boxAt([0.66, 0.14, 0.05], "steelSlate", [0, ty + 0.72, 0.37], 0.01));
        group.add(boxAt([0.22, 0.10, 0.04], "offWhite", [-0.18, ty + 0.74, 0.39], 0.008));
        group.add(boxAt([0.16, 0.035, 0.04], "cyan", [0.18, ty + 0.78, 0.39], 0.005));
        const ring = extrudedMesh(polygonRing(0.26, 0.19, 8), 0.06, 0.012, "deepSlate", [0, ty + 0.38, 0.38]);
        const glass = new Mesh(
          cachedGeometry(["ld01DoorGlass"], () => finishGeometry(new CylinderGeometry(0.19, 0.19, 0.024, 8))),
          materials.M_glass,
        );
        glass.rotation.x = Math.PI / 2;
        glass.position.set(0, ty + 0.38, 0.39);
        group.add(ring, glass);
      }
      return alignBaseCenter(group);
    },
  });

  /* ── LD-02 Laundry Folding Table ── */
  registry.register<{ mode: typeof foldModes[number] }>("LD-02", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, foldModes, "standard") }),
    variants: { standard: { mode: "standard" }, loaded: { mode: "loaded" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      for (const sx of [-0.74, 0.74]) {
        group.add(boxAt([0.14, 0.06, 0.78], "deepSlate", [sx, 0, 0], 0.012, ["bottom"]));
        group.add(boxAt([0.10, 0.78, 0.74], "steelSlate", [sx, 0.06, 0], 0.016, ["bottom"]));
      }
      group.add(boxAt([1.54, 0.06, 0.68], "offWhite", [0, 0.24, 0], 0.012));
      group.add(boxAt([1.48, 0.08, 0.08], "steelSlate", [0, 0.74, -0.32], 0.012));
      group.add(boxAt([1.72, 0.08, 0.86], "white", [0, 0.82, 0], 0.02));
      group.add(boxAt([1.52, 0.03, 0.04], "cyan", [0, 0.84, 0.43], 0.005));
      if (mode === "loaded") {
        group.add(boxAt([0.36, 0.07, 0.28], "blue", [-0.34, 0.90, 0], 0.016));
        group.add(boxAt([0.34, 0.07, 0.26], "offWhite", [-0.34, 0.97, 0], 0.016));
        group.add(boxAt([0.34, 0.07, 0.26], "teal", [0.28, 0.90, 0.04], 0.016));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── LD-04 Laundry Basket (prop) ── */
  registry.register<{ mode: typeof basketModes[number] }>("LD-04", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, basketModes, "full") }),
    variants: { empty: { mode: "empty" }, full: { mode: "full" } },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      group.add(boxAt([0.52, 0.06, 0.40], "steelSlate", [0, 0, 0], 0.012, ["bottom"]));
      for (const sx of [-0.24, 0.24]) {
        group.add(boxAt([0.05, 0.36, 0.40], "white", [sx, 0.06, 0], 0.012));
      }
      for (const sz of [-0.18, 0.18]) {
        group.add(boxAt([0.48, 0.36, 0.05], "white", [0, 0.06, sz], 0.012));
      }
      if (mode === "full") {
        group.add(boxAt([0.40, 0.14, 0.30], "blue", [0, 0.30, 0], 0.025));
        group.add(boxAt([0.32, 0.10, 0.24], "offWhite", [0.02, 0.40, 0], 0.022));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── BA-01 Backlit Bottle Display Shelf (v1-t039.90) ── */
  registry.register<{ mode: typeof shelfModes[number] }>("BA-01", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, shelfModes, "standard") }),
    variants: { standard: { mode: "standard" }, tall: { mode: "tall" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const h = mode === "tall" ? 2.18 : 1.72;
      group.add(boxAt([1.36, 0.12, 0.44], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([1.36, h, 0.08], "white", [0, 0.12, -0.18], 0.018, ["bottom"]));
      for (const sx of [-0.62, 0.62]) {
        group.add(boxAt([0.10, h, 0.42], "white", [sx, 0.12, 0], 0.016, ["bottom"]));
      }
      group.add(boxAt([1.36, 0.10, 0.44], "white", [0, h + 0.08, 0], 0.018));
      const shelves = mode === "tall" ? [0.58, 1.12, 1.66] : [0.62, 1.20];
      const bottleCols: PaletteKey[] = ["teal", "cyan", "warning", "blue"];
      for (const sy of shelves) {
        group.add(boxAt([1.18, 0.05, 0.36], "steelSlate", [0, sy, 0.02], 0.01));
        group.add(boxAt([1.12, 0.03, 0.03], "cyan", [0, sy + 0.06, -0.12], 0.005));
        for (const [idx, bx] of [-0.42, -0.14, 0.14, 0.42].entries()) {
          const b = cyl(0.026, 0.044, 0.24, 6, bottleCols[idx % bottleCols.length]);
          b.position.set(bx, sy + 0.17, 0.02);
          group.add(b);
        }
      }
      return alignBaseCenter(group);
    },
  });

  /* ── BA-03 Wall Sconce Light Capsule (prop, v1-t039.90) ── */
  registry.register<{ tone: typeof sconceTones[number] }>("BA-03", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, sconceTones, "warm") }),
    variants: { warm: { tone: "warm" }, cyan: { tone: "cyan" } },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      const led: PaletteKey = tone === "warm" ? "yellow" : "cyan";
      group.add(boxAt([0.22, 0.62, 0.08], "steelSlate", [0, 0, 0], 0.018));
      group.add(boxAt([0.14, 0.50, 0.07], "white", [0, 0.06, 0.04], 0.016));
      group.add(boxAt([0.08, 0.38, 0.05], led, [0, 0.12, 0.08], 0.012));
      return alignBaseCenter(group);
    },
  });

  /* ── PR-03 Handheld Tablet / Data Pad (prop, v1-t016.10) ── */
  registry.register<{ view: typeof tabletViews[number] }>("PR-03", {
    parse: input => ({ view: parseChoice(parseRecord(input, ["view"]).view, tabletViews, "telemetry") }),
    variants: { telemetry: { view: "telemetry" }, map: { view: "map" } },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ view }) => {
      const group = new Group();
      group.add(boxAt([0.32, 0.026, 0.24], "deepSlate", [0, 0, 0], 0.008));
      group.add(boxAt([0.28, 0.014, 0.20], "steelSlate", [0, 0.018, 0], 0.005));
      const ui = screenMesh(0.24, 0.16, view === "map" ? "colony-map" : "energy");
      ui.position.set(0, 0.036, 0);
      ui.rotation.x = -Math.PI / 2;
      group.add(ui);
      return alignBaseCenter(group);
    },
  });

  /* ── PR-04 Floating Holographic Display Panel (prop, v1-t029.50) ── */
  registry.register<{ mode: typeof holoModes[number] }>("PR-04", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, holoModes, "cyan") }),
    variants: { cyan: { mode: "cyan" }, alert: { mode: "alert" } },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const accent: PaletteKey = mode === "alert" ? "warning" : "cyan";
      group.add(boxAt([0.36, 0.06, 0.16], "deepSlate", [0, 0, 0], 0.012, ["bottom"]));
      group.add(boxAt([0.24, 0.025, 0.06], accent, [0, 0.055, 0], 0.006));
      const holoGeo = cachedGeometry(["pr04HoloPane"], () =>
        coloredGeometry(chamferBox(0.92, 0.54, 0.016, 0.004), "cyan", { weld: true }),
      );
      const pane = new Mesh(holoGeo, materials.M_hologram);
      pane.position.set(0, 0.44, 0);
      group.add(pane);
      return alignBaseCenter(group);
    },
  });
}
