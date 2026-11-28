import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, SphereGeometry, Vector3 } from "three";
import { pipeRun, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  weldedColoredGeometry,
  type PaletteKey,
} from "./helpers";

const lockerModes = ["cyan", "warning"] as const;
interface LockerParams { accent: typeof lockerModes[number] }
function parseLocker(input: unknown): LockerParams {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, lockerModes, "cyan") };
}

const suitRackColors = ["white", "red", "teal"] as const;
export interface SuitRackParams {
  suit: typeof suitRackColors[number];
  detail: VehicleDetail;
}
export function parseSuitRack(input: unknown): SuitRackParams {
  const rec = parseRecord(input, ["suit", "detail"]);
  return {
    suit: parseChoice(rec.suit, suitRackColors, "white"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

const benchVariants = ["eva", "lounge"] as const;
interface BenchParams { style: typeof benchVariants[number] }
function parseBench(input: unknown): BenchParams {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, benchVariants, "eva") };
}

const shelfModes = ["helmets", "gear", "personal"] as const;
interface ShelfParams { mode: typeof shelfModes[number] }
function parseShelf(input: unknown): ShelfParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, shelfModes, "helmets") };
}

interface LoftRing {
  c: [number, number, number];
  rx: number;
  rz: number;
}

/** Build a closed, outward-normal, smooth-shaded lofted elliptical tube for puffy EVA pressure garments. */
function loftedMesh(keyParts: (string | number)[], rings: LoftRing[], sides: number, color: PaletteKey): Mesh {
  const base = cachedGeometry(["evaLoft2", sides, ...keyParts], () => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (const ring of rings) {
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        positions.push(
          ring.c[0] + Math.cos(a) * ring.rx,
          ring.c[1],
          ring.c[2] + Math.sin(a) * ring.rz,
        );
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      const r0 = r * sides;
      const r1 = (r + 1) * sides;
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        indices.push(r0 + i, r1 + i, r1 + j);
        indices.push(r0 + i, r1 + j, r0 + j);
      }
    }
    for (let i = 1; i < sides - 1; i++) {
      indices.push(0, i, i + 1);
    }
    const topStart = (rings.length - 1) * sides;
    for (let i = 1; i < sides - 1; i++) {
      indices.push(topStart, topStart + i + 1, topStart + i);
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  });
  return new Mesh(weldedColoredGeometry(base, color), materials.M_palette);
}

/** Build a puffy pressurized fabric limb segment with optional soft accordion bellows folds along its length. */
function limbSegment(
  tag: string,
  p0: [number, number, number],
  p1: [number, number, number],
  r0: number,
  r1: number,
  sides: number,
  color: PaletteKey,
  bulge = 1.08,
  bellows = 0,
): Mesh {
  const base = cachedGeometry(["evaLimb2", tag, sides, ...p0, ...p1, r0, r1, bulge, bellows], () => {
    const a = new Vector3(...p0);
    const b = new Vector3(...p1);
    const axis = b.clone().sub(a).normalize();
    const ref = Math.abs(axis.x) < 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const u = ref.clone().sub(axis.clone().multiplyScalar(ref.dot(axis))).normalize();
    const v = new Vector3().crossVectors(axis, u).normalize();

    const stops: [number, number][] = [];
    if (bellows > 0) {
      const steps = bellows * 2;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const baseR = r0 + (r1 - r0) * t;
        const rib = k % 2 === 1 ? 1.14 : 0.90;
        stops.push([t, baseR * rib]);
      }
    } else {
      stops.push([0, r0], [0.5, ((r0 + r1) * 0.5) * bulge], [1, r1]);
    }
    const positions: number[] = [];
    const indices: number[] = [];
    for (const [t, rad] of stops) {
      const center = a.clone().lerp(b, t);
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const pt = center
          .clone()
          .addScaledVector(u, Math.cos(ang) * rad)
          .addScaledVector(v, Math.sin(ang) * rad);
        positions.push(pt.x, pt.y, pt.z);
      }
    }
    for (let r = 0; r < stops.length - 1; r++) {
      const rA = r * sides;
      const rB = (r + 1) * sides;
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        indices.push(rA + i, rA + j, rB + j);
        indices.push(rA + i, rB + j, rB + i);
      }
    }
    for (let i = 1; i < sides - 1; i++) {
      indices.push(0, i + 1, i);
    }
    const top = (stops.length - 1) * sides;
    for (let i = 1; i < sides - 1; i++) {
      indices.push(top, top + i, top + i + 1);
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  });
  return new Mesh(weldedColoredGeometry(base, color), materials.M_palette);
}

