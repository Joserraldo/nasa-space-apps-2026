import nw17Json from "../../data/layouts/rooms/nw-17.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeShipStormShelter } from "./bespoke/nw17-shelter";
import { mountInteriorRoom } from "./room-viewer";

export function mountShipShelterRoom(): void {
  let shelter: BespokeRoomResult | undefined;
  mountInteriorRoom(nw17Json, "nw17-shelter-pbr-v1", [3.0, 1.5, 5.8], {
    customScene: () => {
      shelter = buildBespokeShipStormShelter();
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
