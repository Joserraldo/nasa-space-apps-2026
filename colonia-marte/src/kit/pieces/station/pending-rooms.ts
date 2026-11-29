import { BoxGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, Vector2, Vector3 } from "three";
import { chamferBox, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";
import {
  alignBaseCenter,
  boostVertexLuminance,
  boxAt,
  boxCenter,
  decalScreenMesh,
  extraScreenMesh,
  extrudedMesh,
  parseChoice,
  parseRecord,
  wallBoardMesh,
  type PaletteKey,
} from "./helpers";
import { wallBoardKeys, type DecalType, type WallBoardKey } from "../../../materials/screens";

function cyl(radius: number, length: number, color: PaletteKey, segs = 8, tint?: [number, number, number]): Mesh {
  const geo = cachedGeometry(["pendingCyl", radius, length, color, segs, tint?.join(",") ?? ""], () => {
    const base = coloredGeometry(finishGeometry(new CylinderGeometry(radius, radius, length, segs)), color, { weld: true });
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  return new Mesh(geo, materials.M_palette);
}

function latheAroundY(
  key: string,
  profile: readonly [radius: number, y: number][],
  segs: number,
  color: PaletteKey,
  tint?: [number, number, number],
): Mesh {
  const geo = cachedGeometry(["pendingLatheY", key, segs, color, tint?.join(",") ?? ""], () => {
    const raw = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segs);
    if (profile.some(([r]) => r === 0)) {
      const idx = raw.getIndex()!;
      const stride = profile.length;
      const kept: number[] = [];
      for (let i = 0; i < idx.count; i += 3) {
        const tri = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
        if (tri.filter(v => profile[v % stride][0] === 0).length < 2) kept.push(...tri);
      }
      raw.setIndex(kept);
    }
    const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  return new Mesh(geo, materials.M_palette);
}

function tintedBox(
  size: [number, number, number],
  color: PaletteKey,
  center: [number, number, number],
  tint: [number, number, number],
  bevel?: number,
): Mesh {
  const [w, h, d] = size;
  const b = bevel ?? Math.min(w, h, d) * 0.14;
  const safe = Math.max(0.004, Math.min(b, w * 0.3, h * 0.3, d * 0.3));
  const geo = cachedGeometry(["pendingTBox", w, h, d, safe, color, tint.join(",")], () =>
    boostVertexLuminance(coloredGeometry(chamferBox(w, h, d, safe), color, { weld: true }), tint),
  );
  const mesh = new Mesh(geo, materials.M_palette);
  mesh.position.set(...center);
  return mesh;
}

function strutBeam(a: [number, number, number], b: [number, number, number], thickness: number, color: PaletteKey): Mesh {
  const delta = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const mesh = boxCenter(
    [thickness, delta.length(), thickness],
    color,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    thickness * 0.22,
  );
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  return mesh;
}

function flatCell(size: [number, number, number], color: PaletteKey, center: [number, number, number], tint?: [number, number, number]): Mesh {
  const [w, h, d] = size;
  const geo = cachedGeometry(["pendingFlatCell", w, h, d, color, tint?.join(",") ?? ""], () => {
    const raw = new BoxGeometry(w, h, d);
    const base = coloredGeometry(finishGeometry(raw), color, { weld: true });
    raw.dispose();
    return tint ? boostVertexLuminance(base, tint) : base;
  });
  const mesh = new Mesh(geo, materials.M_palette);
  mesh.position.set(...center);
  return mesh;
}

/* ── NW-18 Realistic Mars Orbiter Satellite + Orbital Payload Adapter Cradle (largeFurniture, 3 LODs) ── */
const satConfigs = ["stowed", "deployed"] as const;
export interface SatelliteParams {
  detail: VehicleDetail;
  config: typeof satConfigs[number];
}
export function parseSatellite(input: unknown): SatelliteParams {
  const rec = parseRecord(input, ["detail", "config"]);
  return {
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
    config: parseChoice(rec.config, satConfigs, "stowed"),
  };
}

const KAPTON_GOLD: [number, number, number] = [0.96, 0.74, 0.34];
const KAPTON_COPPER: [number, number, number] = [0.84, 0.56, 0.28];
const TITANIUM_BRIGHT: [number, number, number] = [0.96, 0.99, 1.06];
const SOLAR_CELL_TINT: [number, number, number] = [0.68, 0.82, 1.18];

function buildSatelliteAssembly(detail: VehicleDetail, config: "stowed" | "deployed"): Group {
  const group = new Group();
  const dishSegs = detail === "near" ? 16 : detail === "middle" ? 10 : 6;
  const nozzleSegs = detail === "near" ? 12 : detail === "middle" ? 8 : 6;

  // 1. Bolted Orbital Payload Deployment Cradle & Pneumatic Clamp-Band Ring (zero caster wheels in space!)
  group.add(boxAt([1.92, 0.09, 1.56], "deepSlate", [0, 0, 0], 0.014, ["bottom"]));
  for (const sz of [-0.62, 0.62]) {
    group.add(boxAt([1.84, 0.075, 0.12], "steelSlate", [0, 0.09, sz], 0.012, ["bottom"]));
    if (detail !== "far") {
      group.add(boxAt([1.36, 0.032, 0.036], "warning", [0, 0.145, sz * 1.06], 0.005));
    }
  }
  for (const sx of [-0.80, 0.80]) {
    group.add(boxAt([0.14, 0.10, 1.38], "white", [sx, 0.09, 0], 0.014, ["bottom"]));
    // Bolted structural tie-down A-frame struts rising cleanly to orbital Payload Attach Fitting (PAF)
    group.add(strutBeam([sx, 0.18, -0.52], [sx * 0.60, 0.68, 0], 0.072, "white"));
    group.add(strutBeam([sx, 0.18, 0.52], [sx * 0.60, 0.68, 0], 0.072, "white"));
  }
  // Upper Payload Attach Fitting (PAF) titanium separation collar + pyrotechnic release clamp lugs
  const pafRing = latheAroundY(
    "paf",
    [
      [0.46, 0.0],
      [0.54, 0.02],
      [0.54, 0.10],
      [0.44, 0.16],
      [0.39, 0.16],
      [0.42, 0.04],
      [0.46, 0.0],
    ],
    nozzleSegs,
    "steelSlate",
  );
  pafRing.position.set(0, 0.64, 0);
  group.add(pafRing);
  if (detail !== "far" && config === "stowed") {
    for (const [cx, cz] of [[-0.54, 0], [0.54, 0], [0, 0.54], [0, -0.54]] as const) {
      group.add(boxCenter([0.10, 0.09, 0.10], "warning", [cx, 0.72, cz], 0.01));
    }
  }

  // Flared De Laval main orbital insertion engine nozzle suspended inside the PAF ring (`y = 0.36..0.74`)
  const engineNozzle = latheAroundY(
    "engineBell",
    [
      [0.08, 0.38],
      [0.10, 0.30],
      [0.18, 0.16],
      [0.24, 0.02],
      [0.22, 0.0],
      [0.15, 0.14],
      [0.07, 0.30],
    ],
    nozzleSegs,
    "deepSlate",
  );
  engineNozzle.position.set(0, 0.34, 0);
  group.add(engineNozzle);

  // 2. NASA MRO / MAVEN-inspired Vertical Faceted Spacecraft Bus (`y = 0.80..1.88 m`)
  const busCore = extrudedMesh(polygonShape(0.60, 8), 1.02, 0.024, "white", [0, 1.31, 0]);
  busCore.rotation.x = -Math.PI / 2;
  group.add(busCore);

  // Lower & upper chamfered structural avionics decks
  for (const dy of [0.80, 1.80]) {
    const deck = extrudedMesh(polygonShape(0.65, 8), 0.075, 0.016, "steelSlate", [0, dy + 0.038, 0]);
    deck.rotation.x = -Math.PI / 2;
    group.add(deck);
  }

  // Faceted Kapton-Gold MLI Thermal Blanket Panels framed between titanium structural corner longerons
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const isRadiatorFace = i === 1 || i === 5; // crisp white/silver thermal radiator louver faces on flanks
    const rPanel = 0.565;
    const panel = isRadiatorFace
      ? tintedBox([0.38, 0.82, 0.05], "white", [Math.sin(angle) * rPanel, 1.31, Math.cos(angle) * rPanel], TITANIUM_BRIGHT, 0.01)
      : tintedBox([0.38, 0.82, 0.05], "white", [Math.sin(angle) * rPanel, 1.31, Math.cos(angle) * rPanel], i % 2 === 0 ? KAPTON_GOLD : KAPTON_COPPER, 0.012);
    panel.rotation.y = angle;
    group.add(panel);

    // Structural longeron rib on each bus corner
    const ribAngle = (i / 8) * Math.PI * 2;
    const rib = boxCenter([0.06, 0.98, 0.06], "steelSlate", [Math.sin(ribAngle) * 0.61, 1.31, Math.cos(ribAngle) * 0.61], 0.01);
    rib.rotation.y = ribAngle;
    group.add(rib);
  }

  // 3. Concave Parabolic High-Gain Antenna (HGA) Dish with 3-Strut Tripod Cassegrain Feed (`y = 1.84..2.52 m`)
  const hgaMount = new Group();
  hgaMount.position.set(0, 1.88, -0.06);
  // 2-axis azimuth/elevation gimbal pedestal
  hgaMount.add(cyl(0.11, 0.14, "steelSlate", 8));
  hgaMount.add(boxCenter([0.26, 0.08, 0.14], "white", [0, 0.10, 0], 0.014));

  const dishPivot = new Group();
  dishPivot.position.set(0, 0.30, 0.05);
  dishPivot.rotation.x = 1.04; // tilted cleanly toward viewer with crisp headroom under bay ceiling!

  // Sculpted concave ceramic-white parabolic reflector bowl (diameter 1.32 m, realistic thin shell + rim)
  const dishBowl = latheAroundY(
    "hgaBowl",
    [
      [0.0, -0.042],
      [0.22, -0.025],
      [0.45, 0.030],
      [0.66, 0.138],
      [0.66, 0.160],
      [0.45, 0.058],
      [0.22, 0.010],
      [0.0, 0.0],
    ],
    dishSegs,
    "white",
    TITANIUM_BRIGHT,
  );
  dishPivot.add(dishBowl);

  // Dark composite back stiffener hub
  const dishHub = cyl(0.15, 0.08, "deepSlate", 8);
  dishHub.position.set(0, -0.055, 0);
  dishPivot.add(dishHub);

  // Real 3-strut Cassegrain tripod feed horn converging cleanly at focal point (`y = 0.45 m` along dish axis)
  const focalY = 0.45;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    dishPivot.add(strutBeam([Math.cos(a) * 0.52, 0.10, Math.sin(a) * 0.52], [0, focalY, 0], 0.022, "deepSlate"));
  }
  const subReflector = latheAroundY(
    "cassegrainSub",
    [
      [0.0, 0.05],
      [0.095, 0.04],
      [0.10, 0.0],
      [0.04, -0.03],
      [0.0, -0.03],
    ],
    8,
    "white",
    KAPTON_GOLD,
  );
  subReflector.position.set(0, focalY, 0);
  const feedHorn = cyl(0.05, 0.14, "steelSlate", 8);
  feedHorn.position.set(0, 0.06, 0);
  dishPivot.add(subReflector, feedHorn);

  hgaMount.add(dishPivot);
  group.add(hgaMount);

  // 4. Front Science Instrument Deck: HiRISE Optical Telescope Barrel + Star Trackers + Magnetometer Boom
  const telescope = new Group();
  telescope.position.set(0.0, 1.38, 0.62);
  telescope.rotation.x = Math.PI / 2 + 0.12;
  const telTube = latheAroundY(
    "hiriseTube",
    [
      [0.20, 0.0],
      [0.22, 0.05],
      [0.22, 0.34],
      [0.24, 0.38],
      [0.24, 0.48],
      [0.19, 0.48],
      [0.18, 0.34],
      [0.0, 0.32],
    ],
    nozzleSegs,
    "deepSlate",
  );
  const telCollar = cyl(0.23, 0.14, "white", 10, KAPTON_GOLD);
  telCollar.position.set(0, 0.18, 0);
  const lensGlass = new Mesh(
    cachedGeometry(["hiriseLens"], () => finishGeometry(new CylinderGeometry(0.175, 0.175, 0.02, 10))),
    materials.M_glass,
  );
  lensGlass.position.set(0, 0.36, 0);
  telescope.add(telTube, telCollar, lensGlass);
  group.add(telescope);

  if (detail !== "far") {
    // Twin star-tracker optical baffles + telemetry status LEDs + RCS thruster quads
    for (const sx of [-0.42, 0.42]) {
      const tracker = cyl(0.055, 0.18, "deepSlate", 6);
      tracker.position.set(sx, 1.68, 0.56);
      tracker.rotation.set(0.65, sx * 0.45, 0);
      group.add(tracker);
      if (detail === "near") {
        // Corner RCS reaction control thruster pods
        group.add(boxCenter([0.14, 0.12, 0.14], "steelSlate", [sx * 1.48, 0.90, 0.44], 0.016));
        group.add(boxCenter([0.05, 0.035, 0.035], "cyan", [sx * 1.12, 1.72, 0.62], 0.005));
      }
    }
    // Deployable Magnetometer / Plasma Science Boom extending diagonally upper-left
    group.add(strutBeam([-0.46, 1.76, -0.34], [-1.32, 2.38, -0.58], 0.034, "steelSlate"));
    group.add(tintedBox([0.14, 0.14, 0.14], "white", [-1.34, 2.40, -0.59], KAPTON_GOLD, 0.02));
    // Low-gain omnidirectional comms mast on opposite upper-right deck
    group.add(strutBeam([0.46, 1.82, -0.26], [0.68, 2.34, -0.36], 0.028, "white"));
    const omniHead = cyl(0.055, 0.11, "steelSlate", 6);
    omniHead.position.set(0.69, 2.38, -0.37);
    group.add(omniHead);
  }

  // 5. Twin Multi-Panel Solar Array Wings: STOWED folded against bus flanks (flight bay) OR DEPLOYED
  if (config === "stowed") {
    const cellRows = detail === "near" ? 3 : detail === "middle" ? 2 : 1;
    const cellCols = detail === "near" ? 2 : 1;
    for (const sx of [-1, 1] as const) {
      // Rotary SADA gimbal + launch hold-down bracket arms
      const sada = cyl(0.10, 0.22, "white", 8, TITANIUM_BRIGHT);
      sada.rotation.z = Math.PI / 2;
      sada.position.set(sx * 0.67, 1.32, 0);
      group.add(sada);

      // Accordion-folded double-stacked solar panel pack angled slightly (`14 deg`) along bus flank
      const pack = new Group();
      pack.position.set(sx * 0.80, 1.32, 0.02);
      pack.rotation.y = sx * 0.26; // gentle angle so deep cobalt photovoltaic cells catch front light!

      // Twin folded graphite-composite sub-panels clamped face-to-face (`width=0.92, height=1.08`)
      const pw = 0.90;
      const ph = 1.08;
      pack.add(boxCenter([0.08, ph, pw], "deepSlate", [0, 0, 0], 0.008));
      pack.add(boxCenter([0.04, ph + 0.04, 0.045], "white", [sx * 0.03, 0, pw / 2 - 0.02], 0.006));
      pack.add(boxCenter([0.04, ph + 0.04, 0.045], "white", [sx * 0.03, 0, -pw / 2 + 0.02], 0.006));

      // Crisp cobalt photovoltaic cells on the outward-facing folded leaf
      const ch = (ph - 0.14 - (cellRows - 1) * 0.032) / cellRows;
      const cw = (pw - 0.14 - (cellCols - 1) * 0.032) / cellCols;
      for (let r = 0; r < cellRows; r++) {
        for (let c = 0; c < cellCols; c++) {
          const cy = -(ph - 0.14) / 2 + ch / 2 + r * (ch + 0.032);
          const cz = -(pw - 0.14) / 2 + cw / 2 + c * (cw + 0.032);
          pack.add(flatCell([0.032, ch, cw], "blue", [sx * 0.046, cy, cz], SOLAR_CELL_TINT));
        }
      }
      // White & amber launch-restraint release clamp bands holding the solar pack folded until Mars orbit!
      if (detail !== "far") {
        for (const hy of [-0.36, 0.36]) {
          pack.add(boxCenter([0.13, 0.075, pw + 0.06], "white", [0, hy, 0], 0.01));
          pack.add(boxCenter([0.14, 0.036, 0.16], "warning", [sx * 0.01, hy, pw * 0.44], 0.006));
        }
      }
      group.add(pack);
    }
  } else {
    const cols = detail === "near" ? 4 : detail === "middle" ? 2 : 1;
    const rows = detail === "near" ? 2 : 1;
    for (const sx of [-1, 1] as const) {
      // Rotary Solar Array Drive Assembly (SADA) motor housing on bus flank
      const sada = cyl(0.11, 0.24, "white", 8, TITANIUM_BRIGHT);
      sada.rotation.z = Math.PI / 2;
      sada.position.set(sx * 0.68, 1.38, 0);
      group.add(sada);

      const wing = new Group();
      wing.position.set(sx * 0.80, 1.38, 0);
      wing.rotation.x = 0.34;

      wing.add(strutBeam([0, 0, 0], [sx * 0.46, 0, -0.36], 0.034, "steelSlate"));
      wing.add(strutBeam([0, 0, 0], [sx * 0.46, 0, 0.36], 0.034, "steelSlate"));
      if (detail !== "far") {
        wing.add(strutBeam([sx * 0.46, 0, -0.36], [sx * 0.46, 0, 0.36], 0.03, "white"));
      }

      for (let p = 0; p < 2; p++) {
        const px0 = sx * (0.93 + p * 0.96);
        const pw = 0.88;
        const pd = 0.96;
        wing.add(boxCenter([pw, 0.032, pd], "deepSlate", [px0, 0, 0], 0.006));
        if (detail !== "far") {
          for (const ez of [-pd / 2 + 0.02, pd / 2 - 0.02]) {
            wing.add(flatCell([pw, 0.042, 0.036], "white", [px0, 0, ez], TITANIUM_BRIGHT));
          }
        }
        const cw = (pw - 0.10 - (cols - 1) * 0.028) / cols;
        const cd = (pd - 0.12 - (rows - 1) * 0.032) / rows;
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            const cx = px0 - (pw - 0.10) / 2 + cw / 2 + c * (cw + 0.028);
            const cz = -(pd - 0.12) / 2 + cd / 2 + r * (cd + 0.032);
            wing.add(flatCell([cw, 0.044, cd], "blue", [cx, 0.004, cz], SOLAR_CELL_TINT));
          }
        }
      }
      if (detail !== "far") {
        for (const hz of [-0.30, 0.30]) {
          wing.add(boxCenter([0.08, 0.055, 0.06], "white", [sx * 1.41, 0, hz], 0.008));
        }
      }
      group.add(wing);
    }
  }

  return alignBaseCenter(group);
}

