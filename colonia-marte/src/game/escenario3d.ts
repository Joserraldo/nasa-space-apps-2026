import { caminar, prepararPaseo } from "./paseo";
import { marcarEscena } from "./medidor";
import { CLIMAS_SOBRE, TintaSobre } from "../scenes/llegada/ilustracion";
import { grano } from "../scenes/llegada/recursos";
/**
 * Contenedor 3D del juego (pedido B7): arma las salas y la escena del espacio con las piezas de la
 * vista, sin editarlas, y permite cambiar de escenario y liberar todo.
 */
import { ACESFilmicToneMapping, NoToneMapping, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, SphereGeometry, Vector3, type Object3D } from "three";
import coloniaC2 from "../../data/layouts/colonies/c2-inicio.json";
import coloniaC3 from "../../data/layouts/colonies/c3.json";
import coloniaC4 from "../../data/layouts/colonies/c4.json";
import coloniaC5 from "../../data/layouts/colonies/c5.json";
import coloniaPolo from "../../data/layouts/colonies/c5-polar.json";
import coloniaFinal from "../../data/layouts/colonies/final.json";
import zonaEnergia from "../../data/layouts/colonies/energy-field.json";
import zonaRefugio from "../../data/layouts/colonies/shelter-bunker.json";
import zonaComunicaciones from "../../data/layouts/colonies/comms-array.json";
import ap from "../../data/layouts/rooms/ap.json";
import nw01 from "../../data/layouts/rooms/nw-01.json";
import nw02 from "../../data/layouts/rooms/nw-02.json";
import nw03 from "../../data/layouts/rooms/nw-03.json";
import nw04 from "../../data/layouts/rooms/nw-04.json";
import nw05 from "../../data/layouts/rooms/nw-05.json";
import nw06 from "../../data/layouts/rooms/nw-06.json";
import nw07 from "../../data/layouts/rooms/nw-07.json";
import nw08 from "../../data/layouts/rooms/nw-08.json";
import nw09 from "../../data/layouts/rooms/nw-09.json";
import nw10 from "../../data/layouts/rooms/nw-10.json";
import nw12 from "../../data/layouts/rooms/nw-12.json";
import nw13 from "../../data/layouts/rooms/nw-13.json";
import nw14 from "../../data/layouts/rooms/nw-14.json";
import nw15 from "../../data/layouts/rooms/nw-15.json";
import nw16 from "../../data/layouts/rooms/nw-16.json";
import nw17 from "../../data/layouts/rooms/nw-17.json";
import nw18 from "../../data/layouts/rooms/nw-18.json";
import nw19 from "../../data/layouts/rooms/nw-19.json";
import canteen from "../../data/layouts/rooms/canteen.json";
import { bakeRoomAOSteps } from "../../tools/bake-room-ao";
import { buildRoomSteps, parseRoomLayout } from "../catalog/layout";
import { startLoop } from "../core/loop";
import { createRendering } from "../core/rendering";
import { finishInSlices } from "../core/work-slices";
import { applyEnvironment, disposeEnvironmentCache } from "../environment/apply";
import { createAutoResolution, createResolutionGovernor, deviceProfile } from "../navigation/mobile-optimizer";
import demURL from "../../data/terrain/jezero-elevation.bin?url";
import { decodeJezeroDEM, type DEM } from "../environment/dem";
import { presets } from "../environment/presets";
import { createJezeroRockScatter } from "../environment/rock-scatter";
import { createTerrain, terrainHeight, type Biome } from "../environment/terrain";
import { createProductionRegistry } from "../kit/pieces";
import { paletteHex } from "../materials/palette";
import { getScreens } from "../materials/screens";
import { preloadCanteen } from "../scenes/bespoke/canteen/props-loader";
import { materials, terrainUniforms } from "../materials/shared";
import { createFamilyArrival } from "../scenes/colony-arrival";
import { composeColonyLayout } from "../scenes/colony-district";
import { buildColonyGroup, parseColonyLayout, type ColonyViewSpec } from "../scenes/colony-layout";
import { createOrbitalTransit } from "../scenes/colony-orbit";
import { buildColonyZoneGroup, buildZoneRockExclusions } from "../scenes/colony-zone-loader";
import { applyExteriorLightingCalibration, buildColonyExclusions } from "../scenes/exterior-pilot";
import { createMarsExteriorDynamics, type MarsExteriorDynamics } from "../scenes/mars-dynamics";
import { applyPolarAtmosphereCalibration, buildPolarIceFormations } from "../scenes/polar-outpost";
import type { BespokeRoomResult } from "../scenes/bespoke/geometry";
import { buildBespokeOwnCabinRoom } from "../scenes/bespoke/ap-cabin";
import type { PantryDisplay } from "../scenes/bespoke/canteen/screens";
import { buildBespokeCanteenRoom, HARVEST_DOCK } from "../scenes/bespoke/canteen-hall";
import { buildBespokeServerRoom } from "../scenes/bespoke/nw01-server";
import { buildBespokeGreenhouse } from "../scenes/bespoke/nw02-greenhouse";
import { buildBespokeGarageRoom } from "../scenes/bespoke/nw03-garage";
import { buildBespokeHangarRoom } from "../scenes/bespoke/nw04-hangar";
import { buildBespokeAirlockRoom } from "../scenes/bespoke/nw05-airlock";
import { buildBespokeEvaRoom } from "../scenes/bespoke/nw06-eva";
import { buildBespokeInfirmaryRoom } from "../scenes/bespoke/nw07-infirmary";
import { buildBespokeLifeSupportRoom } from "../scenes/bespoke/nw08-lifesupport";
import { buildBespokeEnergyRoom } from "../scenes/bespoke/nw09-energy";
import { buildBespokeScienceLabRoom } from "../scenes/bespoke/nw10-lab";
import { buildBespokeCommandCenter } from "../scenes/bespoke/nw12-command";
import { buildBespokeCommsRoom } from "../scenes/bespoke/nw13-comms";
import { buildBespokeColonyStormShelter } from "../scenes/bespoke/nw14-shelter";
import { buildBespokeShipCommonRoom } from "../scenes/bespoke/nw16-common";
import { buildBespokeShipStormShelter } from "../scenes/bespoke/nw17-shelter";
import { buildBespokeSatelliteBay } from "../scenes/bespoke/nw18-satellite";
import { buildBespokePolarStationRoom } from "../scenes/bespoke/nw19-polar";
import {
  applyBespokeBridgeCalibration,
  buildBespokeBridge,
  type BespokeBridgeResult,
  type BridgeSceneContext,
} from "../scenes/bridge";
import { applyInteriorCalibration } from "../scenes/room-viewer";
import { createSpaceShot, SPACE_DURATION } from "../scenes/space-shot";
import type { EscenarioId } from "./intro";
import type { Cultivo } from "./motor";
import { prepararEnOrden } from "./preparacion";

