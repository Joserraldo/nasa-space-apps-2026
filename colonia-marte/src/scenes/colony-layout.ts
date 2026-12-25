import { LOD, MathUtils, Mesh, type Object3D } from "three";
import type { DEM } from "../environment/dem";
import { terrainHeight, type Biome } from "../environment/terrain";
import { inventoryIds } from "../kit/inventory";
import { AIRLOCK_ENTRY_LODS } from "../kit/pieces/mars/airlock-entry";
import { buildColonyPaving, parseColonyPaving } from "../kit/pieces/mars/colony-street";
import { COLONY_BUILDING_LODS } from "../kit/pieces/mars/colony-building-details";
import { GREENHOUSE_LODS } from "../kit/pieces/mars/greenhouse";
import { LANDING_PAD_LODS } from "../kit/pieces/mars/landing-pad";
import { buildPlaza, plazaContains, plazaOutline } from "../kit/pieces/mars/colony-plaza";
import { coverSolarCells, lightHabitatInterior } from "./colony-environment";
import { vehicleDetailLevels } from "../kit/pieces/mars/rover-truck";
import { buildRoverTracks, parseRoverTracks } from "../kit/pieces/mars/rover-tracks";
import type { PieceRegistry } from "../kit/registry";
import { materials } from "../materials/shared";
import { ColonyGroup, countColonyTriangles, fuseColonyInfrastructure } from "./colony-batches";

export interface ColonyPlacementSpec {
  id: string;
  at: [number, number];
  yOffset?: number;
  rot?: number;
  params?: Record<string, unknown>;
  platform?: "base-district";
  districtConnector?: "arterial" | "hub";
}

interface ReservedArea {
  id: string;
  at: [number, number];
  size: [number, number];
  sublayout?: "base-district";
  rot?: number;
}

export interface ColonyViewSpec {
  id: string;
  label: string;
  position: [number, number, number];
  eyeHeight?: number;
  target: [number, number, number];
  fov: number;
}

