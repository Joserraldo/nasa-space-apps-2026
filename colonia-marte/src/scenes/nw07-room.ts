import nw07Json from "../../data/layouts/rooms/nw-07.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountInfirmaryRoom(): void {
  mountInteriorRoom(nw07Json, "nw07-medbay-ao-v3", [5.45, 1.78, 9.25], 0.68);
}
