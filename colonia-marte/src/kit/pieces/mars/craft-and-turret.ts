import { Group, LatheGeometry, Mesh, Vector2 } from "three";
import { polygonRing } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter,
  boostVertexLuminance,
  extrudedMesh,
  parseChoice,
  parseRecord,
  type PaletteKey,
} from "../station/helpers";
import {
  addRecessedLouvers,
  extrudeSideProfileX,
  fuseVehicleBody,
  latheAlongX,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export interface CraftDetailParams {
  detail: VehicleDetail;
}

export function parseCraftDetail(input: unknown): CraftDetailParams {
  const rec = parseRecord(input, ["detail"]);
  return { detail: parseChoice(rec.detail, vehicleDetailLevels, "near") };
}

function latheY(profile: readonly [number, number][], segs: number, color: PaletteKey, pos: [number, number, number] = [0, 0, 0]): Mesh {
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
  const mesh = new Mesh(coloredGeometry(finishGeometry(raw), color, { weld: true }), materials.M_palette);
  raw.dispose();
  mesh.position.set(...pos);
  return mesh;
}

function goldBox(size: [number, number, number], center: [number, number, number], bevel = 0.025): Mesh {
  const mesh = vWhiteBox(size, center, bevel);
  mesh.geometry = boostVertexLuminance(mesh.geometry.clone(), [0.96, 0.80, 0.30]);
  return mesh;
}

/* ── MV-04 Aerospace Patrol Fighter with Yellow Stripes (v3-t005.10.jpg, vehicle) ── */
function buildFighter(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-04_${detail}`;
  const segs = detail === "near" ? 16 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mv04FighterV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // Sleek faceted dart fuselage (`v3-t005.10.jpg`)
    const fuseProfile: [number, number][] = [
      [-3.10, 0.56], [-3.10, 1.24], [-1.80, 1.48], [0.40, 1.46], [2.45, 1.06], [3.55, 0.78], [3.40, 0.56],
    ];
    opaque.add(extrudeSideProfileX(fuseProfile, 1.32, 0.06, "deepSlate", 0));
    opaque.add(goldBox([1.14, 0.24, 1.22], [0, 0.88, 2.72], 0.04));
    opaque.add(goldBox([1.38, 0.14, 0.58], [0, 1.42, -0.58], 0.025));

    // Faceted beveled teal/skylight flight canopy + structural canopy bow frames
    const canopyProfile: [number, number][] = [[0.0, 1.42], [0.70, 1.84], [1.68, 1.66], [2.15, 1.24], [0.0, 1.24]];
    opaque.add(extrudeSideProfileX(canopyProfile, 0.92, 0.04, "teal", 0));
    opaque.add(vColorBox([1.00, 0.10, 1.62], "steelSlate", [0, 1.46, 0.94], 0.02));
    if (detail !== "far") {
      for (const cz of [0.35, 1.10, 1.72]) {
        opaque.add(vColorBox([0.98, 0.07, 0.07], "deepSlate", [0, 1.76 - (cz - 0.35) * 0.22, cz], 0.012));
      }
      // Pitot nose probe + nose radar cone ring
      const noseTip = latheAlongX([[0, 0.45], [0.16, 0.12], [0.24, 0], [0, 0]], segs, "steelSlate", [0, 0.74, 3.50]);
      noseTip.rotation.y = Math.PI / 2;
      opaque.add(noseTip);
    }

    // Swept main delta wings with yellow leading/chevron stripes, control flaps, drop tanks & canted tail fins
    for (const s of [-1, 1] as const) {
      const wing = vColorBox([2.45, 0.14, 1.72], "hull", [s * 1.82, 0.88, -0.45], 0.03);
      wing.rotation.y = s * 0.26;
      const stripe = goldBox([2.24, 0.16, 0.42], [s * 1.78, 0.90, 0.18], 0.02);
      stripe.rotation.y = s * 0.26;
      const aileron = vColorBox([1.72, 0.10, 0.34], "steelSlate", [s * 1.92, 0.86, -1.26], 0.018);
      aileron.rotation.y = s * 0.26;
      const tip = vColorBox([0.34, 0.24, 1.48], "steelSlate", [s * 3.06, 0.92, -0.86], 0.03);
      opaque.add(wing, stripe, aileron, tip);
      emissive.add(vStrip([0.12, 0.06, 0.36], "cyan", [s * 3.22, 0.92, -0.86]));

      // Canted twin vertical tail stabilizers + rudder tabs + twin rear vectoring afterburners
      const fin = vColorBox([0.14, 1.24, 1.38], "deepSlate", [s * 1.06, 1.64, -2.26], 0.025);
      fin.rotation.z = -s * 0.28;
      const finAccent = goldBox([0.16, 0.34, 1.18], [s * 1.14, 1.84, -2.26], 0.02);
      finAccent.rotation.z = -s * 0.28;
      opaque.add(fin, finAccent);

      const nozzle = latheAlongX(
        [[0.26, -0.68], [0.35, -0.48], [0.38, -0.22], [0.36, 0.0], [0.22, 0.0], [0.20, -0.58]],
        segs,
        "darkGray",
        [s * 0.44, 0.90, -3.02],
      );
      nozzle.rotation.y = Math.PI / 2;
      opaque.add(nozzle);
      emissive.add(vColorBox([0.36, 0.36, 0.12], "warning", [s * 0.44, 0.90, -3.56], 0.02));

      if (detail !== "far") {
        // Side engine intakes, under-wing pylon + aerodynamic drop fuel pod + forward cannon/sensor probe
        opaque.add(vColorBox([0.46, 0.42, 1.64], "steelSlate", [s * 0.88, 0.92, -0.05], 0.035));
        opaque.add(vStrut([s * 1.42, 0.72, 0.45], [s * 1.42, 0.72, 1.98], 0.075, "darkGray"));
        const dropTank = latheAlongX(
          [[0, -1.05], [0.16, -0.78], [0.20, -0.20], [0.20, 0.45], [0.14, 0.82], [0, 1.05]],
          segs,
          "hull",
          [s * 1.86, 0.62, -0.35],
        );
        dropTank.rotation.y = Math.PI / 2;
        opaque.add(dropTank);
        opaque.add(vColorBox([0.12, 0.22, 0.82], "deepSlate", [s * 1.86, 0.76, -0.35], 0.016));
        if (detail === "near") {
          addRecessedLouvers(opaque, 0.72, 0.24, 4, [s * 1.11, 0.92, -0.10], s * (Math.PI / 2));
          // Vectoring nozzle exterior turkey-feather petals
          for (let p = 0; p < 6; p++) {
            const pa = (p / 6) * Math.PI * 2;
            const petal = vColorBox([0.12, 0.05, 0.36], "steelSlate", [s * 0.44 + Math.cos(pa) * 0.34, 0.90 + Math.sin(pa) * 0.34, -3.38], 0.008);
            petal.rotation.z = pa + Math.PI / 2;
            opaque.add(petal);
          }
          // Wing fence strakes & RCS roll ports
          for (const fx of [1.28, 2.38]) {
            opaque.add(vColorBox([0.07, 0.14, 1.24], "deepSlate", [s * fx, 0.98, -0.45], 0.012));
          }
        }
      }
    }
    // Retractable tricycle landing gear with sculpted bogie wheels
    for (const [lx, lz] of [[0, 1.85], [-0.95, -1.35], [0.95, -1.35]] as const) {
      opaque.add(vStrut([lx, 0.12, lz], [lx, 0.62, lz], 0.09, "steelSlate"));
      opaque.add(vColorBox([0.34, 0.10, 0.62], "darkGray", [lx, 0.05, lz], 0.02, ["bottom"]));
      if (detail === "near") {
        const wheel = latheAlongX([[0, -0.09], [0.16, -0.09], [0.16, 0.09], [0, 0.09]], 10, "black", [lx, 0.18, lz]);
        opaque.add(wheel);
      }
    }
    if (detail === "near") {
      opaque.add(vColorBox([0.52, 0.16, 2.28], "steelSlate", [0, 1.54, -1.24], 0.025));
      for (const rz of [-0.55, -1.15, -1.75, -2.35]) {
        opaque.add(vColorBox([0.82, 0.08, 0.24], "hull", [0, 1.56, rz], 0.015));
      }
    }
    return fuseVehicleBody("mv04-fighter", opaque, emissive, null, detail === "near", 0.75).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

/* ── MV-05 Small Blue/White Orbital Shuttle (v3-t089.70.jpg, vehicle) ── */
function buildShuttle(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-05_${detail}`;
  const segs = detail === "near" ? 16 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mv05ShuttleV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    const hullProfile: [number, number][] = [
      [-2.85, 0.62], [-2.90, 1.62], [-1.65, 1.98], [0.80, 1.88], [2.40, 1.30], [3.35, 0.88], [3.10, 0.60],
    ];
    opaque.add(extrudeSideProfileX(hullProfile, 1.74, 0.08, "exteriorWhite", 0));
    opaque.add(vColorBox([1.84, 0.34, 4.95], "blue", [0, 0.84, -0.05], 0.05));
    opaque.add(vWhiteBox([1.18, 0.24, 3.12], [0, 2.02, -0.68], 0.04, ["bottom"]));

    // Dorsal orbital docking collar + forward wraparound flight-deck glass
    const dockRing = latheY([[0.32, 0], [0.46, 0], [0.46, 0.14], [0.36, 0.18], [0.28, 0.14], [0.28, 0]], segs, "steelSlate", [0, 2.12, -0.15]);
    opaque.add(dockRing);
    const cockpit = vColorBox([1.34, 0.44, 1.18], "skylight", [0, 1.60, 1.48], 0.04);
    cockpit.rotation.x = -0.34;
    opaque.add(cockpit);
    emissive.add(vStrip([0.92, 0.05, 0.05], "cyan", [0, 1.12, 3.24]));

    for (const s of [-1, 1] as const) {
      // Swept white/blue delta wings + hinged elevons + canted winglets + engine nacelles
      const wing = vWhiteBox([2.32, 0.18, 2.05], [s * 1.94, 0.96, -0.68], 0.035);
      wing.rotation.y = s * 0.32;
      const trim = vColorBox([2.10, 0.20, 0.48], "blue", [s * 1.94, 0.96, -1.24], 0.025);
      trim.rotation.y = s * 0.32;
      const elevon = vColorBox([1.84, 0.12, 0.34], "steelSlate", [s * 2.02, 0.94, -1.68], 0.02);
      elevon.rotation.y = s * 0.32;
      const winglet = vColorBox([0.14, 0.82, 1.12], "blue", [s * 3.06, 1.34, -1.22], 0.024);
      winglet.rotation.z = -s * 0.22;
      opaque.add(wing, trim, elevon, winglet);
      emissive.add(vStrip([0.10, 0.08, 0.62], "cyan", [s * 3.14, 1.14, -1.22]));

      // Twin dorsal main orbital maneuvering thruster pods + sculpted De Laval bells
      opaque.add(vColorBox([0.62, 0.56, 1.82], "steelSlate", [s * 0.66, 1.32, -2.18], 0.045));
      const bell = latheAlongX(
        [[0.22, -0.58], [0.32, -0.42], [0.35, -0.18], [0.32, 0.0], [0.20, 0.0], [0.18, -0.50]],
        segs,
        "deepSlate",
        [s * 0.66, 1.32, -3.02],
      );
      bell.rotation.y = Math.PI / 2;
      opaque.add(bell);
      emissive.add(vColorBox([0.34, 0.34, 0.10], "cyan", [s * 0.66, 1.32, -3.50], 0.02));

      if (detail !== "far") {
        // Fuselage cabin side fairings + passenger window porthole array + forward RCS pods
        opaque.add(vColorBox([0.42, 0.34, 1.56], "hull", [s * 1.08, 1.36, -0.42], 0.03));
        const rcsPod = vColorBox([0.24, 0.22, 0.44], "steelSlate", [s * 0.88, 1.08, 2.04], 0.025);
        opaque.add(rcsPod);
        for (const pz of [0.55, 0.05, -0.45, -0.95]) {
          opaque.add(vColorBox([0.08, 0.22, 0.28], "deepSlate", [s * 0.90, 1.56, pz], 0.012));
          opaque.add(vColorBox([0.06, 0.14, 0.20], "teal", [s * 0.92, 1.56, pz], 0.008));
        }
        if (detail === "near") {
          addRecessedLouvers(opaque, 0.78, 0.22, 4, [s * 1.30, 1.36, -0.42], s * (Math.PI / 2));
          // Auxiliary orbital RCS thruster bell clusters flanking aft engines
          for (const rz of [-2.42, -2.74]) {
            const rcsBell = latheAlongX([[0.06, 0], [0.10, 0.18], [0.08, 0.18], [0.05, 0]], 8, "deepSlate", [s * 1.04, 1.32, rz]);
            opaque.add(rcsBell);
          }
          // Wingtip aerodynamic fairing canisters
          const canister = latheAlongX([[0, -0.58], [0.12, -0.44], [0.12, 0.44], [0, 0.58]], 10, "white", [s * 3.06, 0.96, -1.22]);
          canister.rotation.y = Math.PI / 2;
          opaque.add(canister);
        }
      }
    }
    // Dorsal vertical stabilizer + rudder + 3-point retractable landing skids with twin wheel bogies
    opaque.add(vWhiteBox([0.18, 1.08, 1.52], [0, 2.46, -2.02], 0.03));
    opaque.add(vColorBox([0.20, 0.24, 1.24], "blue", [0, 2.74, -2.12], 0.02));
    for (const [lx, lz] of [[0, 1.78], [-1.05, -1.25], [1.05, -1.25]] as const) {
      opaque.add(vStrut([lx, 0.12, lz], [lx, 0.66, lz], 0.10, "steelSlate"));
      opaque.add(vColorBox([0.38, 0.10, 0.72], "deepSlate", [lx, 0.05, lz], 0.02, ["bottom"]));
      if (detail === "near") {
        for (const wx of [-0.14, 0.14]) {
          opaque.add(latheAlongX([[0, -0.06], [0.16, -0.06], [0.16, 0.06], [0, 0.06]], 10, "black", [lx + wx, 0.20, lz]));
        }
      }
    }
    return fuseVehicleBody("mv05-shuttle", opaque, emissive, null, detail === "near", 0.76).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

/* ── MV-06 Ring-Turbine VTOL Craft (v3-t065.50.jpg, vehicle) ── */
function buildVtolCraft(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-06_${detail}`;
  const ringSegs = detail === "near" ? 14 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mv06VtolV1", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    const bodyProfile: [number, number][] = [
      [-3.20, 1.10], [-3.20, 1.66], [-1.20, 1.96], [1.20, 1.94], [2.75, 1.48], [3.40, 1.08], [2.85, 0.78], [-2.50, 0.88],
    ];
    opaque.add(extrudeSideProfileX(bodyProfile, 1.42, 0.06, "hull", 0));
    opaque.add(vColorBox([1.12, 0.36, 1.18], "skylight", [0, 1.64, 1.88], 0.04));
    const chinPod = latheY([[0, 0], [0.24, 0.04], [0.28, 0.18], [0.22, 0.32], [0, 0.34]], 10, "deepSlate", [0, 0.56, 2.75]);
    opaque.add(chinPod);
    emissive.add(vColorBox([0.18, 0.18, 0.08], "warning", [0, 0.72, 3.01], 0.02));

    const turbines: [number, number, number, number][] = [
      [-2.35, 1.56, 0.45, 0.92],
      [2.35, 1.56, 0.45, 0.92],
      [-1.58, 1.54, -2.05, 0.58],
      [1.58, 1.54, -2.05, 0.58],
    ];
    for (const [tx, ty, tz, rad] of turbines) {
      const s = Math.sign(tx);
      opaque.add(vColorBox([Math.abs(tx) - rad * 0.5, 0.24, rad * 1.15], "steelSlate", [s * (Math.abs(tx) * 0.48), ty, tz], 0.03));
      const shroud = extrudedMesh(polygonRing(rad + 0.18, rad - 0.06, ringSegs), 0.26, 0.025, "hull", [tx, ty, tz]);
      shroud.rotation.x = -Math.PI / 2;
      opaque.add(shroud);
      const glowRing = extrudedMesh(polygonRing(rad - 0.05, rad - 0.14, ringSegs), 0.14, 0.01, "cyan", [tx, ty, tz]);
      glowRing.rotation.x = -Math.PI / 2;
      emissive.add(glowRing);
      opaque.add(vColorBox([rad * 1.80, 0.08, 0.10], "deepSlate", [tx, ty, tz], 0.014));
      opaque.add(vColorBox([0.10, 0.08, rad * 1.80], "deepSlate", [tx, ty, tz], 0.014));
      if (detail !== "far") {
        opaque.add(vWhiteBox([0.36, 0.20, 0.62], [tx + s * (rad + 0.16), ty, tz], 0.025));
      }
    }

    for (const s of [-1, 1] as const) {
      const vTail = vColorBox([0.14, 1.38, 1.18], "steelSlate", [s * 0.92, 2.18, -2.68], 0.025);
      vTail.rotation.z = -s * 0.34;
      opaque.add(vTail);
      if (detail !== "far") {
        opaque.add(vColorBox([0.38, 0.42, 1.24], "deepSlate", [s * 0.88, 1.48, 1.35], 0.03));
        addRecessedLouvers(opaque, 0.68, 0.24, detail === "near" ? 4 : 2, [s * 1.07, 1.48, 1.35], s * (Math.PI / 2));
      }
      opaque.add(vStrut([s * 0.78, 0.08, 1.20], [s * 0.62, 0.92, 1.20], 0.09, "deepSlate"));
      opaque.add(vStrut([s * 0.78, 0.08, -1.45], [s * 0.62, 0.96, -1.45], 0.09, "deepSlate"));
      opaque.add(vColorBox([0.16, 0.10, 3.20], "steelSlate", [s * 0.78, 0.05, -0.12], 0.02, ["bottom"]));
    }
    return fuseVehicleBody("mv06-vtol", opaque, emissive, null, detail === "near", 0.78).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

/* ── MV-07 Heavy Modular Cargo Dropship (v3-t016.40.jpg, vehicle) ── */
function buildCargoDropship(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-07_${detail}`;
  const segs = detail === "near" ? 14 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mv07DropshipV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // Heavy armored faceted central transport fuselage (`v3-t016.40.jpg`)
    const cargoProfile: [number, number][] = [
      [-3.80, 0.96], [-3.90, 2.38], [-2.20, 2.92], [0.85, 2.86], [2.45, 2.15], [3.55, 1.62], [3.40, 0.98], [-3.40, 0.82],
    ];
    opaque.add(extrudeSideProfileX(cargoProfile, 2.52, 0.09, "hull", 0));
    opaque.add(vWhiteBox([2.10, 0.36, 3.45], [0, 2.88, -0.58], 0.05, ["bottom"]));

    // Armored stepped bridge viewport slits (`teal`) + nose sensor ball + roof sensor dome
    for (const wx of [-0.46, 0.46]) {
      const pane = vColorBox([0.62, 0.32, 0.14], "teal", [wx, 2.26, 2.22], 0.018);
      pane.rotation.x = -0.44;
      opaque.add(pane);
    }
    opaque.add(vColorBox([0.44, 0.44, 0.36], "deepSlate", [0, 1.38, 3.50], 0.03));
    if (detail !== "far") {
      opaque.add(latheY([[0, 0], [0.44, 0], [0.44, 0.18], [0.28, 0.32], [0, 0.36]], segs, "steelSlate", [0, 3.04, -0.20]));
      for (const rz of [-1.20, -2.00, -2.80]) {
        opaque.add(vColorBox([2.24, 0.12, 0.28], "steelSlate", [0, 2.96, rz], 0.02));
      }
      // Ventral armored cargo ramp door + hinge ribs
      opaque.add(vColorBox([1.84, 1.12, 0.18], "deepSlate", [0, 1.54, -3.90], 0.03));
      for (const hx of [-0.62, 0, 0.62]) {
        opaque.add(vColorBox([0.14, 1.04, 0.12], "steelSlate", [hx, 1.54, -3.98], 0.018));
      }
    }

    // Twin massive forward louvered amber-glow engine nacelles + twin elevated aft pods (`v3-t016.40.jpg`)
    for (const s of [-1, 1] as const) {
      opaque.add(vColorBox([1.28, 1.44, 2.75], "steelSlate", [s * 2.02, 1.62, 0.82], 0.06));
      opaque.add(vWhiteBox([1.34, 0.36, 2.42], [s * 2.02, 2.30, 0.82], 0.04));
      opaque.add(vColorBox([0.84, 1.06, 0.22], "black", [s * 2.02, 1.56, 2.16], 0.02));
      const louverRows = detail === "near" ? 6 : detail === "middle" ? 3 : 2;
      for (let i = 0; i < louverRows; i++) {
        emissive.add(vStrip([0.66, 0.10, 0.08], "warning", [s * 2.02, 1.16 + i * (0.80 / louverRows), 2.24]));
      }
      // Outboard stabilizer stub wings with twin sensor fins & wingtip fuel pods
      opaque.add(vColorBox([1.56, 0.28, 1.18], "hull", [s * 3.36, 1.56, 0.38], 0.035));
      opaque.add(vColorBox([0.24, 0.56, 0.96], "deepSlate", [s * 4.16, 1.58, 0.38], 0.03));

      // Elevated aft rectangular thruster housings + twin cylindrical thruster exhaust bells
      opaque.add(vColorBox([1.14, 0.92, 1.88], "steelSlate", [s * 1.98, 2.74, -2.42], 0.05));
      opaque.add(vColorBox([0.86, 0.62, 0.24], "black", [s * 1.98, 2.74, -3.32], 0.025));
      emissive.add(vStrip([0.74, 0.16, 0.08], "warning", [s * 1.98, 2.38, -2.92]));

      if (detail !== "far") {
        addRecessedLouvers(opaque, 0.92, 0.34, detail === "near" ? 4 : 2, [s * 2.67, 1.62, 0.82], s * (Math.PI / 2));
        // Rear vectoring exhaust nozzles inside aft thruster nacelles + forward VTOL exhaust vents
        const aftBell = latheAlongX([[0.22, -0.52], [0.34, -0.34], [0.34, 0], [0.20, 0]], segs, "darkGray", [s * 1.98, 2.74, -3.28]);
        aftBell.rotation.y = Math.PI / 2;
        const vtolBell = latheY([[0.22, 0], [0.36, 0.16], [0.36, 0.42], [0.22, 0.42]], segs, "darkGray", [s * 2.02, 0.68, 0.82]);
        opaque.add(aftBell, vtolBell);
        if (detail === "near") {
          // Side armor strakes, boarding door frame & twin wing-mounted sensor barrels
          for (const sz of [-0.45, -1.65]) {
            opaque.add(vColorBox([0.16, 0.68, 0.84], "steelSlate", [s * 1.32, 1.78, sz], 0.024));
          }
          for (const by of [1.44, 1.72]) {
            const barrel = latheAlongX([[0.06, 0], [0.09, 0], [0.09, 0.85], [0.05, 0.85]], 8, "deepSlate", [s * 3.84, by, 0.72]);
            barrel.rotation.y = Math.PI / 2;
            opaque.add(barrel);
          }
          addRecessedLouvers(opaque, 0.84, 0.28, 3, [s * 2.56, 2.74, -2.42], s * (Math.PI / 2));
          // Dorsal vertical stabilizer fins + under-nose floodlight housings
          opaque.add(vColorBox([0.16, 0.88, 1.12], "steelSlate", [s * 1.12, 3.24, -2.85], 0.025));
          opaque.add(vColorBox([0.24, 0.18, 0.28], "deepSlate", [s * 0.72, 1.04, 3.16], 0.02));
          emissive.add(vStrip([0.16, 0.10, 0.05], "yellow", [s * 0.72, 1.04, 3.31]));
        }
      }
    }

    // Heavy 3-point telescopic landing gear struts, hydraulic braces & articulated footpads
    for (const [lx, lz] of [[0, 2.12], [-1.45, -1.72], [1.45, -1.72]] as const) {
      opaque.add(vStrut([lx, 0.12, lz], [lx * 0.84, 0.96, lz], 0.16, "darkGray"));
      opaque.add(vColorBox([0.68, 0.14, 0.84], "steelSlate", [lx, 0.07, lz], 0.025, ["bottom"]));
      if (detail === "near") {
        opaque.add(vStrut([lx, 0.28, lz + 0.26], [lx * 0.75, 0.94, lz - 0.12], 0.08, "white"));
      }
    }
    if (detail === "near") {
      // Forward roof comms mast + beacon
      opaque.add(vStrut([0.55, 3.04, -0.82], [0.55, 3.74, -0.92], 0.055, "white"));
      emissive.add(vColorBox([0.10, 0.10, 0.10], "cyan", [0.55, 3.78, -0.92], 0.015));
    }
    return fuseVehicleBody("mv07-dropship", opaque, emissive, null, detail === "near", 0.78).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

/* ── MV-08 Articulated Quad-Leg Mech with Shoulder Launcher Pods (v3-t099.50.jpg, vehicle) ── */
function buildDefenseMech(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MV-08_${detail}`;
  const segs = detail === "near" ? 14 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mv08MechV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // Central armored pelvic turret hub + rotating waist column (`v3-t099.50.jpg`)
    opaque.add(latheY([[0, 0.95], [0.88, 0.95], [0.94, 1.38], [0.68, 1.56], [0, 1.56]], segs, "hull", [0, 0, 0]));
    opaque.add(latheY([[0, 1.52], [0.56, 1.52], [0.56, 2.02], [0, 2.02]], segs, "steelSlate", [0, 0, 0]));

    // 4 Articulated multi-joint spider walker legs with rotary knee servos, hydraulic rams & splayed armored feet
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const ca = Math.cos(a), sa = Math.sin(a);
      const hip: [number, number, number] = [ca * 0.88, 1.34, sa * 0.88];
      const knee: [number, number, number] = [ca * 1.72, 1.18, sa * 1.72];
      const ankle: [number, number, number] = [ca * 2.12, 0.24, sa * 2.12];

      const pauldron = vColorBox([0.62, 0.44, 0.56], "blue", [ca * 1.18, 1.36, sa * 1.18], 0.045);
      pauldron.rotation.y = -a;
      opaque.add(pauldron);
      opaque.add(vStrut(hip, knee, 0.22, "steelSlate"));
      opaque.add(vStrut(knee, ankle, 0.18, "hull"));
      opaque.add(vColorBox([0.28, 0.26, 0.28], "deepSlate", knee, 0.03));

      const foot = vColorBox([0.54, 0.18, 0.64], "steelSlate", [ankle[0], 0.09, ankle[2]], 0.025, ["bottom"]);
      foot.rotation.y = -a;
      opaque.add(foot);
      if (detail !== "far") {
        // Dual hydraulic actuator struts + rotary knee joint servo cylinder + armored toe claw
        opaque.add(vStrut([ca * 1.58, 1.24, sa * 1.58], [ca * 1.98, 0.44, sa * 1.98], 0.075, "white"));
        const kneeDrum = latheAlongX([[0, -0.18], [0.17, -0.18], [0.17, 0.18], [0, 0.18]], 10, "deepSlate", knee);
        kneeDrum.rotation.y = -a + Math.PI / 2;
        opaque.add(kneeDrum);
        if (detail === "near") {
          const toe = vColorBox([0.36, 0.12, 0.26], "deepSlate", [ca * 2.42, 0.06, sa * 2.42], 0.018, ["bottom"]);
          toe.rotation.y = -a;
          opaque.add(toe);
          opaque.add(vStrut([ca * 0.96, 1.06, sa * 0.96], [ca * 1.62, 0.96, sa * 1.62], 0.07, "darkGray"));
        }
      }
    }

    // Faceted upper armored torso cockpit (`y = 2.02..3.05`) + twin multi-tube shoulder pods
    opaque.add(vWhiteBox([1.28, 0.96, 1.48], [0, 2.50, 0.06], 0.06));
    opaque.add(vColorBox([0.96, 0.22, 1.12], "steelSlate", [0, 3.04, -0.08], 0.035, ["bottom"]));
    opaque.add(vColorBox([0.78, 0.26, 0.14], "deepSlate", [0, 2.66, 0.80], 0.02));
    emissive.add(vStrip([0.56, 0.08, 0.06], "cyan", [0, 2.68, 0.86]));
    if (detail === "near") {
      // Dorsal optical radar mast + aft cooling louver block
      opaque.add(latheY([[0, 0], [0.22, 0], [0.22, 0.22], [0.14, 0.30], [0, 0.30]], 10, "deepSlate", [0, 3.12, -0.12]));
      addRecessedLouvers(opaque, 0.84, 0.42, 4, [0, 2.50, -0.68], Math.PI);
    }

    for (const s of [-1, 1] as const) {
      opaque.add(vColorBox([0.46, 0.34, 0.46], "deepSlate", [s * 0.82, 2.54, 0.0], 0.03));
      opaque.add(vColorBox([1.14, 0.96, 1.38], "hull", [s * 1.52, 2.62, 0.06], 0.05));
      opaque.add(vColorBox([1.18, 0.24, 1.18], "blue", [s * 1.52, 2.62, 0.02], 0.03));
      const cols = detail === "near" ? [-0.30, 0, 0.30] : [-0.24, 0.24];
      const rows = detail === "far" ? [0] : [-0.22, 0.22];
      const tubeSegs = detail === "near" ? 10 : 6;
      for (const cx of cols) {
        for (const cy of rows) {
          const tube = latheAlongX(
            [[0.08, 0], [0.11, 0], [0.11, 0.44], [0.07, 0.44], [0.06, 0.08]],
            tubeSegs,
            "deepSlate",
            [s * 1.52 + cx, 2.62 + cy, 0.66],
          );
          tube.rotation.y = Math.PI / 2;
          opaque.add(tube);
        }
      }
      if (detail === "near") {
        addRecessedLouvers(opaque, 0.88, 0.44, 4, [s * 2.10, 2.62, 0.06], s * (Math.PI / 2));
      }
    }
    return fuseVehicleBody("mv08-mech", opaque, emissive, null, detail === "near", 0.78).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

/* ── MI-08 Circular Base Dome Sensor/Defense Turret (v3-t026.40.jpg, largeFurniture) ── */
function buildDefenseTurret(detail: VehicleDetail): Group {
  const root = new Group();
  root.name = `MI-08_${detail}`;
  const segs = detail === "near" ? 24 : detail === "middle" ? 14 : 8;
  const barrelSegs = detail === "near" ? 16 : detail === "middle" ? 10 : 6;
  const geo = cachedGeometry(["mi08TurretV2", detail], () => {
    const opaque = new Group();
    const emissive = new Group();

    // Broad sloped circular armored concrete/hull plinth (`v3-t026.40.jpg`)
    opaque.add(
      latheY(
        [[0, 0], [2.25, 0], [2.25, 0.22], [1.94, 0.96], [1.74, 1.06], [0, 1.06]],
        segs,
        "hull",
      ),
    );
    // Hemispherical rotating armored turret cupola dome (`y = 1.04..2.85`)
    opaque.add(
      latheY(
        [[0, 1.02], [1.62, 1.02], [1.60, 1.54], [1.44, 2.02], [1.06, 2.48], [0.54, 2.74], [0, 2.82]],
        segs,
        "steelSlate",
      ),
    );
    opaque.add(vColorBox([0.62, 1.72, 1.92], "deepSlate", [0, 1.98, 0.14], 0.05));
    for (const s of [-1, 1] as const) {
      opaque.add(latheAlongX([[0, 0], [0.42, 0], [0.42, 0.22], [0.28, 0.28], [0, 0.28]], barrelSegs, "deepSlate", [s * 1.48, 1.38, 0]));
    }
    // Ribbed recoil mantle + twin hydraulic recoil damper cylinders + stepped heavy barrel
    const barrelGroup = new Group();
    barrelGroup.position.set(0, 1.96, 1.05);
    barrelGroup.rotation.x = -0.44;
    const mantle = latheAlongX([[0.22, 0], [0.46, 0.12], [0.44, 0.62], [0.26, 0.72], [0.20, 0.72]], barrelSegs, "deepSlate", [0, 0, 0]);
    mantle.rotation.y = Math.PI / 2;
    const barrel = latheAlongX(
      [[0.18, 0.68], [0.21, 0.74], [0.19, 1.95], [0.24, 2.00], [0.24, 2.28], [0.15, 2.28], [0.14, 1.85]],
      barrelSegs,
      "steelSlate",
      [0, 0, 0],
    );
    barrel.rotation.y = Math.PI / 2;
    barrelGroup.add(mantle, barrel);
    if (detail !== "far") {
      for (const s of [-1, 1] as const) {
        barrelGroup.add(vColorBox([0.08, 0.34, 0.64], "hull", [s * 0.38, 0, 0.36], 0.014));
        const recoil = latheAlongX([[0.06, 0], [0.09, 0.08], [0.09, 1.15], [0.06, 1.20], [0, 1.20]], 10, "hull", [s * 0.28, -0.18, 0.15]);
        recoil.rotation.y = Math.PI / 2;
        barrelGroup.add(recoil);
      }
    }
    opaque.add(barrelGroup);

    // Armored dorsal hatch, optical targeting pod + cyan status bar + radial base foundation buttresses
    opaque.add(vWhiteBox([0.38, 0.34, 0.56], [0.76, 2.38, 0.88], 0.03));
    emissive.add(vStrip([0.24, 0.09, 0.06], "cyan", [0.76, 2.38, 1.18]));
    if (detail !== "far") {
      const hatch = latheY([[0, 0], [0.42, 0], [0.42, 0.12], [0.34, 0.16], [0, 0.16]], 12, "white", [-0.62, 2.54, -0.35]);
      opaque.add(hatch);
      const lugs = detail === "near" ? 10 : 4;
      for (let i = 0; i < lugs; i++) {
        const a = (i / lugs) * Math.PI * 2;
        const lug = vColorBox([0.26, 0.52, 0.40], "deepSlate", [Math.cos(a) * 2.10, 0.30, Math.sin(a) * 2.10], 0.025, ["bottom"]);
        lug.rotation.y = -a;
        opaque.add(lug);
      }
    }
    return fuseVehicleBody("mi08-turret", opaque, emissive, null, detail === "near", 0.78).geometry;
  });
  root.add(new Mesh(geo, materials.M_palette));
  return alignBaseCenter(root);
}

export function registerMarsCraftAndTurret(registry: PieceRegistry): void {
  const vehicleSpecs: [string, (detail: VehicleDetail) => Group][] = [
    ["MV-04", buildFighter],
    ["MV-05", buildShuttle],
    ["MV-06", buildVtolCraft],
    ["MV-07", buildCargoDropship],
    ["MV-08", buildDefenseMech],
  ];
  for (const [id, builder] of vehicleSpecs) {
    registry.register<CraftDetailParams>(id, {
      parse: parseCraftDetail,
      variants: { near: { detail: "near" } },
      metadata: { category: "vehicle", pivot: "base-center" },
      build: ({ detail }) => builder(detail),
    });
  }

  registry.register<CraftDetailParams>("MI-08", {
    parse: parseCraftDetail,
    variants: { near: { detail: "near" } },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail }) => buildDefenseTurret(detail),
  });
}
