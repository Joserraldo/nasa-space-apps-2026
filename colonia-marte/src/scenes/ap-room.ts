import apJson from "../../data/layouts/rooms/ap.json";
import { mountInteriorRoom } from "./room-viewer";

export function mountOwnRoom(): void {
  mountInteriorRoom(apJson, "ap-ownroom-ao-v6", [3.35, 1.44, 7.35], 0.72);
}
