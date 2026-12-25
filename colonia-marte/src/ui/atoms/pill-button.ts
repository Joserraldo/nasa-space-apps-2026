import { INICIO_ICONS } from "./inicio-icons";
import { lineIcon } from "./line-icon";

export interface PillButtonParams {
  label: string;
  icon?: keyof typeof INICIO_ICONS;
  variant?: "main" | "ghost";
  className?: string;
  /** Small second line of text at the end of the pill (for example the saved chapter). */
  note?: string;
  onClick?: () => void;
}

/** Printed pill of the UI v2 start screens: round icon dot, uppercase label, optional note. */
export function createPillButton({
  label,
  icon,
  variant,
  className,
  note,
  onClick,
}: PillButtonParams): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = ["ui-pill", variant && `ui-pill--${variant}`, className].filter(Boolean).join(" ");
  if (icon) {
    const dot = document.createElement("span");
    dot.className = "ui-pill__dot";
    dot.append(lineIcon(INICIO_ICONS[icon]));
    button.append(dot);
  }
  const text = document.createElement("span");
  text.className = "ui-pill__label";
  text.textContent = label;
  button.append(text);
  if (note) {
    const small = document.createElement("small");
    small.className = "ui-pill__note";
    small.textContent = note;
    button.append(small);
  }
  if (onClick) button.addEventListener("click", onClick);
  return button;
}
