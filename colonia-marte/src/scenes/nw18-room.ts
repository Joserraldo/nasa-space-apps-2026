import nw18Json from "../../data/layouts/rooms/nw-18.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountSatelliteBayRoom(): void {
  mountInteriorRoom(nw18Json, "nw18-satbay-ao-v8", [6.00, 1.82, 10.15], 0.68);
}
