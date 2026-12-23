import nw07Json from "../../data/layouts/rooms/nw-07.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeInfirmaryRoom } from "./bespoke/nw07-infirmary";
import { mountInteriorRoom } from "./room-viewer";

export function mountInfirmaryRoom(): void {
  let infirmary: BespokeRoomResult | undefined;
  mountInteriorRoom(nw07Json, "nw07-infirmary-pbr-v1", [5.45, 1.78, 9.25], {
    customScene: () => {
      infirmary = buildBespokeInfirmaryRoom();
      return {
        group: infirmary.group,
        dispose: infirmary.dispose,
        calibrate: infirmary.calibrate,
      };
    },
    onFrame: (dt) => {
      infirmary?.update(dt);
    },
  });
}
