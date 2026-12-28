import { BoxGeometry, Group, Mesh, PlaneGeometry } from "three";
import { chamferBox, chamferRect, polygonRing, polygonShape } from "../../primitives";
import { finishGeometry } from "../../primitives/normals";
import type { PieceRegistry } from "../../registry";
import {
  extraScreenKeys, screenTypes, type ExtraScreenKey, type ScreenType,
} from "../../../materials/screens";
import { materials } from "../../../materials/shared";
import {
  alignBaseCenter, boxAt, boxCenter, createRng, extraScreenMesh, extrudedMesh, parseChoice,
  parseRecord, screenMesh, skyViewportMesh, weldedColoredGeometry, type PaletteKey,
} from "./helpers";

function flatBox(size: [number, number, number], color: PaletteKey, center: [number, number, number]): Mesh {
  const [w, h, d] = size;
  const raw = new BoxGeometry(w, h, d);
  const mesh = new Mesh(weldedColoredGeometry(finishGeometry(raw), color), materials.M_palette);
  raw.dispose();
  mesh.position.set(...center);
  return mesh;
}

const windowModes = ["transparent", "space", "mars", "panorama", "marsSurface", "marsPolar", "bridgeSpace", "bridgeMars"] as const;
interface PanoramicWindowParams { mode: typeof windowModes[number] }
function parsePanoramicWindow(input: unknown): PanoramicWindowParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, windowModes, "transparent") };
}

const consoleModes = ["comms", "command", "bridge"] as const;
interface CurvedConsoleParams { mode: typeof consoleModes[number] }
function parseCurvedConsole(input: unknown): CurvedConsoleParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, consoleModes, "comms") };
}

const pilotChairAccents = ["cyan", "warning"] as const;
const pilotChairStyles = ["station", "flight"] as const;
interface PilotChairParams { accent: typeof pilotChairAccents[number]; style: typeof pilotChairStyles[number] }
function parsePilotChair(input: unknown): PilotChairParams {
  const rec = parseRecord(input, ["accent", "style"]);
  return { accent: parseChoice(rec.accent, pilotChairAccents, "cyan"), style: parseChoice(rec.style, pilotChairStyles, "station") };
}

const giantScreenViews = ["default", ...extraScreenKeys] as const;
interface GiantScreenParams {
  screen: ScreenType;
  view: "default" | ExtraScreenKey;
}
function parseGiantScreen(input: unknown): GiantScreenParams {
  const rec = parseRecord(input, ["screen", "view"]);
  return {
    screen: parseChoice(rec.screen, screenTypes, "communications"),
    view: parseChoice(rec.view, giantScreenViews, "default"),
  };
}

