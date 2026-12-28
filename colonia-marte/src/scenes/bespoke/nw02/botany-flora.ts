import {
  CylinderGeometry,
  DoubleSide,
  Group,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  type BufferGeometry,
} from "three";
import { makeMesh } from "../geometry";

export type CropSpecies = "lettuce" | "kale" | "tomato" | "wheat" | "zinnia" | "pepper";

export interface BotanicalPalette {
  lettuce: MeshStandardMaterial;
  lettuceLight: MeshStandardMaterial;
  burgundyLeaf: MeshStandardMaterial;
  kale: MeshStandardMaterial;
  chardStem: MeshStandardMaterial;
  wheat: MeshStandardMaterial;
  wheatEar: MeshStandardMaterial;
  tomatoFruit: MeshStandardMaterial;
  tomatoOrange: MeshStandardMaterial;
  zinniaCoral: MeshStandardMaterial;
  zinniaMagenta: MeshStandardMaterial;
  pepperGold: MeshStandardMaterial;
  soil: MeshStandardMaterial;
  bambooStake: MeshStandardMaterial;
  trayPoly: MeshStandardMaterial;
  dispose: () => void;
}

/** Create a thin organic arched spade-shaped botanical leaf blade (~10 tris vs 64 extruded = 6x lighter!). */
function createOrganicLeafGeo(w: number, len: number): BufferGeometry {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w * 0.62, len * 0.22, w * 0.54, len * 0.72, 0, len);
  s.bezierCurveTo(-w * 0.54, len * 0.72, -w * 0.62, len * 0.22, 0, 0);
  const geo = new ShapeGeometry(s, 3);
  geo.rotateX(-Math.PI / 2);
  // Subtle natural downward arch along the leaf tip
  const pos = geo.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -z / Math.max(0.001, len)));
    const x = pos.getX(i);
    const cup = Math.abs(x) * 0.22;
    const droop = Math.sin(t * Math.PI) * len * 0.16 - t * t * len * 0.24;
    pos.setY(i, pos.getY(i) + droop + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

const LEAF_CACHE = new Map<string, BufferGeometry>();
function getLeafGeo(w: number, len: number): BufferGeometry {
  const key = `${w.toFixed(3)}_${len.toFixed(3)}`;
  let g = LEAF_CACHE.get(key);
  if (!g) {
    g = createOrganicLeafGeo(w, len);
    LEAF_CACHE.set(key, g);
  }
  return g;
}

export function createBotanicalPalette(): BotanicalPalette {
  const lettuce = new MeshStandardMaterial({ color: "#55af41", roughness: 0.62, metalness: 0.01, envMapIntensity: 0.30, side: DoubleSide });
  const lettuceLight = new MeshStandardMaterial({ color: "#a5d947", roughness: 0.58, metalness: 0.01, envMapIntensity: 0.30, side: DoubleSide });
  const burgundyLeaf = new MeshStandardMaterial({ color: "#682436", roughness: 0.60, metalness: 0.02, envMapIntensity: 0.32, side: DoubleSide });
  const kale = new MeshStandardMaterial({ color: "#287242", roughness: 0.64, metalness: 0.01, envMapIntensity: 0.28, side: DoubleSide });
  const chardStem = new MeshStandardMaterial({ color: "#8c2c3e", roughness: 0.56, metalness: 0.01, envMapIntensity: 0.32 });
  const wheat = new MeshStandardMaterial({ color: "#b6944b", roughness: 0.72, metalness: 0.01, envMapIntensity: 0.26 });
  const wheatEar = new MeshStandardMaterial({ color: "#d4b464", roughness: 0.66, metalness: 0.01, envMapIntensity: 0.30 });
  const tomatoFruit = new MeshStandardMaterial({ color: "#b82e24", roughness: 0.30, metalness: 0.02, envMapIntensity: 0.44 });
  const tomatoOrange = new MeshStandardMaterial({ color: "#d46a28", roughness: 0.34, metalness: 0.02, envMapIntensity: 0.42 });
  const zinniaCoral = new MeshStandardMaterial({ color: "#d8643c", roughness: 0.54, metalness: 0.01, envMapIntensity: 0.30 });
  const zinniaMagenta = new MeshStandardMaterial({ color: "#a83864", roughness: 0.54, metalness: 0.01, envMapIntensity: 0.30 });
  const pepperGold = new MeshStandardMaterial({ color: "#d4a832", roughness: 0.34, metalness: 0.02, envMapIntensity: 0.42 });
  const soil = new MeshStandardMaterial({ color: "#1e1915", roughness: 0.96, metalness: 0.0, envMapIntensity: 0.08 });
  const bambooStake = new MeshStandardMaterial({ color: "#525c64", roughness: 0.48, metalness: 0.45, envMapIntensity: 0.52 });
  const trayPoly = new MeshStandardMaterial({ color: "#5a636d", roughness: 0.54, metalness: 0.08, envMapIntensity: 0.42 });

  const all = [
    lettuce, lettuceLight, burgundyLeaf, kale, chardStem, wheat, wheatEar,
    tomatoFruit, tomatoOrange, zinniaCoral, zinniaMagenta, pepperGold, soil, bambooStake, trayPoly,
  ];
  return {
    lettuce,
    lettuceLight,
    burgundyLeaf,
    kale,
    chardStem,
    wheat,
    wheatEar,
    tomatoFruit,
    tomatoOrange,
    zinniaCoral,
    zinniaMagenta,
    pepperGold,
    soil,
    bambooStake,
    trayPoly,
    dispose: () => all.forEach((m) => m.dispose()),
  };
}

/** 1. Lush Multi-Ring EDEN ISS Butterhead Lettuce Rosette (16 overlapping organic arched leaves). */
export function addButterheadLettuce(parent: Group, flora: BotanicalPalette, cx: number, cy: number, cz: number, sc = 1.0, seed = 0): void {
  const outerGeo = getLeafGeo(0.088 * sc, 0.125 * sc);
  const innerGeo = getLeafGeo(0.068 * sc, 0.095 * sc);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed * 0.47;
    const leaf = makeMesh(outerGeo.clone(), i % 3 === 0 ? flora.kale : flora.lettuce, false, true);
    leaf.position.set(cx + Math.cos(a) * 0.018 * sc, cy + 0.016 * sc, cz + Math.sin(a) * 0.018 * sc);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 0.24 + (i % 2) * 0.14;
    parent.add(leaf);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 0.72 + 0.26;
    const mid = makeMesh(innerGeo.clone(), i % 2 === 0 ? flora.lettuce : flora.lettuceLight, false, true);
    mid.position.set(cx + Math.cos(a) * 0.010 * sc, cy + 0.032 * sc, cz + Math.sin(a) * 0.010 * sc);
    mid.rotation.order = "YXZ";
    mid.rotation.y = -a + Math.PI / 2;
    mid.rotation.x = 0.62 + (i % 2) * 0.12;
    parent.add(mid);
  }
}

