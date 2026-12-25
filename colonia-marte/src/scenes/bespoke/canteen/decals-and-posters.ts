import {
  CanvasTexture,
  LinearFilter,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import { makeCanvas } from "../materials";

export interface CanteenDecalsAndPosters {
  posterFarmersMat: MeshStandardMaterial;
  posterMarsVisionsMat: MeshStandardMaterial;
  floorStickerAisleMat: MeshStandardMaterial;
  floorStickerPipesMat: MeshStandardMaterial;
  floorStickerZoneMat: MeshStandardMaterial;
  wallStencilMainMat: MeshStandardMaterial;
  wallStencilPantryMat: MeshStandardMaterial;
  wallStencilCodeM03Mat: MeshStandardMaterial;
  wallStencilVistaMat: MeshStandardMaterial;
}

const FONT_SANS = "'Segoe UI', 'Exo 2', system-ui, sans-serif";
const FONT_MONO = "'Consolas', 'Chakra Petch', monospace";

function finishDecalTex(canvas: HTMLCanvasElement, tracked: Texture[]): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.anisotropy = 8;
  tracked.push(tex);
  return tex;
}

function createStickerMat(
  tracked: Texture[],
  owned: MeshStandardMaterial[],
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  name: string,
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  const mat = new MeshStandardMaterial({
    name,
    map: finishDecalTex(c, tracked),
    transparent: true,
    roughness: 0.45,
    metalness: 0.05,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  owned.push(mat);
  return mat;
}

function loadPosterMat(
  url: string,
  fallbackTitle: string,
  fallbackBg: string,
  tracked: Texture[],
  owned: MeshStandardMaterial[],
): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(384, 576);
  ctx.fillStyle = fallbackBg;
  ctx.fillRect(0, 0, 384, 576);
  ctx.fillStyle = "#f2a52c";
  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(fallbackTitle, 192, 290);
  const mat = new MeshStandardMaterial({
    name: `poster_${fallbackTitle.toLowerCase().replace(/\s+/g, "_")}`,
    map: finishDecalTex(c, tracked),
    roughness: 0.42,
    metalness: 0.04,
  });
  owned.push(mat);

  if (typeof window !== "undefined" && typeof Image !== "undefined") {
    new TextureLoader().load(
      url,
      (loaded) => {
        loaded.colorSpace = SRGBColorSpace;
        loaded.anisotropy = 8;
        tracked.push(loaded);
        mat.map = loaded;
        mat.needsUpdate = true;
      },
      undefined,
      () => {},
    );
  }
  return mat;
}

/** Build real NASA JPL poster textures, crisp aerospace floor stickers & wall stencils. */
export function createCanteenDecalsAndPosters(
  tracked: Texture[],
  owned: MeshStandardMaterial[],
): CanteenDecalsAndPosters {
  const posterFarmersMat = loadPosterMat("/posters/nasa-farmers-wanted.jpg", "FARMERS WANTED", "#132238", tracked, owned);
  const posterMarsVisionsMat = loadPosterMat("/posters/nasa-mars-visions.jpg", "EXPLORA MARTE", "#c83828", tracked, owned);

  const floorStickerAisleMat = createStickerMat(tracked, owned, 768, 256, (ctx, w, h) => {
    ctx.fillStyle = "rgba(44, 53, 66, 0.88)";
    ctx.fillRect(14, 24, w - 28, h - 48);
    ctx.fillStyle = "#f2a52c";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(26 + i * 24, h - 34);
      ctx.lineTo(42 + i * 24, h - 34);
      ctx.lineTo(54 + i * 24, 34);
      ctx.lineTo(38 + i * 24, 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#eef4fa";
    ctx.font = `800 44px ${FONT_SANS}`;
    ctx.fillText("COMEDOR · ZONA M-03", 142, 118);
    ctx.fillStyle = "#62d4ff";
    ctx.font = `700 28px ${FONT_MONO}`;
    ctx.fillText("◀ MIRADOR MARTE       DESPENSA ▲       SALIDA ▶", 142, 174);
  }, "floor_sticker_aisle");

  const floorStickerPipesMat = createStickerMat(tracked, owned, 640, 128, (ctx, w, h) => {
    ctx.fillStyle = "rgba(28, 36, 48, 0.90)";
    ctx.fillRect(8, 12, w - 16, h - 24);
    ctx.fillStyle = "#2b7de9"; ctx.fillRect(24, 38, 22, 52);
    ctx.fillStyle = "#f0a426"; ctx.fillRect(216, 38, 22, 52);
    ctx.fillStyle = "#38c6e8"; ctx.fillRect(424, 38, 22, 52);
    ctx.fillStyle = "#f2f6fb";
    ctx.font = `800 30px ${FONT_SANS}`;
    ctx.fillText("AGUA", 58, 76);
    ctx.fillText("ENERGÍA", 250, 76);
    ctx.fillText("AIRE", 458, 76);
  }, "floor_sticker_pipes");

  const floorStickerZoneMat = createStickerMat(tracked, owned, 512, 160, (ctx, w, h) => {
    ctx.strokeStyle = "rgba(242, 165, 44, 0.92)";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "rgba(44, 53, 66, 0.86)";
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = "#f2a52c";
    ctx.font = `800 38px ${FONT_MONO}`;
    ctx.fillText("COSECHA NW-02 ▲", 36, 76);
    ctx.fillStyle = "#dce6f0";
    ctx.font = `700 24px ${FONT_SANS}`;
    ctx.fillText("GUARDA AQUÍ LAS LECHUGAS FRESCAS", 36, 122);
  }, "floor_sticker_zone");

  const wallStencilMainMat = createStickerMat(tracked, owned, 1024, 220, (ctx, w) => {
    ctx.fillStyle = "#2b3646";
    ctx.fillRect(0, 18, 12, 180);
    ctx.fillStyle = "#f2a52c";
    ctx.fillRect(18, 18, 8, 180);
    ctx.fillStyle = "#253142";
    ctx.font = `900 66px ${FONT_SANS}`;
    ctx.fillText("COMEDOR DE LA COLONIA", 44, 100);
    ctx.fillStyle = "#3a6ea5";
    ctx.font = `800 30px ${FONT_MONO}`;
    ctx.fillText("MÓDULO M-03  ·  ESTACIÓN JEZERO  ·  MARTE", 46, 158);
    ctx.fillStyle = "rgba(43, 54, 70, 0.25)";
    ctx.fillRect(44, 184, w - 72, 6);
  }, "wall_stencil_main");

  const wallStencilPantryMat = createStickerMat(tracked, owned, 640, 160, (ctx) => {
    ctx.fillStyle = "#229963";
    ctx.fillRect(8, 22, 16, 114);
    ctx.fillStyle = "#1d2c3b";
    ctx.font = `900 50px ${FONT_SANS}`;
    ctx.fillText("DESPENSA FRESCA", 42, 76);
    ctx.fillStyle = "#238057";
    ctx.font = `700 30px ${FONT_MONO}`;
    ctx.fillText("COSECHA DEL INVERNADERO NW-02", 42, 122);
  }, "wall_stencil_pantry");

  const wallStencilCodeM03Mat = createStickerMat(tracked, owned, 320, 320, (ctx) => {
    ctx.fillStyle = "rgba(44, 54, 68, 0.72)";
    ctx.font = `900 112px ${FONT_MONO}`;
    ctx.fillText("M3", 24, 138);
    ctx.fillStyle = "rgba(242, 165, 44, 0.88)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(26 + i * 38, 208);
      ctx.lineTo(48 + i * 38, 208);
      ctx.lineTo(66 + i * 38, 162);
      ctx.lineTo(44 + i * 38, 162);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(44, 54, 68, 0.68)";
    ctx.font = `800 30px ${FONT_SANS}`;
    ctx.fillText("SECTOR HABITAT", 26, 256);
  }, "wall_stencil_m03");

  const wallStencilVistaMat = createStickerMat(tracked, owned, 768, 148, (ctx) => {
    ctx.fillStyle = "#f2a52c";
    ctx.fillRect(8, 22, 14, 102);
    ctx.fillStyle = "#eef4fa";
    ctx.font = `900 46px ${FONT_SANS}`;
    ctx.fillText("MIRADOR CRÁTER JEZERO", 38, 74);
    ctx.fillStyle = "#9fd4f5";
    ctx.font = `700 24px ${FONT_MONO}`;
    ctx.fillText("MURO DE REGOLITO MARCIANO 3D · PROTECCIÓN SOLAR", 38, 114);
  }, "wall_stencil_vista");

  return {
    posterFarmersMat,
    posterMarsVisionsMat,
    floorStickerAisleMat,
    floorStickerPipesMat,
    floorStickerZoneMat,
    wallStencilMainMat,
    wallStencilPantryMat,
    wallStencilCodeM03Mat,
    wallStencilVistaMat,
  };
}
