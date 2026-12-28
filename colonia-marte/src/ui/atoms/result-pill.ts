import { lineIcon } from "./line-icon";

export interface ResultPillParams {
  label: string;
  /** "main" is the dark pill with the mustard ring; "quiet" is the outlined paper pill. */
  variant: "main" | "quiet";
  /** Line icon paths (24x24) shown in a round dot before the label. */
  icon?: string;
  onClick: () => void;
}

/** Pill button of the chapter result (60 px tall, 44 px minimum target). */
export function createResultPill({ label, variant, icon, onClick }: ResultPillParams): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `ui-result-pill ui-result-pill--${variant}`;
  if (icon) {
    const dot = document.createElement("span");
    dot.className = "ui-result-pill__dot";
    dot.append(lineIcon(icon));
    button.append(dot);
  }
  const text = document.createElement("span");
  text.className = "ui-result-pill__label";
  text.textContent = label;
  button.append(text);
  button.addEventListener("click", onClick);
  return button;
}