/** 2. DLR EDEN ISS Burgundy Red-Leaf Lettuce / Red-Vein Chard Rosette (breaks up monochrome green). */
export function addRedSwissChard(parent: Group, flora: BotanicalPalette, cx: number, cy: number, cz: number, sc = 1.0, seed = 0): void {
  const bladeGeo = getLeafGeo(0.078 * sc, 0.145 * sc);

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed * 0.63;
    const isOuter = i < 5;
    const leaf = makeMesh(
      bladeGeo.clone(),
      i % 3 === 0 ? flora.kale : flora.burgundyLeaf,
      false,
      true,
    );
    leaf.position.set(cx + Math.cos(a) * (isOuter ? 0.022 : 0.010) * sc, cy + (isOuter ? 0.020 : 0.036) * sc, cz + Math.sin(a) * (isOuter ? 0.022 : 0.010) * sc);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = isOuter ? 0.42 + (i % 2) * 0.12 : 0.86;
    parent.add(leaf);
  }
}

/** 3. Lush Trellised Cucumber / Cherry Tomato Vine Curtain (dense broad leaves + subtle tucked fruit). */
export function addTrellisedTomatoVine(parent: Group, flora: BotanicalPalette, cx: number, cy: number, cz: number, sc = 1.0, seed = 0): void {
  const h = 0.36 * sc;
  const wire = makeMesh(new CylinderGeometry(0.004 * sc, 0.004 * sc, h, 6), flora.bambooStake);
  wire.position.set(cx, cy + h * 0.5, cz);
  parent.add(wire);

  const leafGeo = getLeafGeo(0.082 * sc, 0.115 * sc);
  for (let i = 0; i < 9; i++) {
    const a = i * 1.18 + seed * 0.85;
    const ly = cy + (0.04 + (i / 8) * 0.27) * sc;
    const leaf = makeMesh(leafGeo.clone(), i % 3 === 0 ? flora.lettuce : flora.kale, false, true);
    leaf.position.set(cx + Math.cos(a) * 0.024 * sc, ly, cz + Math.sin(a) * 0.024 * sc);
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 0.18 + (i % 3) * 0.16;
    parent.add(leaf);
  }

  // Subtle realistic tiny cherry tomatoes tucked naturally under the dense foliage
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + seed * 0.5;
    const fy = cy + (0.11 + i * 0.06) * sc;
    const berry = makeMesh(
      new SphereGeometry(0.014 * sc, 5, 4),
      i === 1 ? flora.tomatoOrange : flora.tomatoFruit,
    );
    berry.position.set(cx + Math.cos(a) * 0.042 * sc, fy, cz + Math.sin(a) * 0.042 * sc);
    parent.add(berry);
  }
}

