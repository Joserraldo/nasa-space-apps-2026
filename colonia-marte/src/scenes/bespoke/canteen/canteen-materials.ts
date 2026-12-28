import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";
import { makeCanvas, type CoreAerospaceMaterials } from "../materials";
import {
  createCanteenDecalsAndPosters,
  type CanteenDecalsAndPosters,
} from "./decals-and-posters";

export interface CanteenPalette extends CanteenDecalsAndPosters {
  floorSatinDeck: MeshStandardMaterial;
  floorSlateLane: MeshStandardMaterial;
  floorGrateMat: MeshStandardMaterial;
  plinthTopMat: MeshStandardMaterial;
  nomexWallMat: MeshStandardMaterial;
  basaltIsruMat: MeshStandardMaterial;
  alLiDarkMat: MeshStandardMaterial;
  alLiMidMat: MeshStandardMaterial;
  brushedSteelMat: MeshStandardMaterial;
  warmBirchMat: MeshStandardMaterial;
  herbMat: MeshStandardMaterial;
  navyFabricMat: MeshStandardMaterial;
  pipeWaterMat: MeshStandardMaterial;
  pipePowerMat: MeshStandardMaterial;
  pipeAirMat: MeshStandardMaterial;
  cableDarkMat: MeshStandardMaterial;
  glassClearMat: MeshStandardMaterial;
  glassTrenchMat: MeshStandardMaterial;
  ledCircadianMat: MeshStandardMaterial;
  ledCyanAccentMat: MeshStandardMaterial;
  ledAmberAccentMat: MeshStandardMaterial;
  ledGreenGrowMat: MeshStandardMaterial;
  holoRingCyanMat: MeshStandardMaterial;
  holoRingAmberMat: MeshStandardMaterial;
  dispose: () => void;
}

function finishTileTex(
  canvas: HTMLCanvasElement,
  tracked: Texture[],
  rx: number,
  ry: number,
  srgb = true,
): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  tracked.push(tex);
  return tex;
}

/** Paired PBR satin light-grey composite deck (Albedo + Roughness + Bump). */
function createSatinDeckPbr(tracked: Texture[]): MeshStandardMaterial {
  const size = 512;
  const [cCol, col] = makeCanvas(size, size);
  const [cRgh, rgh] = makeCanvas(size, size);
  const [cBmp, bmp] = makeCanvas(size, size);

  col.fillStyle = "#c9d2dc";
  col.fillRect(0, 0, size, size);
  rgh.fillStyle = "#626262";
  rgh.fillRect(0, 0, size, size);
  bmp.fillStyle = "#888888";
  bmp.fillRect(0, 0, size, size);

  const panels = [
    [0, 0, 256, 256, "#cdd6df", "#565656"],
    [256, 0, 256, 256, "#c4cdd7", "#6c6c6c"],
    [0, 256, 256, 256, "#c5ced8", "#686868"],
    [256, 256, 256, 256, "#ccd5de", "#5a5a5a"],
  ] as const;
  for (const [x, y, w, h, fillC, fillR] of panels) {
    col.fillStyle = fillC;
    col.fillRect(x + 4, y + 4, w - 8, h - 8);
    rgh.fillStyle = fillR;
    rgh.fillRect(x + 4, y + 4, w - 8, h - 8);

    rgh.fillStyle = "rgba(255,255,255,0.06)";
    for (let s = 0; s < 14; s++) rgh.fillRect(x + 12, y + 14 + s * 16, w - 24, 2);

    col.strokeStyle = "#8d9aa8";
    col.lineWidth = 4;
    col.strokeRect(x + 2, y + 2, w - 4, h - 4);
    bmp.strokeStyle = "#2a2a2a";
    bmp.lineWidth = 5;
    bmp.strokeRect(x + 2, y + 2, w - 4, h - 4);
    rgh.strokeStyle = "#c8c8c8";
    rgh.lineWidth = 5;
    rgh.strokeRect(x + 2, y + 2, w - 4, h - 4);

    col.strokeStyle = "rgba(255,255,255,0.36)";
    col.lineWidth = 1.5;
    col.strokeRect(x + 8, y + 8, w - 16, h - 16);
    for (const [fx, fy] of [[x + 18, y + 18], [x + w - 18, y + 18], [x + 18, y + h - 18], [x + w - 18, y + h - 18]]) {
      col.fillStyle = "#7e8c9b";
      col.beginPath();
      col.arc(fx, fy, 3.2, 0, Math.PI * 2);
      col.fill();
      bmp.fillStyle = "#404040";
      bmp.beginPath();
      bmp.arc(fx, fy, 3.2, 0, Math.PI * 2);
      bmp.fill();
    }
  }

  return new MeshStandardMaterial({
    name: "canteen_floor_satin_deck",
    map: finishTileTex(cCol, tracked, 8, 5, true),
    roughnessMap: finishTileTex(cRgh, tracked, 8, 5, false),
    bumpMap: finishTileTex(cBmp, tracked, 8, 5, false),
    bumpScale: 0.008,
    metalness: 0.14,
    roughness: 1.0,
    envMapIntensity: 0.92,
  });
}

