import {
  Color,
  Group,
  InstancedMesh,
  LOD,
  MathUtils,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Camera,
  type Material,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { DEM } from "../environment/dem";
import type { RockExclusionZone } from "../environment/rock-scatter";
import { terrainHeight } from "../environment/terrain";
import { plazaContains, plazaOutline, type Plaza } from "../kit/pieces/mars/colony-plaza";
import { buildColonyPaving, parseColonyPaving, streetClearance } from "../kit/pieces/mars/colony-street";
import { vehicleDetailLevels, type VehicleDetail } from "../kit/pieces/mars/rover-truck";
import { buildRoverTracks, parseRoverTracks } from "../kit/pieces/mars/rover-tracks";
import { boxCenter } from "../kit/pieces/station/helpers";
import type { PieceRegistry } from "../kit/registry";
import { paletteUV } from "../materials/atlas";
import { materials } from "../materials/shared";
import { countColonyTriangles } from "./colony-batches";
import type { ColonyLayout, ColonyPlacementSpec } from "./colony-layout";

export interface ZoneRenderStats {
  zoneCalls: number;
  zoneTriangles: number;
  instancedBatches: number;
  lodGroups: number;
}

export class ColonyZoneGroup extends Group {
  readonly lods: LOD[] = [];
  detailedTriangles = 0;
  padHeight = 0;

  addLOD(lod: LOD): void {
    this.lods.push(lod);
    this.add(lod);
  }

  updateLods(camera: Camera): boolean {
    let changed = false;
    for (const lod of this.lods) {
      const prev = lod.getCurrentLevel();
      lod.update(camera);
      if (lod.getCurrentLevel() !== prev) changed = true;
    }
    return changed;
  }

  dispose(): void {
    this.traverse(node => {
      if (node instanceof InstancedMesh) node.dispose();
      else if (node instanceof Mesh) node.geometry.dispose();
    });
  }
}

export function inspectZoneRenderStats(root: ColonyZoneGroup): ZoneRenderStats {
  let zoneCalls = 0;
  let zoneTriangles = 0;
  let instancedBatches = 0;

  const walk = (node: Object3D) => {
    if (!node.visible) return;
    if (node instanceof Mesh) {
      zoneCalls += 1;
      const idx = node.geometry.index?.count ?? node.geometry.getAttribute("position").count;
      const mult = node instanceof InstancedMesh ? node.count : 1;
      if (node instanceof InstancedMesh) instancedBatches += 1;
      zoneTriangles += (idx / 3) * mult;
    }
    for (const child of node.children) walk(child);
  };
  walk(root);

  return {
    zoneCalls,
    zoneTriangles,
    instancedBatches,
    lodGroups: root.lods.length,
  };
}

interface PlazaSurface {
  cx: number;
  cz: number;
  cos: number;
  sin: number;
  boundary: [number, number][];
  flatY: number;
}

function detectPlazaSurfaces(
  layout: ColonyLayout,
  sampleTerrain: (x: number, z: number) => number,
): PlazaSurface[] {
  const surfaces: PlazaSurface[] = [];
  for (const item of layout.placements) {
    if (item.id !== "MI-01") continue;
    const spec = parseColonyPaving(item.params ?? {});
    if (spec.layout !== "plaza") continue;
    const boundary = plazaOutline(spec);
    const [width, depth] = spec.size;
    const angle = MathUtils.degToRad(item.rot ?? 0);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const [cx, cz] = item.at;
    let maxGround = sampleTerrain(cx, cz);
    for (const [lx, lz] of boundary) {
      maxGround = Math.max(maxGround, sampleTerrain(cx + lx * cos + lz * sin, cz + lz * cos - lx * sin));
    }
    for (let x = -width / 2; x <= width / 2; x += 2.0) {
      for (let z = -depth / 2; z <= depth / 2; z += 2.0) {
        if (plazaContains(boundary, x, z)) {
          maxGround = Math.max(maxGround, sampleTerrain(cx + x * cos + z * sin, cz + z * cos - x * sin));
        }
      }
    }
    surfaces.push({ cx, cz, cos, sin, boundary, flatY: maxGround + 0.14 });
  }
  return surfaces;
}

function findContainingPlaza(surfaces: readonly PlazaSurface[], wx: number, wz: number): PlazaSurface | null {
  for (const surf of surfaces) {
    const dx = wx - surf.cx;
    const dz = wz - surf.cz;
    // Inverse rotation from world `(wx, wz)` into local plaza `(lx, lz)`
    const lx = dx * surf.cos - dz * surf.sin;
    const lz = dx * surf.sin + dz * surf.cos;
    if (plazaContains(surf.boundary, lx, lz)) return surf;
  }
  return null;
}

function upgradeZonePlazaDeck(paving: Group, spec: Plaza, flatY: number): void {
  const terrainChildren: Mesh[] = [];
  let paletteMesh: Mesh | null = null;
  let slabInst: InstancedMesh | null = null;

  for (const child of paving.children) {
    if (child instanceof InstancedMesh && child.name.includes("slab")) {
      slabInst = child;
    } else if (!(child instanceof InstancedMesh) && child instanceof Mesh && child.material === materials.M_terrain) {
      terrainChildren.push(child);
    } else if (!(child instanceof InstancedMesh) && child instanceof Mesh && child.material === materials.M_palette) {
      paletteMesh = child;
    }
  }

  for (const tc of terrainChildren) {
    paving.remove(tc);
    tc.geometry.dispose();
  }

  // 1. Upgrade `slabs` InstancedMesh to sleek V3 cool slate-gray with subtle 2x2 (`~2.84 m`) super-plate modulation
  if (slabInst) {
    slabInst.geometry = slabInst.geometry.clone();
    const paint = slabInst.geometry.getAttribute("color");
    const pos = slabInst.geometry.getAttribute("position");
    for (let i = 0; i < paint.count; i++) {
      const isTop = pos.getY(i) > 0.022;
      paint.setXYZ(i, isTop ? 0.40 : 0.34, isTop ? 0.44 : 0.37, isTop ? 0.50 : 0.43);
    }
    paint.needsUpdate = true;

    const m = new Matrix4();
    const lightPlate = new Color(1.03, 1.04, 1.05);
    const midPlate = new Color(0.97, 0.98, 1.01);
    const techPlate = new Color(0.90, 0.92, 0.96);
    for (let i = 0; i < slabInst.count; i++) {
      slabInst.getMatrixAt(i, m);
      const sx = Math.floor((m.elements[12] + 64) / 2.84);
      const sz = Math.floor((m.elements[14] + 64) / 2.84);
      const mod = ((sx * 7 + sz * 13) & 3);
      slabInst.setColorAt(i, mod === 0 ? techPlate : mod === 1 ? lightPlate : midPlate);
    }
    if (slabInst.instanceColor) slabInst.instanceColor.needsUpdate = true;
  }

  // 2. Soften harsh black joints to subtle cool-slate seam & merge a grounded retaining skirt + front entry ramp (`0` extra calls!)
  if (paletteMesh) {
    const baseGeo = paletteMesh.geometry.clone();
    const uv = baseGeo.getAttribute("uv");
    const col = baseGeo.getAttribute("color");
    const [blkU, blkV] = paletteUV("black");
    const [drkU, drkV] = paletteUV("darkGray");
    if (uv && col) {
      for (let i = 0; i < uv.count; i++) {
        if (Math.abs(uv.getX(i) - blkU) < 1e-4 && Math.abs(uv.getY(i) - blkV) < 1e-4) {
          uv.setXY(i, drkU, drkV);
          col.setXYZ(i, 0.46, 0.50, 0.57);
        }
      }
      uv.needsUpdate = true;
      col.needsUpdate = true;
    }

    const extras: BufferGeometry[] = [baseGeo];
    const outline = plazaOutline(spec);
    let maxZ = -Infinity;
    for (const [, oz] of outline) if (oz > maxZ) maxZ = oz;

    // Grounded perimeter retaining plinth along every edge so the deck seats deeply into sloped terrain (`-0.68 m`)
    const plinthStepTpl = boxCenter([1.0, 0.68, 0.28], "darkGray", [0, 0, 0], 0.02);
    const copingTpl = boxCenter([1.0, 0.09, 0.24], "hull", [0, 0, 0], 0.018);
    for (let i = 0; i < outline.length; i++) {
      const [ax, az] = outline[i];
      const [bx, bz] = outline[(i + 1) % outline.length];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const yaw = Math.atan2(dx, dz) + Math.PI / 2;

      const gPlinth = plinthStepTpl.geometry.clone();
      gPlinth.scale(len + 0.16, 1, 1);
      gPlinth.rotateY(yaw);
      gPlinth.translate(mx, flatY - 0.30, mz);
      extras.push(gPlinth);

      const gCoping = copingTpl.geometry.clone();
      gCoping.scale(len + 0.20, 1, 1);
      gCoping.rotateY(yaw);
      gCoping.translate(mx, flatY + 0.048, mz);
    extras.push(gCoping);
    }

    // Sloped grooved access ramp on the `+Z` front edge (matching `v3-t016.40.jpg` & `v3-t040.00.jpg` deck ramps!)
    if (Number.isFinite(maxZ)) {
      const rampW = Math.min(4.4, spec.size[0] * 0.26);
      const rampLen = 2.35;
      const rampPitch = 0.26;
      const rz = maxZ + rampLen * 0.44;
      const ry = flatY - 0.24;

      const rampDeck = boxCenter([rampW, 0.14, rampLen], "hull", [0, 0, 0], 0.025).geometry.clone();
      rampDeck.rotateX(rampPitch);
      rampDeck.translate(0, ry, rz);
      extras.push(rampDeck);

      for (const sx of [-1, 1] as const) {
        const rail = boxCenter([0.16, 0.24, rampLen + 0.08], "darkGray", [0, 0, 0], 0.02).geometry.clone();
        rail.rotateX(rampPitch);
        rail.translate(sx * (rampW / 2 + 0.06), ry + 0.05, rz);
        extras.push(rail);

        const led = boxCenter([0.055, 0.035, rampLen - 0.24], "cyan", [0, 0, 0], 0.006).geometry.clone();
        led.rotateX(rampPitch);
        led.translate(sx * (rampW / 2 - 0.08), ry + 0.165, rz);
        extras.push(led);
      }

      for (let t = -3; t <= 3; t++) {
        const tread = boxCenter([rampW - 0.46, 0.03, 0.10], "darkGray", [0, 0, 0], 0.006).geometry.clone();
        tread.translate(0, 0.075, t * 0.28);
        tread.rotateX(rampPitch);
        tread.translate(0, ry, rz);
        extras.push(tread);
      }
    }

    const merged = mergeGeometries(extras);
    for (const g of extras) g.dispose();
    if (merged) {
      paletteMesh.geometry.dispose();
      paletteMesh.geometry = merged;
    }
  }
}

function canonicalParamsKey(params: Record<string, unknown> | undefined): string {
  if (!params) return "{}";
  const entries = Object.entries(params)
    .filter(([k]) => k !== "detail")
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(Object.fromEntries(entries));
}

function pieceSupportsDetail(registry: PieceRegistry, id: string, baseParams: Record<string, unknown>): boolean {
  const entry = registry.entries().find(e => e.id === id);
  if (!entry) return false;
  try {
    entry.parse({ ...baseParams, detail: "middle" });
    return true;
  } catch {
    return false;
  }
}

function seatedGroundHeight(
  item: ColonyPlacementSpec,
  sampleTerrain: (x: number, z: number) => number,
): number {
  const [cx, cz] = item.at;
  const center = sampleTerrain(cx, cz);
  const footR = item.id === "NX-07" ? 1.75
    : item.id === "NX-06" ? 1.35
    : item.id === "NX-09" ? 1.50
    : item.id.startsWith("MT-") ? 1.20
    : 0.55;
  const minAround = Math.min(
    center,
    sampleTerrain(cx + footR, cz),
    sampleTerrain(cx - footR, cz),
    sampleTerrain(cx, cz + footR),
    sampleTerrain(cx, cz - footR),
  );
  // Clamp slope sinkage so structures seat cleanly without burying upper superstructure
  return Math.max(center - 0.18, minAround);
}

interface MeshTemplate {
  geometry: BufferGeometry;
  material: Material;
  localMatrix: Matrix4;
  extent: number;
}

function extractMeshTemplates(prototype: Object3D): MeshTemplate[] {
  prototype.updateWorldMatrix(true, true);
  const out: MeshTemplate[] = [];
  const size = new Vector3();
  const scale = new Vector3();
  prototype.traverseVisible(node => {
    if (!(node instanceof Mesh)) return;
    if (Array.isArray(node.material)) throw new Error(`Multi-material mesh unsupported in zone batch: ${node.name}`);
    node.geometry.computeBoundingBox();
    node.geometry.boundingBox!.getSize(size).multiply(node.getWorldScale(scale));
    out.push({
      geometry: node.geometry,
      material: node.material,
      localMatrix: node.matrixWorld.clone(),
      extent: Math.max(size.x, size.y, size.z),
    });
  });
  return out;
}

function buildLevelBatch(templates: readonly MeshTemplate[], instanceMatrices: readonly Matrix4[]): Group {
  const level = new Group();
  const byMat = new Map<Material, MeshTemplate[]>();
  for (const tpl of templates) {
    const list = byMat.get(tpl.material) ?? [];
    list.push(tpl);
    byMat.set(tpl.material, list);
  }

  const worldMat = new Matrix4();
  for (const [material, tpls] of byMat) {
    if (instanceMatrices.length >= 2) {
      // Merge same-material submeshes of one prototype if needed, then emit 1 GPU InstancedMesh!
      let sharedGeo: BufferGeometry;
      let subLocal = new Matrix4();
      if (tpls.length === 1) {
        sharedGeo = tpls[0].geometry;
        subLocal = tpls[0].localMatrix;
      } else {
        const parts = tpls.map(t => t.geometry.clone().applyMatrix4(t.localMatrix));
        const merged = mergeGeometries(parts);
        for (const p of parts) p.dispose();
        if (!merged) throw new Error(`Failed merging prototype submeshes for ${material.name}`);
        sharedGeo = merged;
      }
      const inst = new InstancedMesh(sharedGeo, material, instanceMatrices.length);
      instanceMatrices.forEach((instMat, idx) => {
        worldMat.multiplyMatrices(instMat, subLocal);
        inst.setMatrixAt(idx, worldMat);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      inst.castShadow = material !== materials.M_glass && material !== materials.M_roverTracks;
      inst.receiveShadow = true;
      level.add(inst);
    } else {
      const m0 = instanceMatrices[0];
      const copies = tpls.map(t => {
        worldMat.multiplyMatrices(m0, t.localMatrix);
        return t.geometry.clone().applyMatrix4(worldMat);
      });
      const merged = copies.length === 1 ? copies[0] : mergeGeometries(copies);
      if (copies.length > 1) for (const c of copies) c.dispose();
      if (!merged) throw new Error(`Failed merging singleton zone mesh for ${material.name}`);
      const mesh = new Mesh(merged, material);
      mesh.castShadow = material !== materials.M_glass && material !== materials.M_roverTracks;
      mesh.receiveShadow = true;
      level.add(mesh);
    }
  }
  return level;
}

/**
 * Build a standalone chapter zone (`energy-field`, `shelter-bunker`, `comms-array`, `polar-outpost`)
 * without modifying OpenCode's `colony-layout.ts`:
 * - Enforces 3 LOD levels (`near`, `middle`, `far`) on every placement group
 * - Uses GPU `InstancedMesh` automatically whenever `>= 2` placements share `(id, params)`
 * - Keeps zone draw calls around `10..18` (`<= 50` max budget)
 */
export function buildColonyZoneGroup(
  layout: ColonyLayout,
  registry: PieceRegistry,
  dem?: DEM,
  lodDistances: readonly [number, number] = [44, 88],
): ColonyZoneGroup {
  const zone = new ColonyZoneGroup();
  zone.name = `zone_${layout.id}`;

  const terrainOpts = { biome: layout.biome, seed: layout.terrainSeed, dem };
  const sampleTerrain = (x: number, z: number) => terrainHeight(x, z, terrainOpts);
  const plazas = detectPlazaSurfaces(layout, sampleTerrain);
  const plazaTopLift = 0.052;
  zone.padHeight = plazas[0]?.flatY ?? sampleTerrain(0, 0);

  interface Bucket {
    id: string;
    params: Record<string, unknown>;
    matrices: Matrix4[];
    positions: Vector3[];
  }
  const buckets = new Map<string, Bucket>();
  const quat = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);

  for (const item of layout.placements) {
    const [cx, cz] = item.at;
    const angle = MathUtils.degToRad(item.rot ?? 0);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    if (item.id === "MI-01" || item.id === "NX-03") {
      const localGround = (x: number, z: number) => sampleTerrain(cx + x * cos + z * sin, cz + z * cos - x * sin);
      if (item.id === "NX-03") {
        const tracks = buildRoverTracks(parseRoverTracks(item.params ?? {}), localGround);
        tracks.position.set(cx, item.yOffset ?? 0, cz);
        tracks.rotation.y = angle;
        zone.detailedTriangles += countColonyTriangles(tracks);
        zone.add(tracks);
        continue;
      }
      const spec = parseColonyPaving(item.params ?? {});
      const matchingPlaza = spec.layout === "plaza"
        ? plazas.find(p => Math.abs(p.cx - cx) < 1e-3 && Math.abs(p.cz - cz) < 1e-3) ?? null
        : null;
      const heightFn = matchingPlaza
        ? (x: number, z: number) => {
            if (plazaContains(matchingPlaza.boundary, x, z)) return matchingPlaza.flatY;
            return Math.min(matchingPlaza.flatY, localGround(x, z));
          }
        : localGround;
      const paving = buildColonyPaving(spec, heightFn);
      if (spec.layout === "plaza" && matchingPlaza) {
        upgradeZonePlazaDeck(paving, spec, matchingPlaza.flatY);
      }
      paving.traverse(node => {
        if (node instanceof Mesh) {
          node.castShadow = false;
          node.receiveShadow = true;
        }
      });
      paving.position.set(cx, item.yOffset ?? 0, cz);
      paving.rotation.y = angle;
      zone.detailedTriangles += countColonyTriangles(paving);
      zone.add(paving);
      continue;
    }

    const baseParams: Record<string, unknown> = { ...(item.params ?? {}) };
    delete baseParams.detail;
    const key = `${item.id}::${canonicalParamsKey(baseParams)}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { id: item.id, params: baseParams, matrices: [], positions: [] };
      buckets.set(key, bucket);
    }

    const onPlaza = !item.id.startsWith("MT-") ? findContainingPlaza(plazas, cx, cz) : null;
    const baseGround = onPlaza ? onPlaza.flatY + plazaTopLift : seatedGroundHeight(item, sampleTerrain);
    const pos = new Vector3(cx, baseGround + (item.yOffset ?? 0), cz);
    quat.setFromAxisAngle(up, angle);
    bucket.positions.push(pos);
    bucket.matrices.push(new Matrix4().compose(pos, quat, one));
  }

  const offsetMat = new Matrix4();
  for (const bucket of buckets.values()) {
    const centroid = new Vector3();
    for (const p of bucket.positions) centroid.add(p);
    centroid.divideScalar(bucket.positions.length);
    const spreadRadius = Math.max(0, ...bucket.positions.map(p => centroid.distanceTo(p)));

    offsetMat.makeTranslation(-centroid.x, -centroid.y, -centroid.z);
    const localMatrices = bucket.matrices.map(m => new Matrix4().multiplyMatrices(offsetMat, m));

    const lod = new LOD();
    lod.name = `lod_${bucket.id}_x${bucket.matrices.length}`;
    lod.autoUpdate = false;
    lod.position.copy(centroid);

    const hasDetailParam = pieceSupportsDetail(registry, bucket.id, bucket.params);
    if (hasDetailParam) {
      vehicleDetailLevels.forEach((detail: VehicleDetail, idx: number) => {
        const proto = registry.build(bucket.id, { ...bucket.params, detail });
        if (idx === 0) zone.detailedTriangles += countColonyTriangles(proto) * localMatrices.length;
        const tpls = extractMeshTemplates(proto);
        const levelGroup = buildLevelBatch(tpls, localMatrices);
        levelGroup.visible = idx === 0;
        const dist = idx === 0 ? 0 : lodDistances[idx - 1] + spreadRadius * 0.55;
        lod.addLevel(levelGroup, dist, 0.12);
      });
    } else {
      const proto = registry.build(bucket.id, bucket.params);
      zone.detailedTriangles += countColonyTriangles(proto) * localMatrices.length;
      const allTpls = extractMeshTemplates(proto);
      const thresholds: readonly [number, number][] = [
        [0, 0],
        [lodDistances[0] + spreadRadius * 0.55, 0.25],
        [lodDistances[1] + spreadRadius * 0.55, 0.55],
      ];
      thresholds.forEach(([dist, minExtent], idx) => {
        const filtered = allTpls.filter(t => t.extent >= minExtent || t.material.transparent);
        const usable = filtered.length > 0 ? filtered : [allTpls[0]];
        const levelGroup = buildLevelBatch(usable, localMatrices);
        levelGroup.visible = idx === 0;
        lod.addLevel(levelGroup, dist, 0.12);
      });
    }

    zone.addLOD(lod);
  }

  return zone;
}

export function buildZoneRockExclusions(layout: ColonyLayout, extraRadius = 3.2): RockExclusionZone[] {
  const zones: RockExclusionZone[] = [];
  for (const item of layout.placements) {
    if (item.id.startsWith("MT-")) continue;
    if (item.id === "NX-03") {
      const { path } = parseRoverTracks(item.params ?? {});
      const angle = MathUtils.degToRad(item.rot ?? 0);
      const c = Math.cos(angle), s = Math.sin(angle);
      for (let i = 0; i < path.length - 1; i++) {
        const [ax, az] = path[i];
        const [bx, bz] = path[i + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2.2));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const lx = ax + (bx - ax) * t;
          const lz = az + (bz - az) * t;
          zones.push({ x: item.at[0] + lx * c + lz * s, z: item.at[1] + lz * c - lx * s, radius: 4.0 });
        }
      }
      continue;
    }
    if (item.id === "MI-01") {
      const spec = parseColonyPaving(item.params ?? {});
      const angle = MathUtils.degToRad(item.rot ?? 0);
      const c = Math.cos(angle), s = Math.sin(angle);
      const addZone = (x: number, z: number, radius: number) =>
        zones.push({ x: item.at[0] + x * c + z * s, z: item.at[1] + z * c - x * s, radius });
      if (spec.layout === "plaza") {
        const [width, depth] = spec.size;
        const boundary = plazaOutline(spec);
        const cols = Math.ceil(width / 3.2), rows = Math.ceil(depth / 3.2);
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j < rows; j++) {
            const x = width * ((i + 0.5) / cols - 0.5);
            const z = depth * ((j + 0.5) / rows - 0.5);
            if (plazaContains(boundary, x, z)) addZone(x, z, 2.35);
          }
        }
      } else {
        for (const { center, radius } of streetClearance(spec)) {
          addZone(center.x, center.y, radius + 0.8);
        }
      }
      continue;
    }
    zones.push({ x: item.at[0], z: item.at[1], radius: extraRadius });
  }
  for (const view of layout.views) {
    zones.push({ x: view.position[0], z: view.position[2], radius: 3.6 });
  }
  return zones;
}
