import nw12Json from "../../data/layouts/rooms/nw-12.json";
import { createProductionRegistry } from "../kit/pieces";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeCommandCenter } from "./bespoke/nw12-command";
import { mountInteriorRoom } from "./room-viewer";

export function mountCommandRoom(): void {
  let command: BespokeRoomResult | undefined;
  mountInteriorRoom(nw12Json, "nw12-command-pbr-v1", [10.45, 1.78, 7.25], {
    customScene: () => {
      const registry = createProductionRegistry();
      command = buildBespokeCommandCenter(registry);
      return {
        group: command.group,
        dispose: command.dispose,
        calibrate: command.calibrate,
      };
    },
    onFrame: (dt) => {
      command?.update(dt);
    },
  });
}
