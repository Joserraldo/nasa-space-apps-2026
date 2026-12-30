import nw19Json from "../../data/layouts/rooms/nw-19.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokePolarStationRoom } from "./bespoke/nw19-polar";
import { mountInteriorRoom } from "./room-viewer";

export function mountPolarStationRoom(): void {
  let polar: BespokeRoomResult | undefined;
  mountInteriorRoom(nw19Json, "nw19-polar-pbr-v1", [4.65, 1.80, 8.70], {
    customScene: () => {
      polar = buildBespokePolarStationRoom();
      return {
        group: polar.group,
        dispose: polar.dispose,
        calibrate: polar.calibrate,
      };
    },
    onFrame: (dt) => {
      polar?.update(dt);
    },
  });
}
