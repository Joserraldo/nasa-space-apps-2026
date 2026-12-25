import nw18Json from "../../data/layouts/rooms/nw-18.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeSatelliteBay } from "./bespoke/nw18-satellite";
import { mountInteriorRoom } from "./room-viewer";

export function mountSatelliteBayRoom(): void {
  let bay: BespokeRoomResult | undefined;
  mountInteriorRoom(nw18Json, "nw18-satbay-pbr-v1", [6.00, 1.82, 10.15], {
    customScene: () => {
      bay = buildBespokeSatelliteBay();
      return {
        group: bay.group,
        dispose: bay.dispose,
        calibrate: bay.calibrate,
      };
    },
    onFrame: (dt) => {
      bay?.update(dt);
    },
  });
}