function createGratePbr(tracked: Texture[]): MeshStandardMaterial {
  const [cCol, col] = makeCanvas(256, 256);
  const [cBmp, bmp] = makeCanvas(256, 256);
  col.fillStyle = "#3a4554";
  col.fillRect(0, 0, 256, 256);
  bmp.fillStyle = "#d0d0d0";
  bmp.fillRect(0, 0, 256, 256);
  col.strokeStyle = "#627082";
  col.lineWidth = 10;
  col.strokeRect(5, 5, 246, 246);
  for (let row = 0; row < 6; row++) {
    for (let cx = 0; cx < 4; cx++) {
      const x = 22 + cx * 56;
      const y = 22 + row * 38;
      col.fillStyle = "#111720";
      col.fillRect(x, y, 42, 22);
      bmp.fillStyle = "#121212";
      bmp.fillRect(x, y, 42, 22);
    }
  }
  return new MeshStandardMaterial({
    name: "canteen_floor_grate",
    map: finishTileTex(cCol, tracked, 16, 1, true),
    bumpMap: finishTileTex(cBmp, tracked, 16, 1, false),
    bumpScale: 0.014,
    metalness: 0.62,
    roughness: 0.36,
  });
}

function createNomexWallPbr(tracked: Texture[]): MeshStandardMaterial {
  const [cCol, col] = makeCanvas(512, 512);
  const [cBmp, bmp] = makeCanvas(512, 512);
  col.fillStyle = "#e3e7ec";
  col.fillRect(0, 0, 512, 512);
  bmp.fillStyle = "#909090";
  bmp.fillRect(0, 0, 512, 512);
  col.strokeStyle = "#adb7c3";
  col.lineWidth = 4;
  col.strokeRect(4, 4, 504, 248);
  col.strokeRect(4, 260, 504, 248);
  bmp.strokeStyle = "#303030";
  bmp.lineWidth = 6;
  bmp.strokeRect(4, 4, 504, 248);
  bmp.strokeRect(4, 260, 504, 248);
  col.fillStyle = "rgba(95, 110, 128, 0.22)";
  for (let y = 34; y < 224; y += 16) {
    for (let x = 28; x < 484; x += 16) col.fillRect(x, y, 3, 3);
  }
  for (const [lx, ly] of [[32, 286], [480, 286], [32, 482], [480, 482]]) {
    col.fillStyle = "#627082";
    col.beginPath();
    col.arc(lx, ly, 5, 0, Math.PI * 2);
    col.fill();
  }
  return new MeshStandardMaterial({
    name: "canteen_nomex_wall",
    map: finishTileTex(cCol, tracked, 4, 1, true),
    bumpMap: finishTileTex(cBmp, tracked, 4, 1, false),
    bumpScale: 0.006,
    metalness: 0.06,
    roughness: 0.66,
  });
}

function createBasaltIsruPbr(tracked: Texture[]): MeshStandardMaterial {
  const [cCol, col] = makeCanvas(256, 256);
  const [cBmp, bmp] = makeCanvas(256, 256);
  col.fillStyle = "#9c6852";
  col.fillRect(0, 0, 256, 256);
  bmp.fillStyle = "#808080";
  bmp.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    col.fillStyle = (y / 8) % 2 === 0 ? "#a5715a" : "#8f5c47";
    col.fillRect(0, y, 256, 5);
    col.fillStyle = "#6e4332";
    col.fillRect(0, y + 5, 256, 3);
    bmp.fillStyle = "#d0d0d0";
    bmp.fillRect(0, y + 1, 256, 4);
    bmp.fillStyle = "#282828";
    bmp.fillRect(0, y + 5, 256, 3);
  }
  return new MeshStandardMaterial({
    name: "canteen_basalt_isru_3d",
    map: finishTileTex(cCol, tracked, 2, 3, true),
    bumpMap: finishTileTex(cBmp, tracked, 2, 3, false),
    bumpScale: 0.016,
    metalness: 0.02,
    roughness: 0.88,
  });
}