/* ── NW-07-A Medical Bed, Diagnostic Scanner Arch & Mobile IV/Vitals Cart (furniture) ── */
const medModes = ["scanner", "bed", "medCart"] as const;
export interface MedicalBedParams {
  mode: typeof medModes[number];
}
export function parseMedicalBed(input: unknown): MedicalBedParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, medModes, "scanner") };
}

function buildMedicalBed(mode: "scanner" | "bed" | "medCart"): Group {
  const group = new Group();
  if (mode === "medCart") {
    // Rolling clinical telemetry & IV infusion cart (`NW-07-A` `medCart`, <= 1,500 tris)
    for (const wx of [-0.34, 0.34]) {
      for (const wz of [-0.22, 0.22]) {
        const wheel = cyl(0.052, 0.046, "deepSlate", 6);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.052, wz);
        group.add(wheel);
      }
    }
    group.add(boxAt([0.84, 0.07, 0.56], "steelSlate", [0, 0.095, 0], 0.012, ["bottom"]));
    group.add(boxAt([0.80, 0.72, 0.52], "white", [0, 0.165, 0], 0.018, ["bottom"]));
    for (let d = 0; d < 3; d++) {
      group.add(boxAt([0.64, 0.15, 0.036], "offWhite", [0, 0.23 + d * 0.20, 0.258], 0.008));
      group.add(boxAt([0.28, 0.028, 0.026], "cyan", [0, 0.31 + d * 0.20, 0.28], 0.005));
    }
    // Clean cobalt medical cross emblem on cart flank
    group.add(boxAt([0.032, 0.22, 0.07], "blue", [0.405, 0.44, 0], 0.006));
    group.add(boxAt([0.032, 0.07, 0.22], "blue", [0.405, 0.515, 0], 0.006));

    // Top sterile tray + angled vital-signs & dosimeter bedside monitor
    group.add(boxAt([0.86, 0.055, 0.58], "steelSlate", [0, 0.885, 0], 0.012));
    group.add(boxAt([0.10, 0.16, 0.10], "steelSlate", [-0.12, 0.94, -0.06], 0.01, ["bottom"]));
    const monFrame = boxCenter([0.52, 0.34, 0.05], "deepSlate", [-0.12, 1.24, -0.04], 0.01);
    const monUi = extraScreenMesh(0.46, 0.28, "vitals-monitor");
    monUi.position.set(-0.12, 1.24, -0.012);
    group.add(monFrame, monUi);

    // Tall stainless IV infusion pole + translucent saline infusion bag + glowing drip sensor
    const ivPole = cyl(0.022, 1.02, "white", 6);
    ivPole.position.set(0.32, 1.42, -0.14);
    const ivCross = boxCenter([0.32, 0.028, 0.028], "steelSlate", [0.32, 1.92, -0.14], 0.005);
    const salineBag = new Mesh(chamferBox(0.11, 0.19, 0.055, 0.012), materials.M_glass);
    salineBag.position.set(0.22, 1.76, -0.14);
    const dripPump = boxCenter([0.12, 0.14, 0.10], "white", [0.32, 1.32, -0.08], 0.01);
    const pumpLed = boxCenter([0.07, 0.03, 0.02], "cyan", [0.32, 1.34, -0.025], 0.004);
    group.add(ivPole, ivCross, salineBag, dripPump, pumpLed);
    return alignBaseCenter(group);
  }
  // Clean sculpted cool-white pedestal base + cyan under-glow strip
  group.add(boxAt([0.92, 0.14, 1.88], "deepSlate", [0, 0, 0], 0.018, ["bottom"]));
  group.add(boxAt([0.84, 0.04, 1.76], "cyan", [0, 0.13, 0], 0.008));
  group.add(boxAt([1.06, 0.38, 2.12], "white", [0, 0.17, 0], 0.024, ["bottom"]));

  // Soft medical mattress + pillow + cobalt-blue hygienic blanket fold
  group.add(boxAt([0.94, 0.14, 1.98], "offWhite", [0, 0.55, 0], 0.026));
  group.add(boxAt([0.74, 0.11, 0.38], "white", [0, 0.68, -0.74], 0.024));
  group.add(boxAt([0.96, 0.07, 0.92], "blue", [0, 0.65, 0.44], 0.018));

  // Headboard console strip
  group.add(boxAt([1.08, 0.56, 0.12], "white", [0, 0.52, -1.04], 0.02));
  group.add(boxAt([0.78, 0.045, 0.04], "cyan", [0, 0.96, -0.97], 0.006));

  if (mode === "scanner") {
    // Arching diagnostic holographic scanner gantry spanning across the patient bed
    for (const sx of [-0.58, 0.58]) {
      group.add(boxAt([0.14, 1.18, 0.36], "white", [sx, 0.36, -0.08], 0.02));
      group.add(boxAt([0.05, 0.72, 0.06], "cyan", [sx * 0.88, 0.68, 0.08], 0.006));
    }
    group.add(boxAt([1.32, 0.18, 0.42], "white", [0, 1.48, -0.08], 0.022));
    group.add(boxAt([1.02, 0.045, 0.14], "cyan", [0, 1.44, -0.08], 0.008));
    // Translucent cyan scan plane curtain sweeping over mattress
    const beam = new Mesh(chamferBox(0.92, 0.66, 0.024, 0.005), materials.M_glass);
    beam.position.set(0, 1.08, -0.08);
    group.add(beam);
  } else {
    // Side diagnostic rails on standard recovery bed
    for (const sx of [-0.52, 0.52]) {
      group.add(boxAt([0.06, 0.14, 1.12], "steelSlate", [sx, 0.68, 0.05], 0.01));
    }
  }
  return alignBaseCenter(group);
}

