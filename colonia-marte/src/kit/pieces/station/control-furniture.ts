import { BoxGeometry, Group, Mesh } from "three";
import { chamferBox, chamferRect, polygonShape } from "../../primitives";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import {
  extraScreenKeys, screenTypes, type ExtraScreenKey, type ScreenType,
} from "../../../materials/screens";
import { materials } from "../../../materials/shared";
import { vehicleDetailLevels, type VehicleDetail } from "../mars/rover-truck";
import {
  alignBaseCenter,
  boostVertexLuminance,
  boxAt,
  boxCenter,
  extraScreenMesh,
  extrudedMesh,
  parseChoice,
  parseRecord,
  screenMesh,
  weldedColoredGeometry,
  type PaletteKey,
} from "./helpers";

function opsFlatBox(size: [number, number, number], color: PaletteKey, center: [number, number, number]): Mesh {
  const raw = new BoxGeometry(...size);
  const mesh = new Mesh(weldedColoredGeometry(finishGeometry(raw), color), materials.M_palette);
  raw.dispose();
  mesh.position.set(...center);
  return mesh;
}

const deskViews = ["default", ...extraScreenKeys] as const;
const deskStyles = ["standard", "ops"] as const;
interface DeskParams {
  screen: ScreenType;
  view: "default" | ExtraScreenKey;
  style: typeof deskStyles[number];
}

