import nw04Json from "../../data/layouts/rooms/nw-04.json";
import { createProductionRegistry } from "../kit/pieces";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeHangarRoom } from "./bespoke/nw04-hangar";
import { mountInteriorRoom } from "./room-viewer";

export function mountHangarRoom(): void {
  let hangar: BespokeRoomResult | undefined;
  mountInteriorRoom(nw04Json, "nw04-hangar-pbr-v1", [7.75, 2.75, 15.25], {
    customScene: () => {
      const registry = createProductionRegistry();
      hangar = buildBespokeHangarRoom(registry);
      return {
        group: hangar.group,
        dispose: hangar.dispose,
        calibrate: hangar.calibrate,
      };
    },
    onFrame: (dt) => {
      hangar?.update(dt);
    },
  });
}
