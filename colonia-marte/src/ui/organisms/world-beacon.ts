import { createHudGlyph, voiceText } from "../atoms/hud-atoms";
import { uiText, type UIStrings } from "../i18n";
import type { UIHudInteractionParams } from "../molecules/hud-molecules";

const HINT_DELAY = 15_000;

export function createWorldBeacon(onUse: () => void, strings?: UIStrings) {
  const text = uiText(strings);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-world-beacon";
  button.dataset.ui = "beacon";
  const label = voiceText("span", "ui-world-beacon__label ui-round-button", "");
  const target = document.createElement("span");
  label.append(createHudGlyph("objective", "ui-round-ring"), target);
  button.append(label);
  button.addEventListener("click", onUse);

  const hint = document.createElement("button");
  hint.type = "button";
  hint.className = "ui-world-hint ui-round-button";
  hint.dataset.ui = "iris-hint";
  hint.dataset.voiceLine = text("componente.hud.pista");
  hint.hidden = true;
  const portrait = document.createElement("img");
  portrait.src = "/ui/portraits/iris.webp";
  portrait.alt = "";
  hint.append(portrait, text("componente.hud.pista"));
  hint.addEventListener("click", () => {
    hint.hidden = true;
    button.classList.add("is-pointed");
    button.focus({ preventScroll: true });
  });

  let model: Partial<UIHudInteractionParams> = {};
  let timer: number | undefined;
  let talking = false;
  let visible = true;
  const syncVisibility = () => {
    button.hidden = !model.target || !visible;
    button.disabled = talking;
  };
  const stop = () => {
    globalThis.clearTimeout(timer);
    hint.hidden = true;
    button.classList.remove("is-pointed");
  };
  const restart = () => {
    stop();
    if (!talking && model.target && typeof window !== "undefined") timer = window.setTimeout(() => {
      if (button.isConnected && !button.hidden) hint.hidden = false;
    }, HINT_DELAY);
  };

  return {
    button, hint, dispose: stop,
    update(partial: Partial<UIHudInteractionParams>) {
      if (Object.entries(partial).every(([key, value]) => model[key as keyof UIHudInteractionParams] === value)) return;
      const previous = model.target;
      model = { ...model, ...partial };
      target.textContent = model.target ?? "";
      button.setAttribute("aria-label", [model.action, model.target].filter(Boolean).join(": "));
      button.dataset.voiceLine = model.voiceLine ?? button.getAttribute("aria-label")!;
      label.dataset.voiceLine = button.dataset.voiceLine;
      syncVisibility();
      if (previous !== model.target) restart();
    },
    /** "Go there" from the map: the marker pulses and takes focus so the player sees where to go. */
    guide() {
      if (button.hidden) return;
      stop();
      button.classList.remove("is-guided");
      void button.offsetWidth;
      button.classList.add("is-pointed", "is-guided");
      button.focus({ preventScroll: true });
    },
    setTalking(value: boolean) {
      talking = value;
      syncVisibility();
      restart();
    },
    place(point: { x: number; y: number } | null) {
      const cambio = visible !== (point !== null);
      if (!point && !cambio) return;
      visible = point !== null;
      if (visible && cambio) restart();
      syncVisibility();
      if (point) {
        button.style.setProperty("--beacon-x", `${point.x}px`);
        button.style.setProperty("--beacon-y", `${point.y}px`);
      } else {
        stop();
        button.style.removeProperty("--beacon-x");
        button.style.removeProperty("--beacon-y");
      }
    },
  };
}
