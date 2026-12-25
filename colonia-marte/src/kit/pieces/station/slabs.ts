import { Group, Path, Shape, Vector2 } from "three";
import { polygonRing, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import {
  boostVertexLuminance, boxAt, extrudedMesh, parseChoice, parseRecord,
  segmentedCeilingBottom, segmentedFloorTop, type PaletteKey,
} from "./helpers";

const floorStyles = [
  "standard", "quad", "accent", "dark", "seamless", "border", "plaza", "plazaLane", "plazaBay",
  "bridgeDeck", "bridgeThreshold", "bridgeAisle",
] as const;
const edgeSides = ["west", "east"] as const;
interface Floor01Params { style: typeof floorStyles[number]; side: typeof edgeSides[number] }

function parseFloor01(input: unknown): Floor01Params {
  const rec = parseRecord(input, ["style", "side"]);
  return {
    style: parseChoice(rec.style, floorStyles, "standard"),
    side: parseChoice(rec.side, edgeSides, "west"),
  };
}

const inlayStyles = ["slate", "blue"] as const;
interface Floor02Params { style: typeof inlayStyles[number] }

function parseFloor02(input: unknown): Floor02Params {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, inlayStyles, "slate") };
}

const daisAccents = ["cyan", "warning"] as const;
interface Floor04Params { accent: typeof daisAccents[number] }

function parseFloor04(input: unknown): Floor04Params {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, daisAccents, "cyan") };
}

const ceiling01Layouts = ["plain", "cornice", "single", "twin"] as const;
interface Ceiling01Params { layout: typeof ceiling01Layouts[number]; side: typeof edgeSides[number] }

function parseCeiling01(input: unknown): Ceiling01Params {
  const rec = parseRecord(input, ["layout", "side"]);
  return {
    layout: parseChoice(rec.layout, ceiling01Layouts, "single"),
    side: parseChoice(rec.side, edgeSides, "west"),
  };
}

const lightTones = ["cyan", "warm"] as const;
interface LampToneParams { tone: typeof lightTones[number] }

function parseLampTone(input: unknown): LampToneParams {
  const rec = parseRecord(input, ["tone"]);
  return { tone: parseChoice(rec.tone, lightTones, "cyan") };
}

const r02Tones = ["cyan", "warm", "conference"] as const;
interface RingLampParams { tone: typeof r02Tones[number] }

function parseRingLamp(input: unknown): RingLampParams {
  const rec = parseRecord(input, ["tone"]);
  return { tone: parseChoice(rec.tone, r02Tones, "cyan") };
}

function roundedRectPoints(width: number, depth: number, radius: number, arcSteps = 5): Vector2[] {
  const hx = width / 2 - radius;
  const hy = depth / 2 - radius;
  const corners: [number, number, number][] = [
    [hx, -hy, -Math.PI / 2],
    [hx, hy, 0],
    [-hx, hy, Math.PI / 2],
    [-hx, -hy, Math.PI],
  ];
  const points: Vector2[] = [];
  for (const [cx, cy, start] of corners) {
    for (let step = 0; step <= arcSteps; step++) {
      const angle = start + (step / arcSteps) * (Math.PI / 2);
      points.push(new Vector2(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius));
    }
  }
  return points;
}

