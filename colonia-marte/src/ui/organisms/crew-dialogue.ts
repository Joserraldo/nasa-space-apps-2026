import { createHudFrame, createHudGlyph, createHudReplay, hudFrameContent, voiceText, type UIHudGlyph } from "../atoms/hud-atoms";
import { uiText, type UIStrings } from "../i18n";
import type { UIRegistry } from "../registry";
import { asRecord, pickEnum, pickString } from "../types";

/**
 * Crew dialogue (UI v3, second version). Follows María Paula's reference: one horizontal bar with cut
 * corners, the portrait on the panel (no card of its own), a divider, the name in the speaker's accent,
 * one short line, and two or three outlined replies led by a large icon (kids read icons first: R1, R6, R9).
 */

const REPLY_GLYPHS = ["next", "wrench", "soup", "robot", "play", "gear", "home", "map", "objective", "battery", "solar", "water", "air", "shield", "tap", "iris",
  "sound", "minus", "plus", "back", "none"] as const;

// --- Reply molecule -------------------------------------------------------------------------
export interface UIHudReplyParams { glyph: (typeof REPLY_GLYPHS)[number]; label: string; voiceLine: string }
export function parseHudReplyParams(input: unknown): UIHudReplyParams {
  const rec = asRecord(input);
  const label = pickString(rec.label, "Help Tess", "label");
  return { glyph: pickEnum(rec.glyph, REPLY_GLYPHS, "wrench", "glyph"), label, voiceLine: pickString(rec.voiceLine, label, "voiceLine") };
}
export function createHudReply(params: Partial<UIHudReplyParams> = {}): HTMLButtonElement {
  const parsed = parseHudReplyParams(params);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-hud-reply";
  button.dataset.voiceLine = parsed.voiceLine;
  if (parsed.glyph !== "none") button.append(createHudGlyph(parsed.glyph, "ui-hud-reply__glyph"));
  button.append(voiceText("span", "ui-hud-reply__label", parsed.label, parsed.voiceLine));
  return button;
}

export interface CrewSpeaker { id: string; name: string; role: string; portrait: string; accent: string }
export interface ReplyEffect {
  glyph: UIHudGlyph;
  label: string;
  shortLabel: string;
  direction: "gain" | "loss";
  timing: "now" | "later";
  amount?: number;
}
export interface CrewDialogueState {
  speaker: CrewSpeaker;
  line: string;
  voiceLine: string;
  replies: { id: string; label: string; glyph: UIHudReplyParams["glyph"]; voiceLine: string;
    comparison?: ReplyEffect[] }[];
}
interface CrewDialogueOptions {
  onNextPage?: () => void;
  onReplay?: (line: string) => void;
  initialPage?: number;
  managesReplyAudio?: boolean;
  compactEffects?: boolean;
  laterLabel?: string;
  source?: string;
}

/**
 * Split a line into pages a 7-10 year old can read at a glance (R1): whole sentences only, at most two
 * per page and about `maxChars` characters. A single very long sentence keeps its own page.
 */
export function paginateLine(text: string, maxChars = 96): string[] {
  const sentences = (text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) ?? [text]).map(t => t.trim()).filter(Boolean);
  const pages: string[] = [];
  let page: string[] = [];
  for (const sentence of sentences) {
    const candidate = [...page, sentence].join(" ");
    if (page.length && (page.length >= 2 || candidate.length > maxChars)) { pages.push(page.join(" ")); page = []; }
    page.push(sentence);
  }
  if (page.length) pages.push(page.join(" "));
  return pages.length ? pages : [text];
}

function effectChip(effect: ReplyEffect): HTMLElement {
  const chip = document.createElement("span");
  chip.className = "ui-hud-reply__chip";
  chip.dataset.direction = effect.direction;
  chip.setAttribute("aria-hidden", "true");
  const sign = effect.direction === "gain" ? "+" : "−";
  chip.append(createHudGlyph(effect.glyph === "battery" ? "power" : effect.glyph, "ui-hud-reply__effect-icon"),
    `${sign}${effect.amount === undefined ? "" : `${effect.amount} `}${effect.shortLabel}`);
  return chip;
}

