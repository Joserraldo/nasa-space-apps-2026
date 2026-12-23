import nw02Json from "../../data/layouts/rooms/nw-02.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeGreenhouse } from "./bespoke/nw02-greenhouse";
import { mountInteriorRoom } from "./room-viewer";

export function mountGreenhouseRoom(): void {
  let greenhouse: BespokeRoomResult | undefined;
  mountInteriorRoom(nw02Json, "nw02-greenhouse-pbr-v1", [10.15, 1.72, 7.25], {
    customScene: () => {
      greenhouse = buildBespokeGreenhouse({ skipMissionTrays: false });
      return {
        group: greenhouse.group,
        dispose: greenhouse.dispose,
        calibrate: greenhouse.calibrate,
      };
    },
    onFrame: (dt) => {
      greenhouse?.update(dt);
    },
  });
}
