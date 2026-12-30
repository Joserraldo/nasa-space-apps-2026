import nw14Json from "../../data/layouts/rooms/nw-14.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeColonyStormShelter } from "./bespoke/nw14-shelter";
import { mountInteriorRoom } from "./room-viewer";

export function mountShelterRoom(): void {
  let shelter: BespokeRoomResult | undefined;
  mountInteriorRoom(nw14Json, "nw14-shelter-pbr-v1", [4.65, 1.56, 5.32], {
    customScene: () => {
      shelter = buildBespokeColonyStormShelter();
      return {
        group: shelter.group,
        dispose: shelter.dispose,
        calibrate: shelter.calibrate,
      };
    },
    onFrame: (dt) => {
      shelter?.update(dt);
    },
  });
}