function appendEffects(button: HTMLButtonElement, id: string, effects: ReplyEffect[], laterLabel?: string): void {
  const label = button.querySelector(".ui-hud-reply__label")!;
  const content = document.createElement("span");
  content.className = "ui-hud-reply__content";
  const details = document.createElement("span");
  details.className = "ui-hud-reply__comparison";
  details.id = `reply-details-${id}`;
  button.setAttribute("aria-describedby", details.id);
  content.append(label);
  if (laterLabel) {
    details.hidden = true;
    details.textContent = effects.map(effect => effect.label).join(". ");
    for (const timing of ["now", "later"] as const) {
      const chips = effects.filter(effect => effect.timing === timing).map(effectChip);
      if (!chips.length) continue;
      const row = document.createElement("span");
      row.className = "ui-hud-reply__chips";
      row.setAttribute("aria-hidden", "true");
      if (timing === "later") row.append(voiceText("span", "ui-hud-reply__later", laterLabel));
      row.append(...chips);
      content.append(row);
    }
  } else {
    button.setAttribute("aria-label", label.textContent!);
    details.append(...effects.map(({ glyph, label }) => {
      const item = voiceText("span", "ui-hud-reply__effect", label);
      item.prepend(createHudGlyph(glyph, "ui-hud-reply__effect-icon"));
      return item;
    }));
  }
  content.append(details);
  button.append(content);
}

export function createCrewDialogue(state: CrewDialogueState, onReply: (id: string, event: MouseEvent) => void = () => {}, strings?: UIStrings, options: CrewDialogueOptions = {}) {
  const text = uiText(strings);
  const popup = state.replies.length === 1 && !state.replies[0].comparison?.length;
  const root = document.createElement("section");
  root.className = "ui-crew-dialogue";
  if (options.compactEffects) root.classList.add("ui-crew-dialogue--module");
  if (popup) {
    root.classList.add("ui-crew-dialogue--popup");
    root.dataset.ui = "crew-popup";
    root.dataset.hablante = state.speaker.id;
  }
  root.setAttribute("role", popup ? "region" : "dialog");
  root.setAttribute("aria-label", text("componente.dialogo.habla", { name: state.speaker.name }));
  root.style.setProperty("--speaker-accent", state.speaker.accent);

  const panel = createHudFrame({ corner: popup ? "top-right" : "octagon", double: !popup, detail: false });
  panel.classList.add("ui-crew-dialogue__panel");
  if (popup) panel.dataset.ui = "crew-panel";

  const portrait = document.createElement("div");
  portrait.className = "ui-crew-dialogue__portrait";
  const image = document.createElement("img");
  image.className = "ui-crew-dialogue__image";
  image.src = state.speaker.portrait;
  image.alt = `${state.speaker.name}, ${state.speaker.role}`;
  image.width = 512; image.height = 512;
  image.decoding = "async";
  portrait.append(image);

  const body = document.createElement("div");
  body.className = "ui-crew-dialogue__body";
  if (popup) {
    body.tabIndex = 0;
    body.dataset.ui = "crew-body";
  }
  const head = document.createElement("header");
  head.className = "ui-crew-dialogue__head";
  if (popup) body.append(voiceText("p", "ui-crew-dialogue__message", text("componente.hud.mensaje")));
  const speakerName = voiceText("strong", "ui-crew-dialogue__name", state.speaker.name);
  if (popup) speakerName.dataset.ui = "crew-speaker";
  head.append(speakerName, voiceText("span", "ui-crew-dialogue__role", state.speaker.role));
  // Long lines are paged (whole sentences, at most two per page); each sentence sits on its own line.
  const pages = paginateLine(state.line);
  const line = voiceText("p", "ui-crew-dialogue__line", "", pages[0]);
  if (popup) line.dataset.ui = "crew-line";
  line.setAttribute("aria-live", "polite");
  if (options.onReplay) {
    const replay = createHudReplay(text("componente.dialogo.repetir"), () => options.onReplay?.(line.dataset.voiceLine!));
    if (popup) replay.dataset.ui = "crew-replay";
    (popup ? portrait : head).append(replay);
  }
  const renderPage = (index: number) => {
    line.replaceChildren();
    line.dataset.voiceLine = pages.length === 1 ? state.voiceLine || pages[index] : pages[index];
    for (const sentence of pages[index].match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) ?? [pages[index]]) {
      const span = document.createElement("span");
      span.className = "ui-crew-dialogue__sentence";
      span.textContent = sentence.trim();
      line.append(span);
    }
  };
  const response = document.createElement("div");
  response.className = "ui-crew-dialogue__response";
  const replyLabel = voiceText("p", "ui-crew-dialogue__reply-label", text("componente.dialogo.elige"));
  const replies = document.createElement("div");
  replies.className = "ui-crew-dialogue__replies";
  const availableReplies = state.replies.slice(0, 3);
  replies.dataset.count = String(availableReplies.length);
  replies.style.setProperty("--count", String(Math.max(1, availableReplies.length)));
  availableReplies.forEach(reply => {
    const button = createHudReply({ glyph: reply.glyph, label: reply.label, voiceLine: reply.voiceLine });
    if (popup) {
      button.classList.add("ui-round-button", "ui-crew-dialogue__continue");
      button.dataset.ui = "crew-reply";
      button.setAttribute("aria-label", reply.label);
      button.replaceChildren(createHudGlyph("chevron", "ui-hud-reply__glyph"));
    }
    if (options.managesReplyAudio) button.dataset.lecturaGestionada = "";
    if (reply.comparison?.length) appendEffects(button, reply.id, reply.comparison, options.laterLabel);
    button.addEventListener("click", (event) => onReply(reply.id, event));
    replies.append(button);
  });

  const pager = document.createElement("div");
  pager.className = "ui-crew-dialogue__pager";
  const dots = document.createElement("span");
  dots.className = "ui-crew-dialogue__dots";
  dots.setAttribute("aria-hidden", "true");
  pages.forEach(() => dots.append(document.createElement("i")));
  const next = createHudReply({ glyph: "next", label: text("componente.dialogo.siguiente"), voiceLine: text("componente.dialogo.siguiente.voz") });
  next.classList.add("ui-crew-dialogue__next");
  if (popup) {
    next.classList.add("ui-round-button", "ui-crew-dialogue__continue");
    next.dataset.ui = "crew-next";
    next.setAttribute("aria-label", text("componente.dialogo.siguiente"));
    next.replaceChildren(createHudGlyph("chevron", "ui-hud-reply__glyph"));
  }
  pager.append(dots, next);

  let current = 0;
  const showPage = (index: number) => {
    current = index;
    renderPage(index);
    const last = index === pages.length - 1;
    replies.hidden = !last;
    response.hidden = !last;
    pager.hidden = pages.length === 1 || last;
    [...dots.children].forEach((dot, i) => { if (i <= index) dot.classList.add("is-on"); else dot.classList.remove("is-on"); });
    root.dataset.page = `${index + 1}/${pages.length}`;
  };
  next.addEventListener("click", () => {
    if (current >= pages.length - 1) return;
    options.onNextPage?.();
    showPage(current + 1);
    focusFirst();
  });
  showPage(Math.max(0, Math.min(options.initialPage ?? 0, pages.length - 1)));

  if (availableReplies.length > 1) response.append(replyLabel);
  response.append(replies);
  body.append(head, line);
  if (options.source) {
    const source = voiceText("p", "ui-crew-dialogue__source", options.source);
    source.prepend(createHudGlyph("info"));
    body.append(source);
  }
  const content = hudFrameContent(panel);
  content.append(portrait, body);
  if (popup) {
    const controls = document.createElement("div");
    controls.className = "ui-crew-dialogue__controls";
    controls.append(pager, response);
    content.append(controls);
  } else body.append(pager, response);
  root.append(panel);
  const focusFirst = () => (replies.hidden ? next : replies.querySelector("button"))?.focus({ preventScroll: true });
  return {
    root,
    focusFirstReply: focusFirst,
    async close() {
      root.classList.add("is-closing");
      await Promise.allSettled(root.getAnimations().map(animation => animation.finished));
    },
    pageCount: pages.length,
    get page() { return current; },
  };
}

