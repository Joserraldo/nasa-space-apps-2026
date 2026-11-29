import nw03Json from "../../data/layouts/rooms/nw-03.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountGarageRoom(): void {
  mountInteriorRoom(nw03Json, "nw03-garage-ao-v6", [7.0, 1.5, 10.2], 0.65);
}
