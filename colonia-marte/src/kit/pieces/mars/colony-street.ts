import { PlaneGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, parseRecord } from "../station/helpers";
import { fusedParts, location, repeatMesh } from "./transit-details";
import { buildPlaza, plazaContains, plazaOutline, type Plaza } from "./colony-plaza";

type Point = [number, number];
type Height = (x: number, z: number) => number;
interface Street { layout: "road"; path: Point[]; access?: Point[]; junctions?: Point[] }
interface Section { center: Vector2; lateral: Vector2 }
type Band = [offset: number, height: number];

const halfWidth = 2;
const footwayHalfWidth = 0.53;
const shoulderWidth = 0.62;
const deckHeight = 0.115;
const edgeLight = 1.83;
const standard: Point[] = [[0, -3], [0, 3]];

function parsePath(path: unknown): Point[] {
  if (!Array.isArray(path) || path.length < 2 || path.length > 32 ||
    !path.every(point => Array.isArray(point) && point.length === 2 &&
      point.every(value => typeof value === "number" && Number.isFinite(value)))) {
    throw new Error("Street path must have 2–32 finite local [x, z] waypoints");
  }
  if (path.some((point, i) => i && Math.hypot(point[0] - path[i - 1][0], point[1] - path[i - 1][1]) < 0.55)) {
    throw new Error("Street waypoints must be at least 0.55 m apart");
  }
  return path;
}

function parsePoints(points: unknown): Point[] {
  if (!Array.isArray(points) || points.length > 16 ||
    !points.every(point => Array.isArray(point) && point.length === 2 &&
      point.every(value => typeof value === "number" && Number.isFinite(value)))) {
    throw new Error("Junction points must be finite local [x, z] pairs");
  }
  return points as Point[];
}

export function parseStreet(input: unknown): Street {
  const { layout = "road", path = standard, access, junctions } = parseRecord(input, ["layout", "path", "access", "junctions"]);
  if (layout !== "road") throw new Error("Street layout must be road");
  return {
    layout,
    path: parsePath(path),
    ...(access === undefined ? {} : { access: parsePath(access) }),
    ...(junctions === undefined ? {} : { junctions: parsePoints(junctions) }),
  };
}

export function parseColonyPaving(input: unknown): Street | Plaza {
  if (!input || typeof input !== "object" || !("layout" in input) || input.layout !== "plaza") {
    return parseStreet(input);
  }
  const { size, lanes = [], outline, platformSkirt, grates, markings } = parseRecord(
    input,
    ["layout", "size", "lanes", "outline", "platformSkirt", "grates", "markings"],
  );
  if (!Array.isArray(size) || size.length !== 2 ||
    !size.every(value => typeof value === "number" && Number.isFinite(value) && value >= 2 && value <= 84)) {
    throw new Error("Plaza size must be a [width, depth] from 2 to 84 metres");
  }
  if (!Array.isArray(lanes) || lanes.length > 36) throw new Error("Invalid plaza lanes");
  const spec: Plaza = { layout: "plaza", size: [size[0], size[1]], lanes: lanes.map(parsePath) };
  if (platformSkirt !== undefined) {
    if (typeof platformSkirt !== "boolean") throw new Error("Invalid platformSkirt");
    spec.platformSkirt = platformSkirt;
  }
  if (grates !== undefined) {
    if (
      !Array.isArray(grates) ||
      !grates.every(
        g =>
          Array.isArray(g) &&
          (g.length === 2 || g.length === 3) &&
          g.every(n => typeof n === "number" && Number.isFinite(n)),
      )
    ) {
      throw new Error("Invalid plaza grates");
    }
    spec.grates = grates as [number, number, number?][];
  }
  if (markings !== undefined) {
    if (!Array.isArray(markings)) throw new Error("Invalid plaza markings");
    spec.markings = markings.map(m => {
      const rec = parseRecord(m, ["at", "rot", "kind"]);
      if (
        !Array.isArray(rec.at) ||
        rec.at.length !== 2 ||
        !rec.at.every(n => typeof n === "number" && Number.isFinite(n))
      ) {
        throw new Error("Invalid plaza marking coordinates");
      }
      const kind = rec.kind === undefined ? "arrow" : rec.kind;
      if (kind !== "arrow" && kind !== "pad") throw new Error("Invalid plaza marking kind");
      const rot = rec.rot === undefined ? 0 : Number(rec.rot);
      return { at: [rec.at[0], rec.at[1]], rot, kind };
    });
  }
  if (outline !== undefined) {
    const points = parsePath(outline);
    if (points.length < 3 || new Set(points.map(point => point.join(","))).size !== points.length ||
      points.some(([x, z]) => Math.abs(x) > size[0] / 2 || Math.abs(z) > size[1] / 2)) {
      throw new Error("Invalid plaza outline");
    }
    spec.outline = points;
  }
  const boundary = plazaOutline(spec);
  for (const path of spec.lanes) for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], [endX, endZ] = path[i];
    const steps = Math.ceil(Math.hypot(endX - x, endZ - z) / 0.4);
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      if (!plazaContains(boundary, x + (endX - x) * t, z + (endZ - z) * t)) {
        throw new Error("Plaza lanes must stay within the curb");
      }
    }
  }
  return spec;
}

