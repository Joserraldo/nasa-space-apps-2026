import nw10Json from "../../data/layouts/rooms/nw-10.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeScienceLabRoom } from "./bespoke/nw10-lab";
import { mountInteriorRoom } from "./room-viewer";

export function mountLabRoom(): void {
  let lab: BespokeRoomResult | undefined;
  mountInteriorRoom(nw10Json, "nw10-lab-pbr-v1", [6.45, 1.88, 11.1], {
    customScene: () => {
      lab = buildBespokeScienceLabRoom();
      return {
        group: lab.group,
        dispose: lab.dispose,
        calibrate: lab.calibrate,
      };
    },
    onFrame: (dt) => {
      lab?.update(dt);
    },
  });
}