/** Sleek ergonomic SpaceX Crew Dragon carbon-fiber flight couch: slim contoured shell, charcoal Alcantara cushions, 5-point harness & rear suit umbilical port. */
function buildFlightSeat(_accent: PilotChairParams["accent"]): Group {
  const group = new Group();
  // Clean compact bolted deck pedestal & twin angled carbon-titanium support struts (NO bulky ski-sleds!).
  group.add(boxAt([0.44, 0.045, 0.46], "black", [0, 0, -0.02], 0.010, ["bottom"]));
  group.add(boxAt([0.36, 0.024, 0.38], "hull", [0, 0.045, -0.02], 0.006));
  const pedestal = boxCenter([0.16, 0.34, 0.18], "darkGray", [0, 0.22, -0.06], 0.014);
  pedestal.rotation.x = -0.18;
  group.add(pedestal);
  for (const side of [-1, 1]) {
    const strut = boxCenter([0.052, 0.32, 0.09], "black", [side * 0.14, 0.21, 0.04], 0.008);
    strut.rotation.x = 0.20;
    group.add(strut);
  }

  // Sculpted thin contoured composite seat pan (`0.055 m` thin) + matte charcoal Alcantara seat pad & slim thigh bolsters.
  group.add(boxAt([0.52, 0.055, 0.48], "white", [0, 0.36, 0.03], 0.018));
  group.add(boxAt([0.42, 0.048, 0.42], "black", [0, 0.415, 0.04], 0.014));
  for (const side of [-1, 1]) {
    const bolster = boxCenter([0.075, 0.085, 0.40], "darkGray", [side * 0.23, 0.45, 0.04], 0.016);
    bolster.rotation.z = side * -0.22;
    group.add(bolster);
    // Slim ergonomic armrest bracket + contoured matte-black wrist pad.
    group.add(boxAt([0.045, 0.14, 0.08], "hull", [side * 0.285, 0.42, -0.06], 0.008));
    group.add(boxAt([0.068, 0.036, 0.28], "black", [side * 0.285, 0.56, 0.03], 0.010));
  }

  // Tapered ergonomic Crew Dragon acceleration backrest (slim `0.055 m` carbon-white shell, contoured waist/shoulders, ZERO clunky stop-sign slab!).
  const back = new Group();
  // Lower lumbar shell + tapered upper thoracic shell + sculpted integrated headrest.
  back.add(extrudedMesh(chamferRect(0.48, 0.46, 0.08), 0.052, 0.014, "white", [0, 0.24, 0]));
  back.add(extrudedMesh(chamferRect(0.38, 0.28, 0.07), 0.048, 0.012, "white", [0, 0.54, 0.004]));
  back.add(extrudedMesh(chamferRect(0.24, 0.15, 0.04), 0.056, 0.012, "darkGray", [0, 0.72, 0.018]));
  // Contoured Alcantara backrest pads & lateral torso bolsters.
  back.add(extrudedMesh(chamferRect(0.34, 0.40, 0.06), 0.045, 0.010, "black", [0, 0.26, 0.036]));
  back.add(extrudedMesh(chamferRect(0.28, 0.18, 0.05), 0.042, 0.010, "black", [0, 0.54, 0.036]));
  for (const side of [-1, 1]) {
    const wing = boxCenter([0.062, 0.34, 0.078], "darkGray", [side * 0.195, 0.32, 0.050], 0.016);
    wing.rotation.y = side * 0.28;
    back.add(wing);
    // 5-point NASA astronaut flight restraint harness straps.
    const strap = boxCenter([0.036, 0.44, 0.014], "black", [side * 0.085, 0.34, 0.066], 0.004);
    strap.rotation.z = side * -0.14;
    back.add(strap);
  }
  // Quick-release central red flight harness buckle.
  back.add(boxCenter([0.064, 0.052, 0.026], "red", [0, 0.135, 0.074], 0.006));
  // Authentic Crew Dragon rear carbon structural spine + spacesuit life-support umbilical port (clean, realistic silhouette from behind!).
  back.add(flatBox([0.11, 0.56, 0.028], "darkGray", [0, 0.36, -0.040]));
  back.add(flatBox([0.18, 0.09, 0.022], "black", [0, 0.22, -0.044]));
  back.add(flatBox([0.045, 0.045, 0.016], "hull", [-0.04, 0.22, -0.058]));
  back.add(flatBox([0.045, 0.045, 0.016], "hull", [0.04, 0.22, -0.058]));
  back.add(flatBox([0.022, 0.010, 0.012], "doorOpen", [0, 0.28, -0.054]));
  back.position.set(0, 0.40, -0.20);
  back.rotation.x = -0.18;
  group.add(back);
  return alignBaseCenter(group);
}

