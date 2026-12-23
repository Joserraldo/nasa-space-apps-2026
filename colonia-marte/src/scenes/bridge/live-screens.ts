import { MeshStandardMaterial, type Texture } from "three";
import {
  makeAntiGlareScreenMat,
  makeCanvas,
  makeScreenTex,
  type BridgeScreenState,
  type DsnStationMode,
  type EclssMode,
  type MolaLayerMode,
} from "./screens/canvas-utils";
import { drawEclssScreen } from "./screens/flight-eclss";
import { drawNavScreen } from "./screens/flight-nav";
import { drawOrbitScreen } from "./screens/flight-orbit";
import { drawDsnScreen, drawMolaTableScreen } from "./screens/systems-dsn-mola";
import { drawPowerScreen, drawThermalScreen } from "./screens/systems-power-thermal";
import { drawAirlockPlacardScreen, drawTransitOpsScreen } from "./screens/wall-aft-boards";
import { drawFactsWhiteboardScreen } from "./screens/wall-whiteboard";

export type { DsnStationMode, EclssMode, MolaLayerMode };

export interface LiveBridgeScreens {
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
  setMolaLayer: (mode: MolaLayerMode) => void;
  setEclssMode: (mode: EclssMode) => void;
  triggerDsnPing: (station?: DsnStationMode) => void;
  setAirlockState: (testing: boolean, kpa: number) => void;
  setStormAlert: (active: boolean) => void;
  dispose: () => void;
}

/**
 * Modular factory orchestrating all 10 live bridge displays & technical wall boards.
 * Renders once at startup and updates selectively on real user interaction or storm events.
 */
export function createLiveBridgeScreens(): LiveBridgeScreens {
  const trackedTex: Texture[] = [];
  const trackedMat: MeshStandardMaterial[] = [];
  const regMat = (m: MeshStandardMaterial) => {
    trackedMat.push(m);
    return m;
  };

  const state: BridgeScreenState = {
    eclssMode: 0,
    molaLayer: 0,
    dsnStation: 0,
    dsnPingCount: 0,
    airlockTesting: false,
    airlockKpa: 101.3,
    stormAlert: false,
    marsImg: null,
  };

  const mkScreen = (w: number, h: number, emissive = 0.86) => {
    const [c, ctx] = makeCanvas(w, h);
    const tex = makeScreenTex(c, trackedTex);
    const mat = regMat(makeAntiGlareScreenMat(tex, emissive));
    return { ctx, tex, mat };
  };

  const orbit = mkScreen(1024, 512, 0.90);
  const nav = mkScreen(1024, 512, 0.88);
  const eclss = mkScreen(1024, 512, 0.86);
  const power = mkScreen(768, 384, 0.86);
  const thermal = mkScreen(512, 256, 0.84);
  const dsn = mkScreen(768, 384, 0.86);
  const mola = mkScreen(1024, 640, 0.92);
  const airlock = mkScreen(768, 448, 0.84);
  const ops = mkScreen(768, 448, 0.84);

  const [fC, fCtx] = makeCanvas(1024, 640);
  const factsTex = makeScreenTex(fC, trackedTex);
  const nasaFactsBoard = regMat(
    new MeshStandardMaterial({ map: factsTex, roughness: 0.50, metalness: 0.02, envMapIntensity: 0.42 }),
  );

  const drawAll = () => {
    drawOrbitScreen(orbit.ctx, orbit.tex, state);
    drawNavScreen(nav.ctx, nav.tex, state);
    drawEclssScreen(eclss.ctx, eclss.tex, state);
    drawPowerScreen(power.ctx, power.tex, state);
    drawThermalScreen(thermal.ctx, thermal.tex, state);
    drawDsnScreen(dsn.ctx, dsn.tex, state);
    drawMolaTableScreen(mola.ctx, mola.tex, state);
    drawFactsWhiteboardScreen(fCtx, factsTex, state);
    drawAirlockPlacardScreen(airlock.ctx, airlock.tex, state);
    drawTransitOpsScreen(ops.ctx, ops.tex, state);
  };
  drawAll();

  if (typeof Image !== "undefined") {
    const mImg = new Image();
    mImg.crossOrigin = "anonymous";
    mImg.onload = () => {
      state.marsImg = mImg;
      drawMolaTableScreen(mola.ctx, mola.tex, state);
      drawFactsWhiteboardScreen(fCtx, factsTex, state);
    };
    mImg.src = "/nasa/mars.jpg";
  }

  return {
    screenOrbit: orbit.mat,
    screenNav: nav.mat,
    screenEclss: eclss.mat,
    screenPower: power.mat,
    screenThermal: thermal.mat,
    screenComms: dsn.mat,
    molaMapTable: mola.mat,
    nasaFactsBoard,
    airlockPlacard: airlock.mat,
    transitOpsBoard: ops.mat,
    setMolaLayer: (mode) => {
      state.molaLayer = mode;
      drawMolaTableScreen(mola.ctx, mola.tex, state);
    },
    setEclssMode: (mode) => {
      state.eclssMode = mode;
      drawEclssScreen(eclss.ctx, eclss.tex, state);
      drawPowerScreen(power.ctx, power.tex, state);
      drawThermalScreen(thermal.ctx, thermal.tex, state);
    },
    triggerDsnPing: (station) => {
      state.dsnStation = station !== undefined ? station : (((state.dsnStation + 1) % 3) as DsnStationMode);
      state.dsnPingCount += 1;
      drawDsnScreen(dsn.ctx, dsn.tex, state);
    },
    setAirlockState: (testing, kpa) => {
      state.airlockTesting = testing;
      state.airlockKpa = kpa;
      drawEclssScreen(eclss.ctx, eclss.tex, state);
      drawPowerScreen(power.ctx, power.tex, state);
      drawAirlockPlacardScreen(airlock.ctx, airlock.tex, state);
    },
    setStormAlert: (active) => {
      if (state.stormAlert === active) return;
      state.stormAlert = active;
      drawOrbitScreen(orbit.ctx, orbit.tex, state);
      drawEclssScreen(eclss.ctx, eclss.tex, state);
      drawMolaTableScreen(mola.ctx, mola.tex, state);
      drawTransitOpsScreen(ops.ctx, ops.tex, state);
    },
    dispose: () => {
      trackedTex.forEach((t) => t.dispose());
      trackedMat.forEach((m) => m.dispose());
    },
  };
}
