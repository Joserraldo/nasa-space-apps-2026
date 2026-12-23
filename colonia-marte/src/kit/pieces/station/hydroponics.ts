import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, OctahedronGeometry, Vector3 } from "three";
import { pipeRun, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter, boostVertexLuminance, boxAt, createRng, extrudedMesh, parseChoice, parseRecord, parseSeed,
  weldedColoredGeometry, type PaletteKey,
} from "./helpers";
import { broadLeafGeometry } from "./props";

const crops = [
  "lettuce", "tomato", "potato", "basil", "radish",
  "pepper", "pakchoi", "kale", "zinnia", "wheat",
] as const;
type CropKind = typeof crops[number];

const growthSizes = ["small", "medium", "large"] as const;
type GrowthSize = typeof growthSizes[number];

const campaignStages = ["seed", "sprout", "plant", "harvest"] as const;
type CampaignStage = typeof campaignStages[number];

interface RackParams { powered: boolean }
function parseRack(input: unknown): RackParams {
  const rec = parseRecord(input, ["powered"]);
  if (rec.powered !== undefined && typeof rec.powered !== "boolean") {
    throw new Error("powered must be a boolean");
  }
  return { powered: (rec.powered as boolean | undefined) ?? true };
}

interface CropParams { crop: CropKind; size: GrowthSize; seed: number }
function parseCrop(input: unknown): CropParams {
  const rec = parseRecord(input, ["crop", "size", "seed"]);
  return {
    crop: parseChoice(rec.crop, crops, "lettuce"),
    size: parseChoice(rec.size, growthSizes, "medium"),
    seed: parseSeed(rec.seed, 1),
  };
}

interface StagedCropParams { crop: CropKind; stage: CampaignStage; seed: number }
function parseStagedCrop(input: unknown): StagedCropParams {
  const rec = parseRecord(input, ["crop", "stage", "seed"]);
  return {
    crop: parseChoice(rec.crop, crops, "tomato"),
    stage: parseChoice(rec.stage, campaignStages, "plant"),
    seed: parseSeed(rec.seed, 1),
  };
}

function triSoupGeometry(tris: [Vector3, Vector3, Vector3][]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  for (const [a, b, c] of tris) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-12) continue;
    n.normalize();
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return finishGeometry(geometry);
}

/** Rounded cupped paddle/spoon leaf (Outredgeous romaine, Pak Choi, Basil) — distinct from pointed blades. */
export function cuppedSpoonLeafGeometry(length = 0.22, width = 0.14, cup = 0.08): BufferGeometry {
  return cachedGeometry(["cuppedSpoonLeaf", length, width, cup], () => {
    const baseL = new Vector3(-width * 0.16, 0, 0);
    const baseR = new Vector3(width * 0.16, 0, 0);
    const midL = new Vector3(-width * 0.50, length * 0.56, cup * 0.34);
    const midC = new Vector3(0, length * 0.52, cup * 0.62);
    const midR = new Vector3(width * 0.50, length * 0.56, cup * 0.34);
    const topL = new Vector3(-width * 0.34, length * 0.94, cup * 0.86);
    const topR = new Vector3(width * 0.34, length * 0.94, cup * 0.86);
    const tip = new Vector3(0, length, cup);
    const back = new Vector3(0, length * 0.48, cup * 0.34 - 0.015);
    return triSoupGeometry([
      // Cupped upper paddle surface (rounded broad tip)
      [baseL, midC, midL],
      [baseL, baseR, midC],
      [baseR, midR, midC],
      [midL, midC, topL],
      [midC, topR, topL],
      [midC, midR, topR],
      [topL, topR, tip],
      // Solid underside facets
      [back, midL, topL],
      [back, topL, tip],
      [back, tip, topR],
      [back, topR, midR],
      [baseR, baseL, back],
    ]);
  });
}