/** 4. Dense Leafy Sweet Basil / Dwarf Pepper Canopy with broad overlapping emerald foliage. */
export function addDwarfPepperBush(parent: Group, flora: BotanicalPalette, cx: number, cy: number, cz: number, sc = 1.0, seed = 0): void {
  const leafGeo = getLeafGeo(0.072 * sc, 0.105 * sc);
  for (let i = 0; i < 11; i++) {
    const a = i * 1.24 + seed * 0.55;
    const tier = i < 6 ? 0 : 1;
    const leaf = makeMesh(leafGeo.clone(), tier === 0 ? flora.kale : flora.lettuce, false, true);
    leaf.position.set(
      cx + Math.cos(a) * (tier === 0 ? 0.028 : 0.014) * sc,
      cy + (tier === 0 ? 0.045 : 0.105 + (i % 2) * 0.025) * sc,
      cz + Math.sin(a) * (tier === 0 ? 0.028 : 0.014) * sc,
    );
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 0.25 + (i % 3) * 0.18;
    parent.add(leaf);
  }

  for (let i = 0; i < 2; i++) {
    const a = i * 2.8 + seed;
    const pod = makeMesh(
      new CylinderGeometry(0.010 * sc, 0.004 * sc, 0.048 * sc, 7),
      i === 0 ? flora.pepperGold : flora.tomatoFruit,
    );
    pod.position.set(cx + Math.cos(a) * 0.046 * sc, cy + 0.08 * sc, cz + Math.sin(a) * 0.046 * sc);
    pod.rotation.z = Math.cos(a) * 0.34;
    parent.add(pod);
  }
}

/** 5. Lush Culinary Herb & Delicate Micro-Bloom Mound (low-key natural botanical cluster). */
export function addFloweringZinnia(parent: Group, flora: BotanicalPalette, cx: number, cy: number, cz: number, sc = 1.0, seed = 0): void {
  addButterheadLettuce(parent, flora, cx, cy, cz, sc * 0.92, seed);
  const offsets: Array<[number, number, number]> = [
    [-0.032, 0.14, 0.018],
    [0.036, 0.16, -0.022],
  ];
  offsets.forEach(([ox, hy, oz], idx) => {
    const stem = makeMesh(new CylinderGeometry(0.003 * sc, 0.004 * sc, hy * sc, 5), flora.kale);
    stem.position.set(cx + ox * sc, cy + hy * 0.5 * sc, cz + oz * sc);
    parent.add(stem);
    const bloom = makeMesh(
      new CylinderGeometry(0.016 * sc, 0.008 * sc, 0.012 * sc, 8),
      (seed + idx) % 2 === 0 ? flora.zinniaCoral : flora.zinniaMagenta,
    );
    bloom.position.set(cx + ox * sc, cy + hy * sc, cz + oz * sc);
    parent.add(bloom);
  });
}
