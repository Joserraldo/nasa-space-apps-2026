import {
  CanvasTexture,
  Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
} from "three";
import {
  buildAirlockDoorStencil,
} from "../bridge/texture-decals";
import {
  buildCleanAvionicsBackwall,
  buildCleanCompositeDeck,
  buildCleanCompositeWall,
  buildHazardChevronPBR,
  buildHexTreadDeck,
  buildPerforatedGratingMetal,
} from "../bridge/texture-surfaces";
import { getBespokeQualityTier } from "./hull-kit";

export interface CoreAerospaceMaterials {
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
  ctbFabricBlue: MeshStandardMaterial;
  warmWoodAccent: MeshStandardMaterial;
  botanyLeaf: MeshStandardMaterial;
  waterBladder: MeshPhysicalMaterial;
  cupolaGlass: MeshStandardMaterial;
  holoGlass: MeshStandardMaterial;
  warmStripEmissive: MeshStandardMaterial;
  coolStripEmissive: MeshStandardMaterial;
  cyanAccentEmissive: MeshStandardMaterial;
  greenBeaconEmissive: MeshStandardMaterial;
  amberLedEmissive: MeshStandardMaterial;
  cyanGlowEmissive: MeshStandardMaterial;
  horticultureEmissive: MeshStandardMaterial;
  airlockDoorStencil: MeshStandardMaterial;
  airlockHeaderSign: MeshStandardMaterial;
  dispose: () => void;
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

export function makeScreenTex(c: HTMLCanvasElement, tracked: Texture[]): CanvasTexture {
  const tier = getBespokeQualityTier();
  const maxDim = tier === "mobile" ? 512 : tier === "tablet" ? 640 : 1024;
  let source = c;
  const largest = Math.max(c.width, c.height);
  if (largest > maxDim) {
    const scale = maxDim / largest;
    const dw = Math.max(64, Math.round(c.width * scale));
    const dh = Math.max(64, Math.round(c.height * scale));
    const [outC, outCtx] = makeCanvas(dw, dh);
    if (outCtx && typeof outCtx.drawImage === "function") {
      outCtx.imageSmoothingEnabled = true;
      outCtx.drawImage(c, 0, 0, dw, dh);
      // Release oversized temporary backing buffer immediately on mobile/tablet Safari & Chrome
      c.width = 0;
      c.height = 0;
      source = outC;
    }
  }
  const t = new CanvasTexture(source);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = tier === "desktop" ? 4 : 2;
  t.needsUpdate = true;
  tracked.push(t);
  return t;
}

export function makeAntiGlareScreenMat(tex: CanvasTexture, emissiveIntensity = 0.74): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new Color("#ffffff"),
    emissiveIntensity: Math.min(emissiveIntensity, 0.78),
    roughness: 0.54,
    metalness: 0.04,
    envMapIntensity: 0.18,
  });
}

/** Room-specific backlit bulkhead airlock header sign matching nw-15 typography & contrast. */
export function buildRoomAirlockHeaderSign(
  title: string,
  subtitle: string,
  accentHex: string,
  tracked: Texture[],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 80);
  ctx.fillStyle = "#161d26";
  ctx.fillRect(0, 0, 512, 80);

  ctx.strokeStyle = "#3f4e60";
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 508, 76);

  ctx.fillStyle = accentHex;
  ctx.fillRect(14, 15, 6, 50);

  ctx.fillStyle = "#eef5fb";
  ctx.font = "800 22px 'Segoe UI', system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 33, 31);

  ctx.fillStyle = "#95b2c9";
  ctx.font = "700 11px Consolas, 'Courier New', monospace";
  ctx.fillText(subtitle, 33, 57);

  const tex = makeScreenTex(c, tracked);
  return new MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new Color("#ffffff"),
    emissiveIntensity: 0.65,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.16,
  });
}

interface SharedCoreSurfaces {
  compositeWall: MeshStandardMaterial;
  perforatedDeck: MeshStandardMaterial;
  compositeDeck: MeshStandardMaterial;
  gratingMetal: MeshStandardMaterial;
  serverRack: MeshStandardMaterial;
  hazardChevron: MeshStandardMaterial;
  airlockDoorStencil: MeshStandardMaterial;
}

let cachedCoreSurfaces: SharedCoreSurfaces | null = null;

/** Cache the 7 immutable Sobel-filtered core hull textures across room transitions (eliminates mobile CPU stalls). */
function getSharedCoreSurfaces(): SharedCoreSurfaces {
  if (!cachedCoreSurfaces) {
    const sharedTextures: Texture[] = [];
    cachedCoreSurfaces = {
      compositeWall: buildCleanCompositeWall(sharedTextures),
      perforatedDeck: buildHexTreadDeck(sharedTextures),
      compositeDeck: buildCleanCompositeDeck(sharedTextures),
      gratingMetal: buildPerforatedGratingMetal(sharedTextures),
      serverRack: buildCleanAvionicsBackwall(sharedTextures),
      hazardChevron: buildHazardChevronPBR(sharedTextures),
      airlockDoorStencil: buildAirlockDoorStencil(sharedTextures),
    };
  }
  return cachedCoreSurfaces;
}