export function registerCommsRoomPieces(registry: PieceRegistry): void {
  registry.register<PanoramicWindowParams>("ST-W04", {
    parse: parsePanoramicWindow,
    variants: {
      transparent: { mode: "transparent" },
      space: { mode: "space" },
      mars: { mode: "mars" },
      panorama: { mode: "panorama" },
      marsSurface: { mode: "marsSurface" },
      marsPolar: { mode: "marsPolar" },
      bridgeSpace: { mode: "bridgeSpace" },
      bridgeMars: { mode: "bridgeMars" },
    },
    metadata: {
      category: "architecture",
      pivot: "module-corner",
      placement: "wall-line",
      grid: { size: [4, 3, 0.3], module: 2 },
    },
    build: ({ mode }) => {
      const group = new Group();
      if (mode === "bridgeSpace" || mode === "bridgeMars") {
        // Ref 3 heavy armored panoramic spacecraft bow viewport: matte graphite/titanium surround, overhead HVAC louvers, side perforated vents & Fresnel glass (ZERO navy blue!).
        group.add(boxAt([4, 0.14, 0.3], "black", [2, 0, 0], 0.010, ["bottom"]));
        group.add(boxAt([4, 0.58, 0.22], "gray", [2, 0.14, 0], 0.012));
        group.add(boxAt([4, 0.06, 0.28], "darkGray", [2, 0.72, 0], 0.008));
        group.add(boxAt([4, 0.36, 0.3], "gray", [2, 2.64, 0], 0.012, ["top"]));
        group.add(boxAt([4, 0.06, 0.28], "darkGray", [2, 2.58, 0], 0.008));
        // Ref 3 horizontal dark HVAC louver strips recessed into upper viewport header (strictly <= 0.150).
        for (const ly of [2.74, 2.86]) {
          group.add(flatBox([3.12, 0.038, 0.016], "black", [2, ly, 0.142]));
        }
        // Side wall piers strictly between sill (y=0.78) and transom (y=2.58) with Ref 3 vertical dark acoustic grille inlays.
        for (const x of [0.16, 3.84]) {
          group.add(boxAt([0.32, 1.80, 0.22], "gray", [x, 0.78, 0], 0.010));
          group.add(flatBox([0.12, 1.56, 0.018], "black", [x, 1.68, 0.114]));
        }

        // Step 1: Brushed-titanium outer pressure flange seated cleanly proud on wall face.
        const outerFlange = chamferRect(3.66, 1.78, 0.22);
        outerFlange.holes.push(chamferRect(3.38, 1.54, 0.16));
        group.add(extrudedMesh(outerFlange, 0.032, 0.008, "hull", [2, 1.68, 0.112]));

        // Step 2: Deep 24 cm recessed matte graphite window tunnel reveal (real armored hull depth!).
        const tunnel = chamferRect(3.44, 1.60, 0.17);
        tunnel.holes.push(chamferRect(3.22, 1.42, 0.14));
        group.add(extrudedMesh(tunnel, 0.24, 0.010, "darkGray", [2, 1.68, 0.006]));

        // Step 3: Recessed inner matte charcoal pressure seal gasket ring.
        const innerLip = chamferRect(3.26, 1.46, 0.15);
        innerLip.holes.push(chamferRect(3.16, 1.38, 0.135));
        group.add(extrudedMesh(innerLip, 0.045, 0.006, "black", [2, 1.68, -0.042]));

        // Step 4: Slim matte-charcoal structural center mullion rib + subtle titanium spine.
        group.add(boxAt([0.10, 1.50, 0.22], "black", [2, 0.93, 0.01], 0.008));
        group.add(flatBox([0.032, 1.40, 0.020], "hull", [2, 1.68, 0.122]));
        // Subtle recessed warm indirect soffit glare strip tucked cleanly beneath top transom.
        group.add(flatBox([2.80, 0.020, 0.022], "yellow", [2, 2.55, 0.125]));

        // Step 5: Specular Fresnel M_glass pressure pane catching real interior light reflections.
        const glassPane = new Mesh(finishGeometry(new PlaneGeometry(3.24, 1.44)), materials.M_glass);
        glassPane.position.set(2, 1.68, 0.024);
        group.add(glassPane);

        // Step 6: Deep-recessed Mars / orbital space vista (23 cm behind outer flange for genuine depth!).
        const pane = extraScreenMesh(3.30, 1.52, mode === "bridgeMars" ? "mars-viewport" : "space-viewport");
        pane.position.set(2, 1.68, -0.105);
        group.add(pane);
        return group;
      }
      if (mode === "panorama") {
        // Wide uninterrupted dark-framed panoramic starfield gallery window with upper header pills (v2-t042.60).
        group.add(boxAt([4, 0.16, 0.3], "steelSlate", [2, 0, 0], 0.014, ["bottom"]));
        group.add(boxAt([4, 0.68, 0.22], "white", [2, 0.16, 0], 0.018));
        group.add(boxAt([4, 0.24, 0.3], "white", [2, 2.76, 0], 0.016, ["top"]));
        group.add(boxAt([4, 0.34, 0.26], "hull", [2, 2.42, 0], 0.016));
        for (const px of [0.44, 3.56]) {
          group.add(boxAt([0.46, 0.10, 0.04], "deepSlate", [px, 2.54, 0.12], 0.008));
          group.add(boxAt([0.38, 0.052, 0.03], "cyan", [px, 2.564, 0.132], 0.005));
        }
        for (const sx of [0.12, 3.88]) {
          group.add(boxAt([0.24, 1.62, 0.24], "deepSlate", [sx, 0.82, 0], 0.014));
        }
        const pFrame = chamferRect(3.84, 1.62, 0.18);
        pFrame.holes.push(chamferRect(3.56, 1.40, 0.12));
        group.add(extrudedMesh(pFrame, 0.22, 0.012, "deepSlate", [2, 1.62, 0]));

        const sky = skyViewportMesh(3.60, 1.44);
        sky.position.set(2, 1.62, -0.06);
        group.add(sky);

        // Distant station horizon dash lights + crisp deep-space starfield matching v2-t042.60.
        for (let d = 0; d < 5; d++) {
          const dx = 0.56 + d * 0.72;
          group.add(boxCenter([0.14, 0.020, 0.016], "cyan", [dx, 1.72, -0.048], 0.005));
        }
        const rng = createRng(53);
        for (let i = 0; i < 6; i++) {
          const sx = 0.34 + rng() * 3.32;
          const sy = 0.98 + rng() * 0.62;
          const sz = 0.022 + (i % 3) * 0.006;
          group.add(boxCenter([sz, sz, 0.016], i % 3 === 0 ? "cyan" : "ice", [sx, sy, -0.048], 0.005));
        }
        return group;
      }
      // 4x3x0.3m panoramic chamfered viewport wall (v1-t016.10 / v2-t039.70).
      group.add(boxAt([4, 0.18, 0.3], "steelSlate", [2, 0, 0], 0.016, ["bottom"]));
      group.add(boxAt([4, 0.32, 0.3], "hull", [2, 2.68, 0], 0.02, ["top"]));
      group.add(boxAt([4, 0.56, 0.22], "white", [2, 0.18, 0], 0.02));
      group.add(boxAt([3.4, 0.045, 0.045], "cyan", [2, 0.04, 0.12], 0.006));
      for (const x of [0.22, 3.78]) {
        group.add(boxAt([0.44, 1.96, 0.22], "white", [x, 0.74, 0], 0.02));
      }

      // Cool slate-navy chamfered outer frame + glowing cyan inner bezel + central cyan-lit mullion rib.
      const outerFrame = chamferRect(3.56, 1.98, 0.34);
      outerFrame.holes.push(chamferRect(3.2, 1.64, 0.24));
      group.add(extrudedMesh(outerFrame, 0.24, 0.016, "deepSlate", [2, 1.71, 0]));

      const cyanBezel = chamferRect(3.26, 1.7, 0.26);
      cyanBezel.holes.push(chamferRect(3.14, 1.58, 0.22));
      group.add(extrudedMesh(cyanBezel, 0.08, 0.008, "cyan", [2, 1.71, 0.085]));

      // Center structural mullion post with vertical cyan light bar (v2-t039.70).
      group.add(boxAt([0.16, 1.68, 0.2], "steelSlate", [2, 0.87, 0.02], 0.014));
      group.add(boxAt([0.05, 1.44, 0.032], "cyan", [2, 0.99, 0.122], 0.006));

      if (mode === "transparent") {
        // Translucent M_glass viewport pane allowing exterior MI-05 dish visibility in NW-13.
        const glass = new Mesh(chamferBox(3.16, 1.6, 0.026, 0.006), materials.M_glass);
        glass.position.set(2, 1.71, 0.01);
        group.add(glass);
      } else if (mode === "mars") {
        // High-detail procedural 3D spherical Mars orbital viewport on shared M_screen atlas (zero extra draw calls).
        const marsPane = extraScreenMesh(3.2, 1.64, "mars-viewport");
        marsPane.position.set(2, 1.71, -0.06);
        group.add(marsPane);
      } else if (mode === "marsSurface" || mode === "marsPolar") {
        // Daytime Jezero Crater or North Polar Ice Cap surface exterior panorama on shared M_screen atlas.
        const surfacePane = extraScreenMesh(3.2, 1.64, mode === "marsPolar" ? "mars-polar" : "mars-surface");
        surfacePane.position.set(2, 1.71, -0.06);
        group.add(surfacePane);
      } else {
        const pane = extraScreenMesh(3.2, 1.64, "space-viewport");
        pane.position.set(2, 1.71, -0.06);
        group.add(pane);
      }
      return group;
    },
  });

  registry.register<CurvedConsoleParams>("CR-01", {
    parse: parseCurvedConsole,
    variants: {
      comms: { mode: "comms" },
      command: { mode: "command" },
      bridge: { mode: "bridge" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();
      if (mode === "bridge") {
        // Authentic SpaceX Crew Dragon + Ref-4 unified flight deck console (`largeFurniture: 1500..4000`, ZERO floating bars, ZERO awkward center block!).
        // Continuous cantilevered desk shell + clean angled structural legs + Crew Dragon wrist-stabilizer rail + physical backup switch bar + central ABORT handle + 3 glass touchscreens.
        const panels: [number, number, number, number, ExtraScreenKey][] = [
          [0, 0, 0, 1.12, "flight-orbit"],
          [-1.08, -0.16, -0.28, 0.96, "flight-nav"],
          [1.08, -0.16, 0.28, 0.96, "flight-telemetry"],
        ];

        // 1. Clean central structural avionics spine (recessed cleanly behind desk front — NEVER a blocky cube jammed under the screen!)
        group.add(boxAt([0.74, 0.07, 0.56], "black", [0, 0, 0.06], 0.012, ["bottom"]));
        group.add(boxAt([0.56, 0.68, 0.42], "darkGray", [0, 0.07, 0.08], 0.018, ["bottom"]));
        // Brushed ventilation louver grille facing forward bow window.
        for (const vy of [0.22, 0.34, 0.46]) {
          group.add(flatBox([0.44, 0.030, 0.022], "black", [0, vy, 0.295]));
        }

        // Clean sculpted outer chamfered Ref-4 structural legs (open ergonomic knee-wells for BOTH pilots — ZERO floating sticks!).
        for (const side of [-1, 1] as const) {
          group.add(boxAt([0.28, 0.07, 0.52], "black", [side * 1.30, 0, -0.02], 0.012, ["bottom"]));
          const leg = boxCenter([0.16, 0.72, 0.38], "gray", [side * 1.24, 0.39, 0.00], 0.016);
          leg.rotation.z = side * 0.16;
          group.add(leg);
          group.add(flatBox([0.05, 0.50, 0.03], "darkGray", [side * 1.25, 0.38, -0.195]));
        }

        // 2. Slim vertical dark display joiner mullions connecting the 3 edge-to-edge touchscreens seamlessly.
        for (const side of [-1, 1] as const) {
          const mullion = new Group();
          mullion.add(flatBox([0.08, 0.58, 0.075], "black", [0, 0, 0]));
          mullion.add(flatBox([0.036, 0.44, 0.014], "darkGray", [0, -0.02, 0.042]));
          mullion.add(flatBox([0.034, 0.012, 0.012], "doorOpen", [0, 0.23, 0.042]));
          mullion.position.set(side * 0.58, 1.07, 0.02);
          mullion.rotation.set(-0.28, Math.PI + side * 0.14, 0);
          group.add(mullion);
        }

        // 3. Unified wraparound SpaceX Crew Dragon Instrument Panel (continuous cantilevered wrist-rest shelf + physical backup switch fascia + central red ABORT handle + 3 glass screens).
        for (const [sx, sz, rotY, width, screenKey] of panels) {
          const wing = new Group();
          const isCenter = sx === 0;
          // Sleek aerodynamic white/titanium forward cowl + continuous cantilevered crew wrist-rest desk (`y = 0.72..0.78`).
          wing.add(boxAt([width + 0.04, 0.12, 0.46], "white", [0, 0.68, -0.02], 0.018));
          wing.add(flatBox([width + 0.04, 0.028, 0.032], "darkGray", [0, 0.74, -0.255]));

          // Authentic SpaceX Crew Dragon brushed-titanium wrist-stabilizer grip handrail mounted right along the desk edge!
          for (const gx of [-width * 0.36, width * 0.36]) {
            wing.add(flatBox([0.022, 0.032, 0.036], "black", [gx, 0.79, -0.22]));
          }
          wing.add(boxAt([width * 0.76, 0.022, 0.022], "hull", [0, 0.805, -0.235], 0.006));

          // Continuous matte-black lower physical backup switch fascia (Command/Power, Pyro, Entry/Abort directly below screens!).
          const fascia = new Group();
          fascia.add(flatBox([width + 0.02, 0.13, 0.072], "black", [0, 0, 0]));
          if (isCenter) {
            // Iconic central SpaceX Crew Dragon manual ABORT T-handle (crimson-red mechanical launch-escape failsafe!).
            fascia.add(flatBox([0.14, 0.072, 0.020], "darkGray", [0, 0, 0.042]));
            fascia.add(flatBox([0.028, 0.028, 0.048], "hull", [0, 0, 0.068]));
            fascia.add(boxCenter([0.11, 0.030, 0.026], "red", [0, 0, 0.095], 0.006));
            // Flanking guarded Command & Pyro tactile button rows.
            for (const bx of [-0.36, -0.24, 0.24, 0.36]) {
              fascia.add(flatBox([0.058, 0.026, 0.018], "darkGray", [bx, -0.012, 0.042]));
              fascia.add(flatBox([0.028, 0.008, 0.012], "doorOpen", [bx, 0.022, 0.040]));
            }
          } else {
            // Precision physical rotary mode selector + tactile backup switches on wing panels.
            fascia.add(boxCenter([0.052, 0.052, 0.030], "darkGray", [-width * 0.32, 0, 0.044], 0.010));
            fascia.add(flatBox([0.012, 0.034, 0.012], "offWhite", [-width * 0.32, 0, 0.060]));
            for (const bx of [-0.14, -0.03, 0.08, 0.20, 0.31]) {
              fascia.add(flatBox([0.054, 0.024, 0.018], "darkGray", [bx, -0.012, 0.042]));
              fascia.add(flatBox([0.026, 0.008, 0.012], bx === 0.08 ? "doorOpen" : "hull", [bx, 0.022, 0.040]));
            }
          }
          fascia.position.set(0, 0.855, -0.085);
          fascia.rotation.set(-0.42, Math.PI, 0);
          wing.add(fascia);

          // Main Crew Dragon edge-to-edge floating glass touchscreen panel (thin chamfered titanium/black bezel + slim glare brow).
          const dash = new Group();
          dash.add(extrudedMesh(chamferRect(width + 0.01, 0.46, 0.022), 0.052, 0.008, "gray", [0, 0, 0]));
          dash.add(flatBox([width - 0.03, 0.42, 0.022], "black", [0, 0, 0.022]));
          const glass = extraScreenMesh(width - 0.06, 0.38, screenKey);
          glass.position.set(0, 0, 0.036);
          dash.add(glass);
          dash.add(flatBox([width + 0.03, 0.024, 0.13], "black", [0, 0.240, 0.044]));
          dash.add(flatBox([width + 0.03, 0.014, 0.125], "white", [0, 0.256, 0.042]));
          dash.position.set(0, 1.135, 0.025);
          dash.rotation.set(-0.28, Math.PI, 0);
          wing.add(dash);

          wing.position.set(sx, 0, sz);
          wing.rotation.y = rotY;
          group.add(wing);
        }

        return alignBaseCenter(group);
      }

      const screens: [ScreenType, ScreenType, ScreenType] = mode === "comms"
        ? ["communications", "communications", "colony-map"]
        : ["colony-map", "energy", "terminal"];

      const segments: [number, number, number, number][] = [
        [0, 0, 0, 1.14],
        [-1.12, -0.20, -0.38, 0.92],
        [1.12, -0.20, 0.38, 0.92],
      ];

      // Flush mitered structural joiner ribs matching the sculpted low-profile console silhouette (one cohesive arc).
      for (const side of [-1, 1] as const) {
        const joiner = new Group();
        joiner.add(boxAt([0.16, 0.78, 0.68], "steelSlate", [0, 0, 0.02], 0.018, ["bottom"]));
        joiner.add(boxAt([0.18, 0.06, 0.74], "offWhite", [0, 0.76, 0.02], 0.014));
        joiner.add(boxAt([0.032, 0.026, 0.03], "cyan", [0, 0.71, 0.36], 0.005));
        joiner.position.set(side * 0.63, 0, -0.02);
        joiner.rotation.y = side * 0.19;
        group.add(joiner);
      }

      segments.forEach(([sx, sz, rotY, width], idx) => {
        const bay = new Group();

        // Recessed floating dark-slate toe plinth with subtle floor-graze accent strip.
        bay.add(boxAt([width - 0.10, 0.10, 0.58], "steelSlate", [0, 0, -0.02], 0.014, ["bottom"]));
        bay.add(boxAt([width - 0.24, 0.026, 0.03], "cyan", [0, 0.025, 0.27], 0.005));

        // Sleek low-profile cantilevered white console shroud (0.10..0.76 m) with horizontal vent crease & hairline cyan pinstripe.
        bay.add(boxAt([width, 0.66, 0.34], "white", [0, 0.10, 0.16], 0.022, ["bottom"]));
        bay.add(boxAt([width - 0.14, 0.10, 0.035], "deepSlate", [0, 0.42, 0.325], 0.008));
        bay.add(boxAt([width - 0.18, 0.024, 0.028], "hull", [0, 0.46, 0.34], 0.005));
        bay.add(boxAt([width - 0.10, 0.024, 0.026], "cyan", [0, 0.70, 0.33], 0.005));

        // Continuous cantilevered off-white & steel-slate flight-director desk crest (y = 0.74..0.82 m).
        bay.add(boxAt([width - 0.04, 0.62, 0.34], "hull", [0, 0.10, -0.16], 0.018, ["bottom"]));
        bay.add(boxAt([width + 0.02, 0.075, 0.74], "offWhite", [0, 0.75, 0.01], 0.018));
        bay.add(boxAt([width - 0.12, 0.022, 0.26], "steelSlate", [0, 0.82, -0.18], 0.006, ["bottom"]));

        // Raised angled aerospace OLED telemetry display.
        bay.add(boxAt([0.20, 0.14, 0.10], "steelSlate", [0, 0.82, 0.08], 0.012, ["bottom"]));
        const panel = new Group();
        const sw = width * 0.76;
        panel.add(boxCenter([sw + 0.08, 0.36, 0.044], "deepSlate", [0, 0, 0], 0.012));
        panel.add(boxCenter([sw * 0.56, 0.14, 0.024], "hull", [0, -0.02, -0.024], 0.008));
        panel.add(boxCenter([sw * 0.44, 0.020, 0.022], "cyan", [0, 0.145, -0.022], 0.005));
        panel.add(boxCenter([sw + 0.04, 0.32, 0.048], "cyan", [0, 0, 0.004], 0.008));
        const ui = screenMesh(sw, 0.28, screens[idx]);
        ui.position.set(0, 0, 0.030);
        panel.add(ui);
        panel.position.set(0, 1.01, 0.06);
        panel.rotation.set(-0.34, Math.PI, 0);
        bay.add(panel);

        bay.position.set(sx, 0, sz);
        bay.rotation.y = rotY;
        group.add(bay);
      });

      return alignBaseCenter(group);
    },
  });

  registry.register<PilotChairParams>("CR-02", {
    parse: parsePilotChair,
    variants: {
      cyan: { accent: "cyan", style: "station" },
      warning: { accent: "warning", style: "station" },
      flight: { accent: "cyan", style: "flight" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ accent, style }) => {
      if (style === "flight") return buildFlightSeat(accent);
      const group = new Group();
      const led: PaletteKey = accent === "cyan" ? "cyan" : "warning";

      // Heavy chamfered octagonal swivel base + hydraulic pedestal + cyan ring (v2-t039.70).
      const foot = extrudedMesh(polygonShape(0.36, 8), 0.07, 0.014, "hull", [0, 0.035, 0]);
      foot.rotation.x = -Math.PI / 2;
      const baseRing = extrudedMesh(polygonRing(0.33, 0.27, 8), 0.04, 0.006, led, [0, 0.075, 0]);
      baseRing.rotation.x = -Math.PI / 2;
      const post = extrudedMesh(polygonShape(0.14, 8), 0.3, 0.014, "steelSlate", [0, 0.22, 0]);
      post.rotation.x = -Math.PI / 2;
      group.add(foot, baseRing, post);

      // Armored white bucket-seat shell & cool slate/blue segmented cushion.
      group.add(boxAt([0.66, 0.11, 0.62], "white", [0, 0.34, 0.02], 0.024));
      group.add(boxAt([0.52, 0.08, 0.54], "steelSlate", [0, 0.43, 0.04], 0.018));
      group.add(boxAt([0.44, 0.032, 0.04], led, [0, 0.37, 0.325], 0.005));

      // Chunky pilot armrests with blue touchpads and glowing front nose LEDs.
      for (const x of [-0.36, 0.36]) {
        group.add(boxAt([0.14, 0.24, 0.5], "white", [x, 0.42, 0.05], 0.022));
        group.add(boxAt([0.15, 0.12, 0.32], "hull", [x, 0.46, 0.04], 0.012));
        group.add(boxAt([0.09, 0.028, 0.22], "blue", [x, 0.655, 0.11], 0.006));
        group.add(boxAt([0.08, 0.055, 0.045], led, [x, 0.54, 0.295], 0.006));
      }

      // Contoured high-back armored shell + slate & blue cushions + hull rear plate + twin vertical LEDs.
      const back = new Group();
      back.add(boxAt([0.64, 0.88, 0.12], "white", [0, 0, 0], 0.028));
      back.add(boxAt([0.48, 0.62, 0.075], "steelSlate", [0, 0.08, 0.042], 0.016));
      back.add(boxAt([0.40, 0.2, 0.08], "blue", [0, 0.68, 0.045], 0.018));
      back.add(boxAt([0.48, 0.66, 0.03], "hull", [0, 0.1, -0.055], 0.008));
      for (const x of [-0.21, 0.21]) {
        back.add(boxAt([0.055, 0.56, 0.032], led, [x, 0.15, -0.068], 0.006));
      }
      back.position.set(0, 0.43, -0.24);
      back.rotation.x = -0.15;
      group.add(back);

      return alignBaseCenter(group);
    },
  });

  registry.register<GiantScreenParams>("BR-04", {
    parse: parseGiantScreen,
    variants: {
      communications: { screen: "communications", view: "default" },
      colonyMap: { screen: "colony-map", view: "default" },
      solarAlert: { screen: "solar-alert", view: "default" },
      polarZones: { screen: "colony-map", view: "polar-zones" },
      labAnalysis: { screen: "colony-map", view: "lab-analysis" },
      microscopeScan: { screen: "colony-map", view: "microscope-scan" },
      landingPad: { screen: "colony-map", view: "landing-pad" },
      vitalsMonitor: { screen: "colony-map", view: "vitals-monitor" },
      satelliteTelemetry: { screen: "colony-map", view: "satellite-telemetry" },
    },
    metadata: { category: "furniture", pivot: "base-center" },
    build: ({ screen, view }) => {
      const group = new Group();
      // Sleek widescreen dark-bezel mural display (3.64 x 1.56 m) matching v2-t042.60 (no heavy cyan hoop).
      for (const x of [-1.24, 1.24]) {
        group.add(boxAt([0.28, 0.12, 0.14], "hull", [x, 0, 0], 0.012, ["bottom"]));
      }
      const outer = chamferRect(3.64, 1.56, 0.10);
      group.add(extrudedMesh(outer, 0.085, 0.012, "deepSlate", [0, 0.86, 0]));

      // Subtle architectural steelSlate clamping rails top, bottom & sides + minimal cyan corner indicators.
      group.add(boxCenter([2.40, 0.075, 0.105], "steelSlate", [0, 1.63, 0.012], 0.012));
      group.add(boxCenter([2.40, 0.065, 0.105], "steelSlate", [0, 0.09, 0.012], 0.012));
      for (const sx of [-1.81, 1.81]) {
        group.add(boxCenter([0.09, 0.96, 0.105], "steelSlate", [sx, 0.86, 0.012], 0.012));
      }
      for (const lx of [-1.42, 1.42]) {
        group.add(boxCenter([0.16, 0.026, 0.028], "cyan", [lx, 1.635, 0.062], 0.005));
      }

      const ui = view === "default"
        ? screenMesh(3.40, 1.38, screen)
        : extraScreenMesh(3.40, 1.38, view);
      ui.position.set(0, 0.86, 0.049);
      group.add(ui);

      return alignBaseCenter(group);
    },
  });
}
