import { createHudGlyph, type UIHudGlyph } from "../atoms/hud-atoms";

export interface NoticeAlertParams {
  glyph: UIHudGlyph;
  title: string;
  /** What to do about it: a calm sentence, never only a warning. */
  action: string;
}

/**
 * Mustard alert (avisos/captura-alerta): a pill under the mission strip with the resource icon, a short
 * title and the action to take. The optional hint points at the gauge it talks about.
 */
export function createNoticeAlert({ glyph, title, action }: NoticeAlertParams): HTMLElement {
  const root = document.createElement("div");
  root.className = "ui-notice ui-notice--alert";
  root.setAttribute("role", "alert");
  const icon = createHudGlyph(glyph, "ui-notice__icon");
  const text = document.createElement("span");
  text.className = "ui-notice__text";
  const heading = document.createElement("b");
  heading.textContent = title;
  const line = document.createElement("span");
  line.textContent = action;
  text.append(heading, line);
  root.append(icon, text);
  return root;
}

/** Arrow plus a word, placed beside the gauge that is low (`left`/`top` in the notices layer, px). */
export function createNoticeHint(label: string, left: number, top: number): HTMLElement {
  const hint = document.createElement("span");
  hint.className = "ui-notice ui-notice--hint";
  hint.setAttribute("aria-hidden", "true");
  hint.style.left = `${Math.round(left)}px`;
  hint.style.top = `${Math.round(top)}px`;
  hint.append(createHudGlyph("back", "ui-notice__arrow"), label);
  return hint;
}
