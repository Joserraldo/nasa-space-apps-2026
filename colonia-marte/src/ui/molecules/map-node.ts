import { lineIcon, MAP_ICONS, STAR_ICON } from "../atoms/line-icon";
import { placeAt, type GameMapRoutePlace, type MapLabelSide } from "./map-types";

export function labelSideOf(place: Pick<GameMapRoutePlace, "y" | "labelSide">): MapLabelSide {
  return place.labelSide ?? (place.y < 230 ? "above" : "below");
}

interface MapNodeOptions {
  index: number;
  /** Spoken state, for example "done" or "you are here". */
  stateLabel: string;
  onSelect: (id: string) => void;
}

/** One place on the route: the round button, its printed name and, for the current place, the star. */
export function createMapNode(place: GameMapRoutePlace, { index, stateLabel, onSelect }: MapNodeOptions): Element[] {
  const side = labelSideOf(place);
  const button = document.createElement("button");
  button.type = "button";
  button.className = `ui-game-map__node is-${place.state}`;
  button.dataset.place = place.id;
  button.style.setProperty("--i", String(index));
  button.setAttribute("aria-label", `${place.name}, ${stateLabel}`);
  button.append(lineIcon(MAP_ICONS[place.icon] ?? MAP_ICONS.sitio!));
  button.addEventListener("click", () => onSelect(place.id));
  placeAt(button, place.x, place.y);

  const label = document.createElement("span");
  label.className = `ui-game-map__label is-${place.state} is-${side}`;
  label.textContent = place.name;
  label.setAttribute("aria-hidden", "true");
  placeAt(label, place.x, place.y);
  if (place.state !== "now") return [button, label];

  const star = lineIcon(STAR_ICON, "ui-game-map__star");
  // The star leaves its spot above the node when that spot is taken: by the name (labelled above, the star goes
  // to the left, where the route never runs) or by a neighbour above (labelled on the left, it goes up-right).
  if (side === "left") star.classList.add("is-beside");
  if (side === "above") star.classList.add("is-west");
  placeAt(star, place.x, place.y);
  return [button, label, star];
}
