import { createHudGlyph, voiceText, type UIHudGlyph } from "../atoms/hud-atoms";
import "./decision-card.css";

/** What an option does to the gauges, as the game states it (already worded and translated). */
export interface DecisionEffect {
  label: string;
}

export interface DecisionCardParams {
  /** Position among the options, 0-based: printed as a faint big number in the corner. */
  index: number;
  id: string;
  glyph: UIHudGlyph | "none";
  label: string;
  voiceLine: string;
  effects?: readonly DecisionEffect[];
}

/** The card shows at most this many effect lines; the full list stays in the accessible description. */
const VISIBLE_LINES = 2;

/**
 * Decision card (dialogo-sw/captura-04): cream printed paper with the three stripes, a round icon, the
 * option name in print type and a short subtitle that says what it does. It keeps the `ui-hud-reply`
 * contract (icon, label, voice line) so the dialogue and the tests treat it as any other reply.
 */
export function createDecisionCard({
  index,
  id,
  glyph,
  label,
  voiceLine,
  effects = [],
}: DecisionCardParams): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-hud-reply ui-decision";
  button.dataset.voiceLine = voiceLine;
  const number = document.createElement("span");
  number.className = "ui-decision__num";
  number.setAttribute("aria-hidden", "true");
  number.textContent = String(index + 1);
  button.append(number);
  if (glyph !== "none") button.append(createHudGlyph(glyph, "ui-hud-reply__glyph"));
  button.append(voiceText("span", "ui-hud-reply__label", label, voiceLine));
  if (effects.length) {
    const sub = document.createElement("span");
    sub.className = "ui-hud-reply__sub";
    sub.setAttribute("aria-hidden", "true");
    for (const effect of effects.slice(0, VISIBLE_LINES)) {
      const line = document.createElement("span");
      line.textContent = effect.label;
      sub.append(line);
    }
    const details = document.createElement("span");
    details.className = "ui-hud-reply__comparison";
    details.id = `reply-details-${id}`;
    details.hidden = true;
    details.textContent = effects.map(effect => effect.label).join(". ");
    button.setAttribute("aria-describedby", details.id);
    button.append(sub, details);
  }
  return button;
}
