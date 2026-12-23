import nw15Json from "../../data/layouts/rooms/nw-15.json";
import { applyBespokeBridgeCalibration, buildBespokeBridge, type BespokeBridgeResult } from "./bridge";
import { mountInteriorRoom } from "./room-viewer";

export function mountBridgeRoom(): void {
  let bridge: BespokeBridgeResult | undefined;
  mountInteriorRoom(nw15Json, "nw15-bridge-pbr-v2", [6.0, 1.54, 5.65], {
    customScene: () => {
      bridge = buildBespokeBridge();
      return {
        group: bridge.group,
        dispose: bridge.dispose,
        calibrate: applyBespokeBridgeCalibration,
      };
    },
    onFrame: (dt) => {
      bridge?.update(dt);
    },
  });
}
