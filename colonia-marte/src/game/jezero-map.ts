import "./jezero-map.css";
import { createHudFrame, createHudGlyph, hudFrameContent, voiceText } from "../ui/atoms/hud-atoms";

const SITES = [
  { id: "cerca-de-perseverance", glyph: "robot" },
  { id: "llanura-central", glyph: "map" },
  { id: "pie-de-la-pared-sur", glyph: "shield" },
] as const;

export function crearMapaJezero(t: (clave: string) => string): HTMLElement {
  const frame = createHudFrame({ corner: "octagon", double: true, detail: false });
  frame.classList.add("juego__mapa", "ui-hud-frame--accent");
  frame.setAttribute("role", "group");
  frame.setAttribute("aria-label", t("c2.mapa.titulo"));
  const head = document.createElement("header");
  head.className = "juego__mapa-cabecera";
  const title = voiceText("h2", "", t("c2.mapa.titulo"));
  title.prepend(createHudGlyph("map"));
  head.append(title, voiceText("p", "juego__mapa-nota", t("c2.mapa.esquema")));

  const chart = document.createElement("div");
  chart.className = "juego__mapa-carta";
  const routes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  routes.classList.add("juego__mapa-rutas");
  routes.setAttribute("viewBox", "0 0 100 100");
  routes.setAttribute("preserveAspectRatio", "none");
  routes.setAttribute("aria-hidden", "true");
  routes.innerHTML = `<path d="M24 25 50 50 76 25 M50 50 76 81"/>`;
  const center = voiceText("p", "juego__mapa-centro", t("c2.mapa.centro"));
  const sites = document.createElement("ul");
  sites.className = "juego__mapa-sitios";
  sites.setAttribute("role", "list");
  for (const { id, glyph } of SITES) {
    const item = document.createElement("li");
    const panel = createHudFrame({ corner: "octagon", detail: false });
    panel.classList.add("ui-hud-frame--accent");
    const label = voiceText("strong", "juego__mapa-sitio", t(`historia.sitio.${id}`));
    label.prepend(createHudGlyph(glyph));
    hudFrameContent(panel).append(label, voiceText("span", "juego__mapa-estado", t("c2.mapa.candidato")));
    item.append(panel);
    sites.append(item);
  }
  chart.append(routes, center, sites);
  hudFrameContent(frame).append(head, chart);
  return frame;
}
