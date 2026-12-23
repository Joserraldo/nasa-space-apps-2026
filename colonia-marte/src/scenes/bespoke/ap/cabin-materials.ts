import {
  Color,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  type Texture,
} from "three";
import { makeCanvas, makeScreenTex } from "../materials";

export interface CabinSpacecraftMaterials {
  aerospaceDeckFloor: MeshStandardMaterial;
  deckCenterPlate: MeshStandardMaterial;
  hullCompositeWall: MeshStandardMaterial;
  graphiteArmor: MeshStandardMaterial;
  satinTitanium: MeshStandardMaterial;
  berthAcousticPad: MeshStandardMaterial;
  techDuvetLight: MeshStandardMaterial;
  techBlanketNavy: MeshStandardMaterial;
  missionOrangeTrim: MeshStandardMaterial;
  loungeCushionMat: MeshStandardMaterial;
  warmBerthEmissive: MeshStandardMaterial;
  cyanAccentStrip: MeshStandardMaterial;
  smokedGlass: MeshPhysicalMaterial;
  dispose: () => void;
}

/** Procedural Star Citizen / Elysium modular chamfered aerospace composite floor decking. */
function makeAerospaceDeckMat(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#525964";
  ctx.fillRect(0, 0, 512, 512);

  // 2x2 interlocking beveled deck plates with subtle micro-ribbed non-slip zones
  const tile = 256;
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const x0 = gx * tile;
      const y0 = gy * tile;
      ctx.fillStyle = (gx + gy) % 2 === 0 ? "#59616d" : "#515863";
      ctx.fillRect(x0 + 4, y0 + 4, tile - 8, tile - 8);

      // Subtle inner technical grip panel inset
      ctx.fillStyle = "rgba(32, 38, 46, 0.24)";
      ctx.fillRect(x0 + 28, y0 + 28, tile - 56, tile - 56);
      ctx.strokeStyle = "rgba(210, 224, 240, 0.14)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 28, y0 + 28, tile - 56, tile - 56);

      // Subtle anti-slip diagonal micro-tread bars inside plate center
      ctx.fillStyle = "rgba(18, 22, 28, 0.22)";
      for (let r = 46; r < tile - 46; r += 20) {
        ctx.fillRect(x0 + 48, y0 + r, tile - 96, 5);
      }

      // Deep dark panel expansion seam + corner hex fastener bolts
      ctx.strokeStyle = "#22272f";
      ctx.lineWidth = 4;
      ctx.strokeRect(x0 + 2, y0 + 2, tile - 4, tile - 4);
      ctx.fillStyle = "#2b313b";
      for (const [bx, by] of [
        [14, 14],
        [tile - 14, 14],
        [14, tile - 14],
        [tile - 14, tile - 14],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x0 + bx, y0 + by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = makeScreenTex(c, tracked);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(4.0, 4.0);
  return new MeshStandardMaterial({
    map: tex,
    roughness: 0.56,
    metalness: 0.26,
    envMapIntensity: 0.48,
  });
}

/** Procedural smooth satin-brushed central aerospace floor hatch plate (Elysium Planitia style). */
function makeDeckCenterPlateMat(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#6c7480";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(26, 32, 40, 0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.strokeStyle = "rgba(220, 232, 245, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 448, 448);

  // Subtle horizontal recessed deck seams
  ctx.fillStyle = "rgba(30, 36, 44, 0.30)";
  ctx.fillRect(32, 170, 448, 3);
  ctx.fillRect(32, 340, 448, 3);
  // Subtle technical deck caution index markers at corners
  ctx.fillStyle = "rgba(218, 146, 68, 0.72)";
  ctx.fillRect(46, 46, 26, 6);
  ctx.fillRect(440, 460, 26, 6);

  const tex = makeScreenTex(c, tracked);
  return new MeshStandardMaterial({
    map: tex,
    roughness: 0.46,
    metalness: 0.34,
    envMapIntensity: 0.58,
  });
}

/** Crisp satin cool-pearl molded spacecraft hull panels with recessed joints & fastener pips. */
function makeHullCompositeWallMat(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#d9dfe6";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle upper/lower aerospace panel segmentation
  ctx.fillStyle = "#cfd6df";
  ctx.fillRect(0, 384, 512, 128);

  ctx.strokeStyle = "rgba(42, 52, 66, 0.30)";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 508);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 384);
  ctx.lineTo(512, 384);
  ctx.stroke();

  // Subtle recessed mounting pins
  ctx.fillStyle = "rgba(68, 78, 92, 0.34)";
  for (const fx of [18, 238, 274, 494]) {
    for (const fy of [20, 368, 492]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = makeScreenTex(c, tracked);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  return new MeshStandardMaterial({
    map: tex,
    roughness: 0.48,
    metalness: 0.14,
    envMapIntensity: 0.46,
  });
}

/** Technical ribbed acoustic-damping fabric lining inside the recessed sleeping berth pod. */
function makeBerthAcousticMat(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#3c434e";
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = "rgba(22, 26, 32, 0.45)";
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = "rgba(180, 196, 214, 0.08)";
    ctx.fillRect(x + 4, 0, 4, 256);
  }
  const tex = makeScreenTex(c, tracked);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(3.5, 2.0);
  return new MeshStandardMaterial({
    map: tex,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.22,
  });
}

/** Technical quilted NASA/Star Citizen astronaut crew duvet weave. */
function makeTechDuvetMat(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#dce1e7";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(116, 128, 144, 0.24)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = makeScreenTex(c, tracked);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(2.5, 2.0);
  return new MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
}

/** Cohesive Star Citizen / Mars Spacecraft material suite for AP Crew Quarters. */
export function createCabinSpacecraftMaterials(): CabinSpacecraftMaterials {
  const tracked: Texture[] = [];
  const mats: (MeshStandardMaterial | MeshPhysicalMaterial)[] = [];
  const reg = <T extends MeshStandardMaterial | MeshPhysicalMaterial>(m: T): T => {
    mats.push(m);
    return m;
  };

  return {
    aerospaceDeckFloor: reg(makeAerospaceDeckMat(tracked)),
    deckCenterPlate: reg(makeDeckCenterPlateMat(tracked)),
    hullCompositeWall: reg(makeHullCompositeWallMat(tracked)),
    graphiteArmor: reg(new MeshStandardMaterial({ color: "#2a303a", roughness: 0.42, metalness: 0.36, envMapIntensity: 0.62 })),
    satinTitanium: reg(new MeshStandardMaterial({ color: "#9aa4b0", roughness: 0.28, metalness: 0.78, envMapIntensity: 0.88 })),
    berthAcousticPad: reg(makeBerthAcousticMat(tracked)),
    techDuvetLight: reg(makeTechDuvetMat(tracked)),
    techBlanketNavy: reg(new MeshStandardMaterial({ color: "#283344", roughness: 0.88, metalness: 0.02, envMapIntensity: 0.18 })),
    missionOrangeTrim: reg(new MeshStandardMaterial({ color: "#c9582c", roughness: 0.56, metalness: 0.10, envMapIntensity: 0.38 })),
    loungeCushionMat: reg(new MeshStandardMaterial({ color: "#343b46", roughness: 0.84, metalness: 0.04, envMapIntensity: 0.22 })),
    warmBerthEmissive: reg(new MeshStandardMaterial({
      color: "#fff1d6",
      emissive: new Color("#ffbe6b"),
      emissiveIntensity: 1.55,
      roughness: 0.35,
    })),
    cyanAccentStrip: reg(new MeshStandardMaterial({
      color: "#d4f3ff",
      emissive: new Color("#56cdf5"),
      emissiveIntensity: 1.15,
      roughness: 0.30,
    })),
    smokedGlass: reg(new MeshPhysicalMaterial({
      color: "#1b2430",
      roughness: 0.10,
      metalness: 0.12,
      clearcoat: 0.90,
      transparent: true,
      opacity: 0.74,
      envMapIntensity: 0.95,
    })),
    dispose: () => {
      tracked.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