/* ── AP-01 Crew Bed with LED Base (furniture) ── */
const bedAccents = ["cyan", "blue"] as const;
export interface CrewBedParams {
  accent: typeof bedAccents[number];
}
export function parseCrewBed(input: unknown): CrewBedParams {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, bedAccents, "cyan") };
}

function buildCrewBed(accent: "cyan" | "blue"): Group {
  const group = new Group();
  // Low sleek floating white platform over recessed dark plinth with cyan under-LED (v2-t048.10.jpg)
  group.add(boxAt([1.56, 0.10, 2.02], "deepSlate", [0, 0, 0], 0.016, ["bottom"]));
  group.add(boxAt([1.48, 0.045, 1.94], accent, [0, 0.08, 0.02], 0.008));
  group.add(boxAt([1.74, 0.24, 2.18], "white", [0, 0.12, 0], 0.026, ["bottom"]));

  // Wide chamfered headboard with dark insert & crisp horizontal cyan LED slit
  group.add(boxAt([1.76, 0.72, 0.16], "white", [0, 0.24, -1.04], 0.024, ["bottom"]));
  group.add(boxAt([1.46, 0.44, 0.08], "deepSlate", [0, 0.42, -0.95], 0.014));
  group.add(boxAt([1.32, 0.04, 0.04], "cyan", [0, 0.84, -0.94], 0.006));

  // Cozy mattress, twin pillows & neatly folded dark slate throw blanket
  group.add(boxAt([1.54, 0.16, 1.94], "offWhite", [0, 0.36, 0.04], 0.028));
  group.add(boxAt([1.56, 0.08, 0.78], "steelSlate", [0, 0.48, 0.56], 0.02));
  for (const px of [-0.38, 0.38]) {
    group.add(boxAt([0.58, 0.12, 0.34], "white", [px, 0.50, -0.68], 0.024));
  }
  // Built-in side nightstand ledges
  for (const sx of [-1.06, 1.06]) {
    group.add(boxAt([0.38, 0.28, 0.42], "white", [sx, 0.12, -0.82], 0.016, ["bottom"]));
  }
  return alignBaseCenter(group);
}

