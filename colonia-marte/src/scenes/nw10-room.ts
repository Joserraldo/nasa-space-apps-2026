import nw10Json from "../../data/layouts/rooms/nw-10.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountLabRoom(): void {
  mountInteriorRoom(nw10Json, "nw10-lab-ao-v5", [6.0, 1.65, 9.85], 0.62);
}
