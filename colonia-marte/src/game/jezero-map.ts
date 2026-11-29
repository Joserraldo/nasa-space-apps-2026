import { createHudGlyph, type UIHudGlyph } from "../ui/atoms/hud-atoms";

// Same node pattern as the colony map: a ring with an icon and a label under it.
const SITES = [
  ["cerca-de-perseverance", "robot", 64, 14],
  ["llanura-central", "map", 64, 46],
  ["pie-de-la-pared-sur", "objective", 64, 78],
] as const satisfies readonly (readonly [string, UIHudGlyph, number, number])[];
const START = [16, 46] as const;

export function crearMapaJezero(t: (clave: string) => string): HTMLElement {
  const chart = document.createElement("div");
  chart.className = "ui-game-map__schematic";
  chart.dataset.ui = "jezero-chart";
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", `${t("c2.mapa.titulo")}: ${t("c2.mapa.esquema")}`);

  const routes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  routes.setAttribute("viewBox", "0 0 100 100");
  routes.setAttribute("preserveAspectRatio", "none");
  routes.setAttribute("aria-hidden", "true");
  for (const [, , x, y] of SITES) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(START[0]));
    line.setAttribute("y1", String(START[1]));
    line.setAttribute("x2", String(x));
    line.setAttribute("y2", String(y));
    routes.append(line);
  }
  chart.append(routes);

  const start = document.createElement("span");
  start.className = "ui-game-map__start";
  start.style.setProperty("--node-x", `${START[0]}%`);
  start.style.setProperty("--node-y", `${START[1]}%`);
  chart.append(start);

  for (const [site, icon, x, y] of SITES) {
    const node = document.createElement("div");
    node.className = "ui-game-map__node";
    node.dataset.node = site;
    node.style.setProperty("--node-x", `${x}%`);
    node.style.setProperty("--node-y", `${y}%`);
    node.append(createHudGlyph(icon, "ui-round-ring"), t(`historia.sitio.${site}`));
    chart.append(node);
  }
  return chart;
}
