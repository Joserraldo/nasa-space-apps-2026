import { CylinderGeometry, Group, Mesh, OctahedronGeometry } from "three";
import { chamferBox, geodesicHalf, pipeRun, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter, boostVertexLuminance, boxAt, createRng, extrudedMesh, parseChoice, parseRecord, parseSeed,
  skyViewportMesh, weldedColoredGeometry, type PaletteKey,
} from "./helpers";
import {
  BOTANY_TINTS, chiliPodGeometry, cuppedSpoonLeafGeometry, daisyFlowerGeometry, lobedFrondGeometry, tintedMesh,
} from "./hydroponics";
import { broadLeafGeometry } from "./props";

const skylightModes = ["starry", "grow"] as const;
interface SkylightParams { mode: typeof skylightModes[number] }
function parseSkylight(input: unknown): SkylightParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, skylightModes, "starry") };
}

const tankStates = ["full", "low"] as const;
interface WaterTankParams { level: typeof tankStates[number] }
function parseWaterTank(input: unknown): WaterTankParams {
  const rec = parseRecord(input, ["level"]);
  return { level: parseChoice(rec.level, tankStates, "full") };
}

const planterTypes = ["lush", "edible"] as const;
interface TroughParams { style: typeof planterTypes[number]; seed: number }
function parseTrough(input: unknown): TroughParams {
  const rec = parseRecord(input, ["style", "seed"]);
  return {
    style: parseChoice(rec.style, planterTypes, "lush"),
    seed: parseSeed(rec.seed, 1),
  };
}

