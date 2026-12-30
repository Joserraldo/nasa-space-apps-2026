import nw05Json from "../../data/layouts/rooms/nw-05.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeAirlockRoom } from "./bespoke/nw05-airlock";
import { mountInteriorRoom } from "./room-viewer";

export function mountAirlockRoom(): void {
  let airlock: BespokeRoomResult | undefined;
  mountInteriorRoom(nw05Json, "nw05-airlock-pbr-v1", [4.55, 1.50, 7.35], {
    customScene: () => {
      airlock = buildBespokeAirlockRoom();
      return {
        group: airlock.group,
        dispose: airlock.dispose,
        calibrate: airlock.calibrate,
      };
    },
    onFrame: (dt) => {
      airlock?.update(dt);
    },
  });
}