/** Deeply lobed oak-leaf / pinnate frond (Red Russian Kale, Cherry Tomato, Space Radish). */
export function lobedFrondGeometry(length = 0.24, width = 0.15, arch = 0.09): BufferGeometry {
  return cachedGeometry(["lobedFrond", length, width, arch], () => {
    const base = new Vector3(0, 0, 0);
    const lobeL = new Vector3(-width * 0.52, length * 0.38, arch * 0.28);
    const lobeR = new Vector3(width * 0.52, length * 0.38, arch * 0.28);
    const mid = new Vector3(0, length * 0.54, arch * 0.54);
    const upperL = new Vector3(-width * 0.40, length * 0.78, arch * 0.74);
    const upperR = new Vector3(width * 0.40, length * 0.78, arch * 0.74);
    const tip = new Vector3(0, length, arch);
    const back = new Vector3(0, length * 0.48, arch * 0.34 - 0.014);
    return triSoupGeometry([
      [base, mid, lobeL],
      [base, lobeR, mid],
      [mid, upperL, lobeL],
      [mid, lobeR, upperR],
      [mid, tip, upperL],
      [mid, upperR, tip],
      // Underside facets
      [back, lobeL, base],
      [back, base, lobeR],
      [back, upperL, lobeL],
      [back, lobeR, upperR],
      [back, tip, upperL],
      [back, upperR, tip],
    ]);
  });
}

/** Gently curved tapered hanging chili pepper pod (NASA APH PH-04 Hatch Chile). */
export function chiliPodGeometry(length = 0.11, radius = 0.020): BufferGeometry {
  return cachedGeometry(["chiliPod", length, radius], () => {
    const topA = new Vector3(0, 0, radius);
    const topB = new Vector3(-radius * 0.86, 0, -radius * 0.5);
    const topC = new Vector3(radius * 0.86, 0, -radius * 0.5);
    const midA = new Vector3(0, -length * 0.46, radius * 1.15);
    const midB = new Vector3(-radius * 0.62, -length * 0.46, -radius * 0.12);
    const midC = new Vector3(radius * 0.62, -length * 0.46, -radius * 0.12);
    const tip = new Vector3(0, -length, radius * 1.45);
    return triSoupGeometry([
      [topA, topC, topB],
      [topA, midA, midC],
      [topA, midC, topC],
      [topC, midC, midB],
      [topC, midB, topB],
      [topB, midB, midA],
      [topB, midA, topA],
      [midA, tip, midC],
      [midC, tip, midB],
      [midB, tip, midA],
    ]);
  });
}

/** Six-petal open daisy flower blossom (NASA Veggie VEG-01C Profusion Orange Zinnia & blossoms). */
export function daisyFlowerGeometry(petalRadius = 0.056): BufferGeometry {
  return cachedGeometry(["daisyFlower", petalRadius], () => {
    const centerTop = new Vector3(0, 0.012, 0);
    const centerBot = new Vector3(0, -0.012, 0);
    const ring: Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? petalRadius : petalRadius * 0.78;
      ring.push(new Vector3(Math.cos(a) * r, i % 2 === 0 ? 0.020 : 0.010, Math.sin(a) * r));
    }
    const tris: [Vector3, Vector3, Vector3][] = [];
    for (let i = 0; i < 6; i++) {
      const curr = ring[i];
      const next = ring[(i + 1) % 6];
      tris.push([centerTop, next, curr]);
      tris.push([centerBot, curr, next]);
    }
    return triSoupGeometry(tris);
  });
}

