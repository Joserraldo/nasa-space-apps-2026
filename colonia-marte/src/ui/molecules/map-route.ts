import type { GameMapRoutePlace, MapPoint } from "./map-types";

const SVG_NS = "http://www.w3.org/2000/svg";
type RoutePlace = Pick<GameMapRoutePlace, "x" | "y" | "segment" | "state">;

/**
 * Mustard part of the route: from the first place, along the path, up to the current place
 * (or to the end of the path once every place is done). Empty while the first place is not done.
 */
export function donePoints(path: MapPoint[], places: RoutePlace[]): MapPoint[] {
  const first = places[0];
  const reached = places.findIndex(place => place.state !== "done");
  if (!first || reached === 0) return [];
  const end = reached === -1 ? undefined : places[reached]!;
  const last = end ? end.segment : path.length - 1;
  const points: MapPoint[] = [[first.x, first.y]];
  for (let v = first.segment + 1; v <= last; v++) points.push(path[v]!);
  if (end) points.push([end.x, end.y]);
  return points;
}

function polyline(points: MapPoint[], className: string): SVGPolylineElement {
  const line = document.createElementNS(SVG_NS, "polyline");
  line.setAttribute("points", points.map(([x, y]) => `${x},${y}`).join(" "));
  line.setAttribute("class", className);
  return line;
}

/** Route lines in the mockup frame: the whole path in thin cream, the done part in mustard. */
export function createMapRoute() {
  const element = document.createElementNS(SVG_NS, "svg");
  element.setAttribute("class", "ui-game-map__route");
  element.setAttribute("viewBox", "0 0 1280 720");
  element.setAttribute("preserveAspectRatio", "xMidYMid meet");
  element.setAttribute("aria-hidden", "true");
  return {
    element,
    draw(path: MapPoint[], places: RoutePlace[]) {
      element.replaceChildren();
      if (path.length < 2 || places.length === 0) return;
      element.append(polyline(path, "is-next"));
      const done = donePoints(path, places);
      if (done.length > 1) element.append(polyline(done, "is-done"));
    },
  };
}
