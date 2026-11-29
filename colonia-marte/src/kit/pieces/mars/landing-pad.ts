import { BoxGeometry, Group, Mesh, PlaneGeometry, ShapeGeometry, Vector3 } from "three";
import { batchStatic } from "../../../core/batching";
import { materials } from "../../../materials/shared";
import { polygonRing, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import {
  alignBaseCenter, boxCenter, extrudedMesh, parseChoice, parseRecord, weldedColoredGeometry, type PaletteKey,
} from "../station/helpers";
import { instanceRunwayEdge, registerRunwayBeacon } from "./runway-beacon";

export const LANDING_PAD_LODS = ["near", "middle", "far"] as const;
type PadDetail = typeof LANDING_PAD_LODS[number];
const radius = 5.65;
const apothem = radius * Math.cos(Math.PI / 8);
export const LANDING_PAD_DECK_HEIGHT = 1.58;
const surface = LANDING_PAD_DECK_HEIGHT;
export const LANDING_PAD_CLEARANCE = 7.15;

function crossBrace(from: Vector3, to: Vector3, width: number) {
  const center = from.clone().lerp(to, 0.5);
  const delta = to.clone().sub(from);
  const brace = boxCenter([width, delta.length(), width], "darkGray", center.toArray(), 0.012);
  brace.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  return brace;
}

function paintedStripe(width: number, length: number, x: number, z: number, color: PaletteKey, lift = 0.002) {
  const plane = new PlaneGeometry(width, length);
  const mesh = new Mesh(weldedColoredGeometry(plane, color), materials.M_palette);
  plane.dispose();
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, surface + lift, z);
  return mesh;
}

function buildDeck(detail: PadDetail) {
  const deck = new Group();
  const frame = extrudedMesh(polygonShape(radius, 8), 0.29, 0.048, "darkGray", [0, surface - 0.23, 0]);
  const top = extrudedMesh(polygonShape(radius - 0.11, 8), 0.12, 0.021, "hull", [0, surface - 0.06, 0]);
  frame.rotation.x = top.rotation.x = -Math.PI / 2;
  deck.add(frame, top);
  const shape = new ShapeGeometry(polygonRing(radius - 0.36, radius - 0.47, 8));
  const outline = new Mesh(weldedColoredGeometry(shape, "gray"), materials.M_palette);
  shape.dispose();
  outline.rotation.x = -Math.PI / 2;
  outline.position.y = surface + 0.002;
  deck.add(outline);

  // Sintered-regolith thermal exhaust core + amber octagonal Mars touchdown ring (replaces Earth helipad "H")
  const blastCore = new ShapeGeometry(polygonShape(2.34, 8));
  const coreMesh = new Mesh(weldedColoredGeometry(blastCore, "darkGray"), materials.M_palette);
  blastCore.dispose();
  coreMesh.rotation.x = -Math.PI / 2;
  coreMesh.position.y = surface + 0.002;
  deck.add(coreMesh);

  const targetShape = new ShapeGeometry(polygonRing(2.74, 2.40, 8));
  const targetRing = new Mesh(weldedColoredGeometry(targetShape, "warning"), materials.M_palette);
  targetShape.dispose();
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = surface + 0.004;
  deck.add(targetRing);

  const innerShape = new ShapeGeometry(polygonRing(0.88, 0.66, 8));
  const innerRing = new Mesh(weldedColoredGeometry(innerShape, "offWhite"), materials.M_palette);
  innerShape.dispose();
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = surface + 0.005;
  deck.add(innerRing);

  // 4 cardinal orbital approach alignment bars (N/S/E/W)
  deck.add(
    paintedStripe(0.18, 0.86, 0, -3.22, "offWhite", 0.004),
    paintedStripe(0.18, 0.86, 0, 3.22, "offWhite", 0.004),
    paintedStripe(0.86, 0.18, -3.22, 0, "offWhite", 0.004),
    paintedStripe(0.86, 0.18, 3.22, 0, "offWhite", 0.004),
  );
  if (detail !== "near") return deck;
  for (const offset of [-3.75, -2.50, 2.50, 3.75]) {
    const length = 2 * Math.min(apothem - 0.55, apothem * Math.SQRT2 - 0.76 - Math.abs(offset));
    deck.add(
      paintedStripe(0.036, length, offset, 0, "darkGray"),
      paintedStripe(length, 0.036, 0, offset, "darkGray", 0.003),
    );
  }
  // Compact cryogenic LOX/CH4 fueling umbilical manifold + thermal hood tucked clear of touchdown ring & +Z stair
  deck.add(
    boxCenter([0.52, 0.84, 0.36], "offWhite", [-3.65, surface + 0.42, -2.25], 0.04),
    boxCenter([0.62, 0.10, 0.48], "darkGray", [-3.65, surface + 0.92, -2.25], 0.02),
    boxCenter([0.42, 0.06, 0.08], "cyan", [-3.65, surface + 0.72, -2.05], 0.012),
    boxCenter([0.74, 0.14, 0.54], "darkGray", [-3.65, surface + 0.07, -2.25], 0.02),
  );
  // 7 angled perimeter supersonic-plume / regolith-ejecta blast deflectors on non-stair edges (NASA KSC pad physics, 12 tris each)
  const shieldRaw = new BoxGeometry(3.55, 0.34, 0.12);
  const shieldGeo = weldedColoredGeometry(shieldRaw, "darkGray");
  shieldRaw.dispose();
  for (let i = 0; i < 8; i++) {
    const edgeAngle = i * Math.PI / 4;
    // Skip the +Z edge (i = 2 -> sin = +1, cos = 0) where the crew access stair mounts
    if (i === 2) continue;
    const nx = Math.cos(edgeAngle), nz = Math.sin(edgeAngle);
    const shield = new Mesh(shieldGeo, materials.M_palette);
    shield.position.set(nx * (apothem - 0.10), surface + 0.14, nz * (apothem - 0.10));
    shield.rotation.order = "YXZ";
    shield.rotation.y = Math.atan2(nx, nz);
    shield.rotation.x = -0.58; // tilted outward ~33 deg to deflect horizontal rocket plume upward
    deck.add(shield);
  }
  return deck;
}