function sphereMesh(key: string, radius: number, segs: number, rings: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["evaSphere", key, radius, segs, rings, color], () => {
    const raw = new SphereGeometry(radius, segs, rings);
    const welded = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return welded;
  });
  return new Mesh(geo, materials.M_palette);
}

function glassSphereMesh(key: string, radius: number, segs: number, rings: number): Mesh {
  const geo = cachedGeometry(["evaGlassSphere", key, radius, segs, rings], () => {
    const raw = new SphereGeometry(radius, segs, rings);
    const cleaned = finishGeometry(raw);
    raw.dispose();
    return cleaned;
  });
  return new Mesh(geo, materials.M_glass);
}

function evaCyl(radius: number, length: number, segs: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["evaCyl", radius, length, segs, color], () => {
    const raw = new CylinderGeometry(radius, radius, length, segs);
    const welded = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return welded;
  });
  return new Mesh(geo, materials.M_palette);
}

/**
 * Authentic NASA/Artemis-style round bubble EVA helmet:
 * metallic neck disconnect ring, spherical white protective shell, BIG curved glossy dark front visor,
 * and compact twin side helmet worklights (never boxy robot armor!).
 */
function buildEvaHelmet(
  center: [number, number, number],
  accent: PaletteKey,
  segs: number,
  rings: number,
  withLamps: boolean,
): Group {
  const [cx, cy, cz] = center;
  const g = new Group();

  // Chunky anodized metallic neck disconnect ring + subtle pressure seal
  const neckRing = evaCyl(0.148, 0.046, Math.max(8, segs), "steelSlate");
  neckRing.position.set(0, 0.023, 0);
  const sealRing = evaCyl(0.154, 0.018, Math.max(8, segs), accent);
  sealRing.position.set(0, 0.050, 0);
  g.add(neckRing, sealRing);

  // Full round white astronaut pressure helmet bubble
  const outerShell = sphereMesh("outer", 0.194, segs, rings, "white");
  outerShell.scale.set(0.98, 1.02, 1.02);
  outerShell.position.set(0, 0.215, -0.014);
  g.add(outerShell);

  // BIG wraparound dark-reflective curved visor bubble protruding forward (+Z)
  const darkVisor = sphereMesh("darkVisor", 0.172, segs, rings, "deepSlate");
  darkVisor.scale.set(0.96, 0.90, 0.88);
  darkVisor.position.set(0, 0.205, 0.046);
  g.add(darkVisor);

  // Specular outer glass sun-visor dome catching crisp studio specular highlights
  const glassVisor = glassSphereMesh("glassVisor", 0.180, Math.max(8, segs - 2), Math.max(5, rings - 1));
  glassVisor.scale.set(0.96, 0.90, 0.86);
  glassVisor.position.set(0, 0.205, 0.056);
  g.add(glassVisor);

  // Slim white top sun-shield ridge & twin side helmet worklights on full suit
  if (withLamps) {
    const visorLip = boxCenter([0.21, 0.026, 0.08], "offWhite", [0, 0.365, 0.045], 0.01);
    visorLip.rotation.x = 0.22;
    g.add(visorLip);
    for (const sx of [-1, 1] as const) {
      g.add(boxCenter([0.042, 0.072, 0.086], "white", [sx * 0.192, 0.225, 0.015], 0.012));
      g.add(boxCenter([0.026, 0.026, 0.022], "cyan", [sx * 0.192, 0.232, 0.058], 0.006));
    }
  }

  g.position.set(cx, cy, cz);
  return g;
}