export const TESS_DISPENSER_DIALOGUE: CrewDialogueState = {
  speaker: { id: "tess", name: "Tess", role: "Engineer", portrait: "/ui/portraits/tess.png", accent: "#D9A04E" },
  line: "The salad machine needs power. What should we do?",
  voiceLine: "The salad machine needs power. What should we do?",
  replies: [
    { id: "fix", label: "Help Tess", glyph: "wrench", voiceLine: "Help Tess fix it." },
    { id: "soup", label: "Make soup", glyph: "soup", voiceLine: "Make soup instead." },
    { id: "iris", label: "Ask Iris", glyph: "robot", voiceLine: "Ask Iris for help." },
  ],
};

export function registerCrewDialogue(registry: UIRegistry): void {
  registry.register("UI-MOLECULE-HUD-REPLY", {
    metadata: { layer: "molecule", name: "HUD reply", figmaNodeId: "1:12", description: "Outlined reply led by a large icon (R1, R6, R9)." },
    variants: { Help: { glyph: "wrench", label: "Help Tess", voiceLine: "Help Tess fix it." },
      Soup: { glyph: "soup", label: "Make soup", voiceLine: "Make soup instead." } } as const,
    parse: parseHudReplyParams, render: createHudReply,
  });
  registry.register("UI-ORGANISM-CREW-DIALOGUE", {
    metadata: { layer: "organism", name: "Crew dialogue", figmaNodeId: "1:12",
      description: "Single cut-corner bar: portrait, divider, voiced line and up to three icon replies." },
    variants: { Tess: {} },
    parse: () => ({}),
    render: () => {
      const box = document.createElement("div");
      box.className = "ui-crew-dialogue-showcase ui-game-hud";
      box.append(createCrewDialogue(TESS_DISPENSER_DIALOGUE).root);
      return box;
    },
  });
}
