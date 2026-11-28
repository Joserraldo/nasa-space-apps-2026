import nw19Json from "../../data/layouts/rooms/nw-19.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountPolarStationRoom(): void {
  mountInteriorRoom(nw19Json, "nw19-polar-ao-v5", [4.65, 1.80, 8.70], 0.78);
}