export interface CoreMaterialOptions {
  airlockTitle?: string;
  airlockSubtitle?: string;
  airlockAccent?: string;
}

/**
 * Shared clean sculpted Subnautica-inspired spacecraft PBR suite (zero noisy bumps, zero glare).
 * Reuses bridge/texture-surfaces.ts so nw-15, nw-16, and nw-17 share identical hull & deck DNA.
 */
export function createCoreAerospaceMaterials(options?: CoreMaterialOptions): CoreAerospaceMaterials {
  const tracked: Texture[] = [];
  const mats: (MeshStandardMaterial | MeshPhysicalMaterial)[] = [];
  const reg = <T extends MeshStandardMaterial | MeshPhysicalMaterial>(m: T): T => {
    mats.push(m);
    return m;
  };

  const shared = getSharedCoreSurfaces();
  const cyanAccent = reg(new MeshStandardMaterial({
    color: "#ccf6ff",
    emissive: new Color("#56d6ff"),
    emissiveIntensity: 1.55,
    roughness: 0.22,
  }));

  return {
    compositeWall: shared.compositeWall,
    titaniumFrame: reg(new MeshStandardMaterial({
      color: "#a8b2bd",
      roughness: 0.30,
      metalness: 0.58,
      envMapIntensity: 0.82,
    })),
    darkAnodized: reg(new MeshStandardMaterial({
      color: "#222a35",
      roughness: 0.44,
      metalness: 0.26,
      envMapIntensity: 0.60,
    })),
    perforatedDeck: shared.perforatedDeck,
    compositeDeck: shared.compositeDeck,
    gratingMetal: shared.gratingMetal,
    alcantaraSeat: reg(new MeshStandardMaterial({
      color: "#242c37",
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.34,
    })),
    alcantaraAccent: reg(new MeshStandardMaterial({
      color: "#364150",
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.38,
    })),
    serverRack: shared.serverRack,
    hazardChevron: shared.hazardChevron,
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
      envMapIntensity: 0.62,
    })),
    goldAnodized: reg(new MeshStandardMaterial({
      color: "#d4a63c",
      roughness: 0.34,
      metalness: 0.42,
      envMapIntensity: 0.76,
    })),
    ctbFabricBlue: reg(new MeshStandardMaterial({
      color: "#335478",
      roughness: 0.80,
      metalness: 0.04,
      envMapIntensity: 0.36,
    })),
    warmWoodAccent: reg(new MeshStandardMaterial({
      color: "#d2be9e",
      roughness: 0.52,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })),
    botanyLeaf: reg(new MeshStandardMaterial({
      color: "#61a441",
      roughness: 0.58,
      metalness: 0.02,
      envMapIntensity: 0.38,
    })),
    waterBladder: reg(new MeshPhysicalMaterial({
      color: "#1979a0",
      emissive: new Color("#085672"),
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.85,
    })),
    cupolaGlass: reg(new MeshStandardMaterial({
      color: "#9ad0f5",
      transparent: true,
      opacity: 0.032,
      roughness: 0.90,
      metalness: 0.0,
      envMapIntensity: 0.0,
      depthWrite: false,
    })),
    holoGlass: reg(new MeshStandardMaterial({
      color: "#6ad8ff",
      emissive: new Color("#2eb4e8"),
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.26,
      roughness: 0.30,
      metalness: 0.0,
      depthWrite: false,
    })),
    warmStripEmissive: reg(new MeshStandardMaterial({
      color: "#fff8ee",
      emissive: new Color("#ffebd4"),
      emissiveIntensity: 1.65,
      roughness: 0.22,
    })),
    coolStripEmissive: reg(new MeshStandardMaterial({
      color: "#f2faff",
      emissive: new Color("#d8f0ff"),
      emissiveIntensity: 1.85,
      roughness: 0.20,
    })),
    cyanAccentEmissive: cyanAccent,
    cyanGlowEmissive: cyanAccent,
    greenBeaconEmissive: reg(new MeshStandardMaterial({
      color: "#8effbe",
      emissive: new Color("#38f094"),
      emissiveIntensity: 1.9,
      roughness: 0.20,
    })),
    amberLedEmissive: reg(new MeshStandardMaterial({
      color: "#ffde8e",
      emissive: new Color("#f2ac3e"),
      emissiveIntensity: 1.75,
      roughness: 0.24,
    })),
    horticultureEmissive: reg(new MeshStandardMaterial({
      color: "#f6d8f4",
      emissive: new Color("#e892de"),
      emissiveIntensity: 1.35,
      roughness: 0.24,
    })),
    airlockDoorStencil: shared.airlockDoorStencil,
    airlockHeaderSign: reg(
      buildRoomAirlockHeaderSign(
        options?.airlockTitle ?? "AFT TRANSFER AIRLOCK",
        options?.airlockSubtitle ?? "DECK 01   SEALED 101.3 kPa",
        options?.airlockAccent ?? "#6ed4f7",
        tracked,
      ),
    ),
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
