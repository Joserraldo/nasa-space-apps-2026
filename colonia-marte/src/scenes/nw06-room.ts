import nw06Json from "../../data/layouts/rooms/nw-06.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeEvaRoom } from "./bespoke/nw06-eva";
import { mountInteriorRoom } from "./room-viewer";

export function mountEvaRoom(): void {
  let eva: BespokeRoomResult | undefined;
  mountInteriorRoom(nw06Json, "nw06-eva-pbr-v1", [5.05, 1.62, 8.85], {
    customScene: () => {
      eva = buildBespokeEvaRoom();
      return {
        group: eva.group,
        dispose: eva.dispose,
        calibrate: eva.calibrate,
      };
    },
    onFrame: (dt) => {
      eva?.update(dt);
    },
  });
}