export function buildColonyPaving(spec: Street | Plaza, height?: Height) {
  return spec.layout === "plaza" ? buildPlaza(spec, height) : buildStreet(spec, height);
}

function rightOf(tangent: Vector2) {
  return new Vector2(tangent.y, -tangent.x);
}

/** Sample circular fillets and the straight tangents between them. */
export function streetSections(path: readonly Point[], radius = 3.3): Section[] {
  const points = path.map(point => new Vector2(...point));
  const directions = points.slice(1).map((end, i) => end.clone().sub(points[i]).normalize());
  const turns = points.map((_, i) => {
    if (i === 0 || i === points.length - 1) return { angle: 0, trim: 0 };
    const from = directions[i - 1], to = directions[i];
    const angle = Math.atan2(from.cross(to), from.dot(to));
    return { angle, trim: radius * Math.tan(Math.abs(angle) / 2) };
  });
  const sections: Section[] = [];
  for (const [i, direction] of directions.entries()) {
    const start = points[i].clone().addScaledVector(direction, turns[i].trim);
    const end = points[i + 1].clone().addScaledVector(direction, -turns[i + 1].trim);
    const length = points[i].distanceTo(points[i + 1]) - turns[i].trim - turns[i + 1].trim;
    if (length < 0.025) throw new Error(`Street leg ${i + 1} is too short for its tangent fillets`);
    const cells = Math.ceil(length / 0.94);
    const lateral = rightOf(direction);
    for (let j = 0; j < cells; j++) sections.push({ center: start.clone().lerp(end, j / cells), lateral });
    const { angle } = turns[i + 1];
    if (Math.abs(angle) > 1e-5) {
      const center = end.clone().addScaledVector(lateral, -Math.sign(angle) * radius);
      const pieces = Math.ceil(Math.abs(angle) / (Math.PI / 32));
      for (let j = 0; j < pieces; j++) {
        const rotation = angle * j / pieces;
        sections.push({
          center: end.clone().rotateAround(center, rotation),
          lateral: lateral.clone().rotateAround(new Vector2(), rotation),
        });
      }
    }
  }
  sections.push({ center: points.at(-1)!, lateral: rightOf(directions.at(-1)!) });
  return sections;
}

export function streetClearance({ path, access }: Street) {
  return [
    ...streetSections(path).map(({ center }) => ({ center, radius: halfWidth + shoulderWidth + 0.08 })),
    ...(access ? streetSections(access, 0.85).map(({ center }) => ({ center, radius: 0.74 })) : []),
  ];
}

