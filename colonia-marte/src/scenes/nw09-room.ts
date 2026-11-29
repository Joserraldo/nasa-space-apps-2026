import nw09Json from "../../data/layouts/rooms/nw-09.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountEnergyRoom(): void {
  mountInteriorRoom(nw09Json, "nw09-energy-ao-v1", [8.8, 1.5, 6.2]);
}
