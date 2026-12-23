import nw01Json from "../../data/layouts/rooms/nw-01.json";
import type { BespokeRoomResult } from "./bespoke/geometry";
import { buildBespokeServerRoom } from "./bespoke/nw01-server";
import { mountInteriorRoom } from "./room-viewer";

export function mountServerRoom(): void {
  let server: BespokeRoomResult | undefined;
  mountInteriorRoom(nw01Json, "nw01-server-pbr-v1", [9.25, 1.68, 7.25], {
    customScene: () => {
      server = buildBespokeServerRoom();
      return {
        group: server.group,
        dispose: server.dispose,
        calibrate: server.calibrate,
      };
    },
    onFrame: (dt) => {
      server?.update(dt);
    },
  });
}
