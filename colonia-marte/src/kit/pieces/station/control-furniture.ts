import { Group, Mesh } from "three";
import { chamferBox, chamferRect, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import {
  extraScreenKeys, screenTypes, type ExtraScreenKey, type ScreenType,
} from "../../../materials/screens";
import { materials } from "../../../materials/shared";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";
import {
  alignBaseCenter,
  boxAt,
  boxCenter,
  extraScreenMesh,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  type PaletteKey,
} from "./helpers";

const deskViews = ["default", ...extraScreenKeys] as const;
interface DeskParams {
  screen: ScreenType;
  view: "default" | ExtraScreenKey;
}

function parseDesk(input: unknown): DeskParams {
  const rec = parseRecord(input, ["screen", "view"]);
  return {
    screen: parseChoice(rec.screen, screenTypes, "energy"),
    view: parseChoice(rec.view, deskViews, "default"),
  };
}

export interface ConferenceTableParams {
  detail: VehicleDetail;
}

export function parseConferenceTable(input: unknown): ConferenceTableParams {
  const rec = parseRecord(input, ["detail"]);
  return {
    detail: parseChoice(rec.detail, vehicleDetailLevels, "near"),
  };
}

const chairAccents = ["cyan", "blue", "white"] as const;
interface OfficeChairParams { accent: typeof chairAccents[number] }

function parseOfficeChair(input: unknown): OfficeChairParams {
  const rec = parseRecord(input, ["accent"]);
  return { accent: parseChoice(rec.accent, chairAccents, "cyan") };
}

const credenzaStyles = ["standard", "compact", "console"] as const;
interface CredenzaParams { style: typeof credenzaStyles[number] }

function parseCredenza(input: unknown): CredenzaParams {
  const rec = parseRecord(input, ["style"]);
  return { style: parseChoice(rec.style, credenzaStyles, "standard") };
}

export function registerControlFurniture(registry: PieceRegistry): void {
  /**
   * `CF-01` — Long faceted sci-fi conference & briefing table with twin recessed dark glass display wells,
   * glowing cyan bevel strips, and slate desk pads (`v2-t042.60`, `largeFurniture`, 3 descending LODs).
   */
  registry.register<ConferenceTableParams>("CF-01", {
    parse: parseConferenceTable,
    variants: {
      standard: { detail: "near" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ detail }) => {
      const group = new Group();
      const seg = detail === "near" ? 10 : detail === "middle" ? 8 : 6;

      // 1. Twin sculpted architectural V-pedestal legs (`z = -1.32, +1.32`)
      for (const pz of [-1.32, 1.32]) {
        group.add(boxAt([1.08, 0.065, 0.42], "steelSlate", [0, 0, pz], 0.014, ["bottom"]));
        group.add(boxAt([0.84, 0.032, 0.04], "cyan", [0, 0.02, pz + (pz > 0 ? 0.205 : -0.205)], 0.005));
        const col = extrudedMesh(polygonShape(0.24, seg), 0.62, 0.016, "steelSlate", [0, 0.36, pz]);
        col.rotation.x = -Math.PI / 2;
        group.add(col);
        for (const sx of [-0.38, 0.38]) {
          const strut = boxCenter([0.12, 0.60, 0.26], "white", [sx, 0.36, pz], 0.018);
          strut.rotation.z = sx < 0 ? 0.16 : -0.16;
          group.add(strut);
        }
      }
      // Under-table longitudinal keel beam
      group.add(boxAt([0.52, 0.14, 2.86], "deepSlate", [0, 0.56, 0], 0.016));

      // 2. Sculpted Faceted Elongated White Tabletop (`1.64 m` wide x `4.64 m` long) with Recessed Center Well
      const topOuter = chamferRect(1.64, 4.64, 0.36);
      topOuter.holes.push(chamferRect(0.62, 3.36, 0.10));
      const topSlab = extrudedMesh(topOuter, 0.105, 0.018, "white", [0, 0.715, 0]);
      topSlab.rotation.x = -Math.PI / 2;
      group.add(topSlab);

      // Recessed dark-slate display trough floor + crisp white center divider bridge
      group.add(boxAt([0.70, 0.055, 3.44], "deepSlate", [0, 0.655, 0], 0.01));
      group.add(boxAt([0.64, 0.065, 0.18], "white", [0, 0.705, 0], 0.012));

      // Twin glossy dark-glass touch wells + flanking cyan inner edge light bars (v2-t042.60)
      for (const wz of [-0.88, 0.88]) {
        group.add(boxAt([0.52, 0.024, 1.48], "deepSlate", [0, 0.71, wz], 0.006));
        const glassPane = new Mesh(chamferBox(0.50, 0.016, 1.44, 0.005), materials.M_glass);
        glassPane.position.set(0, 0.736, wz);
        group.add(glassPane);
        for (const lx of [-0.28, 0.28]) {
          group.add(boxAt([0.032, 0.024, 0.92], "cyan", [lx, 0.728, wz], 0.005));
        }
      }

      // 3. Signature Glowing Cyan Corner-Bevel Edge Bars on the 4 Chamfered Table Corners
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          const bevelLed = boxCenter([0.035, 0.036, 0.42], "cyan", [sx * 0.635, 0.715, sz * 2.135], 0.006);
          bevelLed.rotation.y = sx * sz * (Math.PI / 4);
          group.add(bevelLed);
        }
      }

      // 4. Individual Dark-Slate Desk Blotter Pads around the White Tabletop (LOD-scaled)
      const sidePadZ = detail === "far" ? [-0.95, 0.95] : [-1.24, 0, 1.24];
      for (const sx of [-0.56, 0.56]) {
        for (const pz of sidePadZ) {
          group.add(boxAt([0.32, 0.018, 0.74], "steelSlate", [sx, 0.768, pz], 0.006));
        }
      }
      if (detail === "near") {
        for (const ez of [-1.96, 1.96]) {
          group.add(boxAt([0.62, 0.018, 0.34], "offWhite", [0, 0.768, ez], 0.006));
        }
      }

      return alignBaseCenter(group);
    },
  });

  registry.register<DeskParams>("CR-03", {
    parse: parseDesk,
    variants: {
      energy: { screen: "energy", view: "default" },
      communications: { screen: "communications", view: "default" },
      colonyMap: { screen: "colony-map", view: "default" },
      terminal: { screen: "terminal", view: "default" },
      labAnalysis: { screen: "energy", view: "lab-analysis" },
      polarZones: { screen: "colony-map", view: "polar-zones" },
      microscopeScan: { screen: "energy", view: "microscope-scan" },
      landingPad: { screen: "energy", view: "landing-pad" },
      vitalsMonitor: { screen: "energy", view: "vitals-monitor" },
      satelliteTelemetry: { screen: "energy", view: "satellite-telemetry" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ screen, view }) => {
      const group = new Group();
      for (const x of [-0.68, 0.68]) {
        group.add(boxAt([0.16, 0.72, 0.68], "white", [x, 0, 0], 0.024, ["bottom"]));
        group.add(boxAt([0.18, 0.64, 0.56], "hull", [x, 0.05, 0], 0.014, ["bottom"]));
        group.add(boxAt([0.19, 0.06, 0.74], "steelSlate", [x, 0, 0], 0.012, ["bottom"]));
        group.add(boxAt([0.05, 0.54, 0.045], "cyan", [x, 0.11, 0.35], 0.006));
      }
      group.add(boxAt([1.24, 0.58, 0.08], "steelSlate", [0, 0.10, -0.26], 0.016));
      group.add(boxAt([1.22, 0.045, 0.05], "cyan", [0, 0.03, -0.22], 0.006));
      group.add(boxAt([1.62, 0.08, 0.82], "white", [0, 0.72, 0], 0.024));
      group.add(boxAt([1.54, 0.038, 0.045], "cyan", [0, 0.725, 0.41], 0.006));
      group.add(boxAt([0.58, 0.024, 0.22], "steelSlate", [0, 0.8, 0.16], 0.005, ["bottom"]));

      group.add(boxAt([0.22, 0.2, 0.14], "steelSlate", [0, 0.8, -0.18], 0.016, ["bottom"]));
      const monitor = new Group();
      monitor.add(boxAt([0.98, 0.58, 0.04], "deepSlate", [0, -0.03, -0.02], 0.018));
      monitor.add(boxAt([0.93, 0.53, 0.052], "cyan", [0, -0.005, -0.005], 0.014));
      monitor.add(boxAt([0.89, 0.49, 0.062], "deepSlate", [0, 0.015, 0.002], 0.012));
      const ui = view === "default"
        ? screenMesh(0.84, 0.44, screen)
        : extraScreenMesh(0.84, 0.44, view);
      ui.position.set(0, 0.26, 0.036);
      monitor.add(ui);
      monitor.position.set(0, 0.94, -0.16);
      monitor.rotation.x = -0.14;
      group.add(monitor);
      return alignBaseCenter(group);
    },
  });

  registry.register<OfficeChairParams>("CF-02", {
    parse: parseOfficeChair,
    variants: {
      cyan: { accent: "cyan" },
      blue: { accent: "blue" },
      white: { accent: "white" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ accent }) => {
      const group = new Group();
      const isCleanWhite = accent === "white";
      const stripColor: PaletteKey = isCleanWhite ? "steelSlate" : accent === "cyan" ? "cyan" : "blue";
      const cushionColor: PaletteKey = isCleanWhite ? "offWhite" : accent === "blue" ? "blue" : "steelSlate";
      const hub = extrudedMesh(polygonShape(0.1, 8), 0.34, 0.012, "deepSlate", [0, 0.21, 0]);
      hub.rotation.x = -Math.PI / 2;
      group.add(hub);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const leg = boxAt([0.065, 0.05, 0.3], "deepSlate", [Math.sin(angle) * 0.15, 0, Math.cos(angle) * 0.15], 0.01, ["bottom"]);
        leg.rotation.y = angle;
        group.add(leg);
      }
      group.add(boxAt([0.54, 0.08, 0.52], "white", [0, 0.38, 0.02], 0.022));
      group.add(boxAt([0.46, 0.055, 0.44], cushionColor, [0, 0.45, 0.03], 0.014));
      for (const x of [-0.28, 0.28]) {
        group.add(boxAt([0.07, 0.2, 0.34], isCleanWhite ? "steelSlate" : "white", [x, 0.44, 0.02], 0.016));
        group.add(boxAt([0.055, 0.035, 0.28], isCleanWhite ? "deepSlate" : "blue", [x, 0.63, 0.02], 0.006));
      }
      const back = new Group();
      back.add(boxAt([0.52, 0.76, 0.085], isCleanWhite ? "steelSlate" : "white", [0, 0, 0], 0.024));
      back.add(boxAt([0.46, 0.68, 0.055], isCleanWhite ? "white" : cushionColor, [0, 0.05, 0.03], 0.014));
      back.add(boxAt([0.42, 0.58, 0.026], "hull", [0, 0.09, -0.042], 0.008));
      if (!isCleanWhite) {
        back.add(boxAt([0.32, 0.16, 0.05], "teal", [0, 0.62, 0.02], 0.014));
      }
      for (const x of [-0.17, 0.17]) {
        back.add(boxAt([0.054, 0.48, 0.028], stripColor, [x, 0.13, -0.056], 0.005));
      }
      back.position.set(0, 0.44, -0.22);
      back.rotation.x = -0.12;
      group.add(back);
      return alignBaseCenter(group);
    },
  });

  registry.register<CredenzaParams>("CF-03", {
    parse: parseCredenza,
    variants: {
      standard: { style: "standard" },
      compact: { style: "compact" },
      console: { style: "console" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      if (style === "console") {
        // Open waterfall-leg white window console desk with cyan under-glow & crystal accent (v2-t042.60 left).
        for (const sx of [-0.88, 0.88]) {
          group.add(boxAt([0.18, 0.74, 0.62], "white", [sx, 0, 0], 0.024, ["bottom"]));
          group.add(boxAt([0.05, 0.52, 0.04], "cyan", [sx, 0.12, 0.305], 0.005));
        }
        group.add(boxAt([1.94, 0.09, 0.64], "white", [0, 0.72, 0], 0.022));
        group.add(boxAt([1.56, 0.04, 0.045], "cyan", [0, 0.69, 0.305], 0.005));
        group.add(boxAt([1.58, 0.44, 0.06], "steelSlate", [0, 0.22, -0.24], 0.012));
        // Small cyan crystal prism on black base matching v2-t042.60 left console
        group.add(boxAt([0.24, 0.032, 0.20], "deepSlate", [0.18, 0.81, 0.04], 0.008));
        const crystal = extrudedMesh(polygonShape(0.058, 6), 0.16, 0.008, "cyan", [0.18, 0.92, 0.04]);
        crystal.rotation.x = -Math.PI / 2;
        group.add(crystal);
        return alignBaseCenter(group);
      }
      const width = style === "standard" ? 1.84 : 1.24;
      group.add(boxAt([width - 0.06, 0.09, 0.50], "steelSlate", [0, 0, 0], 0.015, ["bottom"]));
      group.add(boxAt([width - 0.14, 0.042, 0.045], "cyan", [0, 0.025, 0.25], 0.006));
      group.add(boxAt([width, 0.74, 0.56], "white", [0, 0.09, 0], 0.026, ["bottom"]));
      group.add(boxAt([width - 0.10, 0.64, 0.04], "hull", [0, 0.14, 0.268], 0.012));
      group.add(boxAt([width + 0.04, 0.06, 0.6], "steelSlate", [0, 0.83, 0], 0.016));
      const bays = style === "standard" ? [-0.56, 0, 0.56] : [-0.3, 0.3];
      for (const x of bays) {
        for (const y of [0.17, 0.49]) {
          group.add(boxAt([0.48, 0.25, 0.04], "offWhite", [x, y, 0.28], 0.01));
          group.add(boxAt([0.24, 0.034, 0.028], "cyan", [x, y + 0.17, 0.302], 0.005));
        }
      }
      return alignBaseCenter(group);
    },
  });
}