export function registerEvaGearPieces(registry: PieceRegistry): void {
  registry.register<LockerParams>("AP-06", {
    parse: parseLocker,
    variants: {
      cyan: { accent: "cyan" },
      warning: { accent: "warning" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ accent }) => {
      const group = new Group();
      // Tall sci-fi EVA equipment locker with cool slate frame, raised hexagon emblem & under-kick cyan LED (INVENTARIO 1.2).
      group.add(boxAt([0.84, 0.10, 0.62], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.70, 0.04, 0.045], "cyan", [0, 0.025, 0.30], 0.006));
      group.add(boxAt([0.88, 2.02, 0.64], "white", [0, 0.10, 0], 0.026, ["bottom"]));
      group.add(boxAt([0.78, 1.88, 0.05], "hull", [0, 0.17, 0.305], 0.014));
      group.add(boxAt([0.70, 1.78, 0.045], "offWhite", [0, 0.22, 0.32], 0.014));

      const hexRim = extrudedMesh(polygonRing(0.22, 0.16, 6), 0.032, 0.006, accent, [0, 1.38, 0.348]);
      const hexCore = extrudedMesh(polygonShape(0.165, 6), 0.038, 0.008, "steelSlate", [0, 1.38, 0.352]);
      group.add(hexRim, hexCore);

      for (const y of [0.46, 0.58, 0.70]) {
        group.add(boxAt([0.46, 0.045, 0.025], "steelSlate", [0, y, 0.345], 0.006));
      }
      group.add(boxAt([0.04, 0.92, 0.03], accent, [0.37, 0.66, 0.335], 0.006));
      return alignBaseCenter(group);
    },
  });

  /**
   * `NW-06-A` — Real pressurized Martian EVA suit prop on an open suitport dock
   * (`largeFurniture`, `1,500..4,000` tris at LOD0, 3 strictly descending LODs `near > middle > far`).
   * Bulky white pressurized HUT torso, round bubble helmet with big dark curved visor, large white PLSS
   * life-support backpack, soft accordion-pleated bellows at waist/elbows/knees, chunky EVA gloves & boots.
   */
  registry.register<SuitRackParams>("NW-06-A", {
    parse: parseSuitRack,
    variants: {
      white: { suit: "white", detail: "near" },
      red: { suit: "red", detail: "near" },
      teal: { suit: "teal", detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ suit, detail }) => {
      const group = new Group();
      const isWhite = suit === "white";
      const mainSuit: PaletteKey = "white";
      const accent: PaletteKey = isWhite ? "blue" : suit;
      const stripeLed: PaletteKey = isWhite ? "cyan" : suit;
      const torsoSides = detail === "near" ? 12 : detail === "middle" ? 9 : 7;
      const limbSides = detail === "near" ? 9 : detail === "middle" ? 7 : 6;
      const helmetSegs = detail === "near" ? 12 : detail === "middle" ? 9 : 7;
      const helmetRings = detail === "near" ? 7 : detail === "middle" ? 6 : 5;
      const jointPleats = detail === "near" ? 3 : detail === "middle" ? 2 : 0;

      // 1. Sleek Open Cantilevered EVA Suitport Rack (clean low profile so bulky suit & PLSS read clearly)
      group.add(boxAt([1.06, 0.075, 0.78], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.96, 0.024, 0.68], "offWhite", [0, 0.075, 0.02], 0.01, ["bottom"]));
      group.add(boxAt([0.82, 0.032, 0.04], "cyan", [0, 0.025, 0.38], 0.005));

      group.add(boxAt([0.54, 2.08, 0.10], "white", [0, 0.095, -0.32], 0.02, ["bottom"]));
      group.add(boxAt([0.32, 1.84, 0.038], "steelSlate", [0, 0.20, -0.265], 0.01));
      for (const sx of [-0.21, 0.21]) {
        group.add(boxAt([0.026, 1.66, 0.028], "cyan", [sx, 0.26, -0.265], 0.005));
      }
      group.add(boxAt([0.78, 0.085, 0.46], "white", [0, 2.12, -0.14], 0.02));
      group.add(boxAt([0.56, 0.028, 0.035], "cyan", [0, 2.105, 0.08], 0.005));

      // 2. Bulky Pressurized White Hard Upper Torso (HUT) + Soft Pleated Waist Brief (NO skinny robot waist!)
      const suitZ = 0.08;
      const torso = loftedMesh(
        ["evaBulkTorso"],
        [
          { c: [0, 0.78, suitZ], rx: 0.238, rz: 0.172 },
          { c: [0, 0.87, suitZ], rx: 0.252, rz: 0.184 },
          { c: [0, 0.94, suitZ], rx: 0.236, rz: 0.175 },
          { c: [0, 1.00, suitZ], rx: 0.254, rz: 0.192 },
          { c: [0, 1.12, suitZ + 0.012], rx: 0.278, rz: 0.215 },
          { c: [0, 1.26, suitZ + 0.010], rx: 0.292, rz: 0.216 },
          { c: [0, 1.38, suitZ], rx: 0.262, rz: 0.188 },
          { c: [0, 1.44, suitZ - 0.010], rx: 0.168, rz: 0.152 },
        ],
        torsoSides,
        mainSuit,
      );
      group.add(torso);

      // Soft accordion-pleated fabric waist mobility folds (offWhite/hull soft goods, NOT hard robot belt)
      for (let i = 0; i < (detail === "far" ? 1 : 3); i++) {
        const wy = 0.90 + i * 0.038;
        const pleat = loftedMesh(
          ["waistPleat", i],
          [
            { c: [0, wy, suitZ], rx: 0.244, rz: 0.182 },
            { c: [0, wy + 0.018, suitZ], rx: 0.258, rz: 0.194 },
            { c: [0, wy + 0.034, suitZ], rx: 0.242, rz: 0.180 },
          ],
          torsoSides,
          i === 1 ? "offWhite" : "hull",
        );
        group.add(pleat);
      }

      // Front Chest Display & Control Module (DCM) pack + mission patch + twin oxygen hoses
      group.add(boxCenter([0.25, 0.20, 0.095], "offWhite", [0, 1.20, suitZ + 0.215], 0.024));
      group.add(boxCenter([0.19, 0.095, 0.036], "deepSlate", [0, 1.22, suitZ + 0.252], 0.008));
      group.add(boxCenter([0.15, 0.028, 0.022], stripeLed, [0, 1.23, suitZ + 0.268], 0.005));
      group.add(boxCenter([0.05, 0.038, 0.028], accent, [-0.065, 1.145, suitZ + 0.258], 0.006));
      group.add(boxCenter([0.05, 0.038, 0.028], "oxide", [0.065, 1.145, suitZ + 0.258], 0.006));

      // 3. MASSIVE WHITE PLSS LIFE-SUPPORT BACKPACK (bulky, high-shouldered, unmistakably visible behind neck!)
      group.add(boxCenter([0.48, 0.62, 0.24], "white", [0, 1.28, suitZ - 0.24], 0.036));
      group.add(boxCenter([0.42, 0.14, 0.22], "offWhite", [0, 1.62, suitZ - 0.23], 0.028));
      group.add(boxCenter([0.40, 0.24, 0.05], "steelSlate", [0, 1.24, suitZ - 0.35], 0.012));
      group.add(boxCenter([0.32, 0.036, 0.03], "cyan", [0, 1.54, suitZ - 0.35], 0.006));
      // Twin pressurized O2 cylinder caps protruding cleanly at top of PLSS pack
      for (const ox of [-0.14, 0.14]) {
        const tankCap = evaCyl(0.068, 0.14, 8, "offWhite");
        tankCap.position.set(ox, 1.68, suitZ - 0.22);
        group.add(tankCap);
      }
      // Curved soft corrugated oxygen/coolant umbilical tubes from DCM wrapping around torso to PLSS
      if (detail !== "far") {
        for (const sx of [-1, 1] as const) {
          const hose = new Mesh(
            weldedColoredGeometry(
              pipeRun(
                [
                  [sx * 0.095, 1.12, suitZ + 0.23],
                  [sx * 0.21, 1.06, suitZ + 0.17],
                  [sx * 0.25, 1.05, suitZ - 0.06],
                ],
                0.020,
                detail === "near" ? 8 : 6,
              ),
              "offWhite",
            ),
            materials.M_palette,
          );
          group.add(hose);
        }
      }

      // 4. Bulky Pressurized Legs, Soft Accordion Knee Folds & Heavy Chunky EVA Boots
      for (const sx of [-1, 1] as const) {
        const tag = sx < 0 ? "L" : "R";
        group.add(
          limbSegment(`thigh2${tag}`, [sx * 0.135, 0.82, suitZ], [sx * 0.155, 0.54, suitZ + 0.012], 0.124, 0.104, limbSides, mainSuit, 1.10),
          limbSegment(`kneeBellow${tag}`, [sx * 0.154, 0.56, suitZ + 0.014], [sx * 0.156, 0.43, suitZ + 0.016], 0.104, 0.100, limbSides, "offWhite", 1.04, jointPleats),
          limbSegment(`calf2${tag}`, [sx * 0.156, 0.44, suitZ + 0.014], [sx * 0.160, 0.20, suitZ + 0.008], 0.102, 0.090, limbSides, mainSuit, 1.10),
        );
        // Subtle mission color fabric stripe on outer thigh
        group.add(boxCenter([0.026, 0.18, 0.065], accent, [sx * 0.258, 0.68, suitZ + 0.01], 0.008));

        // Heavy Chunky Insulated EVA Boots (wide lugged tread sole + puffy white gaiter & rounded toe cap)
        group.add(boxAt([0.168, 0.052, 0.295], "deepSlate", [sx * 0.160, 0.099, suitZ + 0.050], 0.014, ["bottom"]));
        group.add(
          limbSegment(`boot2${tag}`, [sx * 0.160, 0.182, suitZ - 0.032], [sx * 0.160, 0.165, suitZ + 0.155], 0.088, 0.074, limbSides, "offWhite", 1.12),
        );
        group.add(boxCenter([0.164, 0.034, 0.11], accent, [sx * 0.160, 0.205, suitZ + 0.058], 0.008));
      }

      // 5. Puffy Pressurized Arms, Soft Accordion Elbow Folds & Chunky Insulated EVA Gloves
      for (const sx of [-1, 1] as const) {
        const tag = sx < 0 ? "L" : "R";
        group.add(
          // Rounded soft-fabric shoulder scye bearing + mission band + puffy upper sleeve
          limbSegment(`shld2${tag}`, [sx * 0.245, 1.32, suitZ], [sx * 0.315, 1.26, suitZ + 0.008], 0.112, 0.102, limbSides, mainSuit, 1.08),
          limbSegment(`shldBand2${tag}`, [sx * 0.305, 1.268, suitZ + 0.008], [sx * 0.332, 1.212, suitZ + 0.012], 0.104, 0.098, limbSides, accent, 1.02),
          limbSegment(`uArm2${tag}`, [sx * 0.328, 1.22, suitZ + 0.012], [sx * 0.388, 1.07, suitZ + 0.022], 0.098, 0.088, limbSides, mainSuit, 1.10),
          // Soft ribbed fabric bellows at elbow (NOT dark steel hinge!)
          limbSegment(`elbowBellow${tag}`, [sx * 0.382, 1.085, suitZ + 0.020], [sx * 0.402, 0.995, suitZ + 0.042], 0.088, 0.085, limbSides, "offWhite", 1.04, jointPleats),
          // Puffy forearm + wrist disconnect cuff + chunky insulated EVA glove mitt
          limbSegment(`fArm2${tag}`, [sx * 0.400, 1.005, suitZ + 0.040], [sx * 0.432, 0.855, suitZ + 0.110], 0.086, 0.076, limbSides, mainSuit, 1.08),
          limbSegment(`wrist2${tag}`, [sx * 0.430, 0.862, suitZ + 0.106], [sx * 0.438, 0.828, suitZ + 0.122], 0.078, 0.076, limbSides, "steelSlate", 1.02),
          limbSegment(`glove2${tag}`, [sx * 0.438, 0.832, suitZ + 0.120], [sx * 0.448, 0.725, suitZ + 0.155], 0.074, 0.058, limbSides, "deepSlate", 1.10),
        );
        if (detail !== "far") {
          group.add(
            limbSegment(`thumb2${tag}`, [sx * 0.418, 0.810, suitZ + 0.132], [sx * 0.378, 0.752, suitZ + 0.175], 0.032, 0.024, 6, "offWhite", 1.06),
          );
        }
      }

      // 6. Round White Astronaut Bubble Helmet with Big Glossy Dark Front Visor
      group.add(buildEvaHelmet([0, 1.435, suitZ - 0.008], accent, helmetSegs, helmetRings, detail !== "far"));

      return alignBaseCenter(group);
    },
  });

  registry.register<BenchParams>("AT-04", {
    parse: parseBench,
    variants: {
      eva: { style: "eva" },
      lounge: { style: "lounge" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      const padColor: PaletteKey = style === "eva" ? "steelSlate" : "blue";
      group.add(boxAt([1.76, 0.10, 0.56], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      for (const zSign of [-1, 1]) {
        group.add(boxAt([1.58, 0.045, 0.045], "cyan", [0, 0.028, zSign * 0.275], 0.006));
      }
      for (const x of [-0.74, 0.74]) {
        group.add(boxAt([0.22, 0.34, 0.64], "white", [x, 0.08, 0], 0.024, ["bottom"]));
        group.add(boxAt([0.045, 0.22, 0.045], "cyan", [x * 1.12, 0.14, 0.28], 0.006));
      }
      group.add(boxAt([1.88, 0.10, 0.66], "white", [0, 0.34, 0], 0.024));
      for (const cx of [-0.56, 0, 0.56]) {
        group.add(boxAt([0.52, 0.075, 0.56], padColor, [cx, 0.43, 0], 0.018));
      }
      if (style === "lounge") {
        group.add(boxAt([1.84, 0.36, 0.14], "white", [0, 0.44, -0.25], 0.024));
        group.add(boxAt([1.68, 0.26, 0.06], "blue", [0, 0.49, -0.17], 0.014));
      }
      return alignBaseCenter(group);
    },
  });

  registry.register<ShelfParams>("AP-07", {
    parse: parseShelf,
    variants: {
      helmets: { mode: "helmets" },
      gear: { mode: "gear" },
      personal: { mode: "personal" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      // Illuminated open shelving unit with under-shelf cyan LED bars (INVENTARIO 1.2 AP-07).
      group.add(boxAt([1.88, 0.10, 0.48], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([1.70, 0.036, 0.042], "cyan", [0, 0.026, 0.235], 0.005));
      group.add(boxAt([1.88, 1.90, 0.08], "white", [0, 0.10, -0.20], 0.02, ["bottom"]));
      group.add(boxAt([1.72, 1.74, 0.035], "offWhite", [0, 0.18, -0.155], 0.01));
      for (const x of [-0.88, 0.88]) {
        group.add(boxAt([0.11, 1.90, 0.46], "white", [x, 0.10, 0], 0.018, ["bottom"]));
      }
      group.add(boxAt([1.88, 0.10, 0.48], "white", [0, 1.94, 0], 0.02));
      group.add(boxAt([1.64, 0.03, 0.04], "cyan", [0, 1.915, 0.16], 0.005));

      for (const shelfY of [0.74, 1.36]) {
        group.add(boxAt([1.70, 0.06, 0.42], "white", [0, shelfY, 0.01], 0.014));
        group.add(boxAt([1.60, 0.03, 0.04], "cyan", [0, shelfY - 0.024, 0.16], 0.005));
      }

      if (mode === "helmets") {
        // Four matching round bubble EVA helmets with big curved dark visors (stays safely under 1500 tris!)
        for (const shelfTop of [0.80, 1.42]) {
          for (const hx of [-0.44, 0.44]) {
            group.add(buildEvaHelmet([hx, shelfTop, 0.02], "blue", 7, 4, false));
          }
        }
        group.add(boxAt([1.36, 0.22, 0.32], "white", [0, 0.10, 0.03], 0.018, ["bottom"]));
      } else if (mode === "personal") {
        // Lived-in personal crew belongings for AP cabin: books, Mars globe, folded clothes & personal bins
        // Top shelf: colorful hardcover book row + miniature Martian globe on stand + framed photo
        const bookSpecs: [number, number, PaletteKey][] = [
          [-0.68, 0.25, "blue"],
          [-0.60, 0.22, "oxide"],
          [-0.52, 0.27, "white"],
          [-0.44, 0.21, "steelSlate"],
          [-0.36, 0.24, "yellow"],
        ];
        for (const [bx, bh, bcol] of bookSpecs) {
          group.add(boxAt([0.065, bh, 0.22], bcol, [bx, 1.42, 0.0], 0.008, ["bottom"]));
        }
        // Miniature Mars globe on pedestal (center-right top shelf)
        group.add(boxAt([0.16, 0.04, 0.16], "steelSlate", [0.16, 1.42, 0.02], 0.008, ["bottom"]));
        const globe = sphereMesh("miniMars", 0.11, 8, 6, "oxide");
        globe.position.set(0.16, 1.58, 0.02);
        group.add(globe);
        group.add(boxAt([0.24, 0.28, 0.05], "white", [0.56, 1.42, -0.02], 0.01, ["bottom"]));
        group.add(boxAt([0.18, 0.20, 0.03], "cyan", [0.56, 1.46, 0.01], 0.006, ["bottom"]));

        // Middle shelf: personal storage baskets, folded crew jacket & small succulent pot
        group.add(boxAt([0.46, 0.26, 0.30], "offWhite", [-0.50, 0.80, 0.02], 0.018, ["bottom"]));
        group.add(boxAt([0.40, 0.12, 0.28], "blue", [0.06, 0.80, 0.02], 0.016, ["bottom"]));
        group.add(boxAt([0.36, 0.09, 0.26], "hull", [0.06, 0.92, 0.02], 0.014, ["bottom"]));
        group.add(boxAt([0.18, 0.14, 0.18], "white", [0.56, 0.80, 0.02], 0.014, ["bottom"]));
        group.add(boxAt([0.20, 0.14, 0.18], "leaf", [0.56, 0.94, 0.02], 0.018, ["bottom"]));

        // Bottom shelf: twin personal footlocker bins
        for (const bx of [-0.42, 0.42]) {
          group.add(boxAt([0.66, 0.34, 0.36], "hull", [bx, 0.10, 0.03], 0.02, ["bottom"]));
          group.add(boxAt([0.28, 0.045, 0.03], "cyan", [bx, 0.28, 0.215], 0.006));
        }
      } else {
        for (const shelfTop of [0.80, 1.42]) {
          for (const gx of [-0.54, 0, 0.54]) {
            group.add(boxAt([0.36, 0.28, 0.28], "offWhite", [gx, shelfTop, 0.01], 0.018));
            group.add(boxAt([0.22, 0.042, 0.035], "cyan", [gx, shelfTop + 0.16, 0.145], 0.006));
          }
        }
        group.add(boxAt([1.36, 0.26, 0.34], "hull", [0, 0.10, 0.03], 0.02, ["bottom"]));
      }
      return alignBaseCenter(group);
    },
  });
}