/* ── AP-04 Lounge Sofa & Coffee Table Set (furniture) ── */
const sofaTones = ["blue", "slate"] as const;
export interface CrewLoungeParams {
  tone: typeof sofaTones[number];
}
export function parseCrewLounge(input: unknown): CrewLoungeParams {
  const rec = parseRecord(input, ["tone"]);
  return { tone: parseChoice(rec.tone, sofaTones, "blue") };
}

function buildCrewLounge(tone: "blue" | "slate"): Group {
  const group = new Group();
  const cushion: PaletteKey = tone === "blue" ? "blue" : "steelSlate";
  // Compact 2-seat crew loveseat
  group.add(boxAt([1.68, 0.14, 0.82], "deepSlate", [0, 0, -0.45], 0.016, ["bottom"]));
  group.add(boxAt([1.74, 0.22, 0.84], "white", [0, 0.14, -0.45], 0.022, ["bottom"]));
  group.add(boxAt([1.44, 0.16, 0.68], cushion, [0, 0.34, -0.40], 0.024));
  group.add(boxAt([1.74, 0.56, 0.16], "white", [0, 0.34, -0.80], 0.022));
  group.add(boxAt([1.44, 0.42, 0.12], cushion, [0, 0.44, -0.70], 0.02));
  for (const ax of [-0.80, 0.80]) {
    group.add(boxAt([0.16, 0.38, 0.80], "white", [ax, 0.28, -0.45], 0.02));
  }
  // Matching low white/cyan coffee table in front (`z = +0.55`)
  group.add(boxAt([0.84, 0.28, 0.48], "steelSlate", [0, 0, 0.55], 0.014, ["bottom"]));
  group.add(boxAt([1.14, 0.08, 0.68], "white", [0, 0.28, 0.55], 0.02));
  group.add(boxAt([0.86, 0.028, 0.032], "cyan", [0, 0.30, 0.89], 0.005));
  return alignBaseCenter(group);
}