export function createCanteenPalette(mats: CoreAerospaceMaterials): CanteenPalette {
  const tracked: Texture[] = [];
  const owned: MeshStandardMaterial[] = [];
  const reg = <T extends MeshStandardMaterial>(m: T): T => { owned.push(m); return m; };

  const floorSatinDeck = reg(createSatinDeckPbr(tracked));
  const floorGrateMat = reg(createGratePbr(tracked));
  const nomexWallMat = reg(createNomexWallPbr(tracked));
  const basaltIsruMat = reg(createBasaltIsruPbr(tracked));
  const decals = createCanteenDecalsAndPosters(tracked, owned);

  const floorSlateLane = reg(new MeshStandardMaterial({ color: "#343e4c", metalness: 0.24, roughness: 0.44 }));
  const plinthTopMat = reg(new MeshStandardMaterial({ color: "#e9d6b6", metalness: 0.14, roughness: 0.34 }));
  const alLiDarkMat = reg(new MeshStandardMaterial({ color: "#19363d", metalness: 0.56, roughness: 0.38 }));
  const alLiMidMat = reg(new MeshStandardMaterial({ color: "#6e7b8c", metalness: 0.52, roughness: 0.34 }));
  const brushedSteelMat = reg(new MeshStandardMaterial({ color: "#bcc5d0", metalness: 0.78, roughness: 0.26 }));
  // Recesses, grain and slat shadows on a single flat panel.
  const [wood, grain] = makeCanvas(512, 256);
  grain.fillStyle = "#ac6240";
  grain.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x++) {
    grain.fillStyle = "rgba(255,204,140," + (0.12 + 0.08 * Math.sin(x * 4.23)) + ")";
    grain.fillRect(x, 0, 1, 256);
  }
  for (let x = 0; x < 512; x += 32) {
    grain.fillStyle = "#6d3929";
    grain.fillRect(x, 0, 2, 256);
    grain.fillStyle = "#e3a36d";
    grain.fillRect(x + 2, 0, 1, 256);
  }
  const warmBirchMat = reg(new MeshStandardMaterial({
    map: finishTileTex(wood, tracked, 2, 1), metalness: 0.04, roughness: 0.74,
  }));
  const navyFabricMat = reg(new MeshStandardMaterial({ color: "#1c6263", metalness: 0.0, roughness: 0.80 }));
  const pipeWaterMat = reg(new MeshStandardMaterial({ color: "#2b7de9", metalness: 0.38, roughness: 0.32 }));
  const pipePowerMat = reg(new MeshStandardMaterial({ color: "#f0a426", metalness: 0.35, roughness: 0.34 }));
  const pipeAirMat = reg(new MeshStandardMaterial({ color: "#38c6e8", metalness: 0.38, roughness: 0.32 }));
  const cableDarkMat = reg(new MeshStandardMaterial({ color: "#202731", metalness: 0.25, roughness: 0.62 }));

  const glassClearMat = reg(new MeshStandardMaterial({
    color: "#d8eefc", metalness: 0.08, roughness: 0.08, transparent: true, opacity: 0.24, depthWrite: false,
  }));
  const glassTrenchMat = reg(new MeshStandardMaterial({
    color: "#9ec9e6", metalness: 0.16, roughness: 0.10, transparent: true, opacity: 0.28, depthWrite: false,
  }));
  const ledCircadianMat = reg(new MeshStandardMaterial({
    color: "#fff8ec", emissive: new Color("#ffefd6"), emissiveIntensity: 1.55, roughness: 0.2,
  }));
  const ledCyanAccentMat = reg(new MeshStandardMaterial({
    color: "#9be8ff", emissive: new Color("#3ec5f2"), emissiveIntensity: 1.65, roughness: 0.22,
  }));
  const ledAmberAccentMat = reg(new MeshStandardMaterial({
    color: "#ffe1a6", emissive: new Color("#f2a428"), emissiveIntensity: 1.55, roughness: 0.22,
  }));
  const ledGreenGrowMat = reg(new MeshStandardMaterial({
    color: "#b7ffd8", emissive: new Color("#35d48e"), emissiveIntensity: 1.45, roughness: 0.22,
  }));
  const holoRingCyanMat = reg(new MeshStandardMaterial({
    color: "#52d4ff", emissive: new Color("#38c6ff"), emissiveIntensity: 2.0,
    transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false,
  }));
  const holoRingAmberMat = reg(new MeshStandardMaterial({
    color: "#ffd17a", emissive: new Color("#f5a623"), emissiveIntensity: 1.85,
    transparent: true, opacity: 0.65, side: DoubleSide, depthWrite: false,
  }));

  void mats;
  return {
    floorSatinDeck,
    floorSlateLane,
    floorGrateMat,
    plinthTopMat,
    nomexWallMat,
    basaltIsruMat,
    alLiDarkMat,
    alLiMidMat,
    brushedSteelMat,
    warmBirchMat,
    herbMat: reg(new MeshStandardMaterial({ color: "#68af38", roughness: 0.78 })),
    navyFabricMat,
    pipeWaterMat,
    pipePowerMat,
    pipeAirMat,
    cableDarkMat,
    glassClearMat,
    glassTrenchMat,
    ledCircadianMat,
    ledCyanAccentMat,
    ledAmberAccentMat,
    ledGreenGrowMat,
    holoRingCyanMat,
    holoRingAmberMat,
    ...decals,
    dispose() {
      for (const m of owned) m.dispose();
      for (const t of tracked) t.dispose();
    },
  };
}
