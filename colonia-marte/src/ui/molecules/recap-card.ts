import { voiceText } from "../atoms/hud-atoms";
import { setPrintedText } from "../atoms/printed-text";

export interface RecapCardParams {
  over: string;
  title: string;
  patch?: string;
  /** Progress segments; the current one is mustard. Omitted when the state has no steps. */
  progress?: { current: number; total: number; label: string };
  nowLabel: string;
  now: string;
  /** "You learned *3 facts* in this mission": the *starred* words are printed bold. Omitted when nothing is learned. */
  learned?: string;
}

/** Navy mission recap of the pause screen: overline, big name, progress segments and the current objective. */
export function createRecapCard({
  over,
  title,
  patch,
  progress,
  nowLabel,
  now,
  learned,
}: RecapCardParams): HTMLElement {
  const root = document.createElement("section");
  root.className = "ui-v2-recap";
  root.dataset.ui = "pause-recap";
  if (patch) {
    const image = document.createElement("img");
    image.className = "ui-v2-recap__patch";
    image.src = patch;
    image.alt = "";
    root.append(image);
  }
  root.append(voiceText("p", "ui-v2-recap__over", over), voiceText("h2", "ui-v2-recap__title", title));
  if (progress && progress.total > 0) {
    const steps = document.createElement("div");
    steps.className = "ui-v2-recap__steps";
    steps.setAttribute("role", "img");
    steps.setAttribute("aria-label", progress.label);
    for (let step = 1; step <= progress.total; step++) {
      const segment = document.createElement("i");
      if (step < progress.current) segment.className = "is-done";
      else if (step === progress.current) segment.className = "is-now";
      steps.append(segment);
    }
    root.append(steps);
  }
  const line = document.createElement("p");
  line.className = "ui-v2-recap__now";
  line.dataset.voiceLine = `${nowLabel} ${now}`;
  const objective = document.createElement("span");
  objective.textContent = now;
  line.append(`${nowLabel} `, objective);
  root.append(line);
  if (learned) {
    const fact = document.createElement("p");
    fact.className = "ui-v2-recap__learned";
    fact.dataset.voiceLine = learned.replaceAll("*", "");
    setPrintedText(fact, learned, "ui-v2-recap__hl");
    root.append(fact);
  }
  return root;
}