/* ── AP-05 Framed Wall Art, Planning Whiteboards, Technical Guides & Printed Signage Plaques (prop, 50..400 tris) ── */
const signPlaqueKeys = [
  "sign-airlock-o2",
  "sign-bio-water",
  "sign-med-lab",
  "sign-ops-rover",
] as const satisfies readonly DecalType[];
type SignPlaqueKey = typeof signPlaqueKeys[number];
const wallArtVariants = ["sunset", ...wallBoardKeys, ...signPlaqueKeys] as const;
export type WallArtVariant = typeof wallArtVariants[number];
export interface WallArtParams {
  variant: WallArtVariant;
}
export function parseWallArt(input: unknown): WallArtParams {
  const rec = parseRecord(input, ["variant"]);
  return { variant: parseChoice(rec.variant, wallArtVariants, "sunset") };
}

function buildDesertPainting(): Group {
  const group = new Group();
  // Tall vertical cool-white chamfered gallery frame matching v2-t048.10.jpg back wall art!
  group.add(boxAt([1.48, 1.98, 0.08], "white", [0, 0, 0], 0.018));
  group.add(boxAt([1.34, 1.84, 0.09], "steelSlate", [0, 0.07, 0.008], 0.012));
  const canvas = extraScreenMesh(1.24, 1.72, "desert-sunset");
  canvas.position.set(0, 0.99, 0.058);
  group.add(canvas);
  group.add(boxAt([0.88, 0.03, 0.04], "cyan", [0, 1.95, 0.04], 0.005));
  return alignBaseCenter(group);
}

function buildPlanningWhiteboard(key: WallBoardKey): Group {
  const group = new Group();
  // Sleek horizontal aluminum/slate annotated planning whiteboard with marker tray & 2 markers (~266 tris)
  group.add(boxAt([1.56, 0.96, 0.05], "white", [0, 0.02, 0], 0.014));
  group.add(boxAt([1.46, 0.86, 0.056], "steelSlate", [0, 0.07, 0.006], 0.010));
  group.add(boxAt([0.78, 0.032, 0.088], "hull", [0, 0, 0.042], 0.008));
  group.add(boxAt([0.14, 0.022, 0.022], "cyan", [-0.18, 0.032, 0.056], 0.005));
  group.add(boxAt([0.14, 0.022, 0.022], "oxide", [0.10, 0.032, 0.056], 0.005));
  group.add(boxAt([0.92, 0.024, 0.032], "cyan", [0, 0.965, 0.028], 0.005));
  const board = wallBoardMesh(1.38, 0.80, key, false);
  board.position.set(0, 0.50, 0.041);
  group.add(board);
  return alignBaseCenter(group);
}

function buildTechnicalPoster(key: WallBoardKey): Group {
  const group = new Group();
  // Slim vertical NASA-style technical guide / protocol wall poster with top/bottom clamp bars (~178 tris)
  group.add(boxAt([0.86, 1.24, 0.042], "deepSlate", [0, 0, 0], 0.012));
  group.add(boxAt([0.78, 1.16, 0.048], "white", [0, 0.04, 0.006], 0.010));
  group.add(boxAt([0.62, 0.036, 0.058], "steelSlate", [0, 1.205, 0.012], 0.008));
  group.add(boxAt([0.62, 0.036, 0.058], "steelSlate", [0, 0.002, 0.012], 0.008));
  const poster = wallBoardMesh(0.72, 1.12, key, true);
  poster.position.set(0, 0.62, 0.036);
  group.add(poster);
  return alignBaseCenter(group);
}

function buildSignPlaque(decal: SignPlaqueKey): Group {
  const group = new Group();
  // Bolted matte-navy aerospace wall signage plaque displaying printed pictograms & technical labels (~134 tris)
  group.add(boxAt([0.92, 0.56, 0.030], "deepSlate", [0, 0, 0], 0.010));
  group.add(boxAt([0.86, 0.50, 0.034], "white", [0, 0.03, 0.004], 0.008));
  for (const [sx, sy] of [[-0.41, 0.05], [0.41, 0.05], [-0.41, 0.51], [0.41, 0.51]] as const) {
    group.add(flatCell([0.024, 0.024, 0.014], "steelSlate", [sx, sy, 0.022]));
  }
  const plate = decalScreenMesh(0.80, 0.48, decal);
  plate.position.set(0, 0.28, 0.024);
  group.add(plate);
  return alignBaseCenter(group);
}

function buildWallArt(variant: WallArtVariant): Group {
  if (variant === "sunset") return buildDesertPainting();
  if (variant.startsWith("sign-")) return buildSignPlaque(variant as SignPlaqueKey);
  if (variant.endsWith("-guide")) return buildTechnicalPoster(variant as WallBoardKey);
  return buildPlanningWhiteboard(variant as WallBoardKey);
}

