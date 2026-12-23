import { lineIcon, STEP_ICONS, type StepState } from "../atoms/line-icon";
import { setPrintedText } from "../atoms/printed-text";
import type { GameMapRoutePlace } from "./map-types";

/**
 * Place shown on the card: the one the player tapped, else the current place, else the last place
 * (when the mission is complete every place is done and the card celebrates the last one).
 */
export function pickShownPlace(places: GameMapRoutePlace[], id = ""): GameMapRoutePlace | undefined {
  return places.find(place => place.id === id) ?? places.find(place => place.state === "now") ?? places.at(-1);
}

interface PlacePanelText {
  objectives: string;
  done: string;
  /** "Go there": closes the map and points at the world marker (current place of the current mission). */
  goThere: string;
}

/** What the card shows: a route place, or a room adapted to the same shape. */
export type PanelContent = Pick<GameMapRoutePlace, "id" | "state" | "picture" | "title" | "text" | "steps">;

function stepItem(step: { title: string; state: StepState }): HTMLLIElement {
  const item = document.createElement("li");
  item.className = `is-${step.state}`;
  if (step.state === "now") item.setAttribute("aria-current", "step");
  const pill = document.createElement("span");
  pill.className = "ui-game-map__pill";
  pill.append(lineIcon(STEP_ICONS[step.state]));
  const label = document.createElement("span");
  label.textContent = step.title;
  item.append(pill, label);
  return item;
}

/**
 * Place card (mockup "panel"): full-bleed picture, mustard title, printed text, then the objectives of
 * the current place or "You did it!" for a done place, and "Go there" on the current place.
 */
export function createMapPlacePanel(text: PlacePanelText, onGoThere: () => void) {
  const element = document.createElement("aside");
  element.className = "ui-game-map__panel";
  element.setAttribute("aria-live", "polite");

  const banner = document.createElement("img");
  banner.className = "ui-game-map__banner";
  Object.assign(banner, { alt: "", decoding: "async", loading: "lazy", width: 350, height: 150 });
  // A missing picture hides itself instead of showing a broken image.
  banner.addEventListener("error", () => { banner.hidden = true; });

  const body = document.createElement("div");
  body.className = "ui-game-map__panel-body";
  const title = document.createElement("h3");
  title.className = "ui-game-map__mission";
  const paragraph = document.createElement("p");
  paragraph.className = "ui-game-map__text";
  const rule = document.createElement("p");
  rule.className = "ui-game-map__rule";
  rule.textContent = text.objectives;
  const list = document.createElement("ol");
  list.className = "ui-game-map__steps";
  list.dataset.ui = "map-misiones";
  const done = document.createElement("p");
  done.className = "ui-game-map__done";
  done.dataset.ui = "map-done";
  done.append(lineIcon(STEP_ICONS.done, "ui-game-map__pill"), text.done);
  const go = document.createElement("button");
  go.type = "button";
  go.className = "ui-round-button ui-game-map__go";
  go.dataset.ui = "map-go";
  go.append(lineIcon('<path d="M5 12h12M13 6l6 6-6 6"/>'), text.goThere);
  go.addEventListener("click", onGoThere);
  body.append(title, paragraph, rule, list, done, go);
  element.append(banner, body);

  return {
    element,
    show(place: PanelContent, canGo = false) {
      go.hidden = !canGo || place.state !== "now";
      banner.hidden = false;
      banner.src = `/ui/v2/${place.picture}.webp`;
      title.textContent = place.title;
      setPrintedText(paragraph, place.text);
      const isDone = place.state === "done";
      done.hidden = !isDone;
      rule.hidden = isDone || place.steps.length === 0;
      list.hidden = rule.hidden;
      list.replaceChildren(...place.steps.map(stepItem));
    },
    /** Before the route is known, the card only shows the objective title. */
    showTitle(value: string) {
      title.textContent = value;
    },
  };
}