function parseDesk(input: unknown): DeskParams {
  const rec = parseRecord(input, ["screen", "view", "style"]);
  return {
    screen: parseChoice(rec.screen, screenTypes, "energy"),
    view: parseChoice(rec.view, deskViews, "default"),
    style: parseChoice(rec.style, deskStyles, "standard"),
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

const credenzaStyles = ["standard", "compact", "console", "cabinet"] as const;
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
      energy: { screen: "energy", view: "default", style: "standard" },
      communications: { screen: "communications", view: "default", style: "standard" },
      colonyMap: { screen: "colony-map", view: "default", style: "standard" },
      terminal: { screen: "terminal", view: "default", style: "standard" },
      labAnalysis: { screen: "energy", view: "lab-analysis", style: "standard" },
      polarZones: { screen: "colony-map", view: "polar-zones", style: "standard" },
      microscopeScan: { screen: "energy", view: "microscope-scan", style: "standard" },
      landingPad: { screen: "energy", view: "landing-pad", style: "standard" },
      vitalsMonitor: { screen: "energy", view: "vitals-monitor", style: "standard" },
      satelliteTelemetry: { screen: "energy", view: "satellite-telemetry", style: "standard" },
      opsBridge: { screen: "energy", view: "flight-systems", style: "ops" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ screen, view, style }) => {
      const group = new Group();
      if (style === "ops") {
        // Clean full-height (2.58 m) Ref-4 + Crew Dragon integrated ECLSS & Systems Ops Bay: flush structural framing, recessed HVAC louver soffit with hidden downlight (ZERO hanging fangs, ZERO glare blob!), dark avionics rack backing, 3 telemetry screens & cantilevered desk (`<= 1500` tris)!
        // 1. Clean full-height structural vertical portal columns (`x = ±0.86`, `y = 0..2.58` meeting room cornice cleanly!).
        for (const sx of [-1, 1] as const) {
          const px = sx * 0.86;
          group.add(boxAt([0.16, 0.72, 0.72], "gray", [px, 0, -0.02], 0.012, ["bottom"]));
          group.add(opsFlatBox([0.18, 0.055, 0.76], "black", [px, 0.028, -0.02]));
          group.add(opsFlatBox([0.14, 1.86, 0.44], "gray", [px, 1.65, -0.16]));
          group.add(opsFlatBox([0.06, 1.78, 0.04], "darkGray", [px - sx * 0.04, 1.64, 0.07]));
        }

        // 2. Clean integrated upper HVAC & equipment valence (`y = 2.16..2.58`) flush with ceiling cornice + hidden under-valence strip light!
        group.add(opsFlatBox([1.88, 0.42, 0.48], "gray", [0, 2.37, -0.14]));
        group.add(opsFlatBox([1.58, 0.04, 0.44], "darkGray", [0, 2.15, -0.12]));
        // Crisp horizontal HVAC intake louver grille across top of valence.
        for (const gy of [2.42, 2.47, 2.52]) {
          group.add(opsFlatBox([1.52, 0.018, 0.016], "black", [0, gy, 0.105]));
        }
        // Subtle recessed task downlight tucked strictly UNDER the valence soffit (illuminates displays cleanly, ZERO glare blob on fascia!).
        const downLight = opsFlatBox([1.42, 0.018, 0.036], "white", [0, 2.14, 0.04]);
        downLight.geometry = boostVertexLuminance(downLight.geometry, [2.05, 2.10, 2.18]);
        group.add(downLight);

        // 3. Clean recessed dark avionics rack backing wall (`y = 0.06..2.14`) with machined brushed titanium vertical rails.
        group.add(opsFlatBox([1.60, 2.08, 0.08], "black", [0, 1.10, -0.34]));
        for (const rx of [-0.56, -0.18, 0.18, 0.56]) {
          group.add(opsFlatBox([0.30, 1.88, 0.032], "darkGray", [rx, 1.12, -0.295]));
        }
        for (const ry of [0.38, 0.62, 1.06, 1.54, 1.92]) {
          group.add(opsFlatBox([1.54, 0.022, 0.024], "black", [0, ry, -0.275]));
        }

        // 4. Clean cantilevered Crew Dragon composite work desk (`y = 0.72..0.78`) with integrated low-profile keyboard & wrist rail.
        group.add(boxAt([1.62, 0.062, 0.74], "white", [0, 0.72, -0.01], 0.014));
        group.add(opsFlatBox([1.62, 0.022, 0.024], "darkGray", [0, 0.745, 0.365]));
        // Brushed titanium NASA microgravity wrist-stabilizer bar along desk edge + flush matte keyboard & mission tablet.
        group.add(opsFlatBox([1.16, 0.018, 0.018], "hull", [0, 0.798, 0.335]));
        group.add(opsFlatBox([0.46, 0.016, 0.16], "black", [-0.18, 0.790, 0.14]));
        group.add(opsFlatBox([0.26, 0.014, 0.19], "darkGray", [0.42, 0.789, 0.12]));

        // 5. Crisp 3-panel asymmetric telemetry display array mounted cleanly in front of dark avionics rack (100% readable!).
        const mainScr = new Group();
        mainScr.add(opsFlatBox([0.96, 0.54, 0.024], "black", [0, 0, -0.013]));
        mainScr.add(opsFlatBox([0.92, 0.50, 0.026], "darkGray", [0, 0, -0.009]));
        const uiMain = view === "default" ? screenMesh(0.88, 0.46, screen) : extraScreenMesh(0.88, 0.46, view);
        uiMain.position.set(0, 0, 0.008);
        mainScr.add(uiMain);
        mainScr.position.set(-0.22, 1.38, -0.16);
        group.add(mainScr);

        const sideTop = new Group();
        sideTop.add(opsFlatBox([0.46, 0.28, 0.022], "black", [0, 0, -0.012]));
        const uiSideTop = extraScreenMesh(0.42, 0.24, "flight-nav");
        uiSideTop.position.set(0, 0, 0.004);
        sideTop.add(uiSideTop);
        sideTop.position.set(0.52, 1.52, -0.14);
        sideTop.rotation.y = -0.10;
        group.add(sideTop);

        const sideBot = new Group();
        sideBot.add(opsFlatBox([0.46, 0.24, 0.022], "black", [0, 0, -0.012]));
        const uiSideBot = extraScreenMesh(0.42, 0.20, "flight-telemetry");
        uiSideBot.position.set(0, 0, 0.004);
        sideBot.add(uiSideBot);
        sideBot.position.set(0.52, 1.22, -0.14);
        sideBot.rotation.y = -0.10;
        group.add(sideBot);
        return alignBaseCenter(group);
      }
      for (const x of [-0.68, 0.68]) {
        group.add(boxAt([0.16, 0.72, 0.68], "white", [x, 0, 0], 0.024, ["bottom"]));
        group.add(boxAt([0.18, 0.64, 0.56], "hull", [x, 0.05, 0], 0.014, ["bottom"]));
        group.add(boxAt([0.19, 0.06, 0.74], "steelSlate", [x, 0, 0], 0.012, ["bottom"]));
        group.add(boxAt([0.05, 0.54, 0.045], "cyan", [x, 0.11, 0.35], 0.006));
      }
      group.add(boxAt([1.24, 0.58, 0.08], "steelSlate", [0, 0.10, -0.26], 0.016));
      group.add(boxAt([1.22, 0.045, 0.05], "cyan", [0, 0.03, -0.22], 0.006));
      group.add(boxAt([1.62, 0.08, 0.82], "white", [0, 0.72, 0], 0.024));
      group.add(boxAt([1.54, 0.032, 0.038], "cyan", [0, 0.728, 0.41], 0.005));
      // Compact low-profile keyboard & trackpad deck centered neatly on desk.
      group.add(boxAt([0.52, 0.020, 0.20], "hair", [-0.06, 0.80, 0.16], 0.005, ["bottom"]));
      group.add(boxAt([0.14, 0.018, 0.17], "steelSlate", [0.30, 0.80, 0.16], 0.005, ["bottom"]));

      // Rear-mounted articulated VESA monitor stand (strictly BEHIND the display — zero front clipping!).
      group.add(boxAt([0.34, 0.026, 0.18], "steelSlate", [0, 0.80, -0.24], 0.007, ["bottom"]));
      group.add(boxAt([0.12, 0.26, 0.055], "deepSlate", [0, 0.82, -0.27], 0.010, ["bottom"]));
      // Razor-sleek ultra-thin aerospace widescreen monitor with slim brushed-gray rim & matte lower control bar.
      const monitor = new Group();
      monitor.add(boxAt([0.98, 0.56, 0.036], "gray", [0, 0, -0.018], 0.010));
      monitor.add(boxAt([0.94, 0.52, 0.040], "hair", [0, 0.02, -0.014], 0.008));
      const ui = view === "default"
        ? screenMesh(0.86, 0.42, screen)
        : extraScreenMesh(0.86, 0.42, view);
      ui.position.set(0, 0.305, 0.008);
      monitor.add(ui);
      // Slim matte control bezel beneath screen (subtle matte buttons + tiny hairline power LED).
      monitor.add(boxAt([0.86, 0.052, 0.018], "black", [0, 0.032, 0.004], 0.005));
      for (const [bx, col] of [[-0.26, "steelSlate"], [-0.14, "steelSlate"], [0.26, "skin"]] as const) {
        monitor.add(boxAt([0.052, 0.018, 0.016], col, [bx, 0.048, 0.010], 0.005));
      }
      monitor.add(boxAt([0.048, 0.014, 0.014], "cyan", [0.36, 0.050, 0.010], 0.005));
      monitor.position.set(0, 0.95, -0.18);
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
      const stripColor: PaletteKey = isCleanWhite ? "darkGray" : accent === "cyan" ? "cyan" : "blue";
      const cushionColor: PaletteKey = isCleanWhite ? "black" : accent === "blue" ? "blue" : "steelSlate";
      const hub = extrudedMesh(polygonShape(0.1, 8), 0.34, 0.012, isCleanWhite ? "black" : "deepSlate", [0, 0.21, 0]);
      hub.rotation.x = -Math.PI / 2;
      group.add(hub);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const leg = boxAt([0.065, 0.05, 0.3], isCleanWhite ? "black" : "deepSlate", [Math.sin(angle) * 0.15, 0, Math.cos(angle) * 0.15], 0.01, ["bottom"]);
        leg.rotation.y = angle;
        group.add(leg);
      }
      group.add(boxAt([0.52, 0.065, 0.48], "white", [0, 0.39, 0.02], 0.018));
      group.add(boxAt([0.44, 0.048, 0.42], cushionColor, [0, 0.45, 0.03], 0.012));
      for (const x of [-0.26, 0.26]) {
        group.add(boxAt([0.055, 0.18, 0.30], isCleanWhite ? "darkGray" : "white", [x, 0.45, 0.02], 0.014));
        group.add(boxAt([0.048, 0.032, 0.26], isCleanWhite ? "black" : "blue", [x, 0.62, 0.02], 0.006));
      }
      const back = new Group();
      back.add(boxAt([0.46, isCleanWhite ? 0.56 : 0.76, isCleanWhite ? 0.058 : 0.085], isCleanWhite ? "white" : "white", [0, 0, 0], 0.018));
      back.add(boxAt([0.40, isCleanWhite ? 0.48 : 0.68, 0.042], isCleanWhite ? "darkGray" : cushionColor, [0, 0.04, 0.024], 0.012));
      back.add(boxAt([0.36, isCleanWhite ? 0.40 : 0.58, 0.022], "hull", [0, 0.08, -0.034], 0.008));
      if (!isCleanWhite) {
        back.add(boxAt([0.32, 0.16, 0.05], "teal", [0, 0.62, 0.02], 0.014));
        for (const x of [-0.17, 0.17]) {
          back.add(boxAt([0.054, 0.48, 0.028], stripColor, [x, 0.13, -0.056], 0.005));
        }
      }
      back.position.set(0, 0.44, -0.20);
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
      cabinet: { style: "cabinet" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ style }) => {
      const group = new Group();
      if (style === "cabinet") {
        // Refs 1 & 2 neutral matte bone-white & industrial graphite stowage drawer cabinet (ZERO navy blue!).
        const width = 1.32;
        group.add(boxAt([width - 0.06, 0.09, 0.50], "black", [0, 0, 0], 0.012, ["bottom"]));
        group.add(boxAt([width, 0.74, 0.56], "white", [0, 0.09, 0], 0.020, ["bottom"]));
        group.add(boxAt([width - 0.10, 0.64, 0.04], "darkGray", [0, 0.14, 0.268], 0.010));
        group.add(boxAt([width + 0.04, 0.06, 0.60], "darkGray", [0, 0.83, 0], 0.014));
        for (const x of [-0.31, 0.31]) {
          for (const y of [0.17, 0.49]) {
            group.add(boxAt([0.52, 0.26, 0.036], "offWhite", [x, y, 0.28], 0.008));
            group.add(boxAt([0.22, 0.030, 0.024], "black", [x, y + 0.18, 0.300], 0.005));
          }
        }
        return alignBaseCenter(group);
      }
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