/* ── AP-08 Functional Detail Props: Lived-in Mars Cabin, Lab, Med, Lounge & Cargo Kits (prop, 50..400 tris) ── */
const deskPropStyles = [
  "desk", "specimenShelf", "labKit", "medKit",
  "softStowage", "crewBookshelf", "workstationClutter", "loungeGameKit", "toolCrateKit", "herbPlanter",
] as const;
export type DeskPropStyle = typeof deskPropStyles[number];
export interface DeskPropsParams {
  canColor: "warning" | "cyan";
  style?: DeskPropStyle;
}
export function parseDeskProps(input: unknown): DeskPropsParams {
  const rec = parseRecord(input, ["canColor", "style"]);
  return {
    canColor: parseChoice(rec.canColor, ["warning", "cyan"] as const, "warning"),
    style: parseChoice(rec.style, deskPropStyles, "desk"),
  };
}

function buildSpecimenShelf(): Group {
  const group = new Group();
  // Sleek recessed wall display niche with warm backlight, Martian mineral rocks & living herbs (~348 tris)
  group.add(boxAt([0.66, 0.96, 0.12], "white", [0, 0, 0], 0.016));
  group.add(flatCell([0.56, 0.84, 0.02], "yellow", [0, 0.48, 0.056], [1.0, 0.96, 0.86]));
  // Upper & lower floating slate shelves
  group.add(boxAt([0.56, 0.032, 0.14], "steelSlate", [0, 0.50, 0.06], 0.007));
  group.add(boxAt([0.56, 0.032, 0.14], "steelSlate", [0, 0.12, 0.06], 0.007));
  // Upper shelf: 3 sculpted Martian iron-oxide & hematite rock specimens on display
  for (const [rx, ry, sx, sy, sz, rotY, col] of [
    [-0.17, 0.60, 0.11, 0.13, 0.09, 0.35, "oxide"],
    [0.01, 0.61, 0.12, 0.15, 0.10, -0.28, "regolithShade"],
    [0.18, 0.59, 0.10, 0.11, 0.09, 0.52, "warning"],
  ] as const) {
    const rock = boxCenter([sx, sy, sz], col, [rx, ry, 0.07], 0.022);
    rock.rotation.set(0.14, rotY, -0.09);
    group.add(rock);
  }
  // Lower shelf: compact hydroponic herb planter tray + layered fresh green foliage tufts
  group.add(flatCell([0.46, 0.065, 0.10], "deepSlate", [0, 0.185, 0.07]));
  for (const [lx, ly, lh, tilt, col] of [
    [-0.15, 0.27, 0.13, -0.22, "leaf"],
    [-0.07, 0.29, 0.15, 0.14, "leafDark"],
    [0.01, 0.28, 0.14, -0.10, "leaf"],
    [0.09, 0.29, 0.15, 0.20, "leafDark"],
    [0.16, 0.27, 0.12, -0.18, "leaf"],
  ] as const) {
    const leaf = flatCell([0.075, lh, 0.065], col, [lx, ly, 0.075]);
    leaf.rotation.set(0.12, tilt * 2.2, tilt);
    group.add(leaf);
  }
  return alignBaseCenter(group);
}

function buildLabKit(): Group {
  const group = new Group();
  // Desktop geo-cryo specimen transport case + upright sealed sample vials (~236 tris)
  group.add(boxAt([0.24, 0.085, 0.18], "white", [-0.12, 0, 0.02], 0.014, ["bottom"]));
  group.add(flatCell([0.245, 0.018, 0.185], "warning", [-0.12, 0.066, 0.02]));
  group.add(flatCell([0.07, 0.028, 0.02], "deepSlate", [-0.12, 0.056, 0.112]));
  // Brushed slate 3-vial cryo sample rack on right
  group.add(boxAt([0.22, 0.032, 0.11], "steelSlate", [0.16, 0, -0.02], 0.007, ["bottom"]));
  for (const [vx, col] of [[0.09, "cyan"], [0.16, "ice"], [0.23, "oxide"]] as const) {
    const tube = cyl(0.018, 0.15, col, 6);
    tube.position.set(vx, 0.095, -0.02);
    group.add(tube);
  }
  // Compact reagent tray / field notebook in front
  group.add(flatCell([0.18, 0.018, 0.11], "deepSlate", [0.14, 0.01, 0.10]));
  return alignBaseCenter(group);
}

function buildMedKit(): Group {
  const group = new Group();
  // Pressurized emergency medical triage case + upright vitals canister (~204 tris)
  group.add(boxAt([0.32, 0.12, 0.22], "white", [-0.04, 0, 0], 0.018, ["bottom"]));
  group.add(flatCell([0.12, 0.026, 0.024], "steelSlate", [-0.04, 0.065, 0.118]));
  // Crisp clinical green cross badge on lid
  group.add(flatCell([0.095, 0.012, 0.028], "leaf", [-0.04, 0.124, 0]));
  group.add(flatCell([0.028, 0.012, 0.095], "leaf", [-0.04, 0.124, 0]));
  // Handheld medical canister / disinfectant bottle beside case
  const bottle = cyl(0.032, 0.14, "cyan", 8);
  bottle.position.set(0.20, 0.07, 0.02);
  group.add(bottle);
  return alignBaseCenter(group);
}

function buildSoftStowage(): Group {
  const group = new Group();
  // Quilted ISS/Mars habitat soft cargo wall pouches with webbing handles & payload tags (~308 tris)
  group.add(flatCell([0.98, 0.76, 0.03], "steelSlate", [0, 0.38, 0.015]));
  for (const sx of [-0.47, 0.47]) {
    group.add(flatCell([0.035, 0.78, 0.055], "deepSlate", [sx, 0.38, 0.028]));
  }
  const tags: PaletteKey[] = ["cyan", "warning", "leaf", "oxide"];
  let idx = 0;
  for (const py of [0.56, 0.20]) {
    for (const px of [-0.22, 0.22]) {
      group.add(boxCenter([0.40, 0.30, 0.13], "offWhite", [px, py, 0.085], 0.032));
      group.add(flatCell([0.18, 0.032, 0.028], "deepSlate", [px, py + 0.075, 0.155]));
      group.add(flatCell([0.07, 0.035, 0.018], tags[idx % tags.length], [px + 0.12, py - 0.075, 0.152]));
      idx++;
    }
  }
  return alignBaseCenter(group);
}

