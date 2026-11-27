import "./illustrated-intro.css";
import { createIllustration } from "../atoms/illustration";
import { createHudReply, type CrewSpeaker } from "./crew-dialogue";

const LAYERS: Record<string, readonly string[]> = {
  "intro-03": ["intro-03-background", "intro-03-iris"],
  "intro-05": ["intro-05-background", "intro-05-marks"],
};

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function createPanel(id: string, priority: "high" | "low") {
  const panel = element("div", "ui-intro__panel");
  panel.dataset.panel = id;
  const layers = LAYERS[id] ?? [id];
  layers.forEach((stem, index) => {
    const picture = createIllustration(stem, priority);
    if (index > 0) picture.className = "ui-intro__foreground";
    panel.append(picture);
  });
  return panel;
}

export function createIllustratedIntro(options: {
  title: string;
  panels: string[];
  skip: string;
  next: string;
  onSkip(): void;
  onNext(): void;
}) {
  const root = element("section", "ui-intro");
  root.dataset.lecturaGestionada = "";
  root.setAttribute("aria-label", options.title);
  const stage = element("div", "ui-intro__stage");
  stage.setAttribute("aria-hidden", "true");
  const footer = element("div", "ui-intro__footer");
  const dialogue = element("div", "ui-intro__dialogue");
  dialogue.setAttribute("aria-live", "polite");
  dialogue.setAttribute("aria-atomic", "true");
  const source = element("p", "ui-intro__source");
  source.hidden = true;
  const progress = element("div", "ui-intro__progress");
  progress.setAttribute("role", "progressbar");
  progress.setAttribute("aria-label", options.title);
  progress.setAttribute("aria-valuemin", "1");
  progress.setAttribute("aria-valuemax", String(options.panels.length));
  const dots = options.panels.map(() => document.createElement("span"));
  progress.append(...dots);
  const actions = element("div", "ui-intro__actions");
  const next = createHudReply({ label: options.next, glyph: "next", voiceLine: options.next });
  next.addEventListener("click", options.onNext);
  const skip = createHudReply({ label: options.skip, glyph: "next", voiceLine: options.skip });
  skip.classList.add("ui-intro__skip");
  skip.addEventListener("click", options.onSkip);
  actions.append(next);
  footer.append(progress, dialogue, source, actions);
  root.append(stage, skip, footer);
  root.addEventListener("click", event => {
    if (event.target instanceof Element && !event.target.closest("button, a")) options.onNext();
  });

  let active: HTMLElement | undefined;
  let previous: HTMLElement | undefined;
  let preload: HTMLElement | undefined;

  return {
    root,
    showPanel(id: string) {
      if (active?.dataset.panel === id) return;
      previous?.remove();
      previous = active;
      if (previous) {
        const leaving = previous;
        leaving.className = "ui-intro__panel ui-intro__panel--previous";
        void Promise.allSettled(leaving.getAnimations().map(animation => animation.finished)).then(() => leaving.remove());
      }
      active = preload?.dataset.panel === id ? preload : createPanel(id, "high");
      if (preload && preload !== active) preload.remove();
      preload = undefined;
      active.className = "ui-intro__panel ui-intro__panel--current";
      stage.append(active);
      const index = options.panels.indexOf(id);
      progress.setAttribute("aria-valuenow", String(index + 1));
      dots.forEach((dot, i) => dot.classList.toggle("is-current", i === index));
      const nextPanel = options.panels[index + 1];
      if (nextPanel) {
        preload = createPanel(nextPanel, "low");
        preload.classList.add("ui-intro__panel--preload");
        stage.append(preload);
      }
    },
    showLine(text?: string, speaker?: CrewSpeaker) {
      dialogue.replaceChildren();
      if (!text) return;
      if (speaker) {
        const portrait = element("img", "ui-intro__portrait");
        portrait.src = speaker.portrait;
        portrait.alt = "";
        portrait.width = 64;
        portrait.height = 64;
        dialogue.dataset.hablante = speaker.id;
        dialogue.append(portrait);
      } else delete dialogue.dataset.hablante;
      const copy = element("div", "ui-intro__copy");
      if (speaker) {
        const name = element("p", "ui-intro__speaker");
        name.textContent = speaker.name;
        copy.append(name);
      }
      const line = element("p", "ui-intro__line");
      line.textContent = text;
      line.dataset.voiceLine = text;
      copy.append(line);
      dialogue.append(copy);
    },
    showSource(text?: string) {
      source.hidden = !text;
      source.textContent = text ?? "";
    },
    showDecision(replies: HTMLButtonElement[]) {
      skip.hidden = true;
      actions.replaceChildren(...replies);
      replies[0]?.focus();
    },
    showContinue() {
      actions.replaceChildren(next);
      next.focus();
    },
  };
}
