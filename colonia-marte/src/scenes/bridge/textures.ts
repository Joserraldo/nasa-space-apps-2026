import { Color, MeshPhysicalMaterial, MeshStandardMaterial, type Texture } from "three";
import { createLiveBridgeScreens, type LiveBridgeScreens } from "./live-screens";
import { buildAirlockDoorStencil, buildAirlockHeaderSign, buildPmadBreakerFace } from "./texture-decals";
import {
  buildCleanAvionicsBackwall,
  buildCleanCompositeDeck,
  buildCleanCompositeWall,
  buildHazardChevronPBR,
  buildHexTreadDeck,
  buildPerforatedGratingMetal,
} from "./texture-surfaces";

export interface BridgeMaterialSet {
  compositeWall: MeshStandardMaterial;
  titaniumFrame: MeshStandardMaterial;
  darkAnodized: MeshStandardMaterial;
  perforatedDeck: MeshStandardMaterial;
  compositeDeck: MeshStandardMaterial;
  gratingMetal: MeshStandardMaterial;
  alcantaraSeat: MeshStandardMaterial;
  alcantaraAccent: MeshStandardMaterial;
  serverRack: MeshStandardMaterial;
  hazardChevron: MeshStandardMaterial;
  whiteShell: MeshStandardMaterial;
  crimsonSafety: MeshStandardMaterial;
  goldAnodized: MeshStandardMaterial;
  cupolaGlass: MeshPhysicalMaterial;
  warmStripEmissive: MeshStandardMaterial;
  coolStripEmissive: MeshStandardMaterial;
  cyanAccentEmissive: MeshStandardMaterial;
  greenBeaconEmissive: MeshStandardMaterial;
  amberLedEmissive: MeshStandardMaterial;
  screenOrbit: MeshStandardMaterial;
  screenNav: MeshStandardMaterial;
  screenEclss: MeshStandardMaterial;
  screenPower: MeshStandardMaterial;
  screenThermal: MeshStandardMaterial;
  screenComms: MeshStandardMaterial;
  molaMapTable: MeshStandardMaterial;
  nasaFactsBoard: MeshStandardMaterial;
  airlockPlacard: MeshStandardMaterial;
  transitOpsBoard: MeshStandardMaterial;
  airlockDoorStencil: MeshStandardMaterial;
  airlockHeaderSign: MeshStandardMaterial;
  pmadBreakerFace: MeshStandardMaterial;
  liveScreens: LiveBridgeScreens;
  dispose: () => void;
}

export function createBridgeMaterials(): BridgeMaterialSet {
  const tracked: Texture[] = [];
  const mats: (MeshStandardMaterial | MeshPhysicalMaterial)[] = [];
  const reg = <T extends MeshStandardMaterial | MeshPhysicalMaterial>(m: T): T => {
    mats.push(m);
    return m;
  };

  const liveScreens = createLiveBridgeScreens();

  return {
    compositeWall: reg(buildCleanCompositeWall(tracked)),
    titaniumFrame: reg(new MeshStandardMaterial({
      color: "#a8b2bd",
      roughness: 0.30,
      metalness: 0.58,
      envMapIntensity: 0.85,
    })),
    darkAnodized: reg(new MeshStandardMaterial({
      color: "#222a35",
      roughness: 0.44,
      metalness: 0.26,
      envMapIntensity: 0.62,
    })),
    perforatedDeck: reg(buildHexTreadDeck(tracked)),
    compositeDeck: reg(buildCleanCompositeDeck(tracked)),
    gratingMetal: reg(buildPerforatedGratingMetal(tracked)),
    alcantaraSeat: reg(new MeshStandardMaterial({
      color: "#242c37",
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.36,
    })),
    alcantaraAccent: reg(new MeshStandardMaterial({
      color: "#364150",
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.40,
    })),
    serverRack: reg(buildCleanAvionicsBackwall(tracked)),
    hazardChevron: reg(buildHazardChevronPBR(tracked)),
    whiteShell: reg(new MeshStandardMaterial({
      color: "#dde3ea",
      roughness: 0.38,
      metalness: 0.04,
      envMapIntensity: 0.64,
    })),
    crimsonSafety: reg(new MeshStandardMaterial({
      color: "#b03236",
      roughness: 0.36,
      metalness: 0.16,
      envMapIntensity: 0.65,
    })),
    goldAnodized: reg(new MeshStandardMaterial({
      color: "#d4a63c",
      roughness: 0.34,
      metalness: 0.42,
      envMapIntensity: 0.78,
    })),
    cupolaGlass: reg(new MeshPhysicalMaterial({
      color: "#9ad0f5",
      transparent: true,
      opacity: 0.032,
      roughness: 0.92,
      metalness: 0.0,
      reflectivity: 0.0,
      clearcoat: 0.0,
      depthWrite: false,
    })),
    warmStripEmissive: reg(new MeshStandardMaterial({
      color: "#fff8ee",
      emissive: new Color("#ffebd4"),
      emissiveIntensity: 1.75,
      roughness: 0.22,
    })),
    coolStripEmissive: reg(new MeshStandardMaterial({
      color: "#f2faff",
      emissive: new Color("#d8f0ff"),
      emissiveIntensity: 1.95,
      roughness: 0.20,
    })),
    cyanAccentEmissive: reg(new MeshStandardMaterial({
      color: "#ccf6ff",
      emissive: new Color("#56d6ff"),
      emissiveIntensity: 1.65,
      roughness: 0.20,
    })),
    greenBeaconEmissive: reg(new MeshStandardMaterial({
      color: "#8effbe",
      emissive: new Color("#38f094"),
      emissiveIntensity: 2.0,
      roughness: 0.20,
    })),
    amberLedEmissive: reg(new MeshStandardMaterial({
      color: "#ffde8e",
      emissive: new Color("#f2ac3e"),
      emissiveIntensity: 1.9,
      roughness: 0.24,
    })),
    screenOrbit: liveScreens.screenOrbit,
    screenNav: liveScreens.screenNav,
    screenEclss: liveScreens.screenEclss,
    screenPower: liveScreens.screenPower,
    screenThermal: liveScreens.screenThermal,
    screenComms: liveScreens.screenComms,
    molaMapTable: liveScreens.molaMapTable,
    nasaFactsBoard: liveScreens.nasaFactsBoard,
    airlockPlacard: liveScreens.airlockPlacard,
    transitOpsBoard: liveScreens.transitOpsBoard,
    airlockDoorStencil: reg(buildAirlockDoorStencil(tracked)),
    airlockHeaderSign: reg(buildAirlockHeaderSign(tracked)),
    pmadBreakerFace: reg(buildPmadBreakerFace(tracked)),
    liveScreens,
    dispose: () => {
      tracked.forEach(t => t.dispose());
      mats.forEach(m => m.dispose());
      liveScreens.dispose();
    },
  };
}

