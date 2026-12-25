import type { StepState } from "../atoms/line-icon";

/** A point in the mockup's 1280x720 frame. */
export type MapPoint = [number, number];
export type MapLabelSide = "above" | "below" | "left" | "right";

/** One place of the chapter's route on the mission map. */
export interface GameMapRoutePlace {
  id: string;
  icon: string;
  /** Position in the mockup's 1280x720 frame. */
  x: number;
  y: number;
  /** Index of the path vertex this place sits on or after. */
  segment: number;
  /** Where the name sits around the node; defaults to above for high places, below otherwise. */
  labelSide?: MapLabelSide;
  state: StepState;
  /** Picture key of the place card: `/ui/v2/<key>.webp`. */
  picture: string;
  name: string;
  title: string;
  /** Words between *asterisks* are printed in mustard. */
  text: string;
  steps: { title: string; state: StepState }[];
}

/** One mission of the map: card texts, the big place name, patch and its route of places. */
export interface GameMapMission {
  number: number;
  title: string;
  summary: string;
  /** Place name printed large ("Jezero, Mars"); the text before the comma is shown. */
  area: string;
  /** The mission has an approved patch (`/ui/v2/parche-c<n>.webp`); no paths or digits in the HUD state. */
  hasPatch: boolean;
  /** A later mission: it cannot be opened until its chapter starts. */
  locked: boolean;
  places: GameMapRoutePlace[];
}

/** Mission map: the shared route path, the current mission and every mission the player can switch to. */
export interface GameMapDetails {
  path: MapPoint[];
  current: number;
  missions: GameMapMission[];
}

/** Places a frame point on the map, relative to its center (see `--x`/`--y` in hud-round-one.css). */
export function placeAt(element: Element, x: number, y: number): void {
  const style = (element as HTMLElement | SVGElement).style;
  style.setProperty("--x", String(x - 640));
  style.setProperty("--y", String(y - 360));
}
