import { Group, Mesh } from "three";
import { materials } from "../../../materials/shared";
import { cachedGeometry } from "../../primitives/cache";
import type { HiddenFace } from "../../primitives/normals";
import { alignBaseCenter } from "../station/helpers";
import {
  addRecessedLouvers,
  fuseVehicleBody,
  vColorBox,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

/**
 * Beveled opaque dark blue-gray solar-glass roof panel (`"skylight"` palette swatch, `v3-t050.10.jpg`)
 * with a subtle cool directional sheen baked into vertex colors on shared `M_palette` (zero `M_glass`, zero emission).
 */
function vOpaqueSkylightPanel(
  size: [number, number, number],
  center: [number, number, number],
  chamfer: number,
): Mesh {
  const mesh = vColorBox(size, "skylight", center, chamfer, ["bottom"]);
  const geo = mesh.geometry.clone();
  mesh.geometry.dispose();
  const pos = geo.getAttribute("position");
  const col = geo.getAttribute("color");
  const halfZ = Math.max(0.01, size[2] / 2);
  const halfY = Math.max(0.01, size[1] / 2);
  for (let i = 0; i < pos.count; i++) {
    const isTop = pos.getY(i) > halfY * 0.45;
    const zNorm = (pos.getZ(i) + halfZ) / (2 * halfZ); // 0..1 across panel span
    // Subtle cool specular-like sky gradient across the dark blue-gray solar glass face
    const sheen = isTop ? 0.92 + 0.28 * zNorm : 0.72;
    col.setXYZ(i, sheen * 0.94, sheen * 0.98, sheen * 1.08);
  }
  const out = new Mesh(geo, materials.M_palette);
  out.position.copy(mesh.position);
  return out;
}

/**
 * Long Skylight Storage / Lab Module (`v3-t050.10` & `v3-t074.80`, proposed standalone ID `MB-15`):
 * - Raised dark open X-truss structural platform base (`0.72 m` high) with continuous glowing `cyan` base strip
 * - 4-bay beveled light-gray/white walls (`[ / ] [ panel ] [ panel ] [ \ ]` diagonal end braces matching `v3-t050.10`)
 * - 6 opaque dark blue-gray roof panels (`"skylight"`, `source: "design:skylight"`) in a light-gray frame
 *   with zero `M_glass`, zero interior visibility, and zero cyan/emission on the skylights
 * - `openEnd = true` (`skylightOpen`) opens the `+X` end portal (`v3-t074.80` top-left) for rover/cargo access!
 */
export function buildSkylightStorage(detail: VehicleDetail, openEnd = false): Group {
  const root = new Group();
  root.name = `MB-10_${openEnd ? "skylightOpen" : "skylight"}_${detail}`;

  const w = 12.0;
  const d = 5.6;
  const plinthH = 0.72;
  const wallH = 2.96;
  const eaveY = plinthH + wallH; // 3.68 m

  const bodyGeo = cachedGeometry(["mb10SkylightStorageV2Opaque", detail, openEnd], () => {
    const opaque = new Group();
    const emissive = new Group();

    // 1. Open X-Truss Substructure Plinth (`y = 0.00 .. 0.72 m`, `v3-t050.10` bottom-right & `v3-t074.80` top-left)
    opaque.add(vColorBox([w - 0.16, 0.14, d - 0.16], "black", [0, 0.07, 0], 0.025, ["bottom"]));
    opaque.add(vColorBox([w - 0.96, 0.46, d - 0.96], "black", [0, 0.36, 0], 0.02, ["bottom", "top"]));
    opaque.add(vColorBox([w + 0.08, 0.16, d + 0.08], "darkGray", [0, plinthH - 0.08, 0], 0.035));

    const sideCols = 6;
    for (const sz of [-1, 1] as const) {
      const fz = sz * (d / 2 - 0.18);
      for (let i = 0; i <= sideCols; i++) {
        const px = -w / 2 + 0.36 + (i / sideCols) * (w - 0.72);
        opaque.add(vColorBox([0.16, 0.46, 0.16], "darkGray", [px, 0.37, fz], 0.02, ["bottom", "top"]));
        if (i < sideCols && detail !== "far") {
          const nx = -w / 2 + 0.36 + ((i + 1) / sideCols) * (w - 0.72);
          opaque.add(vStrut([px + 0.06, 0.16, fz], [nx - 0.06, 0.58, fz], 0.055, "darkGray"));
          opaque.add(vStrut([px + 0.06, 0.58, fz], [nx - 0.06, 0.16, fz], 0.055, "darkGray"));
        }
      }
    }
    for (const sx of [-1, 1] as const) {
      const fx = sx * (w / 2 - 0.18);
      for (const pz of [-2.25, 0, 2.25]) {
        opaque.add(vColorBox([0.16, 0.46, 0.16], "darkGray", [fx, 0.37, pz], 0.02, ["bottom", "top"]));
      }
      if (detail !== "far") {
        for (const [z0, z1] of [[-2.18, -0.08], [0.08, 2.18]] as const) {
          opaque.add(vStrut([fx, 0.16, z0], [fx, 0.58, z1], 0.055, "darkGray"));
          opaque.add(vStrut([fx, 0.58, z0], [fx, 0.16, z1], 0.055, "darkGray"));
        }
      }
    }

    // Continuous glowing cyan strip along the raised base deck edge (stays as is!)
    for (const sz of [-1, 1] as const) {
      emissive.add(vStrip([w - 0.24, 0.048, 0.05], "cyan", [0, plinthH - 0.06, sz * (d / 2 + 0.045)]));
    }
    for (const sx of [-1, 1] as const) {
      if (openEnd && sx > 0) {
        const ramp = vColorBox([1.15, 0.16, 4.10], "darkGray", [w / 2 + 0.46, 0.36, 0], 0.03);
        ramp.rotation.z = -0.52;
        opaque.add(ramp);
        for (const rz of [-1.72, 1.72]) {
          const rLed = vStrip([0.92, 0.04, 0.06], "cyan", [w / 2 + 0.46, 0.45, rz]);
          rLed.rotation.z = -0.52;
          emissive.add(rLed);
        }
      } else {
        emissive.add(vStrip([0.05, 0.048, d - 0.24], "cyan", [sx * (w / 2 + 0.045), plinthH - 0.06, 0]));
      }
    }

    // 2. Main Wall Shell & 4-Bay Diagonal-Braced Side Facades (`y = 0.72 .. 3.68 m`, `v3-t050.10`)
    const wallMidY = plinthH + wallH / 2;
    const bodyW = w - 0.36;
    const bodyD = d - 0.36;

    if (!openEnd) {
      opaque.add(vWhiteBox([bodyW, wallH, bodyD], [0, wallMidY, 0], 0.10, ["bottom"]));
    } else {
      const solidW = bodyW - 4.40;
      opaque.add(vWhiteBox([solidW, wallH, bodyD], [-2.20, wallMidY, 0], 0.10, ["bottom"]));
      for (const sz of [-1, 1] as const) {
        opaque.add(vWhiteBox([4.48, wallH, 0.52], [3.58, wallMidY, sz * (bodyD / 2 - 0.26)], 0.06, ["bottom"]));
        opaque.add(
          vColorBox(
            [4.24, wallH - 0.34, 0.10],
            "darkGray",
            [3.56, wallMidY - 0.06, sz * (bodyD / 2 - 0.54)],
            0.02,
            ["bottom"],
          ),
        );
      }
      opaque.add(vWhiteBox([4.48, 0.44, bodyD], [3.58, eaveY - 0.22, 0], 0.06));
      opaque.add(vColorBox([0.14, wallH - 0.36, bodyD - 1.04], "black", [1.46, wallMidY - 0.10, 0], 0.02, ["bottom"]));
      opaque.add(vColorBox([4.36, 0.08, bodyD - 1.04], "gray", [3.60, plinthH + 0.04, 0], 0.015, ["bottom"]));
      for (const sz of [-1, 1] as const) {
        emissive.add(vStrip([0.06, 1.96, 0.075], "cyan", [bodyW / 2 - 0.02, plinthH + 1.24, sz * 1.98]));
        emissive.add(vStrip([3.40, 0.045, 0.10], "cyan", [3.55, eaveY - 0.46, sz * 1.48]));
      }
      opaque.add(vColorBox([0.24, 0.20, 0.24], "darkGray", [bodyW / 2 + 0.04, plinthH + 0.10, -2.28], 0.03, ["bottom"]));
      emissive.add(vColorBox([0.15, 0.12, 0.15], "warning", [bodyW / 2 + 0.04, plinthH + 0.24, -2.28], 0.025, ["bottom"]));
    }

    const baySpan = (bodyW - 1.12) / 4;
    for (const sz of [-1, 1] as const) {
      const omitBack: HiddenFace[] = sz > 0 ? ["back"] : ["front"];
      const panelZ = sz * (bodyD / 2 + 0.02);
      for (let p = 0; p <= 4; p++) {
        const px = -(bodyW - 0.72) / 2 + (p / 4) * (bodyW - 0.72);
        opaque.add(vWhiteBox([0.22, wallH - 0.22, 0.14], [px, wallMidY, panelZ], 0.03, omitBack));
      }
      for (let b = 0; b < 4; b++) {
        const bx = -(bodyW - 0.72) / 2 + ((b + 0.5) / 4) * (bodyW - 0.72);
        const pw = baySpan - 0.24;
        const ph = wallH - 0.62;
        opaque.add(vColorBox([pw, ph, 0.08], "hull", [bx, wallMidY - 0.02, sz * (bodyD / 2 + 0.005)], 0.02, omitBack));
        if (detail !== "far" && (b === 0 || b === 3)) {
          const dir = b === 0 ? 1 : -1;
          opaque.add(
            vStrut(
              [bx - dir * (pw / 2 - 0.08), wallMidY - ph / 2 + 0.06, sz * (bodyD / 2 + 0.045)],
              [bx + dir * (pw / 2 - 0.08), wallMidY + ph / 2 - 0.06, sz * (bodyD / 2 + 0.045)],
              0.18,
              "white",
            ),
          );
        }
      }
    }

    const closedEnds = openEnd ? ([-1] as const) : ([-1, 1] as const);
    for (const sx of closedEnds) {
      const ex = sx * (bodyW / 2 + 0.02);
      const omitIn: HiddenFace[] = sx > 0 ? ["left"] : ["right"];
      opaque.add(vColorBox([0.14, 2.24, 2.56], "darkGray", [ex, plinthH + 1.12, 0], 0.035, [...omitIn, "bottom"]));
      opaque.add(vColorBox([0.10, 1.98, 2.18], "hull", [ex + sx * 0.04, plinthH + 1.02, 0], 0.025, [...omitIn, "bottom"]));
      emissive.add(vStrip([0.05, 0.06, 1.68], "cyan", [ex + sx * 0.08, plinthH + 2.12, 0]));
      if (detail !== "far") {
        addRecessedLouvers(opaque, 1.05, 0.52, detail === "near" ? 4 : 2, [ex, plinthH + 1.95, 1.82], sx * (Math.PI / 2));
        addRecessedLouvers(opaque, 1.05, 0.52, detail === "near" ? 4 : 2, [ex, plinthH + 1.95, -1.82], sx * (Math.PI / 2));
      }
    }

    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        emissive.add(vStrip([0.055, 0.92, 0.055], "cyan", [sx * (bodyW / 2 - 0.02), plinthH + 0.72, sz * (bodyD / 2 - 0.02)]));
      }
    }

    // 3. Light-Gray Roof Frame + 6 Opaque Dark Blue-Gray Skylight Panels (`y = 3.68 .. 4.18 m`, `v3-t050.10.jpg`)
    // Note: eave cornice cyan strip along wall top stays; ZERO cyan or emission on the skylights themselves!
    opaque.add(vColorBox([bodyW + 0.20, 0.16, bodyD + 0.20], "black", [0, eaveY + 0.06, 0], 0.025));
    for (const sz of [-1, 1] as const) {
      emissive.add(vStrip([bodyW + 0.16, 0.065, 0.06], "cyan", [0, eaveY + 0.06, sz * (bodyD / 2 + 0.095)]));
    }
    for (const sx of [-1, 1] as const) {
      emissive.add(vStrip([0.06, 0.065, bodyD + 0.16], "cyan", [sx * (bodyW / 2 + 0.095), eaveY + 0.06, 0]));
    }

    // Light-gray (`offWhite` / `hull`) roof frame beams & 7 transverse divider ribs framing the 6 opaque skylight bays
    const roofW = bodyW + 0.24;
    const roofD = bodyD + 0.24;
    for (const sz of [-1, 1] as const) {
      opaque.add(vColorBox([roofW, 0.36, 0.68], "offWhite", [0, eaveY + 0.30, sz * (roofD / 2 - 0.34)], 0.065));
    }
    const skylightCount = 6;
    const wellSpanX = roofW - 0.76;
    const stepX = wellSpanX / skylightCount;
    for (let i = 0; i <= skylightCount; i++) {
      const rx = -wellSpanX / 2 + i * stepX;
      const ribW = i === 0 || i === skylightCount ? 0.56 : 0.32;
      opaque.add(vColorBox([ribW, 0.36, roofD - 1.24], "offWhite", [rx, eaveY + 0.30, 0], 0.05));
    }

    // Dark rubber gasket bed + 6 beveled opaque dark blue-gray `"skylight"` roof panels (NO M_glass, NO interior glow!)
    opaque.add(vColorBox([wellSpanX - 0.16, 0.12, roofD - 1.28], "black", [0, eaveY + 0.20, 0], 0.02, ["bottom"]));
    for (let i = 0; i < skylightCount; i++) {
      const cx = -wellSpanX / 2 + (i + 0.5) * stepX;
      const paneW = stepX - 0.38;
      const paneD = roofD - 1.44;
      // Inner light-gray (`hull`) bezel collar around each opaque solar-glass panel
      if (detail !== "far") {
        opaque.add(vColorBox([paneW + 0.06, 0.08, paneD + 0.06], "hull", [cx, eaveY + 0.27, 0], 0.016, ["bottom"]));
      }
      opaque.add(vOpaqueSkylightPanel([paneW - 0.02, 0.10, paneD - 0.02], [cx, eaveY + 0.31, 0], 0.022));
      if (detail === "near") {
        // Subtle flush central seam rib in `darkGray` on LOD0 for crisp close-up panel definition
        opaque.add(vColorBox([paneW - 0.06, 0.022, 0.055], "darkGray", [cx, eaveY + 0.355, 0], 0.008, ["bottom"]));
      }
    }

    return fuseVehicleBody(`mb10-skylight-${openEnd}`, opaque, emissive, null, detail === "near", 1.15).geometry;
  });

  const bodyMesh = new Mesh(bodyGeo, materials.M_palette);
  bodyMesh.name = "mb10-skylight-body";
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [1, 0, 0];
  return aligned;
}