function roundedRectRing(
  outerW: number,
  outerD: number,
  outerR: number,
  innerW: number,
  innerD: number,
  innerR: number,
): Shape {
  const outerPts = roundedRectPoints(outerW, outerD, outerR, 5);
  const shape = new Shape(outerPts);
  shape.closePath();
  const holePts = roundedRectPoints(innerW, innerD, innerR, 5).reverse();
  const hole = new Path(holePts);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

export function registerStationSlabs(registry: PieceRegistry): void {
  registry.register<Floor01Params>("ST-F01", {
    parse: parseFloor01,
    variants: {
      standard: { style: "standard", side: "west" },
      quad: { style: "quad", side: "west" },
      accent: { style: "accent", side: "west" },
      dark: { style: "dark", side: "west" },
      seamless: { style: "seamless", side: "west" },
      borderWest: { style: "border", side: "west" },
      borderEast: { style: "border", side: "east" },
      plaza: { style: "plaza", side: "west" },
      plazaLane: { style: "plazaLane", side: "west" },
      plazaBay: { style: "plazaBay", side: "west" },
      bridgeDeck: { style: "bridgeDeck", side: "west" },
      bridgeThreshold: { style: "bridgeThreshold", side: "west" },
      bridgeAisleWest: { style: "bridgeAisle", side: "west" },
      bridgeAisleEast: { style: "bridgeAisle", side: "east" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [2, 0.2, 2], module: 2 },
    },
    build: ({ style, side }) => {
      const group = new Group();
      group.add(boxAt([2, 0.14, 2], "steelSlate", [1, 0, 1], 0.015, ["bottom", "top"]));
      if (style === "seamless") {
        // Flush 2x2m continuous cool off-white floor slab without duplicate coplanar top face (exact maxY = 0.200).
        group.add(boxAt([2, 0.06, 2], "offWhite", [1, 0.14, 1], 0.005, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.996, 1.996], [6, 6], "offWhite", [1, 0.20, 1]));
      } else if (style === "bridgeDeck") {
        // Disjoint matte charcoal perforated industrial steel flight-deck tile (Refs 4 & 6 — ZERO navy blue!).
        group.add(boxAt([2, 0.06, 2], "black", [1, 0.14, 1], 0.005, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.996, 1.996], [4, 4], "black", [1, 0.20, 1]));
      } else if (style === "bridgeThreshold") {
        // Disjoint perforated industrial deck transition with brushed titanium & graphite expansion joint (Refs 4 & 6!).
        group.add(boxAt([2, 0.06, 2], "black", [1, 0.14, 1], 0.005, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.996, 1.84], [4, 4], "black", [1, 0.20, 0.92]));
        group.add(segmentedFloorTop([1.996, 0.08], [4, 1], "darkGray", [1, 0.20, 1.88]));
        group.add(segmentedFloorTop([1.996, 0.08], [4, 1], "hull", [1, 0.20, 1.96]));
      } else if (style === "bridgeAisle") {
        // Mirrored half of industrial composite promenade: concrete off-white outer deck + perforated charcoal walkway + titanium rails.
        group.add(boxAt([2, 0.06, 2], "offWhite", [1, 0.14, 1], 0.005, ["bottom", "top"]));
        const outerX = side === "west" ? 0.64 : 1.36;
        const railX = side === "west" ? 1.32 : 0.68;
        const runnerX = side === "west" ? 1.68 : 0.32;
        group.add(segmentedFloorTop([1.28, 1.996], [3, 4], "offWhite", [outerX, 0.20, 1.0]));
        group.add(segmentedFloorTop([0.08, 1.996], [1, 4], "hull", [railX, 0.20, 1.0]));
        group.add(segmentedFloorTop([0.64, 0.96], [2, 2], "black", [runnerX, 0.20, 0.48]));
        group.add(segmentedFloorTop([0.64, 0.08], [2, 1], "darkGray", [runnerX, 0.20, 1.00]));
        group.add(segmentedFloorTop([0.64, 0.96], [2, 2], "black", [runnerX, 0.20, 1.52]));
      } else if (style === "border") {
        // Perimeter cool-slate architectural floor band along west or east edge + seamless offWhite inner floor.
        const slateX = side === "west" ? 0.43 : 1.57;
        const whiteX = side === "west" ? 1.43 : 0.57;
        group.add(boxAt([0.86, 0.06, 2], "steelSlate", [slateX, 0.14, 1], 0.005, ["bottom"]));
        group.add(boxAt([1.14, 0.06, 2], "offWhite", [whiteX, 0.14, 1], 0.005, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.136, 1.996], [4, 6], "offWhite", [whiteX, 0.20, 1]));
      } else if (style === "quad") {
        for (const x of [0.51, 1.49]) {
          for (const z of [0.51, 1.49]) {
            group.add(boxAt([0.95, 0.06, 0.95], "offWhite", [x, 0.14, z], 0.012, ["bottom", "top"]));
            group.add(segmentedFloorTop([0.926, 0.926], [4, 4], "offWhite", [x, 0.20, z]));
          }
        }
      } else if (style === "dark") {
        // Soft cool steel-slate floor zone for workstation bays, racks, and thresholds (zero coplanar top overlap)
        group.add(boxAt([1.96, 0.054, 1.96], "hull", [1, 0.14, 1], 0.010, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.94, 1.94], [6, 6], "steelSlate", [1, 0.194, 1]));
        for (const z of [0.14, 1.86]) {
          group.add(boxAt([1.84, 0.016, 0.055], "cyan", [1, 0.184, z], 0.005, ["bottom"]));
        }
      } else if (style === "plaza" || style === "plazaLane" || style === "plazaBay") {
        // Calm uniform mid-grey concrete plaza floor matching the approved base district (zero Z-fighting).
        const deckH = style === "plaza" ? 0.06 : 0.056;
        const deckY = 0.14 + deckH;
        group.add(boxAt([2, deckH, 2], "hull", [1, 0.14, 1], 0.005, ["bottom", "top"]));
        const top = segmentedFloorTop([1.996, 1.996], [6, 6], "hull", [1, deckY, 1]);
        top.geometry = boostVertexLuminance(top.geometry, [0.80, 0.82, 0.86]);
        group.add(top);
        if (style === "plazaLane") {
          for (const ex of [0.16, 1.84]) {
            group.add(boxAt([0.055, 0.014, 1.96], "offWhite", [ex, 0.186, 1], 0.005, ["bottom"]));
          }
          for (const dz of [0.34, 1.00, 1.66]) {
            group.add(boxAt([0.09, 0.014, 0.34], "cyan", [1, 0.186, dz], 0.005, ["bottom"]));
          }
        } else if (style === "plazaBay") {
          const edgeX = side === "west" ? 0.12 : 1.88;
          group.add(boxAt([0.065, 0.014, 1.96], "offWhite", [edgeX, 0.186, 1], 0.005, ["bottom"]));
          group.add(boxAt([1.76, 0.014, 0.055], "offWhite", [1, 0.186, 1.88], 0.005, ["bottom"]));
        }
      } else {
        group.add(boxAt([1.95, 0.052, 1.95], "offWhite", [1, 0.14, 1], 0.010, ["bottom", "top"]));
        group.add(segmentedFloorTop([1.93, 1.93], [8, 8], "offWhite", [1, 0.192, 1]));
        for (const [x, z] of [[0.2, 0.2], [1.8, 0.2], [0.2, 1.8], [1.8, 1.8]]) {
          group.add(boxAt([0.18, 0.016, 0.18], "hull", [x, 0.184, z], 0.005, ["bottom"]));
        }
        if (style === "accent") {
          for (const z of [0.26, 1.74]) {
            group.add(boxAt([1.78, 0.016, 0.26], "steelSlate", [1, 0.180, z], 0.005, ["bottom"]));
            group.add(boxAt([1.48, 0.016, 0.058], "cyan", [1, 0.184, z], 0.005, ["bottom"]));
          }
        }
      }
      return group;
    },
  });

  registry.register<Floor02Params>("ST-F02", {
    parse: parseFloor02,
    variants: {
      slate: { style: "slate" },
      blue: { style: "blue" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, 0.2, 4], module: 2 },
    },
    build: ({ style }) => {
      const group = new Group();
      const outerColor: PaletteKey = style === "slate" ? "steelSlate" : "blue";
      const innerColor: PaletteKey = style === "slate" ? "blue" : "steelSlate";
      group.add(boxAt([4, 0.14, 4], "steelSlate", [2, 0, 2], 0.018, ["bottom"]));
      group.add(boxAt([3.95, 0.055, 3.95], "offWhite", [2, 0.14, 2], 0.014, ["bottom"]));

      const outerTrack = extrudedMesh(
        roundedRectRing(3.68, 2.96, 0.58, 3.24, 2.52, 0.36),
        0.04,
        0.008,
        outerColor,
        [2, 0.18, 2],
      );
      outerTrack.rotation.x = -Math.PI / 2;

      const innerTrack = extrudedMesh(
        roundedRectRing(3.18, 2.46, 0.32, 3.02, 2.3, 0.24),
        0.036,
        0.007,
        innerColor,
        [2, 0.18, 2],
      );
      innerTrack.rotation.x = -Math.PI / 2;
      group.add(outerTrack, innerTrack);
      group.add(segmentedFloorTop([2.98, 2.26], [12, 10], "offWhite", [2, 0.197, 2]));
      return group;
    },
  });

  registry.register<Floor04Params>("ST-F04", {
    parse: parseFloor04,
    variants: {
      cyan: { accent: "cyan" },
      warning: { accent: "warning" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, 0.2, 4], module: 2 },
    },
    build: ({ accent }) => {
      const group = new Group();
      // Flush structural sub-deck eliminating deep perimeter crevice next to neighboring 2x2m floor tiles
      group.add(boxAt([4, 0.174, 4], "steelSlate", [2, 0, 2], 0.012, ["bottom"]));
      const outerRing = extrudedMesh(polygonRing(1.94, 1.68, 12), 0.024, 0.006, "hull", [2, 0.176, 2]);
      outerRing.rotation.x = -Math.PI / 2;
      const apron = extrudedMesh(polygonShape(1.68, 12), 0.022, 0.006, "gray", [2, 0.173, 2]);
      apron.rotation.x = -Math.PI / 2;
      const glowRing = extrudedMesh(polygonRing(1.64, 1.38, 12), 0.024, 0.006, accent, [2, 0.182, 2]);
      glowRing.rotation.x = -Math.PI / 2;
      const dais = extrudedMesh(polygonShape(1.34, 12), 0.030, 0.008, "white", [2, 0.185, 2]);
      dais.rotation.x = -Math.PI / 2;
      group.add(outerRing, apron, glowRing, dais);
      const bridges: [number, number, number, number][] = [
        [2, 0.28, 0.44, 0.52], [2, 3.72, 0.44, 0.52], [0.28, 2, 0.52, 0.44], [3.72, 2, 0.52, 0.44],
      ];
      for (const [x, z, w, d] of bridges) {
        group.add(boxAt([w, 0.022, d], "steelSlate", [x, 0.166, z], 0.006, ["bottom"]));
      }
      return group;
    },
  });

  registry.register<Ceiling01Params>("ST-R01", {
    parse: parseCeiling01,
    variants: {
      plain: { layout: "plain", side: "west" },
      corniceWest: { layout: "cornice", side: "west" },
      corniceEast: { layout: "cornice", side: "east" },
      single: { layout: "single", side: "west" },
      twin: { layout: "twin", side: "west" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [2, 0.6, 2], module: 2 },
    },
    build: ({ layout, side }) => {
      const group = new Group();
      group.add(boxAt([2, 0.22, 2], "hull", [1, 0.38, 1], 0.02, ["top"]));
      if (layout === "plain") {
        // Flush 2x2m continuous cool-white ceiling with subdivided underside for smooth vertex AO (exact minY = 0).
        for (const x of [0.5, 1.5]) {
          group.add(boxAt([0.8, 0.14, 1.8], "hull", [x, 0.24, 1], 0.01, ["top"]));
        }
        group.add(boxAt([2, 0.24, 2], "white", [1, 0, 1], 0.005, ["top", "bottom"]));
        group.add(segmentedCeilingBottom([1.996, 1.996], [4, 4], "white", [1, 0, 1]));
        return group;
      }
      if (layout === "cornice") {
        // Flush white ceiling coplanar with plain (y = 0.00) meeting a perimeter steelSlate architectural band.
        const slateX = side === "west" ? 0.32 : 1.68;
        const whiteX = side === "west" ? 1.32 : 0.68;
        const ledX = side === "west" ? 0.46 : 1.54;
        group.add(boxAt([1.36, 0.38, 2], "white", [whiteX, 0, 1], 0.005, ["top", "bottom"]));
        group.add(segmentedCeilingBottom([1.356, 1.996], [3, 4], "white", [whiteX, 0, 1]));
        group.add(boxAt([0.64, 0.38, 2], "steelSlate", [slateX, 0, 1], 0.006, ["top"]));
        group.add(boxAt([0.07, 0.026, 0.68], "cyan", [ledX, 0, 1], 0.005, ["top"]));
        return group;
      }
      if (layout === "single") {
        // True physically recessed 4 cm architectural light cove coplanar with ST-R01 plain at y = 0.00 (ZERO coplanar Z-fighting!).
        group.add(boxAt([2, 0.34, 2], "deepSlate", [1, 0.04, 1], 0.005, ["top"]));
        for (const [sz, cz] of [[0.88, 0.44], [0.88, 1.56]] as const) {
          group.add(boxAt([2, 0.04, sz], "white", [1, 0, cz], 0.005, ["top", "bottom"]));
          group.add(segmentedCeilingBottom([1.996, sz - 0.002], [4, 2], "white", [1, 0, cz < 1 ? 0.441 : 1.559]));
        }
        for (const cx of [0.08, 1.92]) {
          group.add(boxAt([0.16, 0.04, 0.24], "white", [cx, 0, 1], 0.005, ["top", "bottom"]));
          group.add(segmentedCeilingBottom([0.158, 0.24], [1, 1], "white", [cx < 1 ? 0.081 : 1.919, 0, 1]));
        }
        const mainBar = boxAt([1.60, 0.022, 0.14], "white", [1, 0.018, 1], 0.005, ["top"]);
        mainBar.geometry = boostVertexLuminance(mainBar.geometry, [2.02, 1.98, 1.90]);
        group.add(mainBar);
        return group;
      }
      group.add(boxAt([1.76, 0.16, 1.76], "white", [1, 0.22, 1], 0.02, ["top"]));
      for (const z of [0.12, 1.88]) {
        group.add(boxAt([2, 0.3, 0.24], "steelSlate", [1, 0.08, z], 0.018, ["top"]));
      }
      if (layout === "twin") {
        group.add(boxAt([1.76, 0.14, 0.22], "hull", [1, 0.08, 0.52], 0.015, ["top"]));
        const mainBar = boxAt([1.62, 0.085, 0.11], "white", [1, 0, 0.52], 0.01, ["top"]);
        mainBar.geometry = boostVertexLuminance(mainBar.geometry, [2.05, 2.05, 2.28]);
        group.add(mainBar);
        group.add(boxAt([1.76, 0.14, 0.14], "steelSlate", [1, 0.08, 1.54], 0.012, ["top"]));
        group.add(boxAt([1.56, 0.085, 0.055], "cyan", [1, 0, 1.54], 0.008, ["top"]));
      }
      return group;
    },
  });

  registry.register<RingLampParams>("ST-R02", {
    parse: parseRingLamp,
    variants: {
      cyan: { tone: "cyan" },
      warm: { tone: "warm" },
      conference: { tone: "conference" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, 0.6, 4], module: 2 },
    },
    build: ({ tone }) => {
      const group = new Group();
      if (tone === "conference") {
        // Suspended architectural conference chandelier below a coplanar smooth white 4x4m ceiling plane (v2-t042.60).
        group.add(boxAt([4, 0.46, 4], "white", [2, 0.14, 2], 0.005, ["top"]));
        for (const [hx, hz] of [[1.32, 0.85], [2.68, 0.85], [1.32, 3.15], [2.68, 3.15]]) {
          group.add(boxAt([0.16, 0.10, 0.16], "steelSlate", [hx, 0.06, hz], 0.01));
        }
        const frameRing = roundedRectRing(1.96, 3.44, 0.34, 1.32, 2.76, 0.18);
        const frame = extrudedMesh(frameRing, 0.11, 0.012, "white", [2, 0.075, 2]);
        frame.rotation.x = -Math.PI / 2;
        group.add(frame);
        for (const z of [0.38, 3.62]) {
          group.add(boxAt([1.18, 0.11, 0.18], "steelSlate", [2, 0.02, z], 0.01));
          group.add(boxAt([0.82, 0.03, 0.07], "cyan", [2, 0, z], 0.005, ["top"]));
        }
        for (const x of [1.18, 2.82]) {
          const bar = boxAt([0.16, 0.035, 2.36], "white", [x, 0, 2], 0.006, ["top"]);
          bar.geometry = boostVertexLuminance(bar.geometry, [2.12, 2.15, 2.38]);
          group.add(bar);
        }
        return group;
      }
      const glowScale: [number, number, number] = tone === "cyan"
        ? [2.18, 2.20, 2.46]
        : [2.32, 2.18, 1.96];
      group.add(boxAt([4, 0.18, 4], "hull", [2, 0.42, 2], 0.025, ["top"]));
      group.add(boxAt([3.6, 0.08, 3.6], "white", [2, 0.34, 2], 0.02, ["top"]));
      for (const z of [0.22, 3.78]) {
        group.add(boxAt([3.32, 0.06, 0.11], "cyan", [2, 0.32, z], 0.008, ["top"]));
      }
      for (const [x, z] of [[0.58, 2], [3.42, 2], [2, 0.58], [2, 3.42]]) {
        group.add(boxAt([0.22, 0.28, 0.22], "steelSlate", [x, 0.06, z], 0.016));
      }
      const housing = extrudedMesh(polygonRing(1.48, 0.9, 10), 0.2, 0.02, "white", [2, 0.14, 2]);
      housing.rotation.x = -Math.PI / 2;
      const innerCollar = extrudedMesh(polygonRing(0.95, 0.85, 10), 0.16, 0.012, "gray", [2, 0.15, 2]);
      innerCollar.rotation.x = -Math.PI / 2;
      const diffuser = extrudedMesh(polygonRing(1.38, 0.96, 10), 0.055, 0.009, "white", [2, 0.0275, 2]);
      diffuser.geometry = boostVertexLuminance(diffuser.geometry, glowScale);
      diffuser.rotation.x = -Math.PI / 2;
      group.add(housing, innerCollar, diffuser);
      return group;
    },
  });

  registry.register<LampToneParams>("ST-R04", {
    parse: parseLampTone,
    variants: {
      cyan: { tone: "cyan" },
      warm: { tone: "warm" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [2, 0.6, 2], module: 2 },
    },
    build: ({ tone }) => {
      const group = new Group();
      group.add(boxAt([2, 0.22, 2], "gray", [1, 0.38, 1], 0.02, ["top"]));
      group.add(boxAt([1.84, 0.16, 1.84], "white", [1, 0.22, 1], 0.02, ["top"]));
      const collar = extrudedMesh(polygonShape(0.42, 8), 0.1, 0.014, "gray", [1, 0.17, 1]);
      collar.rotation.x = -Math.PI / 2;
      const bezel = extrudedMesh(polygonRing(0.35, 0.2, 8), 0.12, 0.014, "white", [1, 0.08, 1]);
      bezel.rotation.x = -Math.PI / 2;
      const lens = extrudedMesh(
        polygonShape(0.21, 8),
        0.05,
        0.008,
        tone === "cyan" ? "cyan" : "white",
        [1, 0.025, 1],
      );
      if (tone === "warm") lens.geometry = boostVertexLuminance(lens.geometry, [2.15, 2.25, 2.55]);
      lens.rotation.x = -Math.PI / 2;
      group.add(collar, bezel, lens);
      return group;
    },
  });
}