function buildCrewBookshelf(): Group {
  const group = new Group();
  // Tall aerospace crew bookcase with storage crates, angled books, binders & small herb (~344 tris)
  group.add(flatCell([0.78, 1.38, 0.022], "steelSlate", [0, 0.69, 0.012]));
  for (const sx of [-0.38, 0.38]) {
    group.add(flatCell([0.032, 1.38, 0.24], "white", [sx, 0.69, 0.12]));
  }
  for (const sy of [0.02, 0.46, 0.90, 1.36]) {
    group.add(flatCell([0.76, 0.028, 0.24], "white", [0, sy, 0.12]));
  }
  // Top shelf: twin molded aerospace cargo crates with recessed grip bars
  for (const cx of [-0.18, 0.18]) {
    group.add(boxAt([0.32, 0.26, 0.20], "offWhite", [cx, 0.915, 0.12], 0.022, ["bottom"]));
    group.add(flatCell([0.11, 0.032, 0.02], "deepSlate", [cx, 1.07, 0.224]));
  }
  // Middle shelf: lived-in row of mission manuals & crew novels at natural slight tilts
  const books: [number, number, number, PaletteKey][] = [
    [-0.29, 0.25, 0.0, "blue"],
    [-0.22, 0.22, 0.02, "oxide"],
    [-0.15, 0.26, -0.02, "deepSlate"],
    [-0.08, 0.21, 0.0, "white"],
    [0.01, 0.24, 0.08, "steelSlate"],
    [0.10, 0.23, 0.0, "warning"],
    [0.18, 0.25, -0.05, "blue"],
  ];
  for (const [bx, bh, tilt, col] of books) {
    const book = flatCell([0.048, bh, 0.17], col, [bx, 0.475 + bh / 2, 0.125]);
    book.rotation.z = tilt;
    group.add(book);
  }
  // Bottom shelf: stacked field binders + mini tabletop herb pot
  group.add(flatCell([0.28, 0.055, 0.19], "deepSlate", [-0.16, 0.062, 0.12]));
  group.add(flatCell([0.26, 0.050, 0.18], "steelSlate", [-0.15, 0.115, 0.12]));
  group.add(flatCell([0.14, 0.12, 0.14], "white", [0.19, 0.095, 0.13]));
  group.add(flatCell([0.11, 0.12, 0.10], "leaf", [0.19, 0.21, 0.13]));
  group.add(flatCell([0.09, 0.10, 0.09], "leafDark", [0.22, 0.20, 0.14]));
  return alignBaseCenter(group);
}

function buildWorkstationClutter(): Group {
  const group = new Group();
  // Active Mars ops/science desk setup: open ruggedized laptop, research clipboard, thermal mug & dish (~232 tris)
  group.add(boxAt([0.28, 0.022, 0.20], "deepSlate", [-0.11, 0, 0.02], 0.006, ["bottom"]));
  const lid = flatCell([0.27, 0.18, 0.016], "deepSlate", [-0.11, 0.098, -0.095]);
  lid.rotation.x = -0.26;
  const screen = flatCell([0.23, 0.14, 0.008], "cyan", [-0.11, 0.098, -0.086]);
  screen.rotation.x = -0.26;
  group.add(lid, screen);
  // Angled mission clipboard + white datasheet + header accent
  const board = new Group();
  board.position.set(0.18, 0.008, 0.04);
  board.rotation.y = -0.28;
  board.add(
    flatCell([0.18, 0.012, 0.24], "steelSlate", [0, 0, 0]),
    flatCell([0.15, 0.006, 0.20], "white", [0, 0.009, 0.006]),
    flatCell([0.07, 0.014, 0.022], "deepSlate", [0, 0.012, -0.105]),
  );
  group.add(board);
  // Crew insulated thermal coffee mug + small stainless specimen tray
  const mug = cyl(0.036, 0.098, "oxide", 8);
  mug.position.set(0.15, 0.049, -0.11);
  group.add(
    mug,
    flatCell([0.022, 0.055, 0.014], "white", [0.19, 0.052, -0.11]),
    boxAt([0.14, 0.028, 0.10], "gray", [-0.18, 0, 0.16], 0.007, ["bottom"]),
  );
  return alignBaseCenter(group);
}

function buildLoungeGameKit(): Group {
  const group = new Group();
  // Lived-in coffee table strategy board mid-game + crew logbook + twin thermal mugs (~252 tris)
  group.add(boxAt([0.34, 0.024, 0.34], "deepSlate", [-0.08, 0, 0], 0.006, ["bottom"]));
  for (const [qx, qz] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]] as const) {
    group.add(flatCell([0.12, 0.006, 0.12], "offWhite", [-0.08 + qx, 0.027, qz]));
  }
  const pieces: [number, number, number, PaletteKey][] = [
    [-0.16, -0.08, 0.068, "white"],
    [-0.04, -0.05, 0.054, "white"],
    [-0.12, 0.06, 0.060, "white"],
    [0.01, 0.09, 0.070, "blue"],
    [-0.09, 0.11, 0.052, "blue"],
    [0.03, -0.09, 0.058, "blue"],
  ];
  for (const [px, pz, ph, col] of pieces) {
    group.add(flatCell([0.022, ph, 0.022], col, [px, 0.028 + ph / 2, pz]));
  }
  // Open mission journal + twin ceramic mugs
  group.add(
    flatCell([0.17, 0.018, 0.22], "steelSlate", [0.21, 0.009, 0.05]),
    flatCell([0.14, 0.008, 0.19], "white", [0.21, 0.022, 0.05]),
  );
  const mugA = cyl(0.035, 0.092, "white", 8);
  mugA.position.set(0.20, 0.046, -0.12);
  const mugB = cyl(0.035, 0.092, "oxide", 8);
  mugB.position.set(0.29, 0.046, -0.07);
  group.add(mugA, mugB);
  return alignBaseCenter(group);
}

function buildToolCrateKit(): Group {
  const group = new Group();
  // Engineering / EVA hardcase + stacked white sample tote bin + pressurized calibration bottle (~240 tris)
  group.add(
    boxAt([0.42, 0.22, 0.28], "deepSlate", [-0.14, 0, 0.02], 0.022, ["bottom"]),
    flatCell([0.36, 0.022, 0.22], "steelSlate", [-0.14, 0.226, 0.02]),
    flatCell([0.055, 0.042, 0.02], "warning", [-0.25, 0.175, 0.162]),
    flatCell([0.055, 0.042, 0.02], "warning", [-0.03, 0.175, 0.162]),
    flatCell([0.14, 0.026, 0.028], "gray", [-0.14, 0.11, 0.166]),
  );
  // White molded sample transport tote on right
  group.add(
    boxAt([0.28, 0.20, 0.24], "offWhite", [0.24, 0, -0.02], 0.018, ["bottom"]),
    flatCell([0.29, 0.028, 0.25], "steelSlate", [0.24, 0.195, -0.02]),
    flatCell([0.09, 0.042, 0.014], "cyan", [0.24, 0.105, 0.104]),
  );
  // Upright pressurized O2/N2 calibration bottle tucked behind
  const bottle = cyl(0.055, 0.34, "steelSlate", 8);
  bottle.position.set(0.24, 0.17, 0.17);
  const cap = cyl(0.028, 0.06, "warning", 6);
  cap.position.set(0.24, 0.36, 0.17);
  group.add(bottle, cap);
  return alignBaseCenter(group);
}

