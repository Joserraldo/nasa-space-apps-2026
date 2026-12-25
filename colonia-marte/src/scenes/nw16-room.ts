import nw16Json from "../../data/layouts/rooms/nw-16.json";
import { createProductionRegistry } from "../kit/pieces";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeShipCommonRoom } from "./bespoke/nw16-common";
import { mountInteriorRoom } from "./room-viewer";

export function mountShipCommonRoom(): void {
  let common: BespokeRoomResult | undefined;
  mountInteriorRoom(nw16Json, "nw16-common-pbr-v1", [5.5, 1.5, 9.6], {
    customScene: () => {
      const registry = createProductionRegistry();
      common = buildBespokeShipCommonRoom(registry);
      return {
        group: common.group,
        dispose: common.dispose,
        calibrate: common.calibrate,
      };
    },
    onFrame: (dt) => {
      common?.update(dt);
    },
  });
}
