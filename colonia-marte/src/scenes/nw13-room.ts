import nw13Json from "../../data/layouts/rooms/nw-13.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeCommsRoom } from "./bespoke/nw13-comms";
import { mountInteriorRoom } from "./room-viewer";

export function mountCommsRoom(): void {
  let comms: BespokeRoomResult | undefined;
  mountInteriorRoom(nw13Json, "nw13-comms-pbr-v1", [9.45, 1.72, 7.15], {
    customScene: () => {
      comms = buildBespokeCommsRoom();
      return {
        group: comms.group,
        dispose: comms.dispose,
        calibrate: comms.calibrate,
      };
    },
    onFrame: (dt) => {
      comms?.update(dt);
    },
  });
}
