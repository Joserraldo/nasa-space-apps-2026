import { CylinderGeometry, Group, IcosahedronGeometry, Mesh, TorusGeometry, Vector3 } from "three";
import { chamferBox, polygonRing, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  type PaletteKey,
} from "./helpers";

function cyl(rTop: number, rBot: number, len: number, segs: number, color: PaletteKey): Mesh {
  const geo = cachedGeometry(["abdCyl", rTop, rBot, len, segs, color], () =>
    coloredGeometry(finishGeometry(new CylinderGeometry(rTop, rBot, len, segs)), color, { weld: true }),
  );
  return new Mesh(geo, materials.M_palette);
}

function strut(a: [number, number, number], b: [number, number, number], w: number, color: PaletteKey): Mesh {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const mesh = boxCenter([w, d.length(), w], color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], w * 0.22);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  return mesh;
}

function holoPart(w: number, h: number, d: number, pos: [number, number, number], bevel = 0.02): Mesh {
  const safe = Math.min(bevel, w * 0.28, h * 0.28, d * 0.28);
  const geo = cachedGeometry(["at03HoloBox", w, h, d, safe], () =>
    coloredGeometry(chamferBox(w, h, d, safe), "cyan", { weld: true }),
  );
  const mesh = new Mesh(geo, materials.M_hologram);
  mesh.position.set(...pos);
  return mesh;
}

const tones = ["cyan", "warm"] as const;
const holoPoses = ["standing", "briefing"] as const;
const seatTones = ["blue", "slate"] as const;
const tierModes = ["threeTier", "twoTier"] as const;
const lecternModes = ["standard", "command"] as const;
const dineTones = ["blue", "teal"] as const;

