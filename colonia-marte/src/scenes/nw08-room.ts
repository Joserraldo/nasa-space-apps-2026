import nw08Json from "../../data/layouts/rooms/nw-08.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountLifeSupportRoom(): void {
  mountInteriorRoom(nw08Json, "nw08-lifesupport-ao-v4", [8.8, 1.5, 6.2]);
}
