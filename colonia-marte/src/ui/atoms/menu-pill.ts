import { voiceText } from "./hud-atoms";
import { menuIcon, type MenuIconName } from "./menu-icons";

export interface MenuPillParams {
  label: string;
  icon?: MenuIconName;
  /** The main action: navy fill with a mustard ring. */
  main?: boolean;
  voiceLine?: string;
}

/** Astro Bot style pill (UI v2 pause and settings): round icon dot on the left, printed label, 64 px tall. */
export function createMenuPill({ label, icon, main = false, voiceLine = label }: MenuPillParams): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = main ? "ui-v2-pill ui-v2-pill--main" : "ui-v2-pill";
  button.dataset.voiceLine = voiceLine;
  if (icon) {
    const dot = document.createElement("span");
    dot.className = "ui-v2-pill__dot";
    dot.append(menuIcon(icon));
    button.append(dot);
  }
  button.append(voiceText("span", "ui-v2-pill__label", label, voiceLine));
  return button;
}
