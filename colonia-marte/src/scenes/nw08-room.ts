import nw08Json from "../../data/layouts/rooms/nw-08.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeLifeSupportRoom } from "./bespoke/nw08-lifesupport";
import { mountInteriorRoom } from "./room-viewer";

export function mountLifeSupportRoom(): void {
  let lifeSupport: BespokeRoomResult | undefined;
  mountInteriorRoom(nw08Json, "nw08-lifesupport-pbr-v1", [9.65, 1.76, 7.12], {
    customScene: () => {
      lifeSupport = buildBespokeLifeSupportRoom();
      return {
        group: lifeSupport.group,
        dispose: lifeSupport.dispose,
        calibrate: lifeSupport.calibrate,
      };
    },
    onFrame: (dt) => {
      lifeSupport?.update(dt);
    },
  });
}