export function registerGreenhousePieces(registry: PieceRegistry): void {
  registry.register<SkylightParams>("ST-R06", {
    parse: parseSkylight,
    variants: {
      starry: { mode: "starry" },
      grow: { mode: "grow" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "cell",
      grid: { size: [4, 0.6, 4], module: 2 },
    },
    build: ({ mode }) => {
      const group = new Group();
      const sideAccent: PaletteKey = mode === "grow" ? "growLight" : "cyan";
      // Perimeter 4x0.6x4 structural ceiling beams framing a 3.04m glazed geodesic skylight opening.
      for (const z of [0.24, 3.76]) {
        group.add(boxAt([4, 0.6, 0.48], "gray", [2, 0, z], 0.022, ["top"]));
      }
      for (const x of [0.24, 3.76]) {
        group.add(boxAt([0.48, 0.6, 3.04], "gray", [x, 0, 2], 0.022, ["top"]));
      }
      for (const z of [0.52, 3.48]) {
        group.add(boxAt([2.86, 0.075, 0.1], sideAccent, [2, 0.01, z], 0.008));
      }

      // Octagonal white coffer bezel, cool slate structural collar, and glowing cyan skylight ring.
      const whiteBezel = extrudedMesh(polygonRing(1.72, 1.38, 8), 0.2, 0.02, "white", [2, 0.12, 2]);
      whiteBezel.rotation.x = -Math.PI / 2;
      const slateCollar = extrudedMesh(polygonRing(1.42, 1.24, 8), 0.26, 0.016, "steelSlate", [2, 0.18, 2]);
      slateCollar.rotation.x = -Math.PI / 2;
      const cyanRing = extrudedMesh(polygonRing(1.34, 1.2, 8), 0.055, 0.008, "cyan", [2, 0.028, 2]);
      cyanRing.rotation.x = -Math.PI / 2;
      group.add(whiteBezel, slateCollar, cyanRing);

      // Eight radial geodesic ribs converging on a central octagonal crown boss.
      for (let i = 0; i < 4; i++) {
        const rib = boxAt([2.56, 0.075, 0.095], "white", [2, 0.34, 2], 0.012);
        rib.rotation.y = (i * Math.PI) / 4;
        group.add(rib);
      }
      const crown = extrudedMesh(polygonShape(0.24, 8), 0.12, 0.014, "steelSlate", [2, 0.36, 2]);
      crown.rotation.x = -Math.PI / 2;
      const crownLed = extrudedMesh(polygonShape(0.14, 8), 0.04, 0.006, "cyan", [2, 0.295, 2]);
      crownLed.rotation.x = -Math.PI / 2;
      group.add(crown, crownLed);

      // Translucent M_glass geodesic dome panes beneath daylight skylight diffuser (grow) or starry sky (starry).
      const glassDome = new Mesh(geodesicHalf(1.28, 1), materials.M_glass);
      glassDome.scale.set(1, 0.32, 1);
      glassDome.position.set(2, 0.14, 2);
      if (mode === "grow") {
        const daylight = boxAt([2.88, 0.04, 2.88], "ice", [2, 0.54, 2], 0.008, ["top"]);
        daylight.geometry = boostVertexLuminance(daylight.geometry, [1.45, 1.48, 1.56]);
        group.add(glassDome, daylight);
      } else {
        const sky = skyViewportMesh(2.96, 2.96);
        sky.rotation.x = Math.PI / 2;
        sky.position.set(2, 0.56, 2);
        group.add(glassDome, sky);
      }
      return group;
    },
  });

  registry.register<WaterTankParams>("NW-02-C", {
    parse: parseWaterTank,
    variants: {
      full: { level: "full" },
      low: { level: "low" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ level }) => {
      const group = new Group();
      const statusColor: PaletteKey = level === "full" ? "cyan" : "warning";
      const waterH = level === "full" ? 1.32 : 0.64;

      // Cool slate octagonal plinth with cyan floor-graze ring + armored white cylindrical tank + M_glass sight strip.
      const base = extrudedMesh(polygonShape(0.54, 8), 0.12, 0.016, "steelSlate", [0, 0.06, 0]);
      base.rotation.x = -Math.PI / 2;
      const floorGlow = extrudedMesh(polygonRing(0.56, 0.49, 8), 0.042, 0.006, "cyan", [0, 0.024, 0]);
      floorGlow.rotation.x = -Math.PI / 2;
      const shell = extrudedMesh(polygonShape(0.46, 10), 1.82, 0.022, "white", [0, 1.03, 0]);
      shell.rotation.x = -Math.PI / 2;
      const cap = extrudedMesh(polygonShape(0.42, 10), 0.14, 0.02, "hull", [0, 2.0, 0]);
      cap.rotation.x = -Math.PI / 2;
      group.add(base, floorGlow, shell, cap);

      for (const y of [0.38, 1.04, 1.7]) {
        const band = extrudedMesh(polygonRing(0.49, 0.44, 10), 0.075, 0.01, "steelSlate", [0, y, 0]);
        band.rotation.x = -Math.PI / 2;
        group.add(band);
      }
      const statusRing = extrudedMesh(polygonRing(0.495, 0.45, 10), 0.045, 0.007, statusColor, [0, 1.82, 0]);
      statusRing.rotation.x = -Math.PI / 2;
      group.add(statusRing);

      // Front sight-glass recess: deepSlate frame + luminous water column + M_glass visor pane.
      group.add(boxAt([0.22, 1.48, 0.08], "deepSlate", [0, 0.28, 0.43], 0.014));
      group.add(boxAt([0.13, waterH, 0.055], "cyan", [0, 0.32, 0.452], 0.008));
      const visorGlass = new Mesh(chamferBox(0.16, 1.4, 0.032, 0.008), materials.M_glass);
      visorGlass.position.set(0, 1.02, 0.478);
      group.add(visorGlass);

      // Side feed pipe with glowing cyan coupling ring.
      const pipe = new Mesh(
        weldedColoredGeometry(
          pipeRun([[0.42, 0.26, 0], [0.54, 0.4, 0], [0.54, 1.88, 0], [0.22, 2.12, 0]], 0.042, 8),
          "teal",
        ),
        materials.M_palette,
      );
      const pipeGlow = extrudedMesh(polygonShape(0.068, 8), 0.07, 0.008, "cyan", [0.54, 1.14, 0]);
      pipeGlow.rotation.x = -Math.PI / 2;
      group.add(pipe, pipeGlow);
      return alignBaseCenter(group);
    },
  });

  registry.register<TroughParams>("AT-05", {
    parse: parseTrough,
    variants: {
      lush: { style: "lush", seed: 1 },
      edible: { style: "edible", seed: 4 },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style, seed }) => {
      const group = new Group();
      const rng = createRng(seed);
      // Rectangular botanical planter box with cool slate base, cyan kick-strip, white trough & low-poly foliage.
      group.add(boxAt([1.56, 0.1, 0.56], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      for (const zSign of [-1, 1]) {
        group.add(boxAt([1.38, 0.04, 0.042], "cyan", [0, 0.025, zSign * 0.275], 0.005));
      }
      group.add(boxAt([1.68, 0.42, 0.66], "white", [0, 0.1, 0], 0.024, ["bottom"]));
      group.add(boxAt([1.52, 0.06, 0.5], "hull", [0, 0.48, 0], 0.01, ["bottom"]));
      group.add(boxAt([1.46, 0.045, 0.44], "oxide", [0, 0.5, 0], 0.008, ["bottom"]));

      const mkLeaf = (len: number, w: number, arch: number, color: PaletteKey, tint?: [number, number, number]) =>
        tintedMesh(`at05Leaf:${len}:${w}:${arch}`, () => broadLeafGeometry(len, w, arch), color, tint);
      const mkSpoon = (len: number, w: number, cup: number, color: PaletteKey, tint?: [number, number, number]) =>
        tintedMesh(`at05Spoon:${len}:${w}:${cup}`, () => cuppedSpoonLeafGeometry(len, w, cup), color, tint);
      const mkLobed = (len: number, w: number, arch: number, color: PaletteKey, tint?: [number, number, number]) =>
        tintedMesh(`at05Lobed:${len}:${w}:${arch}`, () => lobedFrondGeometry(len, w, arch), color, tint);
      const mkPod = (len: number, r: number, color: PaletteKey, tint?: [number, number, number]) =>
        tintedMesh(`at05Pod:${len}:${r}`, () => chiliPodGeometry(len, r), color, tint);
      const mkDaisy = (r: number, color: PaletteKey, tint?: [number, number, number]) =>
        tintedMesh(`at05Daisy:${r}`, () => daisyFlowerGeometry(r), color, tint);
      const mkFruit = (r: number, color: PaletteKey, tint?: [number, number, number]) => {
        const geo = cachedGeometry(["at05Fruit", r, color, tint?.join(",") ?? ""], () => {
          const raw = new OctahedronGeometry(r, 0);
          const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
          raw.dispose();
          return tint ? boostVertexLuminance(base, tint) : base;
        });
        return new Mesh(geo, materials.M_palette);
      };
      const mkRod = (h: number, r: number, color: PaletteKey, tint?: [number, number, number]) => {
        const geo = cachedGeometry(["at05Rod4", h, r, color, tint?.join(",") ?? ""], () => {
          const raw = new CylinderGeometry(r * 0.88, r * 1.12, h, 4);
          const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
          raw.dispose();
          return tint ? boostVertexLuminance(base, tint) : base;
        });
        return new Mesh(geo, materials.M_palette);
      };

      if (style === "edible") {
        // 1. Left bay (-0.54): NASA 'Outredgeous' Red Romaine (deep burgundy cupped vase + bright lime heart)
        //    + front NASA 'Extra Dwarf' Pak Choi (crisp snow-white curved stalks + dark-emerald spoons).
        for (let i = 0; i < 6; i++) {
          const outer = mkSpoon(0.30, 0.18, 0.10, "red", BOTANY_TINTS.redRomaine);
          outer.position.set(-0.56, 0.535, -0.02);
          outer.rotation.set(0.62 + (i % 2) * 0.14, (i / 6) * Math.PI * 2 + rng() * 0.2, 0, "YXZ");
          group.add(outer);
        }
        for (let i = 0; i < 4; i++) {
          const heart = mkSpoon(0.20, 0.15, 0.08, "leaf", BOTANY_TINTS.limeHeart);
          heart.position.set(-0.56, 0.555, -0.02);
          heart.rotation.set(0.28 + (i % 2) * 0.10, (i / 4) * Math.PI * 2 + 0.4, 0, "YXZ");
          group.add(heart);
        }
        for (let i = 0; i < 4; i++) {
          const yaw = (i / 4) * Math.PI * 2 + 0.3;
          const stalk = mkRod(0.11, 0.022, "offWhite", BOTANY_TINTS.pakChoiStem);
          stalk.position.set(-0.26 + Math.sin(yaw) * 0.032, 0.58, 0.11 + Math.cos(yaw) * 0.032);
          stalk.rotation.set(0.45, yaw, 0, "YXZ");
          group.add(stalk);
          const blade = mkSpoon(0.15, 0.13, 0.05, "leafDark", BOTANY_TINTS.pakChoiBlade);
          blade.position.set(-0.26 + Math.sin(yaw) * 0.052, 0.61, 0.11 + Math.cos(yaw) * 0.052);
          blade.rotation.set(0.68, yaw, 0, "YXZ");
          group.add(blade);
        }

        // 2. Center bay (0.02): NASA VEG-05 'Red Robin' Cherry Tomato + APH PH-04 Hatch Chile Pepper shrub.
        for (const sx of [-0.08, 0.10]) {
          const stake = mkRod(0.54, 0.012, "steelSlate");
          stake.position.set(sx, 0.52 + 0.27, -0.04);
          group.add(stake);
        }
        const cross = mkRod(0.22, 0.009, "steelSlate");
        cross.rotation.z = Math.PI / 2;
        cross.position.set(0.01, 0.94, -0.04);
        group.add(cross);
        for (let i = 0; i < 6; i++) {
          const vineLeaf = mkLobed(0.25, 0.14, 0.09, i % 2 === 0 ? "leafDark" : "leaf");
          vineLeaf.position.set((i % 2 === 0 ? -0.04 : 0.05), 0.58 + i * 0.068, (i % 3 - 1) * 0.03);
          vineLeaf.rotation.set(0.58 + (i % 2) * 0.18, i * 2.15 + rng() * 0.25, 0, "YXZ");
          group.add(vineLeaf);
        }
        for (const [fx, fy, fz, col, tint] of [
          [-0.08, 0.72, 0.08, "red", BOTANY_TINTS.tomatoRed],
          [0.09, 0.79, 0.07, "red", BOTANY_TINTS.tomatoRed],
          [-0.01, 0.87, 0.09, "warning", BOTANY_TINTS.tomatoGold],
          [0.05, 0.94, -0.01, "red", BOTANY_TINTS.tomatoRed],
        ] as const) {
          const tomato = mkFruit(0.038, col, tint);
          tomato.position.set(fx, fy, fz);
          group.add(tomato);
        }
        // Hanging Hatch Chile pods (red + emerald green)
        for (const [px, py, pz, yaw, col, tint] of [
          [0.24, 0.78, 0.04, 0.3, "red", BOTANY_TINTS.tomatoRed],
          [0.18, 0.74, -0.06, -0.6, "leaf", BOTANY_TINTS.pepperGreen],
          [0.28, 0.72, -0.02, 1.4, "red", BOTANY_TINTS.tomatoRed],
        ] as const) {
          const pod = mkPod(0.125, 0.024, col, tint);
          pod.position.set(px, py, pz);
          pod.rotation.set(0.18, yaw, 0, "YXZ");
          group.add(pod);
        }

        // 3. Right bay (+0.52): NASA VEG-01C 'Profusion' Orange Space Zinnias + APH PH-01 Golden Dwarf Wheat + Space Radishes.
        // Bushy clasping zinnia foliage mound beneath the blooms so stems look lush and grounded.
        for (let i = 0; i < 5; i++) {
          const zLeaf = mkLeaf(0.20, 0.11, 0.07, "leaf", BOTANY_TINTS.basilGloss);
          zLeaf.position.set(0.52, 0.56 + (i % 2) * 0.04, 0.02);
          zLeaf.rotation.set(0.54 + (i % 2) * 0.18, (i / 5) * Math.PI * 2 + rng() * 0.3, 0, "YXZ");
          group.add(zLeaf);
        }
        for (const [zx, zy, zz, tilt] of [
          [0.44, 0.78, 0.06, 0.28],
          [0.54, 0.82, -0.03, -0.18],
          [0.62, 0.75, 0.08, 0.32],
        ] as const) {
          const stem = mkRod(zy - 0.52, 0.010, "leafDark");
          stem.position.set(zx, 0.52 + (zy - 0.52) / 2, zz);
          group.add(stem);
          const bloom = mkDaisy(0.074, "warning", BOTANY_TINTS.zinniaOrange);
          bloom.position.set(zx, zy, zz);
          bloom.rotation.set(tilt, rng() * Math.PI, 0);
          group.add(bloom);
          const disc = mkFruit(0.026, "yellow", BOTANY_TINTS.zinniaGold);
          disc.scale.set(1.15, 0.5, 1.15);
          disc.position.set(zx, zy + 0.016, zz);
          group.add(disc);
        }
        // Golden Dwarf Wheat stalks behind zinnias
        for (let i = 0; i < 5; i++) {
          const wx = 0.42 + i * 0.065;
          const wz = -0.12 + (i % 2) * 0.05;
          const culm = mkRod(0.36 + (i % 2) * 0.06, 0.008, "leaf", BOTANY_TINTS.wheatBlade);
          culm.position.set(wx, 0.52 + 0.18 + (i % 2) * 0.03, wz);
          culm.rotation.z = (i - 2) * -0.07;
          group.add(culm);
          const ear = mkFruit(0.022, "warning", BOTANY_TINTS.wheatGoldEar);
          ear.scale.set(0.85, 3.2, 0.85);
          ear.position.set(wx + (i - 2) * 0.02, 0.90 + (i % 2) * 0.06, wz);
          group.add(ear);
        }
        // Exposed crimson Space Radish bulbs along front right edge
        for (const [rx, rz] of [[0.34, 0.12], [0.50, 0.14]] as const) {
          const bulb = mkFruit(0.050, "red", BOTANY_TINTS.radishCrimson);
          bulb.scale.set(1.05, 0.86, 1.05);
          bulb.position.set(rx, 0.56, rz);
          group.add(bulb);
          for (let j = 0; j < 2; j++) {
            const plume = mkLobed(0.20, 0.10, 0.06, "leaf", BOTANY_TINTS.limeHeart);
            plume.position.set(rx, 0.58, rz);
            plume.rotation.set(0.32 + j * 0.18, j * Math.PI + rng() * 0.5, 0, "YXZ");
            group.add(plume);
          }
        }
      } else {
        // Lush botanical & oxygenating planter: Red Russian Kale (left) + Golden Dwarf Wheat & Zinnias (center) + Outredgeous Romaine (right).
        for (let i = 0; i < 6; i++) {
          const yaw = (i / 6) * Math.PI * 2 + rng() * 0.2;
          const petiole = mkRod(0.18, 0.013, "red", BOTANY_TINTS.kaleMagentaStem);
          petiole.position.set(-0.50 + Math.sin(yaw) * 0.04, 0.62, Math.cos(yaw) * 0.04);
          petiole.rotation.set(0.58, yaw, 0, "YXZ");
          group.add(petiole);
          const frond = mkLobed(0.32, 0.17, 0.12, "teal", BOTANY_TINTS.kaleBlueGreen);
          frond.position.set(-0.50, 0.55, 0);
          frond.rotation.set(0.68 + (i % 2) * 0.16, yaw, 0, "YXZ");
          group.add(frond);
        }
        // Center golden wheat & scarlet-orange space zinnias
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const culm = mkRod(0.40 + (i % 2) * 0.06, 0.009, "leaf", BOTANY_TINTS.wheatBlade);
          culm.position.set(Math.cos(a) * 0.08, 0.72, Math.sin(a) * 0.08);
          group.add(culm);
          const ear = mkFruit(0.022, "warning", BOTANY_TINTS.wheatGoldEar);
          ear.scale.set(0.85, 3.2, 0.85);
          ear.position.set(Math.cos(a) * 0.10, 0.94 + (i % 2) * 0.06, Math.sin(a) * 0.10);
          group.add(ear);
        }
        for (const [zx, zy, zz] of [[-0.08, 0.78, 0.12], [0.10, 0.82, 0.10]] as const) {
          const bloom = mkDaisy(0.072, "warning", BOTANY_TINTS.zinniaOrange);
          bloom.position.set(zx, zy, zz);
          bloom.rotation.set(0.32, rng() * Math.PI, 0);
          group.add(bloom);
          const disc = mkFruit(0.026, "yellow", BOTANY_TINTS.zinniaGold);
          disc.scale.set(1.15, 0.5, 1.15);
          disc.position.set(zx, zy + 0.015, zz);
          group.add(disc);
        }
        // Right burgundy Outredgeous romaine + crisp lime heart
        for (let i = 0; i < 6; i++) {
          const blade = mkSpoon(0.26, 0.16, 0.09, "red", BOTANY_TINTS.redRomaine);
          blade.position.set(0.50, 0.545, 0);
          blade.rotation.set(0.58 + (i % 2) * 0.18, (i / 6) * Math.PI * 2 + rng() * 0.2, 0, "YXZ");
          group.add(blade);
        }
        for (let i = 0; i < 3; i++) {
          const heart = mkLeaf(0.18, 0.10, 0.06, "leaf", BOTANY_TINTS.limeHeart);
          heart.position.set(0.50, 0.56, 0);
          heart.rotation.set(0.28, (i / 3) * Math.PI * 2, 0, "YXZ");
          group.add(heart);
        }
      }
      return alignBaseCenter(group);
    },
  });
}