export interface ColonyLayout {
  id: string;
  name: string;
  biome: Biome;
  environment: string;
  terrainSeed: number;
  flatPlatform?: boolean;
  placements: ColonyPlacementSpec[];
  reservations: Pick<ColonyPlacementSpec, "id" | "at" | "rot">[];
  reservedAreas: ReservedArea[];
  views: ColonyViewSpec[];
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isVec2 = (v: unknown): v is [number, number] =>
  Array.isArray(v) && v.length === 2 && v.every(n => typeof n === "number" && Number.isFinite(n));
const isVec3 = (v: unknown): v is [number, number, number] =>
  Array.isArray(v) && v.length === 3 && v.every(n => typeof n === "number" && Number.isFinite(n));

export function parseColonyLayout(input: unknown, registry?: PieceRegistry): ColonyLayout {
  if (!isObj(input)) throw new Error("Colony layout must be an object");
  if (typeof input.id !== "string" || !input.id.trim()) throw new Error("Colony layout requires id");
  if (typeof input.name !== "string" || !input.name.trim()) throw new Error("Colony layout requires name");
  if (input.biome !== "jezero" && input.biome !== "polar") throw new Error("Invalid colony biome");
  if (typeof input.environment !== "string" || !input.environment.trim()) {
    throw new Error("Colony layout requires environment");
  }
  const terrainSeed = typeof input.terrainSeed === "number" && Number.isInteger(input.terrainSeed)
    ? input.terrainSeed
    : (() => { throw new Error("Invalid terrainSeed"); })();

  if (!Array.isArray(input.placements) || input.placements.length === 0) {
    throw new Error("Colony layout requires placements");
  }
  const placements: ColonyPlacementSpec[] = input.placements.map(raw => {
    if (!isObj(raw) || typeof raw.id !== "string" || !inventoryIds.has(raw.id)) {
      throw new Error(`Invalid inventory piece ID: ${String(isObj(raw) ? raw.id : raw)}`);
    }
    if (!isVec2(raw.at)) throw new Error(`Invalid [x, z] coordinates on ${raw.id}`);
    const params = raw.params === undefined ? undefined : (isObj(raw.params) ? raw.params : (() => {
      throw new Error(`Invalid params on ${raw.id}`);
    })());
    if (registry) {
      const entry = registry.entries().find(e => e.id === raw.id);
      if (!entry) throw new Error(`Unregistered piece ID: ${raw.id}`);
      entry.parse(params ?? {});
    }
    const yOffset = raw.yOffset === undefined ? 0 : Number(raw.yOffset);
    const rot = raw.rot === undefined ? 0 : Number(raw.rot);
    return { id: raw.id, at: raw.at, yOffset, rot, ...(params ? { params } : {}) };
  });

  const slots = input.reservations ?? [];
  if (!Array.isArray(slots)) throw new Error("Invalid reserved slots");
  const reservations = slots.map(slot => {
    if (!isObj(slot) || typeof slot.id !== "string" || !inventoryIds.has(slot.id) || !isVec2(slot.at)) {
      throw new Error("Invalid reserved piece ID or coordinates");
    }
    if (slot.rot !== undefined && (typeof slot.rot !== "number" || !Number.isFinite(slot.rot))) {
      throw new Error("Invalid reserved piece rotation");
    }
    return { id: slot.id, at: slot.at, rot: slot.rot ?? 0 };
  });
  const areas = input.reservedAreas ?? [];
  if (!Array.isArray(areas)) throw new Error("Invalid reserved areas");
  const areaIds = new Set<string>();
  const reservedAreas = areas.map((area): ReservedArea => {
    if (!isObj(area) || typeof area.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(area.id) ||
      areaIds.has(area.id) || !isVec2(area.at) || !isVec2(area.size) || area.size.some(length => length <= 0)) {
      throw new Error("Invalid reserved area ID, coordinates, or dimensions");
    }
    if (area.sublayout !== undefined && (area.sublayout !== "base-district" || area.id !== area.sublayout ||
      typeof area.rot !== "number" || !Number.isFinite(area.rot))) {
      throw new Error("Invalid reserved district sublayout or rotation");
    }
    areaIds.add(area.id);
    return {
      id: area.id, at: area.at, size: area.size,
      ...(area.sublayout !== undefined ? { sublayout: area.sublayout, rot: area.rot as number } : {}),
    };
  });

  if (!Array.isArray(input.views) || input.views.length === 0) throw new Error("Colony layout requires views");
  const views: ColonyViewSpec[] = input.views.map(raw => {
    if (!isObj(raw) || typeof raw.id !== "string" || typeof raw.label !== "string" ||
      !isVec3(raw.position) || !isVec3(raw.target) || typeof raw.fov !== "number") {
      throw new Error("Invalid colony camera view");
    }
    const eyeHeight = raw.eyeHeight === undefined ? undefined : Number(raw.eyeHeight);
    return {
      id: raw.id, label: raw.label, position: raw.position, target: raw.target, fov: raw.fov,
      ...(eyeHeight !== undefined ? { eyeHeight } : {}),
    };
  });

  const flatPlatform = input.flatPlatform === undefined
    ? undefined
    : (typeof input.flatPlatform === "boolean" ? input.flatPlatform : (() => {
      throw new Error("Invalid flatPlatform");
    })());

  return {
    id: input.id,
    name: input.name,
    biome: input.biome,
    environment: input.environment,
    terrainSeed,
    ...(flatPlatform !== undefined ? { flatPlatform } : {}),
    placements,
    reservations,
    reservedAreas,
    views,
  };
}

const CARBON_LOD_STYLES = new Set(["depot", "workshop", "skylight", "skylightOpen"]);

export function computeFlatPlatformHeight(layout: ColonyLayout, dem?: DEM): number {
  const terrainOpts = { biome: layout.biome, seed: layout.terrainSeed, dem };
  let maxGround = terrainHeight(0, 0, terrainOpts);
  for (let x = -24; x <= 24; x += 6) {
    for (let z = -24; z <= 24; z += 6) {
      maxGround = Math.max(maxGround, terrainHeight(x, z, terrainOpts));
    }
  }
  return maxGround + 0.14;
}

function districtPlatformHeight(layout: ColonyLayout, sample: (x: number, z: number) => number): number | null {
  const pad = layout.placements.find(item => item.platform === "base-district" && item.params?.layout === "plaza");
  if (!pad) return null;
  const spec = parseColonyPaving(pad.params ?? {});
  if (spec.layout !== "plaza") return null;
  const boundary = plazaOutline(spec);
  const [width, depth] = spec.size;
  const angle = MathUtils.degToRad(pad.rot ?? 0);
  const c = Math.cos(angle), s = Math.sin(angle);
  const [cx, cz] = pad.at;
  let max = sample(cx, cz);
  const points = [...boundary];
  for (let x = -width / 2; x <= width / 2; x += 0.55) {
    for (let z = -depth / 2; z <= depth / 2; z += 0.55) {
      if (plazaContains(boundary, x, z)) points.push([x, z]);
    }
  }
  for (const [x, z] of points) max = Math.max(max, sample(cx + x * c + z * s, cz + z * c - x * s));
  return max + 0.018;
}

export function buildColonyGroup(layout: ColonyLayout, registry: PieceRegistry, dem?: DEM, environment = layout.environment) {
  const colony = new ColonyGroup();
  colony.name = `colony_${layout.id}`;
  const infrastructure: Object3D[] = [];
  const buildings = new Map<string, Object3D[]>();

  const terrainOpts = { biome: layout.biome, seed: layout.terrainSeed, dem };
  const standaloneY = layout.flatPlatform ? computeFlatPlatformHeight(layout, dem) : null;
  const districtY = districtPlatformHeight(layout, (x, z) => terrainHeight(x, z, terrainOpts));
  const plazaTopLift = 0.052;
  // Grade the parking bay and the truck with the same surface, blending into the plaza.
  const truck = layout.placements.find(p => p.id === "MV-01" && p.at[0] === -4.31 && p.at[1] === 29.02);
  const grade = truck ? terrainHeight(...truck.at, terrainOpts) : 0;
  const graded = (x: number, z: number) => {
    const ground = terrainHeight(x,z,terrainOpts);
    if (!truck || Math.abs(x-truck.at[0]) > 6 || Math.abs(z-truck.at[1]) > 6) return ground;
    const dx = x-truck.at[0], dz = z-truck.at[1];
    const edge = Math.max(Math.abs(dx*.848048-dz*.529919)-1.85, Math.abs(dx*.529919+dz*.848048)-3.42);
    return MathUtils.lerp(grade,ground,MathUtils.smoothstep(edge,0,1.25));
  };

  for (const item of layout.placements) {
    const flatY = item.platform ? districtY : standaloneY;
    const [cx, cz] = item.at;
    if (item.id === "MI-01" || item.id === "NX-03") {
      const angle = MathUtils.degToRad(item.rot ?? 0);
      const c = Math.cos(angle), s = Math.sin(angle);
      const ground = (x: number, z: number) => graded(cx + x * c + z * s, cz + z * c - x * s);
      if (item.id === "NX-03") {
        const tracks = buildRoverTracks(parseRoverTracks(item.params ?? {}), ground);
        tracks.position.set(cx, item.yOffset ?? 0, cz);
        tracks.rotation.y = angle;
        colony.detailedTriangles += countColonyTriangles(tracks);
        colony.add(tracks);
        continue;
      }
      const spec = parseColonyPaving(item.params ?? {});
      const heightFn = item.districtConnector === "arterial" && districtY !== null && spec.layout === "road"
        ? (() => {
          const end = spec.path.at(-1)!, prev = spec.path.at(-2)!;
          const bdx = prev[0] - end[0], bdz = prev[1] - end[1];
          const blen = Math.hypot(bdx, bdz) || 1;
          const ux = bdx / blen, uz = bdz / blen;
          return (x: number, z: number) => {
            const baseY = MathUtils.lerp(
              districtY + plazaTopLift - 0.06, ground(x, z), MathUtils.smoothstep(x, 0, 14),
            );
            // Smoothly ramp the arterial deck (0.146 m) down to meet the entrance plaza slab (0.052 m) flush at the curb.
            const dist = Math.hypot(x - end[0], z - end[1]);
            const back = (x - end[0]) * ux + (z - end[1]) * uz;
            const plazaRamp = (1 - MathUtils.smoothstep(back, 0.15, 4.8)) * (1 - MathUtils.smoothstep(dist, 5.5, 8.5));
            return baseY - 0.090 * plazaRamp;
          };
        })()
        : item.districtConnector === "hub" && spec.layout === "road"
        ? (x: number, z: number) => {
          // Tuck the hub branch -0.008 m under the arterial road inside the T-junction overlap so slabs never Z-fight.
          const tuck = 1 - MathUtils.smoothstep(Math.hypot(x, z), 2.0, 3.6);
          return ground(x, z) - 0.008 * tuck;
        }
        : flatY !== null && spec.layout === "plaza"
        ? (() => {
          const boundary = plazaOutline(spec);
          return (x: number, z: number) => {
            if (plazaContains(boundary, x, z)) return flatY;
            const wx = cx + x * c + z * s;
            const wz = cz + z * c - x * s;
            return Math.min(flatY, terrainHeight(wx, wz, terrainOpts));
          };
        })()
        : flatY !== null
          ? () => flatY + plazaTopLift - 0.06
          : ground;
      const paving = item.platform && flatY !== null && spec.layout === "plaza"
        ? buildPlaza({ ...spec, platformSkirt: false }, () => flatY, { grade: flatY, ground })
        : buildColonyPaving(spec, heightFn);
      if (flatY !== null && spec.layout === "road") {
        const soil = paving.getObjectByName("Graded regolith shoulders");
        if (soil) {
          if (soil instanceof Mesh) soil.geometry.dispose();
          paving.remove(soil);
        }
      }
      paving.position.set(cx, item.yOffset ?? 0, cz);
      paving.rotation.y = angle;
      colony.detailedTriangles += countColonyTriangles(paving);
      colony.add(paving);
      continue;
    }
    const piece = registry.build(item.id, item.params ?? {});
    if (environment === "AMB-06" && item.id === "MI-04") coverSolarCells(piece);
    if (environment === "AMB-08" && item.id === "MB-01") lightHabitatInterior(piece);
    colony.detailedTriangles += countColonyTriangles(piece);
    let groundY = flatY !== null && !item.id.startsWith("MT-")
      ? flatY + plazaTopLift
      : graded(cx, cz);
    if (item.id.startsWith("MT-")) {
      const footR = item.id === "MT-T06" ? 1.9 : item.id === "MT-T04" ? 1.0 : 0.7;
      groundY = Math.min(
        groundY,
        terrainHeight(cx + footR, cz, terrainOpts),
        terrainHeight(cx - footR, cz, terrainOpts),
        terrainHeight(cx, cz + footR, terrainOpts),
        terrainHeight(cx, cz - footR, terrainOpts),
      );
    }
    piece.position.set(cx, groundY + (item.yOffset ?? 0), cz);
    if (item.rot) piece.rotation.y = MathUtils.degToRad(item.rot);
    const isNewBuilding = ["MB-05", "MB-06", "MB-08", "MB-09"].includes(item.id);
    const isCarbon3Lod =
      ["MB-13", "MB-14", "NX-01", "MV-01", "MV-03", "MV-11"].includes(item.id) ||
      (item.id === "MB-10" && CARBON_LOD_STYLES.has(String(item.params?.style ?? "")));
    const detailLevels = item.id === "MI-07" ? LANDING_PAD_LODS : item.id === "NX-04" ? AIRLOCK_ENTRY_LODS
      : item.id === "MB-11" ? GREENHOUSE_LODS
      : isNewBuilding ? COLONY_BUILDING_LODS
      : isCarbon3Lod ? vehicleDetailLevels : null;
    if (detailLevels) {
      const lod = new LOD();
      lod.name = piece.name;
      lod.autoUpdate = false;
      lod.position.copy(piece.position);
      lod.rotation.copy(piece.rotation);
      piece.position.set(0, 0, 0);
      piece.rotation.set(0, 0, 0);
      lod.addLevel(piece, 0);
      // Reserve the detailed wheels and vents for nearby vehicles.
      const ranges = isNewBuilding ? [18, 33] : item.id.startsWith("MV-") ? [14, 26]
        : isCarbon3Lod ? [17, 28] : item.params?.principal ? [20, 36] : [18, 34];
      const keepParams = item.id === "NX-04" || isCarbon3Lod;
      for (const [index, detail] of detailLevels.slice(1).entries()) {
        const simplified = registry.build(item.id, keepParams ? { ...item.params, detail } : { detail });
        simplified.visible = false;
        lod.addLevel(simplified, ranges[index], 0.12);
      }
      colony.addLOD(lod);
    } else if (item.id.startsWith("MB-") || item.id.startsWith("MV-")) {
      const repeated = buildings.get(item.id) ?? [];
      repeated.push(piece);
      buildings.set(item.id, repeated);
    } else infrastructure.push(piece);
  }
  for (const pieces of buildings.values()) {
    const ranges = [16, 32] as const;
    if (pieces.length > 3) colony.addBuildings(pieces, ranges);
    else for (const piece of pieces) colony.addBuildings([piece], ranges);
  }
  colony.add(fuseColonyInfrastructure(infrastructure));
  colony.traverse(node => {
    if (node instanceof Mesh) {
      node.castShadow = node.material !== materials.M_glass && node.material !== materials.M_roverTracks &&
        node.parent?.name !== "MI-01 Paved colony platform";
      node.receiveShadow = true;
    }
  });
  return colony;
}