/** Campaign exterior colonies (Jezero chapters + Final) composed with base-district when reserved. */
const COLONIAS = {
  colonia: coloniaFinal,
  "colonia-c2": coloniaC2,
  "colonia-c3": coloniaC3,
  "colonia-c4": coloniaC4,
  "colonia-c5": coloniaC5,
  "colonia-final": coloniaFinal,
} as const;

/** Standalone GPU-instanced exterior zones (North Pole outpost + Jezero chapter zones). */
const ZONAS = {
  "colonia-polo": coloniaPolo,
  "zona-energia": zonaEnergia,
  "zona-refugio": zonaRefugio,
  "zona-comunicaciones": zonaComunicaciones,
} as const;

type ColoniaId = keyof typeof COLONIAS;
type ZonaId = keyof typeof ZONAS;

const SALAS_3D = {
  "nw-01": nw01, "nw-02": nw02, "nw-03": nw03, "nw-04": nw04, "nw-05": nw05,
  "nw-06": nw06, "nw-07": nw07, "nw-08": nw08, "nw-09": nw09, "nw-10": nw10,
  "nw-12": nw12, "nw-13": nw13, "nw-14": nw14, "nw-15": nw15, "nw-16": nw16,
  "nw-17": nw17, "nw-18": nw18, "nw-19": nw19, ap, canteen,
} as const satisfies Record<Exclude<EscenarioId, "space" | ColoniaId | ZonaId>, unknown>;

const ETAPAS_VISIBLES = { semilla: "seed", brote: "sprout", creciendo: "plant", madura: "harvest" } as const;

/** Muestras de la oclusión por vértice: equilibradas entre suavidad y tiempo de carga. */
const MUESTRAS_AO = 24;

interface CamaraVista {
  posicion: Vector3;
  objetivo: Vector3;
  fov: number;
}

