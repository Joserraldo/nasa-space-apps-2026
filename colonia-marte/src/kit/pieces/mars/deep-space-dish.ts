import { Group, LatheGeometry, Mesh, Vector2, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { pipeRun, polygonShape } from "../../primitives";
import { cachedGeometry } from "../../primitives/cache";
import type { Point3 } from "../../primitives/details";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import { alignBaseCenter, extrudedMesh, parseChoice, parseRecord, type PaletteKey } from "../station/helpers";
import { exteriorWhiteGeometry } from "./mars-helpers";
import {
  fuseVehicleBody,
  vColorBox,
  vehicleDetailLevels,
  vStrip,
  vStrut,
  vWhiteBox,
  type VehicleDetail,
} from "./rover-truck";

export const dishRoles = ["primary", "secondary"] as const;
export type DishRole = typeof dishRoles[number];

export const commsLinkStates = ["ok", "conjunction"] as const;
export type CommsLinkState = typeof commsLinkStates[number];

export interface DeepSpaceDishParams {
  role: DishRole;
  link: CommsLinkState;
  detail: VehicleDetail;
}

export function parseDeepSpaceDish(input: unknown): DeepSpaceDishParams {
  const rec = parseRecord(input, ["role", "link", "detail"]);
  return {
    role: parseChoice(rec.role, dishRoles, "primary"),
    link: parseChoice(rec.link, commsLinkStates, "ok"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

function latheAxisY(pts: readonly [number, number][], segs: number, color: PaletteKey | "extWhite", tag: string): Mesh {
  const geo = cachedGeometry(["nx11Lathe", tag, segs, color], () => {
    const v2 = pts.map(([r, y]) => new Vector2(Math.max(0.08, r), y));
    const raw = finishGeometry(new LatheGeometry(v2, segs));
    if (color === "extWhite") return exteriorWhiteGeometry(raw, true);
    return coloredGeometry(raw, color, { weld: true });
  });
  return new Mesh(geo, materials.M_palette);
}

function buildStaticDishOpaque(role: DishRole, detail: VehicleDetail): BufferGeometry {
  return cachedGeometry(["nx11DishOpaqueAO", role, detail], () => {
    const opaque = new Group();
    const emptyEmissive = new Group();
    const isPrimary = role === "primary";
    const segs = detail === "near" ? (isPrimary ? 24 : 20) : detail === "middle" ? 14 : 8;

    if (isPrimary) {
      // 1. Heavy NASA DSN-Style Azimuth Pedestal & Anchor Pad (`r = 2.95 m`, `y = 0 .. 4.35 m`)
      opaque.add(
        latheAxisY(
          [
            [0.45, 0.0],
            [2.95, 0.0],
            [2.85, 0.26],
            [2.15, 0.48],
            [1.68, 3.88],
            [1.92, 4.16],
            [0.45, 4.16],
            [0.45, 0.0],
          ],
          segs,
          "extWhite",
          "priPedestal",
        ),
      );
      opaque.add(
        latheAxisY(
          [
            [1.62, 0.44],
            [2.26, 0.44],
            [2.18, 0.72],
            [1.62, 0.72],
            [1.62, 0.44],
          ],
          segs,
          "darkGray",
          "priAzTrack",
        ),
      );

      // 8 radial anchor buttresses + 4 tensioned perimeter guy-wires with turnbuckles (`r = 4.15 m`)
      const buttCount = detail === "far" ? 4 : 8;
      for (let i = 0; i < buttCount; i++) {
        const a = (i / buttCount) * Math.PI * 2;
        const g = new Group();
        g.rotation.y = -a;
        g.add(vColorBox([0.52, 0.72, 0.26], "darkGray", [2.25, 0.42, 0], 0.025, ["bottom"]));
        opaque.add(g);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const ax = Math.cos(a) * 4.15, az = Math.sin(a) * 4.15;
        const ux = Math.cos(a) * 1.76, uz = Math.sin(a) * 1.76;
        opaque.add(vColorBox([0.48, 0.28, 0.48], "black", [ax, 0.14, az], 0.025, ["bottom"]));
        opaque.add(vColorBox([0.24, 0.34, 0.24], "hull", [ax * 0.94, 0.36, az * 0.94], 0.02));
        opaque.add(vStrut([ax * 0.93, 0.46, az * 0.93], [ux, 3.74, uz], 0.028, "gray"));
        // Turnbuckle sleeve midway up guy-wire
        if (detail !== "far") {
          opaque.add(
            vStrut(
              [ax * 0.78 + ux * 0.22, 1.12, az * 0.78 + uz * 0.22],
              [ax * 0.68 + ux * 0.32, 1.46, az * 0.68 + uz * 0.32],
              0.055,
              "offWhite",
            ),
          );
        }
      }

      // Pedestal service door + azimuth slew drive motor housing (`+X` side)
      opaque.add(vColorBox([0.16, 1.78, 0.96], "darkGray", [0, 1.42, 1.98], 0.02));
      opaque.add(vColorBox([0.84, 0.92, 0.78], "darkGray", [1.94, 3.56, 0], 0.035));
      opaque.add(vColorBox([0.52, 0.56, 0.56], "hull", [2.42, 3.56, 0], 0.025));

      // 2. Heavy Alidade Yoke Arms, Elevation Motor Gearbox & Counterweight Truss (`y = 4.16 .. 5.85 m`)
      opaque.add(vColorBox([3.36, 0.36, 1.56], "hull", [0, 4.32, 0], 0.04));
      for (const sx of [-1.42, 1.42]) {
        opaque.add(vWhiteBox([0.46, 1.62, 1.24], [sx, 5.18, 0], 0.04));
        opaque.add(vColorBox([0.64, 0.64, 0.64], "darkGray", [sx, 5.74, 0], 0.03));
      }
      // Elevation servo drive pod on `+X` trunnion
      opaque.add(vColorBox([0.58, 0.68, 0.84], "darkGray", [1.96, 5.74, -0.18], 0.03));

      // 3. Tilted `9.1 m` Diameter Deep-Space Parabolic Dish Assembly (`pivot y = 5.78 m`, tilted toward `+Z` sky!)
      const dish = new Group();
      dish.position.set(0, 5.78, 0);
      dish.rotation.x = 0.68; // ~39 deg tilt from vertical so the concave dish & subreflector face `+Z` heroically!

      // Rear elevation bull-gear hub & twin counterweight arms (`-Y` in dish space)
      dish.add(vColorBox([2.36, 0.56, 1.18], "darkGray", [0, -0.36, 0], 0.035));
      for (const sx of [-0.96, 0.96]) {
        dish.add(vStrut([sx, -0.36, -0.20], [sx * 0.85, -2.05, -1.15], 0.11, "darkGray"));
      }
      dish.add(vColorBox([2.16, 0.54, 0.68], "black", [0, -2.12, -1.20], 0.035));

      // Parabolic dish shell (`r = 4.56 m` -> `9.12 m` span! Watertight concave inner + stepped outer skin)
      dish.add(
        latheAxisY(
          [
            [0.32, 0.02],
            [1.65, 0.18],
            [3.15, 0.62],
            [4.56, 1.32],
            [4.60, 1.22],
            [3.18, 0.48],
            [1.68, 0.02],
            [0.32, -0.12],
            [0.32, 0.02],
          ],
          segs,
          "extWhite",
          "priDishBowl",
        ),
      );
      dish.add(
        latheAxisY(
          [
            [4.42, 1.24],
            [4.64, 1.34],
            [4.60, 1.42],
            [4.38, 1.32],
            [4.42, 1.24],
          ],
          segs,
          "darkGray",
          "priDishRim",
        ),
      );

      // Radial backup truss ribs behind dish (`12` on `near`, `8` on `middle`, `6` on `far`)
      const ribCount = detail === "near" ? 12 : detail === "middle" ? 8 : 6;
      for (let i = 0; i < ribCount; i++) {
        const a = (i / ribCount) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        dish.add(vStrut([ca * 0.95, -0.28, sa * 0.95], [ca * 4.38, 1.12, sa * 4.38], 0.075, "hull"));
        if (detail === "near") {
          dish.add(vStrut([ca * 1.10, -0.05, sa * 1.10], [ca * 2.85, 0.38, sa * 2.85], 0.05, "darkGray"));
        }
      }

      // Central Cassegrain X/Ka-band feed cone + 4-legged quadrapod + hyperbolic subreflector (`y = 3.28 m`)
      dish.add(
        latheAxisY(
          [
            [0.18, 0.0],
            [0.62, 0.0],
            [0.36, 1.28],
            [0.18, 1.28],
            [0.18, 0.0],
          ],
          detail === "far" ? 8 : 12,
          "hull",
          "priFeedCone",
        ),
      );
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        dish.add(
          vStrut([Math.cos(a) * 3.10, 0.62, Math.sin(a) * 3.10], [Math.cos(a) * 0.56, 3.22, Math.sin(a) * 0.56], 0.055, "darkGray"),
        );
      }
      dish.add(
        latheAxisY(
          [
            [0.12, 3.14],
            [0.72, 3.26],
            [0.72, 3.42],
            [0.12, 3.48],
            [0.12, 3.14],
          ],
          detail === "far" ? 8 : 14,
          "darkGray",
          "priSubref",
        ),
      );

      opaque.add(dish);
    } else {
      // `role === "secondary"`: `4.6 m` High-Gain Dish on Tubular Mast with Prominent Motor Pods & 3 Guy-Wires!
      opaque.add(vColorBox([1.48, 0.22, 1.48], "black", [0, 0.11, 0], 0.03, ["bottom"]));
      opaque.add(
        latheAxisY(
          [
            [0.22, 0.18],
            [0.62, 0.18],
            [0.48, 0.65],
            [0.36, 2.95],
            [0.48, 3.16],
            [0.22, 3.16],
            [0.22, 0.18],
          ],
          segs,
          "hull",
          "secMast",
        ),
      );

      // 3 prominent 120-deg tensioned guy-wires + anchored ground deadman blocks + turnbuckles (`r = 2.68 m`)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const ax = Math.cos(a) * 2.68, az = Math.sin(a) * 2.68;
        const ux = Math.cos(a) * 0.42, uz = Math.sin(a) * 0.42;
        opaque.add(vColorBox([0.46, 0.24, 0.46], "black", [ax, 0.12, az], 0.025, ["bottom"]));
        opaque.add(vColorBox([0.24, 0.30, 0.24], "darkGray", [ax * 0.93, 0.30, az * 0.93], 0.02));
        opaque.add(vStrut([ax * 0.92, 0.38, az * 0.92], [ux, 2.58, uz], 0.026, "gray"));
        // Secondary upper guy-wire to mid-mast collar (`double-guyed` wind bracing!)
        opaque.add(vStrut([ax * 0.92, 0.38, az * 0.92], [ux * 1.05, 1.62, uz * 1.05], 0.022, "darkGray"));
        if (detail !== "far") {
          opaque.add(
            vStrut(
              [ax * 0.74 + ux * 0.26, 0.95, az * 0.74 + uz * 0.26],
              [ax * 0.62 + ux * 0.38, 1.28, az * 0.62 + uz * 0.38],
              0.052,
              "offWhite",
            ),
          );
        }
      }

      // Prominent Azimuth + Elevation Servo Motor Housings & Flexible Power Conduit Loop (`y = 2.85 .. 3.65 m`)
      opaque.add(vWhiteBox([0.96, 0.48, 0.86], [0, 3.28, 0], 0.035));
      opaque.add(vColorBox([0.56, 0.54, 0.56], "darkGray", [0.68, 3.28, 0], 0.025));
      opaque.add(vColorBox([0.44, 0.48, 0.68], "darkGray", [-0.64, 3.58, -0.10], 0.025));
      for (const sx of [-0.42, 0.42]) {
        opaque.add(vColorBox([0.20, 0.64, 0.48], "hull", [sx, 3.62, 0], 0.025));
      }
      if (detail !== "far") {
        const loopPts: Point3[] = [[0.68, 3.02, 0.16], [0.84, 2.52, 0.28], [0.36, 2.15, 0.24]];
        const cGeo = coloredGeometry(pipeRun(loopPts, 0.034, detail === "near" ? 8 : 6), "black", { weld: true });
        opaque.add(new Mesh(cGeo, materials.M_palette));
      }

      // Tilted `4.64 m` Secondary Parabolic Dish (`pivot y = 3.74 m`)
      const dish = new Group();
      dish.position.set(0, 3.74, 0);
      dish.rotation.x = 0.74;

      dish.add(vColorBox([1.16, 0.36, 0.74], "darkGray", [0, -0.22, 0], 0.025));
      dish.add(vColorBox([0.92, 0.34, 0.44], "black", [0, -1.04, -0.48], 0.025));
      for (const sx of [-0.42, 0.42]) {
        dish.add(vStrut([sx, -0.22, -0.10], [sx, -1.00, -0.46], 0.065, "darkGray"));
      }

      dish.add(
        latheAxisY(
          [
            [0.18, 0.02],
            [0.92, 0.12],
            [1.68, 0.38],
            [2.32, 0.76],
            [2.36, 0.68],
            [1.70, 0.28],
            [0.94, 0.0],
            [0.18, -0.08],
            [0.18, 0.02],
          ],
          segs,
          "extWhite",
          "secDishBowl",
        ),
      );
      dish.add(
        latheAxisY(
          [
            [2.22, 0.70],
            [2.38, 0.78],
            [2.35, 0.84],
            [2.19, 0.76],
            [2.22, 0.70],
          ],
          segs,
          "darkGray",
          "secDishRim",
        ),
      );

      // Radial stiffener ribs (`14` on `near`, `8` on `middle`, `6` on `far`) + concentric truss ring
      const ribCount = detail === "near" ? 14 : detail === "middle" ? 8 : 6;
      for (let i = 0; i < ribCount; i++) {
        const a = (i / ribCount) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        dish.add(vStrut([ca * 0.48, -0.14, sa * 0.48], [ca * 2.22, 0.66, sa * 2.22], 0.048, "hull"));
        if (detail === "near") {
          const na = ((i + 1) / ribCount) * Math.PI * 2;
          dish.add(
            vStrut([ca * 1.48, 0.18, sa * 1.48], [Math.cos(na) * 1.48, 0.18, Math.sin(na) * 1.48], 0.038, "darkGray"),
          );
        }
      }

      // Central feedhorn + 3 tripod struts + subreflector cap
      dish.add(
        latheAxisY(
          [
            [0.10, 0.0],
            [0.32, 0.0],
            [0.18, 0.68],
            [0.10, 0.68],
            [0.10, 0.0],
          ],
          detail === "far" ? 6 : 10,
          "hull",
          "secFeed",
        ),
      );
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        dish.add(
          vStrut([Math.cos(a) * 1.62, 0.36, Math.sin(a) * 1.62], [Math.cos(a) * 0.28, 1.72, Math.sin(a) * 0.28], 0.038, "darkGray"),
        );
      }
      const sub = extrudedMesh(polygonShape(0.36, detail === "far" ? 6 : 10), 0.14, 0.02, "darkGray", [0, 1.70, 0]);
      sub.rotation.x = -Math.PI / 2;
      dish.add(sub);

      opaque.add(dish);
    }

    return fuseVehicleBody(`nx11-dish-opaque-${role}-${detail}`, opaque, emptyEmissive, null, detail === "near", 1.1).geometry;
  });
}

/**
 * `NX-11` — Deep-Space Parabolic Antenna (`role: "primary"`) & Guy-Wired Secondary Dish (`role: "secondary"`):
 * - `link: "ok"` lights telemetry rings, motor pods & subreflector emitter in `cyan`
 * - `link: "conjunction"` switches them to `warning` amber when the Sun blocks Earth-Mars radio!
 */
export function buildDeepSpaceDish(
  role: DishRole = "primary",
  link: CommsLinkState = "ok",
  detail: VehicleDetail = "near",
): Group {
  const root = new Group();
  root.name = `NX-11_${role}_${link}_${detail}`;
  const tone: PaletteKey = link === "ok" ? "cyan" : "warning";

  const bodyGeo = cachedGeometry(["nx11DishFullV1", role, link, detail], () => {
    const baseGeo = buildStaticDishOpaque(role, detail);
    const dynamic = new Group();

    if (role === "primary") {
      // Pedestal collar telemetry strips (`4` sides) + motor status + subreflector beacon
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const g = new Group();
        g.rotation.y = a;
        g.add(vStrip([0.84, 0.09, 0.06], tone, [0, 3.98, 1.88]));
        dynamic.add(g);
      }
      dynamic.add(vStrip([0.06, 0.34, 0.34], tone, [2.71, 3.56, 0]));
      const tip = new Group();
      tip.position.set(0, 5.78, 0);
      tip.rotation.x = 0.68;
      tip.add(vColorBox([0.28, 0.18, 0.28], tone, [0, 3.58, 0], 0.03));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        tip.add(vStrip([0.52, 0.06, 0.08], tone, [Math.cos(a) * 4.46, 1.38, Math.sin(a) * 4.46]));
      }
      dynamic.add(tip);
    } else {
      // Secondary mast status strips + motor status + subreflector tip
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const g = new Group();
        g.rotation.y = -a;
        g.add(vStrip([0.08, 0.08, 0.28], tone, [0, 3.28, 0.46]));
        dynamic.add(g);
      }
      dynamic.add(vStrip([0.06, 0.24, 0.24], tone, [0.97, 3.28, 0]));
      const tip = new Group();
      tip.position.set(0, 3.74, 0);
      tip.rotation.x = 0.74;
      tip.add(vColorBox([0.20, 0.14, 0.20], tone, [0, 1.92, 0], 0.025));
      dynamic.add(tip);
    }

    dynamic.updateWorldMatrix(true, true);
    const parts: BufferGeometry[] = [baseGeo.clone()];
    dynamic.traverse(node => {
      if (!(node instanceof Mesh)) return;
      parts.push(node.geometry.clone().applyMatrix4(node.matrixWorld));
    });
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!merged) throw new Error("Failed merging NX-11 dynamic link lights");
    return merged;
  });

  const mesh = new Mesh(bodyGeo, materials.M_palette);
  mesh.name = `nx11-${role}-${link}-body`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const aligned = alignBaseCenter(root);
  aligned.userData.forward = [0, 0, 1];
  return aligned;
}

export function registerMarsDeepSpaceDish(registry: PieceRegistry): void {
  registry.register<DeepSpaceDishParams>("NX-11", {
    parse: parseDeepSpaceDish,
    variants: {
      primary: { role: "primary", link: "ok", detail: "near" },
      secondary: { role: "secondary", link: "ok", detail: "near" },
    },
    metadata: { category: "building", pivot: "base-center" },
    build: ({ role, link, detail }) => buildDeepSpaceDish(role, link, detail),
  });
}
