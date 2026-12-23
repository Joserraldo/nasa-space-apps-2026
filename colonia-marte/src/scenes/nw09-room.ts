import nw09Json from "../../data/layouts/rooms/nw-09.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeEnergyRoom } from "./bespoke/nw09-energy";
import { mountInteriorRoom } from "./room-viewer";

export function mountEnergyRoom(): void {
  let energy: BespokeRoomResult | undefined;
  mountInteriorRoom(nw09Json, "nw09-energy-pbr-v1", [9.45, 1.74, 7.12], {
    customScene: () => {
      energy = buildBespokeEnergyRoom();
      return {
        group: energy.group,
        dispose: energy.dispose,
        calibrate: energy.calibrate,
      };
    },
    onFrame: (dt) => {
      energy?.update(dt);
    },
  });
}