function buildSupport(detail: PadDetail) {
  const frame = new Group();
  const point = (i: number, y: number) => {
    const angle = Math.PI / 8 + i * Math.PI / 4;
    return new Vector3(Math.cos(angle) * (radius - 0.33), y, Math.sin(angle) * (radius - 0.33));
  };
  for (let i = 0; i < 8; i++) {
    const base = point(i, 0.08);
    frame.add(boxCenter([0.40, 1.39, 0.40], "darkGray", [base.x, 0.69, base.z], 0.04));
    if (detail === "far") continue;
    const next = i + 1;
    frame.add(crossBrace(base, point(next, 1.25), 0.15));
    if (detail === "near") frame.add(crossBrace(point(next, 0.085), point(i, 1.25), 0.13));
  }
  return frame;
}

function buildStair(detail: PadDetail) {
  const stair = new Group();
  const steps = 8, going = 0.30, rise = 0.19;
  const topZ = apothem - 0.08;
  const toeZ = topZ + going * steps;
  for (const side of [-1, 1]) {
    const x = side * 0.63;
    stair.add(crossBrace(new Vector3(x, 0.10, toeZ), new Vector3(x, surface - 0.08, topZ), 0.14));
    if (detail === "far") continue;
    const handTop = new Vector3(x, surface + 0.89, topZ);
    const handBottom = new Vector3(x, 1.08, toeZ - 0.27);
    stair.add(crossBrace(handBottom, handTop, 0.060));
    for (const t of [0, 0.5, 1]) {
      const post = handTop.clone().lerp(handBottom, t);
      stair.add(boxCenter([0.065, 0.93, 0.065], "darkGray", [post.x, post.y - 0.46, post.z], 0.009));
    }
  }
  if (detail === "near") {
    for (let step = 0; step < steps; step++) {
      stair.add(boxCenter([1.33, 0.115, 0.30], "gray", [0, 0.19 + (steps - step - 1) * rise, topZ + (step + 0.5) * going]));
    }
  } else {
    const incline = boxCenter([1.33, 0.12, Math.hypot(going * steps, rise * steps)], "gray",
      [0, surface / 2 + 0.03, (topZ + toeZ) / 2]);
    incline.rotation.x = Math.atan2(rise, going);
    stair.add(incline);
  }
  return stair;
}

export function registerLandingPad(registry: PieceRegistry): void {
  registerRunwayBeacon(registry);
  registry.register<{ detail: PadDetail; edgeLights: boolean }>("MI-07", {
    parse: input => {
      const { detail, edgeLights = false } = parseRecord(input, ["detail", "edgeLights"]);
      if (typeof edgeLights !== "boolean") throw new Error("edgeLights must be a boolean");
      return { detail: parseChoice(detail, LANDING_PAD_LODS, "near"), edgeLights };
    },
    variants: { near: { detail: "near", edgeLights: false }, lit: { detail: "near", edgeLights: true } },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail, edgeLights }) => {
      const pad = new Group();
      pad.add(buildDeck(detail), buildSupport(detail), buildStair(detail));
      const batch = batchStatic(pad);
      if (edgeLights && detail === "near") batch.add(instanceRunwayEdge(registry, apothem, surface));
      return alignBaseCenter(batch);
    },
  });
}
