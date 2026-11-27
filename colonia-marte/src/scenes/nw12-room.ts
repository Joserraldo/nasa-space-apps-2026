import nw12Json from "../../data/layouts/rooms/nw-12.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountCommandRoom(): void {
  mountInteriorRoom(nw12Json, "nw12-command-ao-v1", [8.8, 1.5, 6.2]);
}
