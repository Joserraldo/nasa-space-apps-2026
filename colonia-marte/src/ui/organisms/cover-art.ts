import { createIllustration } from "../atoms/illustration";
import "./cover-art.css";

export function createCoverArt(): HTMLElement {
  const art = document.createElement("div");
  art.className = "ui-cover-art";
  art.setAttribute("aria-hidden", "true");
  const player = createIllustration("cover-player");
  player.className = "ui-cover-art__player";
  art.append(createIllustration("cover-background"), player);
  return art;
}