export interface Escenario3d {
  estaListo(id: EscenarioId): boolean;
  /** Comparte la preparación con la precarga de la intro. */
  preparar(id: EscenarioId): Promise<void>;
  /** El escenario ya debe estar preparado. */
  mostrar(id: EscenarioId, ambiente: string): void;
  /** Cámara fija del escenario para las escenas de los capítulos (o una vista concreta por id). */
  vista(id: EscenarioId, vistaId?: string): void;
  explorar(
    id: EscenarioId,
    capa: HTMLElement,
    colocar: Parameters<typeof caminar>[4],
    usar: () => void,
    continuar: boolean,
    contextoPuente?: BridgeSceneContext,
    guia?: Parameters<typeof caminar>[8],
  ): ReturnType<typeof caminar>;
  ocultar(): void;
  alPrimerCuadro(callback: () => void): void;
  mostrarCultivo(cultivo: Cultivo): void;
  mostrarDespensa(state: PantryDisplay): void;
  /** Enciende o apaga las balizas NX-02 de la pista de aterrizaje (Final). */
  setLucesPista(encendidas: boolean): void;
  /** Activa o detiene la secuencia de descenso de la nave de familias MV-12 en colonia-final. */
  mostrarLlegadaFamilias(activa: boolean): void;
  dispose(): void;
}

function esColonia(id: EscenarioId): id is ColoniaId {
  return id in COLONIAS;
}

function esZona(id: EscenarioId): id is ZonaId {
  return id in ZONAS;
}

