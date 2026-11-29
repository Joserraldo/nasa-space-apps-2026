import { Group, Mesh } from "three";
import { pipeRun, polygonRing, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  weldedColoredGeometry,
  type PaletteKey,
} from "./helpers";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";

const liftStates = ["lowered", "raised"] as const;
export type LiftState = (typeof liftStates)[number];

export interface VehicleLiftParams {
  state: LiftState;
  detail: VehicleDetail;
}

export function parseVehicleLift(input: unknown): VehicleLiftParams {
  const rec = parseRecord(input, ["state", "detail"]);
  return {
    state: parseChoice(rec.state, liftStates, "lowered"),
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

const toolWallModes = ["tools", "chargeMeter"] as const;
export type ToolWallMode = (typeof toolWallModes)[number];

export interface ToolWallParams {
  mode: ToolWallMode;
}

export function parseToolWall(input: unknown): ToolWallParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, toolWallModes, "tools") };
}

const gateStates = ["sealed", "ready"] as const;
export type GarageGateState = (typeof gateStates)[number];

export interface GarageGateParams {
  state: GarageGateState;
}

export function parseGarageGate(input: unknown): GarageGateParams {
  const rec = parseRecord(input, ["state"]);
  return { state: parseChoice(rec.state, gateStates, "sealed") };
}

