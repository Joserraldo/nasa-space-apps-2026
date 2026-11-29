import { CylinderGeometry, Group, IcosahedronGeometry, Mesh, Vector3 } from "three";
import { chamferBox, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter,
  boostVertexLuminance,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  type PaletteKey,
} from "./helpers";

function cyl(rTop: number, rBot: number, len: number, segs: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["geCyl", rTop, rBot, len, segs, color], () =>
    coloredGeometry(finishGeometry(new CylinderGeometry(rTop, rBot, len, segs)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

function ball(radius: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["geBall", radius, color], () =>
    coloredGeometry(finishGeometry(new IcosahedronGeometry(radius, 0)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

function bar(a: [number, number, number], b: [number, number, number], thick: number, color: PaletteKey): Mesh {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const mesh = boxCenter([thick, d.length(), thick], color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], thick * 0.22);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  return mesh;
}

const woodTint: [number, number, number] = [0.94, 0.78, 0.54];
function woodSlab(size: [number, number, number], pos: [number, number, number]): Mesh {
  const [w, h, d] = size;
  const geo = cachedGeometry(["geWood", w, h, d], () =>
    boostVertexLuminance(coloredGeometry(chamferBox(w, h, d, 0.014), "white", { weld: true }), woodTint),
  );
  const mesh = new Mesh(geo, materials.M_palette);
  mesh.position.set(pos[0], pos[1] + h / 2, pos[2]);
  return mesh;
}

const treadmillModes = ["standard", "incline"] as const;
const weightLoads = ["heavy", "light"] as const;
const rackStyles = ["standard", "compact"] as const;
const bikeTones = ["cyan", "blue"] as const;
const benchAngles = ["flat", "incline"] as const;
const feltTones = ["blue", "teal"] as const;
const gamerTones = ["blue", "slate"] as const;
const bowlingModes = ["standard", "cosmic"] as const;
const displayThemes = ["bowling", "lounge"] as const;

export function registerGymEntertainmentPieces(registry: PieceRegistry): void {
  /* ── GY-01 Treadmill with Screen (v1-t023.60) ── */
  registry.register<{ mode: typeof treadmillModes[number] }>("GY-01", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, treadmillModes, "standard") }),
    variants: { standard: { mode: "standard" }, incline: { mode: "incline" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const deck = new Group();
      deck.add(boxAt([0.92, 0.14, 1.92], "white", [0, 0, 0], 0.022, ["bottom"]));
      deck.add(boxAt([0.68, 0.04, 1.56], "deepSlate", [0, 0.13, 0.10], 0.008));
      deck.add(boxAt([0.84, 0.22, 0.42], "steelSlate", [0, 0.10, -0.74], 0.02));
      for (const sx of [-0.46, 0.46]) {
        deck.add(boxAt([0.04, 0.036, 1.48], "cyan", [sx, 0.06, 0.10], 0.006));
      }
      deck.rotation.x = mode === "incline" ? -0.10 : 0;
      deck.position.y = mode === "incline" ? 0.10 : 0;
      group.add(deck);

      for (const sx of [-0.40, 0.40]) {
        group.add(bar([sx, 0.14, -0.82], [sx, 1.30, -0.60], 0.085, "white"));
        group.add(boxAt([0.06, 0.06, 0.42], "steelSlate", [sx, 1.12, -0.44], 0.012));
      }
      group.add(boxAt([0.88, 0.28, 0.16], "deepSlate", [0, 1.24, -0.62], 0.018));
      const ui = screenMesh(0.56, 0.22, "energy");
      ui.position.set(0, 1.38, -0.53);
      ui.rotation.x = -0.35;
      group.add(ui);
      return alignBaseCenter(group);
    },
  });

  /* ── GY-02 Bench Press Rack with Barbell & Weight Plates (v2-t072.50) ── */
  registry.register<{ load: typeof weightLoads[number] }>("GY-02", {
    parse: input => ({ load: parseChoice(parseRecord(input, ["load"]).load, weightLoads, "heavy") }),
    variants: { heavy: { load: "heavy" }, light: { load: "light" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ load }) => {
      const group = new Group();
      // Power rack base rails, uprights & crossbeam (`v2-t072.50`)
      for (const sx of [-0.66, 0.66]) {
        group.add(boxAt([0.14, 0.10, 1.46], "deepSlate", [sx, 0, 0], 0.016, ["bottom"]));
        group.add(boxAt([0.04, 0.032, 1.12], "cyan", [sx, 0.04, 0], 0.005));
        group.add(boxAt([0.12, 1.62, 0.12], "white", [sx, 0.10, -0.42], 0.016, ["bottom"]));
        group.add(boxAt([0.09, 0.07, 0.24], "steelSlate", [sx, 1.06, -0.30], 0.01));
      }
      group.add(boxAt([1.44, 0.10, 0.12], "white", [0, 1.68, -0.42], 0.016));
      // Integrated weight bench centered in rack
      group.add(boxAt([0.36, 0.42, 0.14], "white", [0, 0.08, 0.48], 0.016, ["bottom"]));
      group.add(boxAt([0.42, 0.11, 1.24], "steelSlate", [0, 0.48, 0.08], 0.02));
      // Barbell shaft + graduated plates on both ends
      const shaft = cyl(0.022, 0.022, 2.06, 8, "hull");
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0, 1.15, -0.26);
      group.add(shaft);
      const plateOffsets = load === "heavy" ? [0.80, 0.89, 0.96] : [0.80, 0.88];
      for (const sx of [-1, 1] as const) {
        for (const [idx, ox] of plateOffsets.entries()) {
          const plate = cyl(0.22 - idx * 0.025, 0.22 - idx * 0.025, 0.05, 8, idx === 0 ? "deepSlate" : "blue");
          plate.rotation.z = Math.PI / 2;
          plate.position.set(sx * ox, 1.15, -0.26);
          group.add(plate);
        }
      }
      return alignBaseCenter(group);
    },
  });

  /* ── GY-03 Dumbbell Rack (v2-t072.50) ── */
  registry.register<{ style: typeof rackStyles[number] }>("GY-03", {
    parse: input => ({ style: parseChoice(parseRecord(input, ["style"]).style, rackStyles, "standard") }),
    variants: { standard: { style: "standard" }, compact: { style: "compact" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      const width = style === "standard" ? 1.84 : 1.32;
      const half = width / 2 - 0.08;
      for (const sx of [-half, half]) {
        group.add(boxAt([0.12, 0.94, 0.56], "white", [sx, 0, 0], 0.018, ["bottom"]));
        group.add(boxAt([0.04, 0.72, 0.04], "cyan", [sx + Math.sign(sx) * 0.06, 0.12, 0.26], 0.006));
      }
      for (const [sy, sz] of [[0.34, 0.10], [0.76, -0.06]] as const) {
        group.add(boxAt([width - 0.12, 0.06, 0.28], "steelSlate", [0, sy, sz], 0.012));
        const pairs = style === "standard" ? [-0.62, -0.22, 0.22, 0.62] : [-0.36, 0.36];
        for (const dx of pairs) {
          const handle = cyl(0.02, 0.02, 0.22, 6, "hull");
          handle.rotation.x = Math.PI / 2;
          handle.position.set(dx, sy + 0.11, sz);
          group.add(handle);
          for (const dz of [-0.11, 0.11]) {
            const bell = cyl(0.075, 0.075, 0.06, 6, "deepSlate");
            bell.rotation.x = Math.PI / 2;
            bell.position.set(dx, sy + 0.11, sz + dz);
            group.add(bell);
          }
        }
      }
      return alignBaseCenter(group);
    },
  });

  /* ── GY-04 Stationary Exercise Bike ── */
  registry.register<{ tone: typeof bikeTones[number] }>("GY-04", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, bikeTones, "cyan") }),
    variants: { cyan: { tone: "cyan" }, blue: { tone: "blue" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      group.add(boxAt([0.58, 0.07, 1.24], "deepSlate", [0, 0, 0], 0.014, ["bottom"]));
      group.add(boxAt([0.26, 0.52, 0.88], "white", [0, 0.07, -0.08], 0.026, ["bottom"]));
      const flywheel = cyl(0.24, 0.24, 0.12, 10, "steelSlate");
      flywheel.rotation.z = Math.PI / 2;
      flywheel.position.set(0, 0.36, -0.34);
      group.add(flywheel);
      group.add(boxAt([0.28, 0.04, 0.48], tone, [0, 0.42, -0.06], 0.006));
      // Seat post + saddle
      group.add(bar([0, 0.50, 0.28], [0, 0.92, 0.38], 0.06, "steelSlate"));
      group.add(boxAt([0.22, 0.08, 0.30], "deepSlate", [0, 0.92, 0.38], 0.02));
      // Handlebar stem + bullhorns + console
      group.add(bar([0, 0.50, -0.38], [0, 1.12, -0.46], 0.07, "white"));
      group.add(boxAt([0.52, 0.05, 0.06], "deepSlate", [0, 1.10, -0.44], 0.012));
      group.add(boxAt([0.28, 0.18, 0.06], "steelSlate", [0, 1.14, -0.50], 0.012));
      return alignBaseCenter(group);
    },
  });

  /* ── GY-05 Weight Bench (v2-t072.50) ── */
  registry.register<{ angle: typeof benchAngles[number] }>("GY-05", {
    parse: input => ({ angle: parseChoice(parseRecord(input, ["angle"]).angle, benchAngles, "flat") }),
    variants: { flat: { angle: "flat" }, incline: { angle: "incline" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ angle }) => {
      const group = new Group();
      for (const sz of [-0.52, 0.52]) {
        group.add(boxAt([0.58, 0.08, 0.16], "deepSlate", [0, 0, sz], 0.014, ["bottom"]));
        group.add(boxAt([0.32, 0.34, 0.14], "white", [0, 0.08, sz], 0.016, ["bottom"]));
      }
      group.add(boxAt([0.12, 0.10, 1.06], "white", [0, 0.32, 0], 0.016));
      group.add(boxAt([0.44, 0.09, 0.54], "steelSlate", [0, 0.44, 0.32], 0.02));
      const backrest = boxCenter([0.44, 0.09, 0.72], "steelSlate", [0, angle === "incline" ? 0.68 : 0.485, -0.32], 0.02);
      backrest.rotation.x = angle === "incline" ? 0.58 : 0;
      group.add(backrest);
      group.add(boxAt([0.04, 0.032, 0.88], "cyan", [0.22, 0.36, 0], 0.005));
      group.add(boxAt([0.04, 0.032, 0.88], "cyan", [-0.22, 0.36, 0], 0.005));
      return alignBaseCenter(group);
    },
  });

  /* ── GY-06 Weight Plate Tree ── */
  registry.register<{ load: typeof weightLoads[number] }>("GY-06", {
    parse: input => ({ load: parseChoice(parseRecord(input, ["load"]).load, weightLoads, "heavy") }),
    variants: { heavy: { load: "heavy" }, light: { load: "light" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ load }) => {
      const group = new Group();
      group.add(boxAt([0.74, 0.08, 0.74], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.14, 1.18, 0.14], "white", [0, 0.08, 0], 0.018, ["bottom"]));
      group.add(boxAt([0.04, 0.96, 0.04], "cyan", [0, 0.18, 0.075], 0.006));
      const tiers = load === "heavy" ? [0.34, 0.72, 1.04] : [0.38, 0.86];
      for (const [idx, ty] of tiers.entries()) {
        for (const sx of [-1, 1] as const) {
          const peg = cyl(0.025, 0.025, 0.28, 6, "hull");
          peg.rotation.z = Math.PI / 2;
          peg.position.set(sx * 0.20, ty, 0);
          const p1 = cyl(0.20 - idx * 0.03, 0.20 - idx * 0.03, 0.05, 8, "deepSlate");
          p1.rotation.z = Math.PI / 2;
          p1.position.set(sx * 0.16, ty, 0);
          const p2 = cyl(0.18 - idx * 0.03, 0.18 - idx * 0.03, 0.045, 8, "blue");
          p2.rotation.z = Math.PI / 2;
          p2.position.set(sx * 0.23, ty, 0);
          group.add(peg, p1, p2);
        }
      }
      return alignBaseCenter(group);
    },
  });

  /* ── EN-01 Pool / Billiards Table (blue felt, balls & cues) ── */
  registry.register<{ felt: typeof feltTones[number] }>("EN-01", {
    parse: input => ({ felt: parseChoice(parseRecord(input, ["felt"]).felt, feltTones, "blue") }),
    variants: { blue: { felt: "blue" }, teal: { felt: "teal" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ felt }) => {
      const group = new Group();
      for (const sz of [-0.84, 0.84]) {
        group.add(boxAt([1.14, 0.68, 0.34], "white", [0, 0, sz], 0.024, ["bottom"]));
        group.add(boxAt([0.92, 0.04, 0.04], "cyan", [0, 0.08, sz + Math.sign(sz) * 0.175], 0.006));
      }
      // Sculpted outer cabinet + felt playing bed + cushions
      group.add(boxAt([1.52, 0.22, 2.68], "white", [0, 0.64, 0], 0.028));
      group.add(boxAt([1.28, 0.05, 2.42], felt, [0, 0.82, 0], 0.008));
      for (const sx of [-0.69, 0.69]) {
        group.add(boxAt([0.14, 0.08, 2.58], "steelSlate", [sx, 0.85, 0], 0.016));
      }
      for (const sz of [-1.27, 1.27]) {
        group.add(boxAt([1.50, 0.08, 0.14], "steelSlate", [0, 0.85, sz], 0.016));
      }
      // Racked billiard balls + cue stick resting cleanly on the rail
      const colors: PaletteKey[] = ["white", "warning", "red", "cyan", "leaf", "blue"];
      const spots: [number, number][] = [[0, 0.45], [0, -0.45], [-0.07, -0.56], [0.07, -0.56], [-0.14, -0.67], [0.14, -0.67]];
      spots.forEach(([bx, bz], i) => {
        const b = ball(0.036, colors[i % colors.length]);
        b.position.set(bx, 0.905, bz);
        group.add(b);
      });
      group.add(bar([0.52, 0.94, 0.96], [0.22, 0.94, -0.35], 0.024, "offWhite"));
      return alignBaseCenter(group);
    },
  });

  /* ── EN-02 Poker Table (teal felt, chip stacks & cards) ── */
  registry.register<{ felt: typeof feltTones[number] }>("EN-02", {
    parse: input => ({ felt: parseChoice(parseRecord(input, ["felt"]).felt, feltTones, "teal") }),
    variants: { teal: { felt: "teal" }, blue: { felt: "blue" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ felt }) => {
      const group = new Group();
      const ped = extrudedMesh(polygonShape(0.46, 8), 0.70, 0.02, "deepSlate", [0, 0.35, 0]);
      ped.rotation.x = -Math.PI / 2;
      const rim = extrudedMesh(polygonShape(1.18, 8), 0.14, 0.025, "white", [0, 0.74, 0]);
      rim.rotation.x = -Math.PI / 2;
      rim.scale.set(1.25, 1, 0.92);
      const feltMesh = extrudedMesh(polygonShape(0.98, 8), 0.06, 0.012, felt, [0, 0.80, 0]);
      feltMesh.rotation.x = -Math.PI / 2;
      feltMesh.scale.set(1.25, 1, 0.92);
      group.add(ped, rim, feltMesh);
      // Chip stacks & fanned playing cards around the table
      for (const [cx, cz, col] of [[-0.62, 0.24, "red"], [0.62, -0.24, "blue"], [0.0, 0.48, "warning"], [0.0, -0.48, "cyan"]] as const) {
        const stack = cyl(0.045, 0.045, 0.09, 6, col);
        stack.position.set(cx, 0.88, cz);
        group.add(stack);
        group.add(boxAt([0.09, 0.015, 0.13], "white", [cx * 0.72, 0.84, cz * 0.72], 0.004));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── EN-03 Large Gaming TV Console + Gamer Sofa ── */
  registry.register<{ tone: typeof gamerTones[number] }>("EN-03", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, gamerTones, "blue") }),
    variants: { blue: { tone: "blue" }, slate: { tone: "slate" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      const seatColor: PaletteKey = tone === "blue" ? "blue" : "steelSlate";
      // Media credenza + large slim gaming screen (`z = -1.10`)
      group.add(boxAt([2.24, 0.44, 0.48], "white", [0, 0, -1.10], 0.02, ["bottom"]));
      group.add(boxAt([2.10, 0.036, 0.04], "cyan", [0, 0.06, -0.85], 0.006));
      group.add(boxAt([2.06, 1.14, 0.08], "deepSlate", [0, 0.62, -1.16], 0.02));
      const tv = screenMesh(1.92, 1.00, "colony-map");
      tv.position.set(0, 1.19, -1.11);
      group.add(tv);
      // Facing modular 2-seat gamer sofa (`z = +0.92`)
      group.add(boxAt([2.04, 0.34, 0.82], "white", [0, 0, 0.92], 0.022, ["bottom"]));
      group.add(boxAt([1.78, 0.14, 0.68], seatColor, [0, 0.34, 0.86], 0.022));
      group.add(boxAt([2.04, 0.56, 0.16], "white", [0, 0.34, 1.24], 0.022));
      group.add(boxAt([1.78, 0.42, 0.12], seatColor, [0, 0.44, 1.14], 0.02));
      return alignBaseCenter(group);
    },
  });

  /* ── EN-04 Sci-Fi Bowling Lane, Pins & Ball Return (v2-t028.90) ── */
  registry.register<{ mode: typeof bowlingModes[number] }>("EN-04", {
    parse: input => ({ mode: parseChoice(parseRecord(input, ["mode"]).mode, bowlingModes, "standard") }),
    variants: { standard: { mode: "standard" }, cosmic: { mode: "cosmic" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      const led: PaletteKey = mode === "cosmic" ? "growLight" : "cyan";
      // Lane bed with warm wood deck, recessed gutters & glowing LED rails (`v2-t028.90`)
      group.add(boxAt([1.68, 0.10, 5.20], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(woodSlab([1.14, 0.06, 4.90], [0, 0.08, -0.05]));
      for (const sx of [-0.74, 0.74]) {
        group.add(boxAt([0.16, 0.14, 5.10], "white", [sx, 0.04, 0], 0.016));
        group.add(boxAt([0.04, 0.035, 4.80], led, [sx - Math.sign(sx) * 0.085, 0.12, 0], 0.006));
      }
      // Pinsetter hood at far end (`z = -2.42`) + 10 pins in triangle formation
      group.add(boxAt([1.66, 0.88, 0.42], "steelSlate", [0, 0.10, -2.42], 0.022, ["bottom"]));
      const pinRows = [[0], [-0.11, 0.11], [-0.22, 0, 0.22], [-0.33, -0.11, 0.11, 0.33]];
      pinRows.forEach((xs, row) => {
        for (const px of xs) {
          const pin = cyl(0.024, 0.042, 0.32, 6, "white");
          pin.position.set(px, 0.30, -1.72 - row * 0.14);
          group.add(pin);
        }
      });
      // Foreground hooded sci-fi ball return console (`z = +2.38`, `x = +0.62`) + 2 balls
      group.add(boxAt([0.46, 0.68, 0.64], "white", [0.64, 0.08, 2.28], 0.024, ["bottom"]));
      group.add(boxAt([0.36, 0.26, 0.56], "deepSlate", [0.64, 0.12, 1.88], 0.016));
      const b1 = ball(0.11, "blue");
      b1.position.set(0.64, 0.46, 1.78);
      const b2 = ball(0.11, "warning");
      b2.position.set(0.64, 0.46, 2.02);
      group.add(b1, b2);
      return alignBaseCenter(group);
    },
  });

  /* ── EN-05 Themed Entertainment Wall Screen (v2-t028.90) ── */
  registry.register<{ theme: typeof displayThemes[number] }>("EN-05", {
    parse: input => ({ theme: parseChoice(parseRecord(input, ["theme"]).theme, displayThemes, "bowling") }),
    variants: { bowling: { theme: "bowling" }, lounge: { theme: "lounge" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ theme }) => {
      const group = new Group();
      group.add(boxAt([2.88, 1.24, 0.12], "deepSlate", [0, 0, 0], 0.024));
      group.add(boxAt([2.72, 1.08, 0.14], "steelSlate", [0, 0.08, 0.01], 0.016));
      for (const sx of [-1.36, 1.36]) {
        group.add(boxAt([0.05, 0.96, 0.05], "cyan", [sx, 0.14, 0.07], 0.008));
        group.add(boxAt([0.14, 0.98, 0.12], "white", [sx + Math.sign(sx) * 0.12, 0.13, 0.02], 0.016));
      }
      for (const mx of [-0.95, 0.95]) {
        group.add(boxAt([0.18, 0.10, 0.14], "steelSlate", [mx, 1.22, -0.02], 0.012));
      }
      group.add(boxAt([2.54, 0.04, 0.04], "cyan", [0, 1.18, 0.07], 0.006));
      group.add(boxAt([2.54, 0.04, 0.04], "cyan", [0, 0.04, 0.07], 0.006));
      const ui = screenMesh(2.56, 0.96, theme === "bowling" ? "energy" : "menu");
      ui.position.set(0, 0.62, 0.09);
      group.add(ui);
      return alignBaseCenter(group);
    },
  });
}