function buildHerbPlanter(): Group {
  const group = new Group();
  // Sculpted hydroponic broad-leaf Mars cabin planter with subtle hydration LED collar (~236 tris)
  const pot = cyl(0.15, 0.26, "white", 10);
  pot.position.set(0, 0.13, 0);
  const rim = cyl(0.156, 0.026, "cyan", 10);
  rim.position.set(0, 0.23, 0);
  const soil = cyl(0.132, 0.02, "regolithShade", 8);
  soil.position.set(0, 0.255, 0);
  group.add(pot, rim, soil);
  // Layered broad-leaf green botanical crown
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const outer = i % 2 === 0;
    const r = outer ? 0.095 : 0.052;
    const h = outer ? 0.20 : 0.26;
    const blade = flatCell([0.085, h, 0.016], outer ? "leaf" : "leafDark", [
      Math.cos(a) * r,
      0.26 + h * 0.44,
      Math.sin(a) * r,
    ]);
    blade.rotation.y = -a + Math.PI / 2;
    blade.rotation.x = outer ? 0.48 : 0.22;
    group.add(blade);
  }
  return alignBaseCenter(group);
}

function buildDeskVignette(canColor: "warning" | "cyan", style: DeskPropStyle = "desk"): Group {
  if (style === "specimenShelf") return buildSpecimenShelf();
  if (style === "labKit") return buildLabKit();
  if (style === "medKit") return buildMedKit();
  if (style === "softStowage") return buildSoftStowage();
  if (style === "crewBookshelf") return buildCrewBookshelf();
  if (style === "workstationClutter") return buildWorkstationClutter();
  if (style === "loungeGameKit") return buildLoungeGameKit();
  if (style === "toolCrateKit") return buildToolCrateKit();
  if (style === "herbPlanter") return buildHerbPlanter();
  const group = new Group();
  // Articulated desk lamp (`v1-t036.00.jpg`)
  group.add(boxAt([0.14, 0.035, 0.14], "white", [-0.22, 0, -0.04], 0.007, ["bottom"]));
  const arm = boxCenter([0.032, 0.30, 0.032], "steelSlate", [-0.20, 0.18, -0.04], 0.006);
  arm.rotation.z = -0.22;
  const shade = boxCenter([0.16, 0.04, 0.06], "white", [-0.10, 0.34, -0.04], 0.008);
  shade.rotation.z = -0.28;
  group.add(arm, shade);
  // Stacked books + colorful drink can (`v2-t057.60.jpg` / `v1-t036.00.jpg`)
  group.add(boxAt([0.22, 0.042, 0.16], "white", [0.06, 0, 0.02], 0.007, ["bottom"]));
  group.add(boxAt([0.19, 0.038, 0.14], "blue", [0.05, 0.042, 0.01], 0.007, ["bottom"]));
  const can = cyl(0.034, 0.11, canColor);
  can.position.set(0.24, 0.055, 0.04);
  group.add(can);
  return alignBaseCenter(group);
}

export function registerPendingRoomPieces(registry: PieceRegistry): void {
  registry.register<SatelliteParams>("NW-18", {
    parse: parseSatellite,
    variants: {
      standard: { detail: "near", config: "stowed" },
      deployed: { detail: "near", config: "deployed" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail, config }) => buildSatelliteAssembly(detail, config),
  });

  registry.register<MedicalBedParams>("NW-07-A", {
    parse: parseMedicalBed,
    variants: {
      scanner: { mode: "scanner" },
      bed: { mode: "bed" },
      medCart: { mode: "medCart" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => buildMedicalBed(mode),
  });

  registry.register<CrewBedParams>("AP-01", {
    parse: parseCrewBed,
    variants: {
      cyan: { accent: "cyan" },
      blue: { accent: "blue" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ accent }) => buildCrewBed(accent),
  });

  registry.register<CrewLoungeParams>("AP-04", {
    parse: parseCrewLounge,
    variants: {
      blue: { tone: "blue" },
      slate: { tone: "slate" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ tone }) => buildCrewLounge(tone),
  });

  registry.register<WallArtParams>("AP-05", {
    parse: parseWallArt,
    variants: {
      sunset: { variant: "sunset" },
      polarPlan: { variant: "polar-plan" },
      polarGuide: { variant: "polar-guide" },
      evaPlan: { variant: "eva-plan" },
      evaGuide: { variant: "eva-guide" },
      labPlan: { variant: "lab-plan" },
      labGuide: { variant: "lab-guide" },
      medPlan: { variant: "med-plan" },
      medGuide: { variant: "med-guide" },
      hangarPlan: { variant: "hangar-plan" },
      hangarGuide: { variant: "hangar-guide" },
      garagePlan: { variant: "garage-plan" },
      garageGuide: { variant: "garage-guide" },
      satPlan: { variant: "sat-plan" },
      satGuide: { variant: "sat-guide" },
      missionPlan: { variant: "mission-plan" },
      commsGuide: { variant: "comms-guide" },
      cabinPlan: { variant: "cabin-plan" },
      signAirlockO2: { variant: "sign-airlock-o2" },
      signBioWater: { variant: "sign-bio-water" },
      signMedLab: { variant: "sign-med-lab" },
      signOpsRover: { variant: "sign-ops-rover" },
    },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ variant }) => buildWallArt(variant),
  });

  registry.register<DeskPropsParams>("AP-08", {
    parse: parseDeskProps,
    variants: {
      warning: { canColor: "warning", style: "desk" },
      cyan: { canColor: "cyan", style: "desk" },
      specimenShelf: { canColor: "cyan", style: "specimenShelf" },
      labKit: { canColor: "cyan", style: "labKit" },
      medKit: { canColor: "cyan", style: "medKit" },
      softStowage: { canColor: "cyan", style: "softStowage" },
      crewBookshelf: { canColor: "cyan", style: "crewBookshelf" },
      workstationClutter: { canColor: "cyan", style: "workstationClutter" },
      loungeGameKit: { canColor: "cyan", style: "loungeGameKit" },
      toolCrateKit: { canColor: "cyan", style: "toolCrateKit" },
      herbPlanter: { canColor: "cyan", style: "herbPlanter" },
    },
    metadata: { category: "prop", pivot: "base-center" },
    build: ({ canColor, style }) => buildDeskVignette(canColor, style),
  });
}
