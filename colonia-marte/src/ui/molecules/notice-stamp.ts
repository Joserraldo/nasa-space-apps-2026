import { lineIcon, STEP_ICONS } from "../atoms/line-icon";

/** Splits "¡Bien hecho!" into the text before the last word, the word, and its closing marks. */
export function splitAccent(title: string): { lead: string; accent: string; tail: string } {
  const match = /^(.*\s)(\S+?)([!.?]*)$/.exec(title);
  return match ? { lead: match[1]!, accent: match[2]!, tail: match[3]! } : { lead: "", accent: title, tail: "" };
}

/**
 * "Well done" stamp (avisos/captura-bien): mustard ring with a check, the title with its last word in
 * mustard, and a pill that says what was achieved. It never dims the scene beyond a soft local veil.
 */
export function createNoticeStamp(title: string, detail: string): HTMLElement {
  const root = document.createElement("div");
  root.className = "ui-notice ui-notice--stamp";
  root.setAttribute("role", "status");
  root.setAttribute("aria-live", "polite");
  const ring = document.createElement("span");
  ring.className = "ui-notice__ring";
  ring.append(lineIcon(STEP_ICONS.done));
  const heading = document.createElement("b");
  const { lead, accent, tail } = splitAccent(title);
  const word = document.createElement("em");
  word.textContent = accent;
  heading.append(lead, ...(lead ? [word] : [accent]), tail);
  root.append(ring, heading);
  if (detail) {
    const pill = document.createElement("span");
    pill.className = "ui-notice__pill";
    pill.textContent = detail;
    root.append(pill);
  }
  return root;
}
