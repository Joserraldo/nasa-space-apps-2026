import nw06Json from "../../data/layouts/rooms/nw-06.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountEvaRoom(): void {
  mountInteriorRoom(nw06Json, "nw06-eva-ao-v7", [4.0, 1.5, 8.2], 0.74);
}