export function crearEscenario3d(contenedor: HTMLElement): Escenario3d {
  // The older places share the illustrated finish of the new ones; `?acabado=3d` shows them without it.
  const conTinta = new URLSearchParams(location.search).get("acabado") !== "3d";
  let tinta: TintaSobre | undefined;
  let rendering: ReturnType<typeof createRendering> | undefined;
  let governor: ReturnType<typeof createResolutionGovernor> | undefined;
  let comedorDirecto = false;
  let registry: ReturnType<typeof createProductionRegistry> | undefined;
  let demCache: Promise<DEM> | undefined;
  let detener: (() => void) | undefined;
  let primerCuadro: (() => void) | undefined;
  let paseo: ReturnType<typeof caminar> | undefined;
  let interaccionesPuente: ReturnType<BespokeBridgeResult["attachInteractions"]> | undefined;
  const bandejas = new Map<string, Object3D>();
  const MAX_CACHED_SCENES = 3;
  const reducedMotionQuery = typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  let prefersReducedMotion = reducedMotionQuery?.matches ?? false;
  const onReducedMotionChange = (e: MediaQueryListEvent) => { prefersReducedMotion = e.matches; };
  reducedMotionQuery?.addEventListener("change", onReducedMotionChange);

  interface ExteriorListo {
    cielo: Mesh;
    actualizar: () => boolean;
    ambiente: string;
    bioma: Biome;
    dinamica: MarsExteriorDynamics;
    lucesPista: Object3D[];
    llegada?: ReturnType<typeof createFamilyArrival>;
    orbita?: ReturnType<typeof createOrbitalTransit>;
  }

  interface Listo {
    grupo: Group;
    paseo?: ReturnType<typeof prepararPaseo>;
    espacio?: ReturnType<typeof createSpaceShot>;
    exterior?: ExteriorListo;
    bespoke?: BespokeBridgeResult;
    bespokeRoom?: BespokeRoomResult;
    canteen?: ReturnType<typeof buildBespokeCanteenRoom>;
    setPantry?: (state: PantryDisplay, reduced: boolean) => void;
    camara?: CamaraVista;
    vistas?: Map<string, CamaraVista>;
  }

  const listos = new Map<EscenarioId, Listo>();
  const preparacion = prepararEnOrden(armar, (id) => listos.has(id));
  let actual: { id: EscenarioId; ambiente: string } | null = null;
  let segundosEnEspacio = 0;

  function disposeListo(id: EscenarioId, item: Listo): void {
    if (id === "nw-02") bandejas.clear();
    item.exterior?.dinamica.dispose();
    item.exterior?.llegada?.dispose();
    item.exterior?.orbita?.dispose();
    if (item.bespoke) {
      item.bespoke.dispose();
      return;
    }
    if (item.bespokeRoom) {
      item.bespokeRoom.dispose();
      return;
    }
    item.grupo.traverse((objeto) => {
      if (objeto instanceof InstancedMesh) objeto.dispose();
      if (objeto instanceof Mesh) objeto.geometry.dispose();
    });
  }

  function touchCache(id: EscenarioId, item: Listo): void {
    listos.delete(id);
    listos.set(id, item);
  }

  function evictUnusedScenes(keepId: EscenarioId): void {
    for (const [cachedId, item] of listos) {
      if (listos.size <= MAX_CACHED_SCENES) break;
      if (cachedId === keepId || cachedId === actual?.id) continue;
      listos.delete(cachedId);
      disposeListo(cachedId, item);
    }
  }

  function cargarDEM(): Promise<DEM> {
    demCache ??= fetch(demURL).then(async (respuesta) => {
      if (!respuesta.ok) throw new Error(`terreno: ${respuesta.status}`);
      return decodeJezeroDEM(await respuesta.arrayBuffer());
    });
    return demCache;
  }

  function mapearVistas(
    views: readonly ColonyViewSpec[],
    sampleY: (x: number, z: number) => number,
    padOffset = 0,
  ): Map<string, CamaraVista> {
    const mapa = new Map<string, CamaraVista>();
    for (const v of views) {
      const y = v.eyeHeight === undefined ? v.position[1] + padOffset : sampleY(v.position[0], v.position[2]) + v.eyeHeight;
      mapa.set(v.id, {
        posicion: new Vector3(v.position[0], y, v.position[2]),
        objetivo: new Vector3(v.target[0], v.target[1] + padOffset, v.target[2]),
        fov: v.fov,
      });
    }
    return mapa;
  }

  function recolectarLucesPista(raiz: Object3D): Object3D[] {
    const luces: Object3D[] = [];
    raiz.traverse((nodo) => {
      if (nodo.name === "NX-02 runway edge") luces.push(nodo);
    });
    return luces;
  }

  /** Colonia de campaña en Jezero (C2..Final), armada igual que en /exterior-pilot. */
  async function prepararColonia(id: ColoniaId, reg: ReturnType<typeof createProductionRegistry>): Promise<Listo> {
    const plano = composeColonyLayout(parseColonyLayout(COLONIAS[id], reg), reg);
    const dem = await cargarDEM();
    const opciones = { biome: plano.biome, seed: plano.terrainSeed, dem };
    const cielo = new Mesh(new SphereGeometry(48000, 48, 24), materials.M_sky);
    cielo.renderOrder = -10;
    const exclusions = buildColonyExclusions(plano);
    const rocas = createJezeroRockScatter({ seed: plano.terrainSeed, lod: 1, dem, exclusions });
    const base = buildColonyGroup(plano, reg, dem, plano.environment);
    base.optimizeStaticRender();
    const dinamica = createMarsExteriorDynamics(plano, reg, opciones, plano.environment);
    const grupo = new Group();
    grupo.add(cielo, createTerrain(opciones), rocas, base, dinamica.group);

    let llegada: ReturnType<typeof createFamilyArrival> | undefined;
    let orbita: ReturnType<typeof createOrbitalTransit> | undefined;
    if (id === "colonia-final" || id === "colonia") {
      const pista = plano.placements.find((item) => item.id === "MI-07");
      if (pista) {
        llegada = createFamilyArrival(pista, terrainHeight(pista.at[0], pista.at[1], opciones), reg);
        grupo.add(llegada.ship, llegada.dust);
      }
      orbita = createOrbitalTransit(reg);
      orbita.ship.visible = true;
      grupo.add(orbita.ship);
    }

    const vistas = mapearVistas(plano.views, (x, z) => terrainHeight(x, z, opciones));
    const vistaDefecto = (id === "colonia" ? plano.views[1] : plano.views[0]) ?? plano.views[0]!;
    return {
      grupo,
      exterior: {
        cielo,
        actualizar: () => base.updateLods(rendering!.camera),
        ambiente: plano.environment,
        bioma: plano.biome,
        dinamica,
        lucesPista: recolectarLucesPista(base),
        llegada,
        orbita,
      },
      camara: vistas.get(vistaDefecto.id),
      vistas,
    };
  }

  /** Zona exterior especializada (Polo Norte C5, Campo de Energía, Búnker, Antenas). */
  async function prepararZona(id: ZonaId, reg: ReturnType<typeof createProductionRegistry>): Promise<Listo> {
    const plano = parseColonyLayout(ZONAS[id], reg);
    const esPolar = plano.biome === "polar";
    const dem = esPolar ? undefined : await cargarDEM();
    const opciones = { biome: plano.biome, seed: plano.terrainSeed, dem };
    const cielo = new Mesh(new SphereGeometry(48000, 48, 24), materials.M_sky);
    cielo.renderOrder = -10;
    const terreno = createTerrain(opciones);
    const zona = buildColonyZoneGroup(plano, reg, dem);
    const dinamica = createMarsExteriorDynamics(plano, reg, opciones, plano.environment);
    const grupo = new Group();
    grupo.add(cielo, terreno);
    if (esPolar) {
      grupo.add(buildPolarIceFormations(plano.terrainSeed));
    } else {
      const rocas = createJezeroRockScatter({
        seed: plano.terrainSeed,
        lod: 1,
        dem,
        exclusions: buildZoneRockExclusions(plano, 3.6),
      });
      grupo.add(rocas);
    }
    grupo.add(zona, dinamica.group);

    const vistas = mapearVistas(plano.views, (x, z) => terrainHeight(x, z, opciones), zona.padHeight);
    const vistaDefecto = plano.views[0]!;
    return {
      grupo,
      exterior: {
        cielo,
        actualizar: () => zona.updateLods(rendering!.camera),
        ambiente: plano.environment,
        bioma: plano.biome,
        dinamica,
        lucesPista: recolectarLucesPista(zona),
      },
      camara: vistas.get(vistaDefecto.id),
      vistas,
    };
  }

  async function armar(id: EscenarioId): Promise<void> {
    // C3 trae sus propios dibujos; el atlas del catálogo se crea en la primera sala que lo usa.
    if (id === "canteen") await preloadCanteen();
    else getScreens();
    registry ??= createProductionRegistry();
    if (esColonia(id)) {
      listos.set(id, await prepararColonia(id, registry));
      return;
    }
    if (esZona(id)) {
      listos.set(id, await prepararZona(id, registry));
      return;
    }
    const grupo = new Group();
    if (id === "space") {
      const espacio = createSpaceShot(registry, contenedor.clientWidth / Math.max(1, contenedor.clientHeight));
      const borde = new DirectionalLight(paletteHex("duskHalo"), 1.02);
      borde.position.set(23, -19, 42);
      const fondo = materials.M_sky;
      fondo.uniforms.planetDirection.value.copy(espacio.earthCenter).sub(espacio.camera.position).normalize();
      fondo.uniforms.planetRadius.value = espacio.earth.scale.x / espacio.earthCenter.distanceTo(espacio.camera.position);
      const cielo = new Mesh(new SphereGeometry(140, 32, 16), fondo);
      cielo.position.copy(espacio.camera.position);
      cielo.renderOrder = -10;
      cielo.onBeforeRender = () => { fondo.uniforms.spaceMode.value = 1; fondo.uniformsNeedUpdate = true; };
      cielo.onAfterRender = () => { fondo.uniforms.spaceMode.value = 0; fondo.uniformsNeedUpdate = true; };
      grupo.add(borde, cielo, espacio.earth, espacio.ship);
      const camara = { posicion: espacio.camera.position.clone(), objetivo: new Vector3(-1.45, 3.55, 0), fov: espacio.camera.fov };
      listos.set(id, { grupo, espacio, camara });
      return;
    }
    const inicio = performance.now();
    const plano = parseRoomLayout(SALAS_3D[id], registry);
    const modo = id === "nw-13" ? "comms" : "bridge";
    let objetivo = plano.pieces.find(p => p.id === "CR-01" && p.params?.mode === modo);
    if (id === "nw-15") {
      const bridge = buildBespokeBridge();
      bridge.group.updateMatrixWorld(true);
      const vistaDeEntrada = plano.views.find(vista => vista.id === "bridge-crew-station");
      const datosPaseo = objetivo
        ? prepararPaseo(plano, objetivo, bridge.colliders, vistaDeEntrada)
        : undefined;
      grupo.add(bridge.group);
      const v = plano.views[0]!;
      listos.set(id, {
        grupo,
        paseo: datosPaseo,
        bespoke: bridge,
        camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov },
      });
      performance.measure(`escenario:preparar:${id}`, { start: inicio });
      return;
    }
    const bespokeBuilders: Partial<Record<EscenarioId, () => BespokeRoomResult>> = {
      "nw-16": () => buildBespokeShipCommonRoom(registry),
      "nw-17": () => buildBespokeShipStormShelter(),
      "nw-18": () => buildBespokeSatelliteBay(),
      "nw-14": () => buildBespokeColonyStormShelter(),
      "nw-12": () => buildBespokeCommandCenter(registry),
      "nw-08": () => buildBespokeLifeSupportRoom(),
      "nw-09": () => buildBespokeEnergyRoom(),

      "nw-01": () => buildBespokeServerRoom(),
      "nw-07": () => buildBespokeInfirmaryRoom(),
      "nw-10": () => buildBespokeScienceLabRoom(),
      ap: () => buildBespokeOwnCabinRoom(),
      "nw-03": () => buildBespokeGarageRoom(registry),
      "nw-04": () => buildBespokeHangarRoom(registry),
      "nw-05": () => buildBespokeAirlockRoom(),
      "nw-06": () => buildBespokeEvaRoom(),
      "nw-19": () => buildBespokePolarStationRoom(),
    };
    if (id === "canteen") {
      const room = buildBespokeCanteenRoom();
      grupo.add(room.group);
      const v = plano.views[0]!;
      const dock = { ...plano.pieces[0]!, position: HARVEST_DOCK };
      const ruta = prepararPaseo(plano, dock, room.colliders);
      // Start within reach. Children may use the touch prompt immediately, or walk freely.
      ruta.entrada.lerpVectors(ruta.centro, ruta.entrada, 2.08 / Math.hypot(
        ruta.entrada.x - ruta.centro.x, ruta.entrada.z - ruta.centro.z));
      ruta.entrada.y = 1.52;
      listos.set(id, {
        grupo, bespokeRoom: room, canteen:room, setPantry: room.setPantry, paseo: ruta,
        camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov },
      });
      return;
    }
    const buildRoom = bespokeBuilders[id];
    if (buildRoom) {
      const bespokeRoom = buildRoom();
      bespokeRoom.group.updateMatrixWorld(true);
      grupo.add(bespokeRoom.group);
      const v = plano.views[0]!;
      listos.set(id, {
        grupo,
        bespokeRoom,
        camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov },
      });
      performance.measure(`escenario:preparar:${id}`, { start: inicio });
      return;
    }
    if (id === "nw-13") {
      const bespokeRoom = buildBespokeCommsRoom();
      bespokeRoom.group.updateMatrixWorld(true);
      grupo.add(bespokeRoom.group);
      const datosPaseo = objetivo ? prepararPaseo(plano, objetivo, bespokeRoom.colliders) : undefined;
      const v = plano.views[0]!;
      listos.set(id, {
        grupo,
        paseo: datosPaseo,
        bespokeRoom,
        camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov },
      });
      performance.measure(`escenario:preparar:${id}`, { start: inicio });
      return;
    }
    if (id === "nw-02") {
      // Preserve the two interactive mission lettuce slots while rendering the bespoke greenhouse at 0 ms AO.
      const primera = plano.pieces.find(p => p.id === "NW-02-B" && p.position[2] > 4 && p.position[1] > 0.8)
        ?? plano.pieces.find(p => p.id === "NW-02-B")!;
      const segunda = plano.pieces.find(p => p.id === "NX-05" && p.params?.crop === "lettuce" && p.position[2] > 4)
        ?? plano.pieces.find(p => p.id === "NX-05" && p.params?.crop === "lettuce")!;
      objetivo = primera;
      const bespokeRoom = buildBespokeGreenhouse({ skipMissionTrays: true });
      bespokeRoom.group.updateMatrixWorld(true);
      grupo.add(bespokeRoom.group);
      for (const [etapa, stage] of Object.entries(ETAPAS_VISIBLES)) {
        const planta = registry.build("NX-05", { crop: "lettuce", stage, seed: 1 });
        planta.position.set(...primera.position);
        planta.visible = false;
        grupo.add(planta);
        bandejas.set(etapa, planta);
      }
      const planta = registry.build("NX-05", { crop: "lettuce", stage: "sprout", seed: 2 });
      planta.position.set(...segunda.position);
      planta.visible = false;
      grupo.add(planta);
      bandejas.set("siguiente", planta);
      const datosPaseo = prepararPaseo(plano, {...objetivo,position:[primera.position[0],.07,primera.position[2]]}, bespokeRoom.colliders);
      const v = plano.views[0]!;
      listos.set(id, {
        grupo,
        paseo: datosPaseo,
        bespokeRoom,
        camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov },
      });
      performance.measure(`escenario:preparar:${id}`, { start: inicio });
      return;
    }
    const sala = await finishInSlices(buildRoomSteps(plano, registry));
    const horneada = await finishInSlices(bakeRoomAOSteps(sala.staticGroup, { samples: MUESTRAS_AO, radius: 0.85, strength: 0.62 }));
    sala.staticGroup.traverse((nodo) => { if (nodo instanceof Mesh) nodo.geometry.dispose(); });
    const cielo = new Mesh(new SphereGeometry(90, 24, 16), materials.M_sky);
    cielo.position.y = -16;
    grupo.add(cielo, horneada.group, sala.lightsGroup);
    const v = plano.views[0]!;
    listos.set(id, { grupo, camara: { posicion: new Vector3(...v.position), objetivo: new Vector3(...v.target), fov: v.fov } });
    performance.measure(`escenario:preparar:${id}`, { start: inicio });
  }

  function mostrar(id: EscenarioId, ambiente: string): void {
    const nuevo = listos.get(id);
    if (!nuevo) throw new Error(`escenario sin preparar: ${id}`);
    marcarEscena(id);
    if (!rendering) {
      rendering = createRendering(contenedor, { showStats: false });
      rendering.stats.dom.hidden = true;
    }
    const { renderer, scene, camera } = rendering;
    contenedor.classList.remove("juego__3d--oculto");
    detener ??= startLoop(contenedor, pintar);
    if (actual?.id === id && actual.ambiente === ambiente) return;
    if (actual) scene.remove(listos.get(actual.id)!.grupo);
    actual = { id, ambiente };
    // Cada sala calibra sus propios efectos antes de la primera medición.
    governor = undefined;
    // En integradas usamos MSAA nativo en el comedor sin el paso HDR de bloom.
    const { tier, preset, rendererInfo } = rendering.quality;
    comedorDirecto = id === "canteen" && (tier === "medium" || (preset === "auto" && /intel/i.test(rendererInfo)));
    tinta ??= conTinta ? new TintaSobre(grano()) : undefined;
    tinta?.clima(nuevo.exterior || nuevo.espacio ? CLIMAS_SOBRE.exterior : CLIMAS_SOBRE.sala);
    renderer.toneMapping = tinta || !rendering.quality.useComposer || comedorDirecto
      ? ACESFilmicToneMapping : NoToneMapping;
    touchCache(id, nuevo);
    evictUnusedScenes(id);
    segundosEnEspacio = 0;
    scene.add(nuevo.grupo);
    const { espacio, exterior, bespoke, bespokeRoom } = nuevo;
    rendering.ao.enabled = !espacio && rendering.quality.enableAO;
    scene.environmentIntensity = 1.0;
    // En la colonia o salas bespoke la luz y la geometría son estáticas: las sombras se calculan una vez.
    renderer.shadowMap.autoUpdate = !exterior && !bespoke && !bespokeRoom;
    renderer.shadowMap.needsUpdate = true;
    camera.near = exterior ? 0.1 : 0.05;
    camera.far = exterior ? 60000 : 550;
    camera.updateProjectionMatrix();
    if (typeof renderer.compileAsync === "function") {
      void renderer.compileAsync(scene, camera);
    }
    if (exterior) {
      const esPolar = exterior.bioma === "polar";
      terrainUniforms.biome.value = esPolar ? 1 : 0;
      terrainUniforms.useMask.value = 1;
      terrainUniforms.oxide.value.set(paletteHex("oxide"));
      terrainUniforms.shade.value.set(paletteHex(esPolar ? "oxide" : "regolithShade"));
      const presetId = esPolar
        ? "AMB-07"
        : (presets.some((p) => p.id === ambiente) ? ambiente : exterior.ambiente);
      applyEnvironment(rendering, presets.find((p) => p.id === presetId) ?? presets[3]!);
      if (esPolar) applyPolarAtmosphereCalibration(rendering);
      else if (presetId === "AMB-04") applyExteriorLightingCalibration(rendering);
      exterior.dinamica.setWeather(presetId);
      return;
    }
    if (!espacio) {
      applyInteriorCalibration(rendering, ambiente);
      if (bespoke) applyBespokeBridgeCalibration(rendering);
      else if (bespokeRoom) bespokeRoom.calibrate(rendering);
      return;
    }
    // La misma iluminación que usa la ruta /space.
    applyEnvironment(rendering, espacio.preset);
    const sol = scene.children.find((n): n is DirectionalLight => n instanceof DirectionalLight)!;
    sol.position.set(-50, 80, -32);
    sol.intensity = 8.4;
    sol.color.set(paletteHex("ice"));
    const relleno = scene.children.find((n): n is HemisphereLight => n instanceof HemisphereLight)!;
    relleno.color.set(paletteHex("offWhite"));
    relleno.groundColor.set(paletteHex("duskHalo"));
    relleno.intensity = 0.29;
    scene.fog = null;
  }

  function pintar(dt: number): void {
    if (!actual || !rendering) return;
    if (!governor) {
      const { quality, applyPixelRatio } = rendering;
      if (quality.preset === "auto") {
        const device = deviceProfile(window.matchMedia("(pointer: coarse)").matches,
          window.innerWidth, window.innerHeight, window.devicePixelRatio);
        const maximum = Math.min(device.maxPixelRatio, quality.maxPixelRatio);
        governor = createAutoResolution(maximum, applyPixelRatio);
        governor.reset();
      } else {
        governor = createResolutionGovernor(quality.maxPixelRatio,
          ratio => applyPixelRatio(comedorDirecto ? Math.min(1, ratio) : ratio),
          quality.minPixelRatio);
      }
    }
    paseo?.actualizar(dt);
    const { renderer, camera, composer } = rendering;
    const { espacio, exterior, bespoke, bespokeRoom } = listos.get(actual.id)!;
    if (bespoke) {
      bespoke.update(dt);
      interaccionesPuente?.update(dt);
    }
    if (bespokeRoom) {
      bespokeRoom.update(dt);
    }
    if (exterior) {
      camera.updateMatrixWorld();
      if (exterior.actualizar()) renderer.shadowMap.needsUpdate = true;
      if (exterior.llegada && typeof exterior.llegada.advance(dt) === "number") {
        rendering.ao.firstFrame();
      }
      exterior.dinamica.update(dt, prefersReducedMotion);
      exterior.cielo.position.copy(camera.position);
    }
    if (espacio) {
      segundosEnEspacio = Math.min(SPACE_DURATION, segundosEnEspacio + dt);
      espacio.pose(segundosEnEspacio);
    }
    renderer.info.reset();
    if (tinta) tinta.pintar(renderer, rendering.scene, camera);
    else if (comedorDirecto) renderer.render(rendering.scene, camera);
    else composer.render(dt);
    governor.update(dt);
    const callback = primerCuadro;
    primerCuadro = undefined;
    callback?.();
  }

  function ocultar(): void {
    detener?.();
    detener = undefined;
    primerCuadro = undefined;
    contenedor.classList.add("juego__3d--oculto");
  }

  return {
    ...preparacion,
    explorar(id, capa, colocar, usar, continuar, contextoPuente,guia) {
      const listo = listos.get(id);
      const datos = listo?.paseo;
      if (!datos || !rendering) throw new Error(`Sala sin estación jugable: ${id}`);
      const usaMandosCentrales = id !== "nw-15" || !contextoPuente || contextoPuente.sceneId === "c1-despertar" || !contextoPuente.sceneId.startsWith("c1-"); // only the first chapter has steps of its own on this bridge
      listo.canteen?.reset(document.documentElement.lang.startsWith("es")?"es":"en",prefersReducedMotion,continuar);
      const control = caminar(
        datos,
        rendering.camera,
        rendering.renderer.domElement,
        capa,
        usaMandosCentrales ? colocar : () => colocar(null),
        usaMandosCentrales ? usar : () => {},
        continuar,
        listo.canteen,
        guia,
      );
      paseo = control;
      interaccionesPuente?.dispose();
      if (listo.bespoke) {
        listo.bespoke.actions.setStormAlert(Boolean(contextoPuente?.stormActive || contextoPuente?.sceneId === "c1-aviso"));
      }
      interaccionesPuente = listo.bespoke
        ? listo.bespoke.attachInteractions(
          rendering.camera,
          rendering.renderer.domElement,
          capa,
          () => usaMandosCentrales && control.disponible,
          contextoPuente,
        )
        : undefined;
      return {
        get disponible() { return usaMandosCentrales && control.disponible; },
        usarObjeto:control.usarObjeto,
        activar(valor: boolean) {
          control.activar(valor);
          interaccionesPuente?.setActive(valor);
        },
        actualizar: control.actualizar,
        dispose() {
          interaccionesPuente?.dispose();
          interaccionesPuente = undefined;
          control.dispose();
          paseo = undefined;
        },
      };
    },
    ocultar,
    alPrimerCuadro(callback) { primerCuadro = callback; },
    mostrar,
    mostrarDespensa(state) {
      listos.get("canteen")?.setPantry?.(state, prefersReducedMotion);
    },
    mostrarCultivo(cultivo) {
      for (const [etapa, planta] of bandejas) {
        planta.visible = etapa === cultivo.bandeja || (etapa === "siguiente" && cultivo.siguiente === "brote");
      }
    },
    setLucesPista(encendidas) {
      for (const { exterior } of listos.values()) {
        if (!exterior) continue;
        for (const luz of exterior.lucesPista) luz.visible = encendidas;
      }
    },
    mostrarLlegadaFamilias(activa) {
      const reducido = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const id of ["colonia-final", "colonia"] as const) {
        const exterior = listos.get(id)?.exterior;
        if (!exterior?.llegada) continue;
        exterior.llegada.show(activa, reducido);
        if (rendering) {
          rendering.renderer.shadowMap.needsUpdate = true;
          rendering.ao.firstFrame();
        }
      }
    },
    vista(id, vistaId) {
      const listo = listos.get(id);
      const v = (vistaId ? listo?.vistas?.get(vistaId) : undefined) ?? listo?.camara;
      if (!v || !rendering) return;
      const { camera } = rendering;
      camera.position.copy(v.posicion);
      camera.lookAt(v.objetivo);
      camera.fov = v.fov;
      camera.updateProjectionMatrix();
    },
    dispose() {
      ocultar();
      reducedMotionQuery?.removeEventListener("change", onReducedMotionChange);
      for (const [id, item] of listos) {
        disposeListo(id, item);
      }
      listos.clear();
      if (rendering) {
        disposeEnvironmentCache(rendering.renderer);
        tinta?.dispose();
        rendering.dispose();
        rendering.renderer.domElement.remove();
      }
    },
  };
}