export function registerAtriumBriefingDiningPieces(registry: PieceRegistry): void {
  /* ── AT-01 Abstract Atrium Sculpture with Glowing Orb & Orbital Rings (v2-t008.20) ── */
  registry.register<{ tone: typeof tones[number] }>("AT-01", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, tones, "cyan") }),
    variants: { cyan: { tone: "cyan" }, warm: { tone: "warm" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      const orbColor: PaletteKey = tone === "cyan" ? "cyan" : "yellow";
      // Octagonal tiered pedestal + glowing rim ring
      const base1 = extrudedMesh(polygonShape(1.24, 8), 0.16, 0.025, "deepSlate", [0, 0.08, 0]);
      base1.rotation.x = -Math.PI / 2;
      const base2 = extrudedMesh(polygonShape(1.02, 8), 0.18, 0.025, "white", [0, 0.24, 0]);
      base2.rotation.x = -Math.PI / 2;
      const ledRing = extrudedMesh(polygonRing(1.08, 1.00, 8), 0.04, 0.008, "cyan", [0, 0.17, 0]);
      ledRing.rotation.x = -Math.PI / 2;
      group.add(base1, base2, ledRing);

      // Twin sweeping sculpted ribbon figures arching upward to cradle the orb
      for (const s of [-1, 1] as const) {
        group.add(strut([s * 0.56, 0.34, s * 0.12], [s * 0.26, 1.24, -s * 0.10], 0.22, "white"));
        group.add(strut([s * 0.26, 1.24, -s * 0.10], [s * 0.34, 2.02, 0.0], 0.16, "offWhite"));
        group.add(strut([s * 0.34, 2.02, 0.0], [s * 0.14, 2.46, 0.0], 0.10, "white"));
      }
      // Central glowing celestial orb + twin tilted orbital torus rings
      const orbGeo = cachedGeometry(["at01Orb", orbColor], () =>
        coloredGeometry(finishGeometry(new IcosahedronGeometry(0.26, 1)), orbColor, { weld: true }),
      );
      const orb = new Mesh(orbGeo, materials.M_palette);
      orb.position.set(0, 2.52, 0);
      group.add(orb);

      const ringGeo = cachedGeometry(["at01Ring"], () =>
        coloredGeometry(finishGeometry(new TorusGeometry(0.46, 0.036, 6, 16)), "white", { weld: true }),
      );
      const r1 = new Mesh(ringGeo, materials.M_palette);
      r1.position.set(0, 2.52, 0);
      r1.rotation.set(0.65, 0.35, 0.2);
      const r2 = new Mesh(ringGeo, materials.M_palette);
      r2.position.set(0, 2.52, 0);
      r2.rotation.set(-0.55, 0.85, -0.35);
      group.add(r1, r2);
      return alignBaseCenter(group);
    },
  });

  /* ── AT-03 Translucent Cyan Person Hologram on Projector Plinth ── */
  registry.register<{ pose: typeof holoPoses[number] }>("AT-03", {
    parse: input => ({ pose: parseChoice(parseRecord(input, ["pose"]).pose, holoPoses, "standing") }),
    variants: { standing: { pose: "standing" }, briefing: { pose: "briefing" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ pose }) => {
      const group = new Group();
      const base = extrudedMesh(polygonShape(0.56, 8), 0.14, 0.02, "deepSlate", [0, 0.07, 0]);
      base.rotation.x = -Math.PI / 2;
      const lens = extrudedMesh(polygonRing(0.42, 0.30, 8), 0.04, 0.008, "cyan", [0, 0.15, 0]);
      lens.rotation.x = -Math.PI / 2;
      group.add(base, lens);

      // Stylized Style-A faceted holographic crew figure (`M_hologram`)
      group.add(holoPart(0.14, 0.68, 0.14, [-0.11, 0.54, 0], 0.025));
      group.add(holoPart(0.14, 0.68, 0.14, [0.11, 0.54, 0], 0.025));
      group.add(holoPart(0.40, 0.56, 0.22, [0, 1.18, 0], 0.04));
      group.add(holoPart(0.28, 0.30, 0.26, [0, 1.66, 0], 0.045));
      const leftArm = holoPart(0.11, 0.48, 0.11, [-0.28, 1.18, pose === "briefing" ? 0.12 : 0], 0.02);
      leftArm.rotation.x = pose === "briefing" ? -0.65 : 0.08;
      const rightArm = holoPart(0.11, 0.48, 0.11, [0.28, 1.18, pose === "briefing" ? 0.18 : 0], 0.02);
      rightArm.rotation.x = pose === "briefing" ? -0.95 : -0.08;
      group.add(leftArm, rightArm);
      return alignBaseCenter(group);
    },
  });

  /* ── BR-01 Auditorium Seat with Side LED Strip (v1-t008.90 / v2-t003.00) ── */
  registry.register<{ tone: typeof seatTones[number] }>("BR-01", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, seatTones, "blue") }),
    variants: { blue: { tone: "blue" }, slate: { tone: "slate" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      const cushion: PaletteKey = tone === "blue" ? "blue" : "steelSlate";
      group.add(boxAt([0.52, 0.10, 0.56], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.22, 0.28, 0.28], "steelSlate", [0, 0.10, -0.04], 0.014, ["bottom"]));
      group.add(boxAt([0.62, 0.12, 0.58], "white", [0, 0.36, 0.04], 0.022));
      group.add(boxAt([0.52, 0.09, 0.48], cushion, [0, 0.45, 0.06], 0.02));
      const back = new Group();
      back.add(boxAt([0.64, 0.78, 0.12], "white", [0, 0, 0], 0.024));
      back.add(boxAt([0.50, 0.64, 0.07], cushion, [0, 0.08, 0.05], 0.018));
      back.position.set(0, 0.44, -0.24);
      back.rotation.x = -0.14;
      group.add(back);
      for (const sx of [-0.34, 0.34]) {
        group.add(boxAt([0.09, 0.52, 0.56], "white", [sx, 0.16, 0.02], 0.018));
        group.add(boxAt([0.032, 0.36, 0.04], "cyan", [sx * 1.12, 0.24, 0.28], 0.006));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── BR-02 Stepped Auditorium Tier Risers with Edge LED (v2-t003.00) ── */
  registry.register<{ tiers: typeof tierModes[number] }>("BR-02", {
    parse: input => ({ tiers: parseChoice(parseRecord(input, ["tiers"]).tiers, tierModes, "threeTier") }),
    variants: { threeTier: { tiers: "threeTier" }, twoTier: { tiers: "twoTier" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tiers }) => {
      const group = new Group();
      const count = tiers === "threeTier" ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const h = (i + 1) * 0.32;
        const z = 0.85 - i * 0.85;
        group.add(boxAt([3.60, h, 0.86], "white", [0, 0, z], 0.02, ["bottom"]));
        group.add(boxAt([3.46, 0.04, 0.76], "steelSlate", [0, h - 0.02, z], 0.01));
        group.add(boxAt([3.40, 0.032, 0.036], "cyan", [0, h - 0.04, z + 0.435], 0.006));
      }
      for (const sx of [-1.84, 1.84]) {
        group.add(boxAt([0.08, count * 0.32 + 0.06, count * 0.86], "steelSlate", [sx, 0, count === 3 ? 0 : 0.425], 0.014, ["bottom"]));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── BR-03 Briefing Lectern / Podium ── */
  registry.register<{ style: typeof lecternModes[number] }>("BR-03", {
    parse: input => ({ style: parseChoice(parseRecord(input, ["style"]).style, lecternModes, "standard") }),
    variants: { standard: { style: "standard" }, command: { style: "command" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      group.add(boxAt([0.78, 0.08, 0.62], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([0.56, 0.96, 0.38], "white", [0, 0.08, -0.02], 0.022, ["bottom"]));
      group.add(boxAt([0.34, 0.82, 0.08], "steelSlate", [0, 0.14, 0.16], 0.014));
      group.add(boxAt([0.045, 0.72, 0.04], "cyan", [0, 0.20, 0.21], 0.006));
      for (const sx of [-0.31, 0.31]) {
        group.add(boxAt([0.06, 0.86, 0.30], "steelSlate", [sx, 0.12, -0.02], 0.012));
      }
      const top = new Group();
      top.add(boxAt([0.84, 0.08, 0.56], "white", [0, 0, 0], 0.02));
      top.add(boxAt([0.76, 0.03, 0.04], "steelSlate", [0, 0.08, 0.24], 0.006));
      const ui = screenMesh(0.48, 0.28, style === "command" ? "colony-map" : "terminal");
      ui.position.set(0, 0.086, 0);
      ui.rotation.x = -Math.PI / 2;
      top.add(ui);
      top.position.set(0, 1.04, 0.04);
      top.rotation.x = 0.26;
      group.add(top);
      return alignBaseCenter(group);
    },
  });

  /* ── DN-03 Dining U-Shaped Booth Banquette (v1-t019.90) ── */
  registry.register<{ tone: typeof dineTones[number] }>("DN-03", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, dineTones, "blue") }),
    variants: { blue: { tone: "blue" }, teal: { tone: "teal" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      // Back bench section
      group.add(boxAt([2.36, 0.36, 0.68], "white", [0, 0, -0.78], 0.024, ["bottom"]));
      group.add(boxAt([2.18, 0.12, 0.56], tone, [0, 0.36, -0.74], 0.022));
      group.add(boxAt([2.36, 0.64, 0.16], "white", [0, 0.36, -1.04], 0.022));
      group.add(boxAt([2.12, 0.46, 0.11], tone, [0, 0.46, -0.94], 0.02));
      // Twin side wings forming the U-booth
      for (const sx of [-0.94, 0.94]) {
        group.add(boxAt([0.62, 0.36, 1.56], "white", [sx, 0, 0.32], 0.024, ["bottom"]));
        group.add(boxAt([0.50, 0.12, 1.44], tone, [sx - Math.sign(sx) * 0.04, 0.36, 0.34], 0.022));
        group.add(boxAt([0.16, 0.64, 1.56], "white", [sx + Math.sign(sx) * 0.24, 0.36, 0.32], 0.022));
        group.add(boxAt([0.11, 0.46, 1.38], tone, [sx + Math.sign(sx) * 0.14, 0.46, 0.32], 0.02));
        group.add(boxAt([0.04, 0.036, 1.28], "cyan", [sx - Math.sign(sx) * 0.31, 0.06, 0.34], 0.006));
      }
      return alignBaseCenter(group);
    },
  });

  /* ── DN-05 Counter Bar with Integrated LED & 3 Bar Stools (v2-t013.10) ── */
  registry.register<{ tone: typeof dineTones[number] }>("DN-05", {
    parse: input => ({ tone: parseChoice(parseRecord(input, ["tone"]).tone, dineTones, "blue") }),
    variants: { blue: { tone: "blue" }, teal: { tone: "teal" } },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => {
      const group = new Group();
      // Cantilevered cool-white bar counter + dark kick panel + glowing cyan lip
      group.add(boxAt([2.68, 0.12, 0.56], "deepSlate", [0, 0, -0.34], 0.016, ["bottom"]));
      group.add(boxAt([2.62, 0.84, 0.50], "steelSlate", [0, 0.12, -0.34], 0.018, ["bottom"]));
      group.add(boxAt([2.84, 0.12, 0.78], "white", [0, 0.96, -0.26], 0.024));
      group.add(boxAt([2.66, 0.036, 0.04], "cyan", [0, 0.93, 0.135], 0.006));
      // Three matching pedestal bar stools neatly spaced in front (`z = +0.44`)
      for (const sx of [-0.90, 0, 0.90]) {
        const base = cyl(0.18, 0.22, 0.05, 8, "deepSlate");
        base.position.set(sx, 0.025, 0.46);
        const post = cyl(0.045, 0.055, 0.66, 8, "steelSlate");
        post.position.set(sx, 0.36, 0.46);
        const seat = cyl(0.21, 0.18, 0.10, 8, tone);
        seat.position.set(sx, 0.72, 0.46);
        group.add(base, post, seat);
      }
      return alignBaseCenter(group);
    },
  });
}
