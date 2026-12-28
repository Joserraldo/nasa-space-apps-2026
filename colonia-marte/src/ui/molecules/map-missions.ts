import { lineIcon } from "../atoms/line-icon";
import type { GameMapMission } from "./map-types";

const LOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>';

interface MissionSwitchText {
  /** "Mission {n}". */
  mission: (n: number) => string;
  /** Spoken reason a later mission cannot be opened ("Finish mission {n}"). */
  locked: (n: number) => string;
  group: string;
}

/**
 * Mission switch next to "/MAP": the current mission is selected when the map opens; the others are one tap away.
 * Later missions show a lock and cannot be selected. Arrow keys move between the open missions.
 */
export function createMapMissions(text: MissionSwitchText, onSelect: (n: number) => void) {
  const element = document.createElement("div");
  element.className = "ui-game-map__missions";
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", text.group);
  let buttons: HTMLButtonElement[] = [];

  element.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const open = buttons.filter(button => button.getAttribute("aria-disabled") !== "true");
    const index = open.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = open[(index + (event.key === "ArrowRight" ? 1 : open.length - 1)) % open.length]!;
    next.focus();
    next.click();
  });

  return {
    element,
    draw(missions: GameMapMission[]) {
      buttons = missions.map(mission => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.mission = String(mission.number);
        button.dataset.ui = `map-mission-${mission.number}`;
        // "Mission" and the number apart, so a phone can show just the number (the full name stays spoken).
        const full = text.mission(mission.number);
        const word = document.createElement("span");
        word.className = "ui-game-map__mission-word";
        word.textContent = full.replace(String(mission.number), "").trim();
        const number = document.createElement("b");
        number.textContent = String(mission.number);
        button.append(word, number);
        button.setAttribute("aria-label", full);
        if (mission.locked) {
          button.prepend(lineIcon(LOCK));
          button.setAttribute("aria-disabled", "true");
          button.setAttribute("aria-label", `${text.mission(mission.number)}: ${text.locked(mission.number - 1)}`);
        } else button.addEventListener("click", () => onSelect(mission.number));
        return button;
      });
      element.replaceChildren(...buttons);
      element.hidden = missions.length < 2;
    },
    select(n: number) {
      for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.mission === String(n)));
    },
  };
}
