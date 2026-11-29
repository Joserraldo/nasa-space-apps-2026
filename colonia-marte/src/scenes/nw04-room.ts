import nw04Json from "../../data/layouts/rooms/nw-04.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountHangarRoom(): void {
  mountInteriorRoom(nw04Json, "nw04-hangar-ao-v8", [7.75, 1.65, 13.80], 0.52);
}
