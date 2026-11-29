import type { PieceRegistry } from "../../registry";
import { registerAirlockArchitecture } from "./airlock-arch";
import { registerExtraStationArchitecture } from "./architecture-extra";
import { registerAtriumBriefingDiningPieces } from "./atrium-briefing-dining";
import { registerBridgePieces } from "./bridge-pieces";
import { registerCanteenPieces } from "./canteen";
import { registerCanteenProps } from "./canteen-props";
import { registerColonySystemPieces } from "./colony-systems";
import { registerCommsRoomPieces } from "./comms-room";
import { registerControlFurniture } from "./control-furniture";
import { registerEvaGearPieces } from "./eva-gear";
import { registerGaragePieces } from "./garage-pieces";
import { registerGreenhousePieces } from "./greenhouse-pieces";
import { registerGymEntertainmentPieces } from "./gym-entertainment";
import { registerHangarPieces } from "./hangar-pieces";
import { registerHydroponicPieces } from "./hydroponics";
import { registerLabPieces } from "./lab-pieces";
import { registerLivingUtilitiesPieces } from "./living-utilities";
import { registerPendingRoomPieces } from "./pending-rooms";
import { registerShipCommonPieces } from "./ship-common";
import { registerShipShelterPieces } from "./ship-shelter";
import { registerShelterPieces } from "./shelter-pieces";
import { registerStationPortals } from "./portals";
import { registerStationProps } from "./props";
import { registerStationSlabs } from "./slabs";
import { registerTechAndAirlockPieces } from "./tech-rooms";
import { registerStationWalls } from "./walls";

/**
 * WS4 interior pieces (ST-*, DN-*, PR-*, CR-*, CF-*, NW-*, NX-05). Each family lives in
 * its own module in this folder and is registered from here.
 */
export function registerStationPieces(registry: PieceRegistry): void {
  registerStationWalls(registry);
  registerAirlockArchitecture(registry);
  registerExtraStationArchitecture(registry);
  registerStationPortals(registry);
  registerStationSlabs(registry);
  registerBridgePieces(registry);
  registerCanteenPieces(registry);
  registerCanteenProps(registry);
  registerColonySystemPieces(registry);
  registerCommsRoomPieces(registry);
  registerControlFurniture(registry);
  registerEvaGearPieces(registry);
  registerGaragePieces(registry);
  registerGreenhousePieces(registry);
  registerHangarPieces(registry);
  registerShipCommonPieces(registry);
  registerShipShelterPieces(registry);
  registerShelterPieces(registry);
  registerStationProps(registry);
  registerTechAndAirlockPieces(registry);
  registerHydroponicPieces(registry);
  registerLabPieces(registry);
  registerPendingRoomPieces(registry);
  registerAtriumBriefingDiningPieces(registry);
  registerGymEntertainmentPieces(registry);
  registerLivingUtilitiesPieces(registry);
}