function ribbon(sections: readonly Section[], bands: readonly Band[], height: Height) {
  const positions: number[] = [], indices: number[] = [];
  for (const { center, lateral } of sections) for (const [offset, elevation] of bands) {
    const { x, y: z } = center.clone().addScaledVector(lateral, offset);
    positions.push(x, height(x, z) + elevation, z);
  }
  const width = bands.length;
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < width - 1; j++) {
    const a = i * width + j, b = a + width;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function curbShell(
  shell: Group,
  sections: Section[],
  width: number,
  edge: number,
  height: Height,
  junctions: readonly Point[] = [],
) {
  const curbHeight: Height = junctions.length
    ? (x, z) => {
      let minDist = Infinity;
      for (const [jx, jz] of junctions) minDist = Math.min(minDist, Math.hypot(x - jx, z - jz));
      if (minDist >= 2.25) return height(x, z);
      const t = minDist <= 1.55 ? 1 : (2.25 - minDist) / 0.70;
      const dip = -0.022 * t * t * (3 - 2 * t);
      return height(x, z) + dip;
    }
    : height;

  // Separate left/right architectural concrete curb rails so curb geometry never spans underneath slabs or Z-fights curves.
  const leftCurb = ribbon(sections, [
    [-width - 0.008, -0.14], [-width, deckHeight - 0.027], [-width + 0.055, deckHeight],
    [-edge - 0.018, deckHeight], [-edge - 0.004, deckHeight - 0.022],
  ], curbHeight);
  const rightCurb = ribbon(sections, [
    [edge + 0.004, deckHeight - 0.022], [edge + 0.018, deckHeight],
    [width - 0.055, deckHeight], [width, deckHeight - 0.027], [width + 0.008, -0.14],
  ], curbHeight);
  const curbsMerged = mergeGeometries([leftCurb, rightCurb])!;
  leftCurb.dispose();
  rightCurb.dispose();
  const curbGeo = coloredGeometry(curbsMerged, "darkGray");
  curbsMerged.dispose();
  const curbColor = curbGeo.getAttribute("color");
  for (let i = 0; i < curbColor.count; i++) curbColor.setXYZ(i, 0.48, 0.50, 0.54);
  shell.add(new Mesh(curbGeo, materials.M_palette));

  // The same contour follows the grade through turns. Seams live in the surface shader.
  const surface = ribbon(sections, [-1, -0.5, 0, 0.5, 1].map(t =>
    [t * (edge + 0.008), deckHeight + 0.031] as Band), height);
  const pavement = coloredGeometry(surface, "gray");
  const tint = pavement.getAttribute("color");
  for (let i = 0; i < tint.count; i++) tint.setXYZ(i, 0.36, 0.38, 0.42);
  surface.dispose();
  shell.add(new Mesh(pavement, materials.M_palette));
}

function shoulders(sections: Section[], width: number, bank: number, height: Height) {
  return [-1, 1].map(side => {
    const bands: Band[] = [[side * (width - 0.015), 0.086], [side * (width + bank * 0.52), 0.045],
      [side * (width + bank), -0.035]];
    const geometry = ribbon(sections, bands.sort(([a], [b]) => a - b), height);
    geometry.setAttribute("iceMask", new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count), 1));
    return geometry;
  });
}

function edgeDashes(sections: Section[], height: Height, junctions: readonly Point[] = []) {
  const dashes = [];
  // March along centerline at exact 1.18 m plaza lane cadence so left & right dashes stay symmetrically paired across curves.
  let next = 0.62;
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], b = sections[i + 1];
    const span = a.center.distanceTo(b.center);
    if (span < 1e-5) continue;
    while (next < span) {
      const t = next / span;
      const center = a.center.clone().lerp(b.center, t);
      const lateral = a.lateral.clone().lerp(b.lateral, t).normalize();
      const dirX = b.center.x - a.center.x, dirZ = b.center.y - a.center.y;
      for (const side of [-1, 1]) {
        const x = center.x + lateral.x * side * edgeLight;
        const z = center.y + lateral.y * side * edgeLight;
        if (junctions.some(([jx, jz]) => Math.hypot(x - jx, z - jz) < 2.45)) continue;
        const up = new Vector3(height(x - 0.05, z) - height(x + 0.05, z), 0.1,
          height(x, z - 0.05) - height(x, z + 0.05)).normalize();
        const ahead = new Vector3(dirX, 0, dirZ).projectOnPlane(up).normalize();
        const light = location(x, height(x, z) + deckHeight + 0.010, z);
        light.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(ahead), up, ahead));
        dashes.push(light);
      }
      next += 1.18;
    }
    next -= span;
  }
  return dashes;
}

export function buildStreet({ path, access, junctions }: Omit<Street, "layout">, height: Height = () => 0) {
  const sections = streetSections(path);
  const shell = new Group();
  curbShell(shell, sections, halfWidth, 1.65, height, junctions);
  const banks = shoulders(sections, halfWidth, shoulderWidth, height);
  if (access) {
    const apron = streetSections(access, 0.85);
    curbShell(shell, apron, footwayHalfWidth, 0.45, height);
    banks.push(...shoulders(apron, footwayHalfWidth, 0.12, height));
  }
  const lens = new Mesh(coloredGeometry(new PlaneGeometry(0.068, 0.40).rotateX(-Math.PI / 2), "cyan"), materials.M_palette);
  const street = fusedParts("MI-01 Colony street", shell, true,
    [repeatMesh(lens, "Recessed lane dashes", edgeDashes(sections, height, junctions))]);
  const compactedSoil = new Mesh(mergeGeometries(banks)!, materials.M_terrain);
  compactedSoil.name = "Graded regolith shoulders";
  street.add(compactedSoil);
  banks.forEach(bank => bank.dispose());
  return street;
}

export function registerColonyStreet(registry: PieceRegistry) {
  registry.register("MI-01", {
    parse: parseColonyPaving,
    variants: {
      standard: { layout: "road", path: standard },
      plaza: { layout: "plaza", size: [4.5, 4.5], lanes: [[[-1.22, -1.80], [-1.22, 1.80]]] },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: spec => alignBaseCenter(buildColonyPaving(spec)),
  });
}
