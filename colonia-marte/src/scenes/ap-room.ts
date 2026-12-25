import apJson from "../../data/layouts/rooms/ap.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeOwnCabinRoom } from "./bespoke/ap-cabin";
import { mountInteriorRoom } from "./room-viewer";

export function mountOwnRoom(): void {
  let cabin: BespokeRoomResult | undefined;
  mountInteriorRoom(apJson, "ap-cabin-pbr-v1", [3.35, 1.44, 7.35], {
    customScene: () => {
      cabin = buildBespokeOwnCabinRoom();
      return {
        group: cabin.group,
        dispose: cabin.dispose,
        calibrate: cabin.calibrate,
      };
    },
    onFrame: (dt) => {
      cabin?.update(dt);
    },
  });
}