export function registerGaragePieces(registry: PieceRegistry): void {
  /**
   * `NW-03-B` — Twin-post hydraulic rover/buggy maintenance lift (`largeFurniture`, `1,500..4,000` tris at LOD0,
   * with 3 descending detail levels `near > middle > far`).
   */
  registry.register<VehicleLiftParams>("NW-03-B", {
    parse: parseVehicleLift,
    variants: {
      lowered: { state: "lowered", detail: "near" },
      raised: { state: "raised", detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ state, detail }) => {
      const group = new Group();
      const deckY = state === "raised" ? 0.56 : 0.14;
      const trackX = 0.88;
      const trackLen = 4.08;
      const postX = 1.66;
      const postH = 2.68;

      // 1. Floor anchor skid frame & glowing cyan vehicle alignment guides
      for (const sx of [-1, 1] as const) {
        group.add(boxAt([0.62, 0.08, 0.92], "steelSlate", [sx * postX, 0, 0], 0.015, ["bottom"]));
        group.add(boxAt([0.52, 0.04, 0.78], "hull", [sx * postX, 0.075, 0], 0.012, ["bottom"]));
        group.add(boxAt([0.06, 0.03, trackLen + 0.36], "cyan", [sx * (trackX + 0.44), 0.015, 0], 0.005, ["bottom"]));
      }
      // Recessed central hydraulic trench beam linking both twin posts
      group.add(boxAt([postX * 2 - 0.36, 0.055, 0.44], "steelSlate", [0, 0, 0], 0.012, ["bottom"]));
      group.add(boxAt([postX * 2 - 0.52, 0.025, 0.18], "warning", [0, 0.045, 0], 0.006, ["bottom"]));

      // 2. Twin heavy white & slate vertical hydraulic lift columns + overhead gantry bar
      for (const sx of [-1, 1] as const) {
        group.add(boxAt([0.34, postH, 0.42], "white", [sx * postX, 0.08, 0], 0.024, ["bottom"]));
        group.add(boxAt([0.18, postH - 0.24, 0.46], "steelSlate", [sx * postX, 0.18, 0], 0.016));
        group.add(boxAt([0.05, postH - 0.52, 0.04], "cyan", [sx * postX, 0.34, 0.235], 0.006));
        group.add(boxAt([0.40, 0.14, 0.48], "hull", [sx * postX, postH + 0.04, 0], 0.02));
        // Hydraulic lift carriage sleeve tracking the platform height
        group.add(boxAt([0.44, 0.36, 0.52], "hull", [sx * (postX - 0.06), deckY + 0.04, 0], 0.022));
        group.add(boxAt([0.12, 0.12, 0.56], "warning", [sx * (postX - 0.24), deckY + 0.16, 0], 0.014));

        // Inner hydraulic piston cylinder rod
        if (detail !== "far") {
          const rod = extrudedMesh(polygonShape(0.065, detail === "near" ? 8 : 6), postH - 0.42, 0.01, "gray", [
            sx * (postX - 0.18),
            postH * 0.5,
            0,
          ]);
          rod.rotation.x = -Math.PI / 2;
          group.add(rod);
        }
      }
      // Overhead equalizer crossbar spanning cleanly under the 2.98 m ceiling (`y = 2.74 m`)
      group.add(boxAt([postX * 2 + 0.24, 0.14, 0.28], "white", [0, postH + 0.02, 0], 0.02));
      group.add(boxAt([postX * 2 - 0.64, 0.04, 0.05], "cyan", [0, postH + 0.00, 0.145], 0.006));

      // Hydraulic control box mounted on the left (+X/-X) post with status readout
      group.add(boxAt([0.26, 0.54, 0.22], "white", [-postX - 0.24, 1.18, 0.16], 0.018));
      group.add(boxAt([0.20, 0.36, 0.04], "deepSlate", [-postX - 0.24, 1.28, 0.27], 0.008));
      group.add(boxAt([0.14, 0.05, 0.03], state === "raised" ? "warning" : "doorOpen", [-postX - 0.24, 1.54, 0.27], 0.006));

      // 3. Twin Drive-On Steel Wheel Runways, Crossbeams, Non-Slip Treads & Entry Ramps
      for (const sx of [-1, 1] as const) {
        group.add(boxAt([0.74, 0.11, trackLen], "hull", [sx * trackX, deckY, 0], 0.018));
        group.add(boxAt([0.62, 0.04, trackLen - 0.12], "steelSlate", [sx * trackX, deckY + 0.095, 0], 0.008));
        // Outer yellow-amber safety curb lip along each runway
        group.add(boxAt([0.055, 0.055, trackLen - 0.20], "warning", [sx * (trackX + 0.34), deckY + 0.09, 0], 0.008));

        // Sloped front and rear drive-on approach ramps
        for (const sz of [-1, 1] as const) {
          const ramp = boxCenter([0.72, 0.07, 0.56], "gray", [sx * trackX, Math.max(0.05, deckY - 0.01), sz * (trackLen * 0.5 + 0.24)], 0.012);
          ramp.rotation.x = sz * (state === "raised" ? 0.34 : 0.20);
          group.add(ramp);
        }

        // Cross-ribbed deck tread cleats (LOD-scaled)
        const treadCount = detail === "near" ? 9 : detail === "middle" ? 5 : 2;
        for (let t = 0; t < treadCount; t++) {
          const tz = -1.68 + (t / Math.max(1, treadCount - 1)) * 3.36;
          group.add(boxAt([0.56, 0.022, 0.08], "offWhite", [sx * trackX, deckY + 0.125, tz], 0.006));
        }

        // Under-deck hydraulic support brackets linking runway to post carriage
        group.add(boxAt([0.78, 0.14, 0.36], "steelSlate", [sx * (trackX + 0.38), deckY + 0.02, 0], 0.016));
      }

      // Structural transverse tie beams linking left and right runways
      for (const bz of [-1.45, 0.0, 1.45]) {
        group.add(boxAt([trackX * 2 - 0.30, 0.09, 0.22], "steelSlate", [0, deckY - 0.02, bz], 0.014));
      }

      // Hydraulic fluid supply hoses along the left column (`near`/`middle`)
      if (detail !== "far") {
        const hose = new Mesh(
          weldedColoredGeometry(
            pipeRun(
              [
                [-postX - 0.18, 1.42, 0.08],
                [-postX - 0.18, 2.52, -0.06],
                [0, 2.66, -0.10],
                [postX + 0.10, 2.52, -0.06],
              ],
              0.028,
              detail === "near" ? 8 : 6,
            ),
            "teal",
          ),
          materials.M_palette,
        );
        group.add(hose);
      }

      return alignBaseCenter(group);
    },
  });

  /**
   * `NW-03-C` — Garage Tool Wall (`mode: "tools"`) and Prominent Wall Battery Charge Meter (`mode: "chargeMeter"`,
   * used in Chapter 4 so the player checks real battery charge right on the garage wall).
   */
  registry.register<ToolWallParams>("NW-03-C", {
    parse: parseToolWall,
    variants: {
      tools: { mode: "tools" },
      chargeMeter: { mode: "chargeMeter" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();

      if (mode === "chargeMeter") {
        // Prominent Wall-Mounted Colony Rover Battery Charge Meter (`1.96 x 2.18 x 0.36 m`)
        group.add(boxAt([1.96, 0.12, 0.36], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
        group.add(boxAt([1.72, 0.04, 0.04], "cyan", [0, 0.03, 0.175], 0.006));
        group.add(boxAt([1.90, 1.98, 0.28], "white", [0, 0.12, -0.02], 0.026, ["bottom"]));
        group.add(boxAt([1.98, 0.12, 0.36], "hull", [0, 2.06, 0], 0.02));
        for (const sx of [-0.90, 0.90]) {
          group.add(boxAt([0.10, 1.88, 0.30], "hull", [sx, 0.16, 0.0], 0.018));
          group.add(boxAt([0.038, 1.66, 0.035], "cyan", [sx, 0.28, 0.152], 0.006));
        }

        // Upper large telemetry HUD screen (`STORAGE 78% / 42 kW`)
        group.add(boxAt([1.50, 0.66, 0.06], "deepSlate", [0, 1.32, 0.11], 0.012));
        const ui = screenMesh(1.38, 0.56, "energy");
        ui.position.set(0, 1.65, 0.155);
        group.add(ui);

        // Large Physical 8-Segment Illuminated Battery Charge Bar Array (`y = 0.62..1.20`) — readable across the whole garage!
        group.add(boxAt([1.54, 0.54, 0.08], "deepSlate", [0, 0.66, 0.11], 0.014));
        for (let b = 0; b < 8; b++) {
          const bx = -0.63 + b * 0.18;
          const lit = b < 6;
          const barColor: PaletteKey = !lit ? "steelSlate" : b < 2 ? "warning" : "cyan";
          group.add(boxAt([0.13, 0.38, 0.05], barColor, [bx, 0.74, 0.15], 0.008));
        }
        // Charge status indicator strip & heavy power busbar manifold at bottom
        group.add(boxAt([1.48, 0.36, 0.22], "hull", [0, 0.20, 0.04], 0.018));
        group.add(boxAt([0.46, 0.08, 0.05], "doorOpen", [-0.42, 0.36, 0.155], 0.008));
        group.add(boxAt([0.46, 0.08, 0.05], "warning", [0.42, 0.36, 0.155], 0.008));

        // Heavy power conduit pipes entering top/sides
        for (const sx of [-0.56, 0.56]) {
          const conduit = new Mesh(
            weldedColoredGeometry(
              pipeRun(
                [
                  [sx, 2.12, -0.02],
                  [sx, 2.34, -0.02],
                  [sx, 2.34, -0.18],
                ],
                0.042,
                8,
              ),
              "teal",
            ),
            materials.M_palette,
          );
          group.add(conduit);
        }
        return alignBaseCenter(group);
      }

      // `mode === "tools"`: Modular Garage Tool Wall & Lower Maintenance Workbench (`2.46 x 2.18 x 0.68 m`)
      group.add(boxAt([2.44, 0.10, 0.66], "steelSlate", [0, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([2.12, 0.036, 0.04], "cyan", [0, 0.028, 0.325], 0.005));
      // Lower white modular tool-drawer chest + heavy slate worktop (`y = 0.10 .. 0.90`)
      group.add(boxAt([2.40, 0.76, 0.62], "white", [0, 0.10, 0], 0.022, ["bottom"]));
      group.add(boxAt([2.48, 0.075, 0.68], "hull", [0, 0.86, 0.01], 0.016));
      for (const bx of [-0.76, 0, 0.76]) {
        for (let r = 0; r < 2; r++) {
          const dy = 0.18 + r * 0.34;
          group.add(boxAt([0.66, 0.26, 0.045], "offWhite", [bx, dy, 0.305], 0.008));
          group.add(boxAt([0.30, 0.034, 0.034], "steelSlate", [bx, dy + 0.12, 0.325], 0.005));
        }
      }

      // Rear pegboard tool rack backing + overhead task LED hood (`y = 0.92 .. 2.18`)
      group.add(boxAt([2.44, 1.24, 0.14], "white", [0, 0.92, -0.25], 0.02));
      group.add(boxAt([2.24, 1.02, 0.05], "steelSlate", [0, 1.02, -0.17], 0.01));
      group.add(boxAt([2.48, 0.12, 0.42], "white", [0, 2.08, -0.12], 0.02));
      group.add(boxAt([2.16, 0.04, 0.05], "cyan", [0, 2.05, 0.06], 0.006));

      // Organized mounted low-poly tools on the pegboard: graduated wrenches, spare rotor & battery pack
      const wrenchHeights = [0.46, 0.38, 0.30];
      for (let i = 0; i < wrenchHeights.length; i++) {
        const wx = -0.92 + i * 0.22;
        const wh = wrenchHeights[i];
        group.add(boxAt([0.05, wh, 0.032], "offWhite", [wx, 1.36 + (0.46 - wh) * 0.5, -0.135], 0.005));
        group.add(boxAt([0.10, 0.075, 0.034], "hull", [wx, 1.36 + wh - 0.04, -0.132], 0.006));
      }
      // Spare hexagonal wheel hub / torque ring mounted center-left
      const spareHub = extrudedMesh(polygonRing(0.18, 0.09, 8), 0.05, 0.008, "hull", [-0.02, 1.56, -0.12]);
      group.add(spareHub);
      // Diagnostic wall screen mounted upper-right on the tool wall
      group.add(boxAt([0.58, 0.42, 0.05], "deepSlate", [0.68, 1.44, -0.14], 0.01));
      const diagUi = screenMesh(0.50, 0.34, "terminal");
      diagUi.position.set(0.68, 1.65, -0.105);
      group.add(diagUi);
      // Spare amber rover battery cell pack + parts bin resting on the workbench top
      group.add(boxAt([0.42, 0.24, 0.28], "hull", [-0.74, 0.935, 0.04], 0.018, ["bottom"]));
      group.add(boxAt([0.34, 0.055, 0.04], "warning", [-0.74, 1.08, 0.185], 0.006));
      group.add(boxAt([0.52, 0.18, 0.30], "blue", [0.68, 0.935, 0.06], 0.018, ["bottom"]));

      return alignBaseCenter(group);
    },
  });

  /**
   * `NW-03-D` — Wide Pressurized Sectional Garage Gate (`architecture`, `wall-line`, `4 × 3 × 0.34 m`,
   * spans 2 wall slots cleanly via `"skip"`, `100..1,200` tris).
   */
  registry.register<GarageGateParams>("NW-03-D", {
    parse: parseGarageGate,
    variants: {
      sealed: { state: "sealed" },
      ready: { state: "ready" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [4, 3, 0.34], module: 2 },
    },
    build: ({ state }) => {
      const group = new Group();
      const statusLed: PaletteKey = state === "ready" ? "doorOpen" : "warning";

      // Heavy chamfered 4 m x 3 m armored portal frame straddling Z=0 (`x in [0..4], y in [0..3], z in [-0.17..+0.17]`)
      group.add(boxAt([4, 0.34, 0.34], "steelSlate", [2, 2.66, 0], 0.022, ["top"]));
      group.add(boxAt([3.84, 0.10, 0.30], "hull", [2, 2.56, 0], 0.012));
      for (const sx of [0.22, 3.78]) {
        group.add(boxAt([0.44, 2.68, 0.34], "white", [sx, 0, 0], 0.022, ["bottom"]));
        group.add(boxAt([0.14, 2.42, 0.34], "steelSlate", [sx < 2 ? 0.42 : 3.58, 0.14, 0], 0.014));
        // Vertical glowing status & safety marker strip on jambs (recessed within z <= +0.17)
        group.add(boxAt([0.045, 1.92, 0.04], "cyan", [sx < 2 ? 0.16 : 3.84, 0.42, 0.15], 0.006));
        group.add(boxAt([0.10, 0.36, 0.04], "warning", [sx < 2 ? 0.32 : 3.68, 0.16, 0.15], 0.006));
      }

      // Recessed pressurized sectional vehicle gate leaves (`4` horizontal articulated white/hull armor slats)
      group.add(boxAt([3.12, 2.54, 0.14], "deepSlate", [2, 0.02, 0], 0.012, ["bottom"]));
      const panelHeights = [0.06, 0.68, 1.30, 1.92];
      for (let p = 0; p < panelHeights.length; p++) {
        const py = panelHeights[p];
        const col: PaletteKey = p % 2 === 0 ? "hull" : "white";
        group.add(boxAt([2.98, 0.56, 0.22], col, [2, py, 0], 0.018));
      }
      // Center vertical locking seal bar + overhead header beacon bar (within z <= +0.17)
      group.add(boxAt([0.12, 2.48, 0.26], "steelSlate", [2, 0.06, 0], 0.012));
      group.add(boxAt([1.68, 0.08, 0.04], statusLed, [2, 2.74, 0.15], 0.006));
      for (const lx of [0.82, 3.18]) {
        group.add(boxAt([0.24, 0.10, 0.04], "warning", [lx, 2.73, 0.15], 0.006));
      }

      return group;
    },
  });
}
