import { voiceText } from "../atoms/hud-atoms";
import { menuIcon, type MenuIconName } from "../atoms/menu-icons";

export interface SettingsRowParams {
  id: string;
  icon: MenuIconName;
  label: string;
  /** Builds the control; it receives the id of the label so it can name itself. */
  control: (labelId: string) => HTMLElement;
  /** Called when the row gets focus or the pointer, so the explaining panel follows it. */
  onActive: () => void;
}

/** One settings row: round icon, printed label, control. At least 64 px tall; the whole row is the target. */
export function createSettingsRow({ id, icon, label, control, onActive }: SettingsRowParams) {
  const root = document.createElement("div");
  root.className = "ui-v2-row";
  root.dataset.row = id;
  const ring = document.createElement("span");
  ring.className = "ui-v2-row__icon";
  ring.append(menuIcon(icon));
  const name = voiceText("b", "ui-v2-row__label", label);
  name.id = `ui-v2-row-${id}`;
  const widget = control(name.id);
  root.append(ring, name, widget);
  root.addEventListener("focusin", onActive);
  root.addEventListener("pointerenter", onActive);
  // A switch row toggles from anywhere on the row: the 40 px switch is small for a child's thumb.
  root.addEventListener("click", event => {
    if (widget.getAttribute("role") === "switch" && !widget.contains(event.target as Node)) widget.click();
  });
  return { root, widget };
}
