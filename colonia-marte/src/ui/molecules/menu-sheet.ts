import { voiceText } from "../atoms/hud-atoms";

export type MenuSheetKind = "pause" | "settings" | "exit";

export interface MenuSheetParams {
  kind: MenuSheetKind;
  /** Accessible name when the sheet has no visible heading of its own. */
  label?: string;
  alert?: boolean;
}

/** Cream paper sheet with the three printed stripes (UI v2 menus). A native modal dialog. */
export function createMenuSheet({ kind, label, alert = false }: MenuSheetParams) {
  const dialog = document.createElement("dialog");
  dialog.className = `ui-v2-sheet ui-v2-sheet--${kind}`;
  if (label) dialog.setAttribute("aria-label", label);
  if (alert) dialog.setAttribute("role", "alertdialog");
  const stripes = document.createElement("span");
  stripes.className = "ui-v2-sheet__stripes";
  stripes.setAttribute("aria-hidden", "true");
  dialog.append(stripes);
  return dialog;
}

let nextTitle = 0;

/** "/TITLE" in Unbounded with the rust slash, plus an optional small overline on the right. */
export function createSheetHead(title: string, over?: string) {
  const head = document.createElement("header");
  head.className = "ui-v2-sheet__head";
  const heading = document.createElement("h1");
  heading.className = "ui-v2-sheet__title";
  heading.id = `ui-v2-title-${++nextTitle}`;
  const slash = document.createElement("b");
  slash.setAttribute("aria-hidden", "true");
  slash.textContent = "/";
  heading.append(slash, voiceText("span", "ui-v2-sheet__title-text", title));
  head.append(heading);
  if (over) head.append(voiceText("span", "ui-v2-sheet__over", over));
  return { head, heading };
}