export function tintedMesh(
  key: string,
  buildGeo: () => BufferGeometry,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  const geo = cachedGeometry([key, color, tint?.join(",") ?? ""], () => {
    const base = coloredGeometry(buildGeo(), color);
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  return new Mesh(geo, materials.M_palette);
}

function tintedLeaf(
  length: number,
  width: number,
  arch: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  return tintedMesh(
    `cropLeaf:${length}:${width}:${arch}`,
    () => broadLeafGeometry(length, width, arch),
    color,
    tint,
  );
}

function spoonLeaf(
  length: number,
  width: number,
  cup: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  return tintedMesh(
    `spoonLeaf:${length}:${width}:${cup}`,
    () => cuppedSpoonLeafGeometry(length, width, cup),
    color,
    tint,
  );
}

function lobedLeaf(
  length: number,
  width: number,
  arch: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  return tintedMesh(
    `lobedLeaf:${length}:${width}:${arch}`,
    () => lobedFrondGeometry(length, width, arch),
    color,
    tint,
  );
}

function chiliPod(
  length: number,
  radius: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  return tintedMesh(
    `chiliPod:${length}:${radius}`,
    () => chiliPodGeometry(length, radius),
    color,
    tint,
  );
}

function daisyBlossom(
  petalRadius: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  return tintedMesh(
    `daisy:${petalRadius}`,
    () => daisyFlowerGeometry(petalRadius),
    color,
    tint,
  );
}

function tinySphere(radius: number, color: PaletteKey, tint?: [number, number, number]): Mesh {
  const geo = cachedGeometry(["cropFruit", radius, color, tint?.join(",") ?? ""], () => {
    const raw = new OctahedronGeometry(radius, 0);
    const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  return new Mesh(geo, materials.M_palette);
}

function soilPlug(radius: number, height: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["cropPlug5", radius, height, color], () => {
    const raw = new CylinderGeometry(radius * 0.92, radius, height, 5);
    const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return base;
  });
  return new Mesh(geo, materials.M_palette);
}

function slimStem(
  height: number,
  radius: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  const geo = cachedGeometry(["cropStem3", height, radius, color, tint?.join(",") ?? ""], () => {
    const raw = new CylinderGeometry(radius * 0.85, radius * 1.15, height, 4);
    const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  return new Mesh(geo, materials.M_palette);
}

// Verified NASA Veggie / APH / DLR EDEN ISS cultivar vertex-color palettes (kept <= 1.0 to avoid ACES highlight desaturation):
export const BOTANY_TINTS = {
  // Outredgeous Red Romaine Lettuce (deep burgundy-crimson outer + crisp bright-lime heart)
  redRomaine: [0.82, 0.16, 0.28] as [number, number, number],
  limeHeart: [0.92, 1.06, 0.56] as [number, number, number],
  // Extra Dwarf Pak Choi (crisp snow-white fleshy stalks + glossy dark emerald blades)
  pakChoiStem: [1.02, 1.06, 0.98] as [number, number, number],
  pakChoiBlade: [0.56, 0.96, 0.62] as [number, number, number],
  // Red Russian Kale (dusty blue-green fronds + bold violet-magenta petioles/midribs)
  kaleBlueGreen: [0.46, 0.88, 0.82] as [number, number, number],
  kaleMagentaStem: [0.82, 0.18, 0.68] as [number, number, number],
  // Profusion Orange Space Zinnia (deep vivid scarlet-orange petals + rich golden disc)
  zinniaOrange: [1.02, 0.30, 0.04] as [number, number, number],
  zinniaGold: [1.02, 0.82, 0.12] as [number, number, number],
  // USU-Apogee Dwarf Wheat (chartreuse grass blades + rich golden-amber grain ears)
  wheatBlade: [0.84, 0.98, 0.48] as [number, number, number],
  wheatGoldEar: [0.98, 0.74, 0.22] as [number, number, number],
  // Cherry Belle Space Radish & Red Robin / Hatch Chile rich saturated fruits
  radishCrimson: [0.98, 0.14, 0.34] as [number, number, number],
  tomatoRed: [0.98, 0.16, 0.12] as [number, number, number],
  tomatoGold: [0.98, 0.72, 0.14] as [number, number, number],
  pepperGreen: [0.46, 0.98, 0.36] as [number, number, number],
  basilGloss: [0.58, 1.02, 0.54] as [number, number, number],
  potatoDark: [0.62, 0.86, 0.58] as [number, number, number],
};

function addPlantCell(
  group: Group,
  crop: CropKind,
  stage: CampaignStage,
  x: number,
  z: number,
  rng: () => number,
): void {
  const plug = soilPlug(0.088, 0.042, "oxide");
  plug.position.set(x, 0.068, z);
  group.add(plug);

  if (stage === "seed") {
    const seedCap = tinySphere(0.022, "regolithShade");
    seedCap.position.set(x, 0.092, z);
    group.add(seedCap);
    return;
  }

  if (stage === "sprout") {
    for (let i = 0; i < 2; i++) {
      const leaf = spoonLeaf(0.11, 0.075, 0.04, "leaf", BOTANY_TINTS.limeHeart);
      leaf.position.set(x, 0.086, z);
      leaf.rotation.set(0.48, i * Math.PI + rng() * 0.4, 0, "YXZ");
      group.add(leaf);
    }
    return;
  }

  const isHarvest = stage === "harvest";

  if (crop === "lettuce") {
    // NASA Veggie 'Outredgeous' Red Romaine: upright vase of burgundy-crimson paddle leaves + crisp lime inner heart.
    const outerCount = isHarvest ? 4 : 3;
    for (let i = 0; i < outerCount; i++) {
      const leaf = spoonLeaf(0.25, 0.16, 0.09, "red", BOTANY_TINTS.redRomaine);
      leaf.position.set(x, 0.084, z);
      leaf.rotation.set(0.58 + (i % 2) * 0.14, (i / outerCount) * Math.PI * 2 + rng() * 0.25, 0, "YXZ");
      leaf.scale.setScalar(isHarvest ? 1.0 : 0.82);
      group.add(leaf);
    }
    const innerCount = isHarvest ? 3 : 2;
    for (let i = 0; i < innerCount; i++) {
      const heart = spoonLeaf(0.18, 0.13, 0.07, "leaf", BOTANY_TINTS.limeHeart);
      heart.position.set(x, 0.096, z);
      heart.rotation.set(0.26 + (i % 2) * 0.10, (i / innerCount) * Math.PI * 2 + 0.5, 0, "YXZ");
      heart.scale.setScalar(isHarvest ? 0.96 : 0.78);
      group.add(heart);
    }
    return;
  }

  if (crop === "tomato") {
    // NASA VEG-05 'Red Robin' Micro-Dwarf Cherry Tomato: compact bushy stem, serrated lobed leaves, yellow flower & red/gold cluster.
    const stemH = isHarvest ? 0.28 : 0.22;
    const stem = slimStem(stemH, 0.013, "leafDark");
    stem.position.set(x, 0.08 + stemH / 2, z);
    group.add(stem);

    for (let i = 0; i < 4; i++) {
      const leaf = lobedLeaf(0.21, 0.13, 0.08, i % 2 === 0 ? "leafDark" : "leaf");
      leaf.position.set(x, 0.12 + i * 0.042, z);
      leaf.rotation.set(0.62 + (i % 2) * 0.16, i * 1.65 + rng() * 0.25, 0, "YXZ");
      leaf.scale.setScalar(isHarvest ? 1.0 : 0.84);
      group.add(leaf);
    }
    const starFlower = tinySphere(0.022, "yellow", BOTANY_TINTS.zinniaGold);
    starFlower.scale.set(1.2, 0.45, 1.2);
    starFlower.position.set(x - 0.03, isHarvest ? 0.31 : 0.26, z + 0.03);
    group.add(starFlower);

    if (isHarvest) {
      for (const [ox, oy, oz, col, tint] of [
        [0.062, 0.19, 0.048, "red", BOTANY_TINTS.tomatoRed],
        [-0.056, 0.22, 0.042, "red", BOTANY_TINTS.tomatoRed],
        [0.026, 0.26, -0.048, "red", BOTANY_TINTS.tomatoRed],
        [-0.022, 0.17, -0.044, "warning", BOTANY_TINTS.tomatoGold],
      ] as const) {
        const fruit = tinySphere(0.035, col, tint);
        fruit.position.set(x + ox, oy, z + oz);
        group.add(fruit);
      }
    }
    return;
  }

  if (crop === "pepper") {
    // NASA APH PH-04 'NuMex Espanola' Hatch Chile Pepper: Y-forked shrub with curved hanging red & green tapered pods.
    const trunk = slimStem(0.20, 0.014, "leafDark", BOTANY_TINTS.potatoDark);
    trunk.position.set(x, 0.18, z);
    group.add(trunk);
    const branch = slimStem(0.18, 0.011, "leafDark", BOTANY_TINTS.potatoDark);
    branch.position.set(x + 0.03, 0.27, z + 0.01);
    branch.rotation.z = -0.34;
    group.add(branch);

    for (let i = 0; i < 4; i++) {
      const leaf = tintedLeaf(0.19, 0.085, 0.065, "leaf", BOTANY_TINTS.basilGloss);
      leaf.position.set(x + (i % 2 === 0 ? -0.02 : 0.03), 0.20 + i * 0.035, z);
      leaf.rotation.set(0.55 + (i % 2) * 0.18, i * 1.7 + rng() * 0.25, 0, "YXZ");
      group.add(leaf);
    }
    const podDefs: [number, number, number, number, PaletteKey, [number, number, number]][] = isHarvest
      ? [
        [0.068, 0.25, 0.045, 0.4, "red", BOTANY_TINTS.tomatoRed],
        [-0.064, 0.24, 0.038, -0.7, "red", BOTANY_TINTS.tomatoRed],
        [0.015, 0.27, -0.056, 2.4, "leaf", BOTANY_TINTS.pepperGreen],
      ]
      : [
        [0.058, 0.24, 0.040, 0.4, "leaf", BOTANY_TINTS.pepperGreen],
        [-0.054, 0.23, 0.036, -0.7, "leaf", BOTANY_TINTS.pepperGreen],
      ];
    for (const [ox, oy, oz, yaw, col, tint] of podDefs) {
      const pod = chiliPod(0.115, 0.022, col, tint);
      pod.position.set(x + ox, oy, z + oz);
      pod.rotation.set(0.18, yaw, 0, "YXZ");
      group.add(pod);
    }
    return;
  }

  if (crop === "pakchoi") {
    // NASA Veggie VEG-03 'Extra Dwarf' Pak Choi: thick snow-white curved stalks flaring into dark-emerald rounded spoons.
    const count = isHarvest ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const yaw = (i / count) * Math.PI * 2 + rng() * 0.2;
      const stalk = slimStem(0.11, 0.022, "offWhite", BOTANY_TINTS.pakChoiStem);
      stalk.position.set(x + Math.sin(yaw) * 0.035, 0.13, z + Math.cos(yaw) * 0.035);
      stalk.rotation.set(0.45, yaw, 0, "YXZ");
      group.add(stalk);

      const blade = spoonLeaf(0.16, 0.135, 0.055, "leafDark", BOTANY_TINTS.pakChoiBlade);
      blade.position.set(x + Math.sin(yaw) * 0.055, 0.155, z + Math.cos(yaw) * 0.055);
      blade.rotation.set(0.68, yaw, 0, "YXZ");
      group.add(blade);
    }
    const center = spoonLeaf(0.11, 0.095, 0.04, "offWhite", BOTANY_TINTS.pakChoiStem);
    center.position.set(x, 0.10, z);
    center.rotation.set(0.22, rng() * Math.PI, 0, "YXZ");
    group.add(center);
    return;
  }

  if (crop === "kale") {
    // NASA Veggie VEG-03 'Red Russian' Kale: wide airy dusty blue-green oak-lobed fronds with bold violet-magenta petioles.
    const count = isHarvest ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const yaw = (i / count) * Math.PI * 2 + rng() * 0.25;
      const petiole = slimStem(0.11, 0.011, "red", BOTANY_TINTS.kaleMagentaStem);
      petiole.position.set(x + Math.sin(yaw) * 0.03, 0.12, z + Math.cos(yaw) * 0.03);
      petiole.rotation.set(0.54, yaw, 0, "YXZ");
      group.add(petiole);

      const frond = lobedLeaf(0.28, 0.18, 0.09, "teal", BOTANY_TINTS.kaleBlueGreen);
      frond.position.set(x + Math.sin(yaw) * 0.02, 0.10, z + Math.cos(yaw) * 0.02);
      frond.rotation.set(0.46 + (i % 2) * 0.16, yaw, 0, "YXZ");
      frond.scale.setScalar(isHarvest ? 1.0 : 0.80);
      group.add(frond);
    }
    return;
  }

  if (crop === "zinnia") {
    // NASA Veggie VEG-01C 'Profusion' Orange Space Zinnia: bushy green mound topped by vivid scarlet-orange & gold blooms.
    const bloomCount = isHarvest ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      const leaf = tintedLeaf(0.17, 0.09, 0.06, "leaf", BOTANY_TINTS.basilGloss);
      leaf.position.set(x, 0.11 + i * 0.03, z);
      leaf.rotation.set(0.65, (i / 3) * Math.PI * 2 + rng() * 0.3, 0, "YXZ");
      group.add(leaf);
    }
    const offsets: [number, number, number, number][] = [
      [-0.035, 0.28, 0.025, 0.24],
      [0.042, 0.24, -0.028, -0.22],
    ];
    for (let i = 0; i < bloomCount; i++) {
      const [ox, hy, oz, tilt] = offsets[i];
      const stem = slimStem(hy - 0.08, 0.010, "leafDark");
      stem.position.set(x + ox * 0.6, 0.08 + (hy - 0.08) / 2, z + oz * 0.6);
      stem.rotation.z = -ox * 2.2;
      group.add(stem);

      const flower = daisyBlossom(0.064, "warning", BOTANY_TINTS.zinniaOrange);
      flower.position.set(x + ox, hy, z + oz);
      flower.rotation.set(tilt, i * 0.9 + rng(), -ox * 1.8);
      group.add(flower);

      const disc = tinySphere(0.024, "yellow", BOTANY_TINTS.zinniaGold);
      disc.scale.set(1.15, 0.52, 1.15);
      disc.position.set(x + ox, hy + 0.015, z + oz);
      group.add(disc);
    }
    return;
  }

  if (crop === "wheat") {
    // NASA APH PH-01 'USU-Apogee' Dwarf Wheat: dense vertical spiky chartreuse blades + tall golden-amber grain ears.
    for (let i = 0; i < 3; i++) {
      const blade = tintedLeaf(0.27, 0.048, 0.06, "leaf", BOTANY_TINTS.wheatBlade);
      blade.position.set(x, 0.09, z);
      blade.rotation.set(0.28 + (i % 2) * 0.14, (i / 3) * Math.PI * 2 + rng() * 0.3, 0, "YXZ");
      group.add(blade);
    }
    const earCount = isHarvest ? 4 : 3;
    for (let i = 0; i < earCount; i++) {
      const a = (i / earCount) * Math.PI * 2 + rng() * 0.3;
      const sx = Math.cos(a) * 0.036;
      const sz = Math.sin(a) * 0.036;
      const stalkH = 0.24 + (i % 2) * 0.05;
      const culm = slimStem(stalkH, 0.008, "leaf", BOTANY_TINTS.wheatBlade);
      culm.position.set(x + sx, 0.085 + stalkH / 2, z + sz);
      culm.rotation.set(sz * 3.2, 0, -sx * 3.2);
      group.add(culm);

      const ear = tinySphere(0.020, "warning", BOTANY_TINTS.wheatGoldEar);
      ear.scale.set(0.85, 3.1, 0.85);
      ear.position.set(x + sx * 1.45, 0.085 + stalkH + 0.036, z + sz * 1.45);
      ear.rotation.set(sz * 4.5, a, -sx * 4.5);
      group.add(ear);
    }
    return;
  }

  if (crop === "potato") {
    // Compact dark-green compound foliage canopy + white star blossoms + peeking golden tuber.
    for (let i = 0; i < 4; i++) {
      const leaf = lobedLeaf(0.23, 0.14, 0.09, "leafDark", BOTANY_TINTS.potatoDark);
      leaf.position.set(x, 0.095 + (i % 2) * 0.03, z);
      leaf.rotation.set(0.58 + (i % 2) * 0.14, (i / 4) * Math.PI * 2 + rng() * 0.3, 0, "YXZ");
      leaf.scale.setScalar(isHarvest ? 0.96 : 0.78);
      group.add(leaf);
    }
    if (isHarvest) {
      for (const [bx, by, bz] of [[0.035, 0.24, 0.025], [-0.04, 0.22, -0.028]] as const) {
        const bloom = tinySphere(0.024, "offWhite");
        bloom.scale.set(1.2, 0.5, 1.2);
        bloom.position.set(x + bx, by, z + bz);
        group.add(bloom);
      }
      const tuber = tinySphere(0.038, "warning", BOTANY_TINTS.wheatGoldEar);
      tuber.scale.set(1.2, 0.78, 0.9);
      tuber.position.set(x + 0.055, 0.095, z + 0.052);
      group.add(tuber);
    }
    return;
  }

  if (crop === "basil") {
    // Aromatic sweet basil bush with rounded cupped glossy leaves + pale purple herb blossom tip.
    const count = isHarvest ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const leaf = spoonLeaf(0.16, 0.12, 0.06, "leaf", BOTANY_TINTS.basilGloss);
      leaf.position.set(x, 0.095 + Math.floor(i / 2) * 0.042, z);
      leaf.rotation.set(0.46 + (i % 2) * 0.16, i * 1.95 + rng() * 0.2, 0, "YXZ");
      leaf.scale.setScalar(isHarvest ? 1.0 : 0.82);
      group.add(leaf);
    }
    if (isHarvest) {
      const tip = tinySphere(0.024, "offWhite");
      tip.scale.set(0.8, 1.4, 0.8);
      tip.position.set(x, 0.255, z);
      group.add(tip);
    }
    return;
  }

  // NASA APH PH-02 'Cherry Belle' Space Radish: prominent glossy crimson-magenta root bulb + feathery spreading lobed leaves.
  const bulb = tinySphere(isHarvest ? 0.052 : 0.034, "red", BOTANY_TINTS.radishCrimson);
  bulb.scale.set(1.05, 0.88, 1.05);
  bulb.position.set(x, 0.098, z);
  group.add(bulb);
  const plumeCount = isHarvest ? 5 : 4;
  for (let i = 0; i < plumeCount; i++) {
    const plume = lobedLeaf(0.22, 0.10, 0.075, i % 2 === 0 ? "leaf" : "leafDark", BOTANY_TINTS.limeHeart);
    plume.position.set(x, 0.118, z);
    plume.rotation.set(0.36 + (i % 2) * 0.18, (i / plumeCount) * Math.PI * 2 + rng() * 0.25, 0, "YXZ");
    plume.scale.setScalar(isHarvest ? 1.0 : 0.78);
    group.add(plume);
  }
}

function buildCropTray(crop: CropKind, stage: CampaignStage, seed: number): Group {
  const group = new Group();
  const rng = createRng(seed);
  // Modular 0.52 x 0.36m hydroponic cultivation cassette tray.
  group.add(boxAt([0.52, 0.05, 0.36], "gray", [0, 0, 0], 0.01, ["bottom"]));
  group.add(boxAt([0.46, 0.02, 0.3], "steelSlate", [0, 0.04, 0], 0.005, ["bottom"]));
  const statusColor: PaletteKey = stage === "harvest" ? "doorOpen" : "cyan";
  group.add(boxAt([0.14, 0.022, 0.022], statusColor, [0, 0.028, 0.182], 0.005));

  for (const x of [-0.13, 0.13]) {
    addPlantCell(group, crop, stage, x, 0, rng);
  }
  return alignBaseCenter(group);
}

export function registerHydroponicPieces(registry: PieceRegistry): void {
  registry.register<RackParams>("NW-02-A", {
    parse: parseRack,
    variants: {
      powered: { powered: true },
      unpowered: { powered: false },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ powered }) => {
      const group = new Group();
      const width = 1.76;
      const depth = 0.74;
      // DLR EDEN ISS inspired aluminum/slate vertical farm rack with high-CRI neutral-white LED grow banks.
      group.add(boxAt([width, 0.09, depth], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      for (const zSign of [-1, 1]) {
        group.add(boxAt([1.54, 0.038, 0.042], "cyan", [0, 0.024, zSign * 0.36], 0.005));
      }
      for (const x of [-0.82, 0.82]) {
        for (const z of [-0.31, 0.31]) {
          group.add(boxAt([0.085, 2.02, 0.085], "hull", [x, 0.08, z], 0.012, ["bottom"]));
        }
        group.add(boxAt([0.034, 1.84, 0.032], "cyan", [x, 0.16, 0.355], 0.005));
      }
      group.add(boxAt([width, 0.09, depth], "white", [0, 2.08, 0], 0.018));

      // Three hydroponic nutrient trays with slate liners and broad-spectrum daylight-white LED grow banks.
      for (const y of [0.22, 0.86, 1.5]) {
        group.add(boxAt([1.58, 0.09, 0.66], "white", [0, y, 0], 0.016));
        group.add(boxAt([1.46, 0.032, 0.54], "steelSlate", [0, y + 0.075, 0], 0.006, ["bottom"]));
        group.add(boxAt([1.5, 0.055, 0.2], "hull", [0, y + 0.49, 0], 0.01));
        const bar = boxAt([1.4, 0.032, 0.11], powered ? "white" : "darkGray", [0, y + 0.466, 0], 0.006);
        if (powered) bar.geometry = boostVertexLuminance(bar.geometry, [1.85, 1.76, 1.72]);
        group.add(bar);
      }

      // Nutrient supply manifold with cyan collar ring along the side of the rack.
      const pipe = new Mesh(
        weldedColoredGeometry(pipeRun([[0.87, 0.14, 0], [0.91, 1.05, 0], [0.87, 1.96, 0]], 0.03, 8), "teal"),
        materials.M_palette,
      );
      const pipeRing = extrudedMesh(polygonShape(0.052, 8), 0.06, 0.008, "cyan", [0.91, 1.05, 0]);
      pipeRing.rotation.x = -Math.PI / 2;
      group.add(pipe, pipeRing);
      return alignBaseCenter(group);
    },
  });

  registry.register<CropParams>("NW-02-B", {
    parse: parseCrop,
    variants: {
      lettuce: { crop: "lettuce", size: "large", seed: 1 },
      tomato: { crop: "tomato", size: "large", seed: 2 },
      potato: { crop: "potato", size: "medium", seed: 3 },
      smallLettuce: { crop: "lettuce", size: "small", seed: 4 },
    },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ crop, size, seed }) => {
      const stage: CampaignStage = size === "small"
        ? "sprout"
        : size === "medium" ? "plant" : "harvest";
      return buildCropTray(crop, stage, seed);
    },
  });

  registry.register<StagedCropParams>("NX-05", {
    parse: parseStagedCrop,
    variants: {
      seed: { crop: "tomato", stage: "seed", seed: 1 },
      sprout: { crop: "tomato", stage: "sprout", seed: 2 },
      plant: { crop: "tomato", stage: "plant", seed: 3 },
      harvest: { crop: "tomato", stage: "harvest", seed: 4 },
    },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ crop, stage, seed }) => buildCropTray(crop, stage, seed),
  });
}
