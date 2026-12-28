import nw03Json from "../../data/layouts/rooms/nw-03.json";
import { createProductionRegistry } from "../kit/pieces";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeGarageRoom } from "./bespoke/nw03-garage";
import { mountInteriorRoom } from "./room-viewer";

export function mountGarageRoom(): void {
  let garage: BespokeRoomResult | undefined;
  mountInteriorRoom(nw03Json, "nw03-garage-pbr-v1", [6.25, 2.15, 11.45], {
    customScene: () => {
      const registry = createProductionRegistry();
      garage = buildBespokeGarageRoom(registry);
      return {
        group: garage.group,
        dispose: garage.dispose,
        calibrate: garage.calibrate,
      };
    },
    onFrame: (dt) => {
      garage?.update(dt);
    },
  });
}
